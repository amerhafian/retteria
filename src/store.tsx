import { usePathname } from 'expo-router';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Text } from 'react-native';
import { AccountBar } from './accounts/AccountBar';
import { AuthGate } from './accounts/AuthGate';
import { attachAccountBridge } from './accounts/bridge';
import { accountRequest, writeSessionToken } from './accounts/client';
import { hydrateSessionToken } from './accounts/session';
import { memberEmail, type AccountView } from './accounts/service';
import { berlinToday, type Product, type ProductInput } from './domain';
import type { HouseholdDirectory } from './roles/data/directory';
import { createHouseholdDirectory } from './roles/data/directory';
import type { HouseholdData, InventoryItem, Person, Role } from './roles/data/types';
import { householdErrorText } from './roles/messages';
import { canCapture } from './roles/permissions';
import { entitlementsFor } from './subscription/entitlements';
import type { Entitlements, HouseholdSubscription, SubscriptionPhase } from './subscription/types';

type StockInput = {
  name: string;
  quantity: string;
  expiresOn: string | null;
};

type Store = {
  today: string;
  actor: Person;
  setActorId: (id: string) => void;
  directory: HouseholdDirectory;
  revision: number;
  householdId: string | null;
  householdName: string | null;
  role: Role | null;
  products: Product[];
  entitlements: Entitlements;
  phase: SubscriptionPhase;
  subscription: HouseholdSubscription | null;
  consent: boolean;
  setConsent: (value: boolean) => void;
  codes: { code: string; role: 'mitglied' | 'leser' }[];
  createCode: (role: 'mitglied' | 'leser') => void;
  joinHousehold: (code: string) => Promise<string | null>;
  addProducts: (items: ProductInput[]) => string | null;
  addStock: (items: StockInput[]) => string | null;
  updateProduct: (id: string, patch: { name: string; quantity: string; expiresOn: string | null }) => string | null;
  deleteProduct: (id: string) => string | null;
  setStatus: (id: string, status: 'verbraucht' | 'entsorgt') => string | null;
  exportData: () => string;
};

const StoreContext = createContext<Store | null>(null);

const emptyHousehold: HouseholdData = { households: [], members: [], invites: [], items: [] };

