import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { berlinToday, type Product, type ProductInput } from './domain';
import { createDemoDirectory, demoPeople } from './demo-household';
import type { HouseholdDirectory } from './roles/data/directory';
import type { InventoryItem, Person, Role } from './roles/data/types';
import { householdErrorText } from './roles/messages';
import { canCapture } from './roles/permissions';
import { entitlementsFor } from './subscription/entitlements';
import { freeSubscription, previewPaidSubscription, trialSubscription } from './subscription/preview-states';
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
  showPhase: (phase: 'trial' | 'free' | 'subscribed') => Promise<void>;
  addProducts: (items: ProductInput[]) => string | null;
  addStock: (items: StockInput[]) => string | null;
  setStatus: (id: string, status: 'verbraucht' | 'entsorgt') => string | null;
  exportData: () => string;
};

const StoreContext = createContext<Store | null>(null);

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
  if (!directoryRef.current) directoryRef.current = createDemoDirectory(today);
  const directory = directoryRef.current;
  const [actor, setActor] = useState<Person>(demoPeople.du);
  const [revision, setRevision] = useState(0);
  const [subscription, setSubscription] = useState<HouseholdSubscription | null>(() => trialSubscription('haus', new Date()));
  const [consent, setConsent] = useState(false);

  useEffect(() => directory.subscribe(() => setRevision((value) => value + 1)), [directory]);

  const membership = directory.membership(actor.id);
  const householdId = membership?.household.id ?? null;

  useEffect(() => {
    if (!householdId) {
      setSubscription(null);
      return;
    }
    setSubscription((current) =>
      current && current.householdId === householdId ? current : trialSubscription(householdId, new Date()),
    );
  }, [householdId]);

  const products = useMemo(() => {
    const listed = directory.listInventory(actor);
    if (!listed.ok) return [];
    return listed.value.map(toProduct);
  }, [actor, directory, revision]);

  const entitlements = useMemo(() => entitlementsFor(subscription, new Date()), [subscription, revision]);

  const value = useMemo<Store>(() => {
    function addStock(items: StockInput[]): string | null {
      const role = directory.membership(actor.id)?.self.role ?? null;
      if (!directory.membership(actor.id)) return 'Du bist in keinem Haushalt.';
      if (!role || !canCapture(role)) return 'Als Leser änderst du nichts.';
      for (const item of items) {
        const result = directory.captureItem(actor, {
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
      actor,
      setActorId: (id: string) => {
        const home = directory.membership(actor.id);
        const next = home?.members.find((member) => member.id === id);
        if (!next) return;
        setActor({ id: next.id, email: next.email, displayName: next.displayName });
      },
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
      setConsent,
      showPhase: async (phase) => {
        if (!householdId) return;
        const now = new Date();
        if (phase === 'trial') setSubscription(trialSubscription(householdId, now));
        if (phase === 'free') setSubscription(freeSubscription(householdId, now));
        if (phase === 'subscribed') setSubscription(await previewPaidSubscription(householdId, now));
      },
      addProducts: (items) => addStock(items.map((item) => ({ ...item, expiresOn: item.expiresOn }))),
      addStock,
      setStatus: (id, status) => {
        const result = directory.editItem(actor, id, { status });
        return result.ok ? null : householdErrorText(result.error);
      },
      exportData: () =>
        JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            consent,
            subscription,
            household: directory.snapshot(),
          },
          null,
          2,
        ),
    };
  }, [actor, consent, directory, entitlements, householdId, membership, products, revision, subscription, today]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used within StoreProvider');
  return store;
}