function toProduct(item: InventoryItem): Product {
  return {
    id: item.id,
    name: item.name,
    quantity: item.quantity,
    expiresOn: item.expiresOn,
    status: item.status === 'aktiv' ? 'offen' : item.status,
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [today] = useState(() => berlinToday());
  const directoryRef = useRef<HouseholdDirectory | null>(null);
  const consentRef = useRef(false);
  const tokenRef = useRef<string | null>(null);
  const applyRef = useRef<(view: AccountView) => void>(() => {});
  const [status, setStatus] = useState<'loading' | 'signed-out' | 'ready'>('loading');
  const [view, setView] = useState<AccountView | null>(null);
  const [actor, setActor] = useState<Person | null>(null);
  const [revision, setRevision] = useState(0);
  const [subscription, setSubscription] = useState<HouseholdSubscription | null>(null);
  const [consent, setConsentState] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const path = usePathname();
  const privacy = path === '/datenschutz';

  if (!directoryRef.current) {
    const directory = createHouseholdDirectory();
    attachAccountBridge(directory, {
      consent: () => consentRef.current,
      run: (action, payload) => {
        const token = tokenRef.current;
        if (!token) return;
        void accountRequest(token, { action, ...payload }).then((result) => {
          if (result.ok && result.view) applyRef.current(result.view);
        });
      },
    });
    directoryRef.current = directory;
  }
  const directory = directoryRef.current;

  function apply(next: AccountView, token: string) {
    tokenRef.current = token;
    writeSessionToken(token);
    consentRef.current = next.account.consent;
    directory.replace(next.household);
    setView(next);
    setConsentState(next.account.consent);
    setSubscription(next.subscription);
    setActor({
      id: next.account.id,
      email: memberEmail(next.account.username),
      displayName: next.account.username,
    });
    setStatus('ready');
  }

  applyRef.current = (next) => {
    const token = tokenRef.current;
    if (token) apply(next, token);
  };

  useEffect(() => directory.subscribe(() => setRevision((value) => value + 1)), [directory]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const token = await hydrateSessionToken();
      if (cancelled) return;
      if (!token) {
        setStatus('signed-out');
        return;
      }
      tokenRef.current = token;
      const result = await accountRequest(token);
      if (cancelled) return;
      if (!result.ok || !result.view?.account.id) {
        await writeSessionToken(null);
        tokenRef.current = null;
        setStatus('signed-out');
        return;
      }
      apply(result.view, result.token || token);
    })();
    return () => {
      cancelled = true;
    };
    // The directory instance is stable for the lifetime of the provider.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [directory]);

  useEffect(() => {
    if (status !== 'ready' || typeof window === 'undefined') return;
    const refresh = () => {
      const token = tokenRef.current;
      if (!token) return;
      void accountRequest(token).then((result) => {
        if (result.ok && result.view?.account.id) applyRef.current(result.view);
      });
    };
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, [status]);

  const membership = actor ? directory.membership(actor.id) : null;
  const householdId = membership?.household.id ?? null;
  const products = useMemo(() => {
    if (!actor) return [];
    const listed = directory.listInventory(actor);
    if (!listed.ok) return [];
    return listed.value.map(toProduct);
  }, [actor, directory, revision]);
  const entitlements = useMemo(() => entitlementsFor(subscription, new Date()), [subscription, revision]);

  const value = useMemo<Store>(() => {
    const current = actor ?? { id: '', email: 'niemand.user@members.invalid', displayName: '' };

    function addStock(items: StockInput[]): string | null {
      if (!directory.membership(current.id)) return 'Du bist in keinem Haushalt.';
      const role = directory.membership(current.id)?.self.role ?? null;
      if (!role || !canCapture(role)) return 'Als Leser änderst du nichts.';
      if (!consentRef.current) return 'Ohne Einwilligung wird nichts gespeichert.';
      for (const item of items) {
        const result = directory.captureItem(current, {
          name: item.name,
          quantity: item.quantity,
          expiresOn: item.expiresOn,
        });
        if (!result.ok) return householdErrorText(result.error);
      }
      return null;
    }

    return {
      today,
      actor: current,
      setActorId: () => {},
      directory,
      revision,
      householdId,
      householdName: membership?.household.name ?? null,
      role: membership?.self.role ?? null,
      products,
      entitlements,
      phase: entitlements.phase,
      subscription,
      consent,
      setConsent: (next) => {
        consentRef.current = next;
        setConsentState(next);
        const token = tokenRef.current;
        if (!token) return;
        void accountRequest(token, { action: 'consent', consent: next }).then((result) => {
          if (result.ok && result.view) applyRef.current(result.view);
        });
      },
      codes: view?.codes ?? [],
      createCode: (role) => {
        if (actor) directory.invite(actor, 'einladung@members.invalid', role);
      },
      joinHousehold: async (code) => {
        const token = tokenRef.current;
        if (!token) return 'Bitte erneut anmelden.';
        const result = await accountRequest(token, { action: 'join', code });
        if (!result.ok || !result.view) return result.ok ? 'Das hat nicht geklappt.' : result.error;
        applyRef.current(result.view);
        return null;
      },
      addProducts: (items) => addStock(items.map((item) => ({ ...item, expiresOn: item.expiresOn }))),
      addStock,
      updateProduct: (id, patch) => {
        const result = directory.editItem(current, id, patch);
        return result.ok ? null : householdErrorText(result.error);
      },
      deleteProduct: (id) => {
        const result = directory.deleteItem(current, id);
        return result.ok ? null : householdErrorText(result.error);
      },
      setStatus: (id, nextStatus) => {
        const result = directory.editItem(current, id, { status: nextStatus });
        return result.ok ? null : householdErrorText(result.error);
      },
      exportData: () => JSON.stringify(view?.export ?? {}, null, 2),
    };
  }, [actor, consent, directory, entitlements, householdId, membership, products, revision, subscription, today, view]);

  async function submit(mode: 'register' | 'login', username: string, password: string) {
    setBusy(true);
    setAuthError(null);
    const result = await accountRequest(null, { action: mode, username, password });
    setBusy(false);
    if (!result.ok || !result.view?.account.id) {
      setAuthError(result.ok ? 'Das hat nicht geklappt.' : result.error);
      return;
    }
    apply(result.view, result.token);
  }

  function signOut() {
    const token = tokenRef.current;
    tokenRef.current = null;
    writeSessionToken(null);
    if (token) void accountRequest(token, { action: 'logout' });
    directory.replace(emptyHousehold);
    setView(null);
    setActor(null);
    setSubscription(null);
    setStatus('signed-out');
  }

  return (
    <StoreContext.Provider value={value}>
      {status === 'loading' ? <Text style={{ padding: 24 }}>Wird geladen …</Text> : null}
      {status === 'signed-out' && !privacy ? (
        <AuthGate busy={busy} error={authError} onSubmit={(mode, username, password) => void submit(mode, username, password)} />
      ) : null}
      {status === 'signed-out' && privacy ? children : null}
      {status === 'ready' && view ? (
        <>
          <AccountBar
            onCode={(role) => {
              if (actor) directory.invite(actor, 'einladung@members.invalid', role);
            }}
            onConsent={(next) => value.setConsent(next)}
            onDeleteAccount={() => {
              const token = tokenRef.current;
              if (!token) return;
              void accountRequest(token, { action: 'deleteAccount' }).then(() => signOut());
            }}
            onDeleteHousehold={() => {
              if (actor) directory.deleteHousehold(actor);
            }}
            onExport={() => undefined}
            onJoin={(code) => {
              const token = tokenRef.current;
              if (!token) return;
              void accountRequest(token, { action: 'join', code }).then((result) => {
                if (result.ok && result.view) applyRef.current(result.view);
              });
            }}
            onLogout={signOut}
            view={view}
          />
          {children}
        </>
      ) : null}
    </StoreContext.Provider>
  );
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used within StoreProvider');
  return store;
}
