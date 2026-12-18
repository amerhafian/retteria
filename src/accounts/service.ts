import { createHouseholdDirectory, type HouseholdDirectory } from '../roles/data/directory';
import { type HouseholdData, type InventoryItem, type Person, type Result, type Role } from '../roles/data/types';
import { householdErrorText } from '../roles/messages';
import { entitlementsFor } from '../subscription/entitlements';
import { trialSubscription } from '../subscription/preview-states';
import type { HouseholdSubscription, SubscriptionPhase } from '../subscription/types';

const USERNAME = /^[a-z0-9][a-z0-9-]{2,23}$/;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export type AccountRecord = {
  id: string;
  username: string;
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
  consent: boolean;
  /** Set when the person grants or withdraws consent. */
  consentAt: string | null;
};

export type InviteCode = {
  code: string;
  householdId: string;
  role: 'mitglied' | 'leser';
  createdBy: string;
};

export type AccountFile = {
  accounts: AccountRecord[];
  sessions: { token: string; accountId: string }[];
  codes: InviteCode[];
  subscriptions: HouseholdSubscription[];
  household: HouseholdData;
};

export type AccountView = {
  account: { id: string; username: string; createdAt: string; consent: boolean };
  role: Role | null;
  householdName: string | null;
  codes: { code: string; role: 'mitglied' | 'leser' }[];
  subscription: HouseholdSubscription | null;
  phase: SubscriptionPhase;
  household: HouseholdData;
  export: Record<string, unknown>;
};

type Failure = { ok: false; error: string };
type Success = { ok: true; token: string; view: AccountView };

function emptyHousehold(): HouseholdData {
  return { households: [], members: [], invites: [], items: [] };
}

export function emptyAccountFile(): AccountFile {
  return { accounts: [], sessions: [], codes: [], subscriptions: [], household: emptyHousehold() };
}

export function memberEmail(username: string): string {
  return `${username}.user@members.invalid`;
}

function personFor(account: AccountRecord): Person {
  return { id: account.id, email: memberEmail(account.username), displayName: account.username };
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function randomToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function randomCode(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return [...bytes].map((byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join('');
}

export class AccountService {
  private readonly accounts = new Map<string, AccountRecord>();
  private readonly sessions = new Map<string, string>();
  private readonly codes = new Map<string, InviteCode>();
  private readonly subscriptions = new Map<string, HouseholdSubscription>();
  private readonly directory: HouseholdDirectory;

  private readonly now: () => Date;

  constructor(initial: AccountFile = emptyAccountFile(), now: () => Date = () => new Date()) {
    this.now = now;
    this.directory = createHouseholdDirectory(initial.household, { now: () => this.now().toISOString() });
    for (const account of initial.accounts) this.accounts.set(account.id, account);
    for (const session of initial.sessions) this.sessions.set(session.token, session.accountId);
    for (const code of initial.codes) this.codes.set(code.code, code);
    for (const subscription of initial.subscriptions) this.subscriptions.set(subscription.householdId, subscription);
  }

  static fromJSON(value: unknown, now?: () => Date): AccountService {
    return new AccountService(normalizeFile(value), now);
  }

  toJSON(): AccountFile {
    return {
      accounts: [...this.accounts.values()],
      sessions: [...this.sessions.entries()].map(([token, accountId]) => ({ token, accountId })),
      codes: [...this.codes.values()],
      subscriptions: [...this.subscriptions.values()],
      household: this.directory.snapshot(),
    };
  }

  access(token: string, now = this.now()): { consent: boolean; phase: SubscriptionPhase; householdId: string | null } | null {
    const account = this.accountFor(token);
    if (!account) return null;
    const membership = this.directory.membership(account.id);
    const subscription = membership ? (this.subscriptions.get(membership.household.id) ?? null) : null;
    return {
      consent: account.consent,
      phase: entitlementsFor(subscription, now).phase,
      householdId: membership?.household.id ?? null,
    };
  }

  async register(username: string, password: string): Promise<Success | Failure> {
    const name = username.trim().toLowerCase();
    if (!USERNAME.test(name)) return fail('Der Name braucht 3 bis 24 Zeichen: Buchstaben, Ziffern, Bindestrich.');
    if (password.length < 8) return fail('Das Passwort braucht mindestens 8 Zeichen.');
    if ([...this.accounts.values()].some((account) => account.username === name)) return fail('Dieser Name ist schon vergeben.');
    const salt = randomToken();
    const account: AccountRecord = {
      id: crypto.randomUUID(),
      username: name,
      passwordHash: await hashPassword(password, salt),
      passwordSalt: salt,
      createdAt: this.now().toISOString(),
      consent: false,
      consentAt: null,
    };
    this.accounts.set(account.id, account);
    return this.openSession(account);
  }

  async login(username: string, password: string): Promise<Success | Failure> {
    const name = username.trim().toLowerCase();
    const account = [...this.accounts.values()].find((item) => item.username === name);
    if (!account) return fail('Name oder Passwort stimmt nicht.');
    const hash = await hashPassword(password, account.passwordSalt);
    if (hash !== account.passwordHash) return fail('Name oder Passwort stimmt nicht.');
    return this.openSession(account);
  }

  logout(token: string): void {
    this.sessions.delete(token);
  }

  view(token: string): AccountView | null {
    const account = this.accountFor(token);
    if (!account) return null;
    return this.present(account);
  }

  setConsent(token: string, consent: boolean): Success | Failure {
    const account = this.accountFor(token);
    if (!account) return fail('Bitte erneut anmelden.');
    account.consent = consent;
    account.consentAt = this.now().toISOString();
    this.accounts.set(account.id, account);
    return this.openExisting(token, account);
  }

  createHousehold(token: string, name: string): Success | Failure {
    const account = this.accountFor(token);
    if (!account) return fail('Bitte erneut anmelden.');
    const created = this.directory.createHousehold(personFor(account), name);
    if (!created.ok) return fail(householdErrorText(created.error));
    this.subscriptions.set(created.value.id, trialSubscription(created.value.id, this.now()));
    return this.openExisting(token, account);
  }

  createCode(token: string, role: string): Success | Failure {
    const account = this.accountFor(token);
    if (!account) return fail('Bitte erneut anmelden.');
    if (role !== 'mitglied' && role !== 'leser') return fail('Diese Rolle kann nicht vergeben werden.');
    const membership = this.directory.membership(account.id);
    if (!membership || membership.self.role !== 'inhaber') return fail('Nur der Inhaber erstellt einen Code.');
    const code = this.freshCode();
    this.codes.set(code, { code, householdId: membership.household.id, role, createdBy: account.id });
    return this.openExisting(token, account);
  }

  join(token: string, code: string): Success | Failure {
    const account = this.accountFor(token);
    if (!account) return fail('Bitte erneut anmelden.');
    const invite = this.codes.get(code.trim().toUpperCase());
    if (!invite) return fail('Dieser Code gilt nicht.');
    const owner = this.accounts.get(invite.createdBy);
    if (!owner) return fail('Dieser Code gilt nicht.');
    const admitted = this.directory.admit(personFor(owner), personFor(account), invite.role);
    if (!admitted.ok) return fail(householdErrorText(admitted.error));
    this.codes.delete(invite.code);
    return this.openExisting(token, account);
  }

  saveItems(token: string, items: InventoryItem[]): Success | Failure {
    const account = this.accountFor(token);
    if (!account) return fail('Bitte erneut anmelden.');
    const membership = this.directory.membership(account.id);
    if (!membership) return fail('Du bist in keinem Haushalt.');
    const existing = new Set(
      this.directory
        .snapshot()
        .items.filter((item) => item.householdId === membership.household.id)
        .map((item) => item.id),
    );
    if (!account.consent && items.some((item) => !existing.has(item.id))) {
      return fail('Ohne Einwilligung wird nichts gespeichert.');
    }
    const saved = this.directory.replaceItems(personFor(account), items);
    if (!saved.ok) return fail(householdErrorText(saved.error));
    return this.openExisting(token, account);
  }

  removeMember(token: string, userId: string): Success | Failure {
    return this.mutate(token, (account) => this.directory.removeMember(personFor(account), userId));
  }

  setRole(token: string, userId: string, role: string): Success | Failure {
    return this.mutate(token, (account) => this.directory.setRole(personFor(account), userId, role));
  }

  deleteHousehold(token: string): Success | Failure {
    const account = this.accountFor(token);
    if (!account) return fail('Bitte erneut anmelden.');
    const membership = this.directory.membership(account.id);
    if (!membership) return fail('Du bist in keinem Haushalt.');
    const householdId = membership.household.id;
    const deleted = this.directory.deleteHousehold(personFor(account));
    if (!deleted.ok) return fail(householdErrorText(deleted.error));
    this.subscriptions.delete(householdId);
    for (const [code, invite] of this.codes) {
      if (invite.householdId === householdId) this.codes.delete(code);
    }
    return this.openExisting(token, account);
  }

  deleteAccount(token: string): Success | Failure {
    const account = this.accountFor(token);
    if (!account) return fail('Bitte erneut anmelden.');
    if (this.directory.membership(account.id)) {
      const left = this.directory.depart(personFor(account));
      if (!left.ok) return fail(householdErrorText(left.error));
    }
    if (!this.directory.membership(account.id)) {
      const householdIds = new Set(this.directory.snapshot().households.map((household) => household.id));
      for (const householdId of [...this.subscriptions.keys()]) {
        if (!householdIds.has(householdId)) this.subscriptions.delete(householdId);
      }
      for (const [code, invite] of this.codes) {
        if (!householdIds.has(invite.householdId)) this.codes.delete(code);
      }
    }
    for (const [session, accountId] of this.sessions) {
      if (accountId === account.id) this.sessions.delete(session);
    }
    this.accounts.delete(account.id);
    return { ok: true, token: '', view: blankView() };
  }

  private mutate(token: string, run: (account: AccountRecord) => Result<unknown>): Success | Failure {
    const account = this.accountFor(token);
    if (!account) return fail('Bitte erneut anmelden.');
    const result = run(account);
    if (!result.ok) return fail(householdErrorText(result.error));
    return this.openExisting(token, account);
  }

  private openSession(account: AccountRecord): Success {
    const token = randomToken();
    this.sessions.set(token, account.id);
    return { ok: true, token, view: this.present(account) };
  }

  private openExisting(token: string, account: AccountRecord): Success {
    return { ok: true, token, view: this.present(account) };
  }

  private present(account: AccountRecord): AccountView {
    const membership = this.directory.membership(account.id);
    const householdId = membership?.household.id ?? null;
    const full = this.directory.snapshot();
    const household: HouseholdData = householdId
      ? {
          households: full.households.filter((item) => item.id === householdId),
          members: full.members.filter((item) => item.householdId === householdId),
          invites: [],
          items: full.items.filter((item) => item.householdId === householdId),
        }
      : emptyHousehold();
    const subscription = householdId ? (this.subscriptions.get(householdId) ?? null) : null;
    const codes =
      membership?.self.role === 'inhaber'
        ? [...this.codes.values()]
            .filter((code) => code.householdId === householdId)
            .map((code) => ({ code: code.code, role: code.role }))
        : [];
    const members = (membership?.members ?? []).map((member) => ({
      id: member.id,
      username: this.accounts.get(member.id)?.username ?? member.displayName,
      role: member.role,
    }));
    return {
      account: {
        id: account.id,
        username: account.username,
        createdAt: account.createdAt,
        consent: account.consent,
      },
      role: membership?.self.role ?? null,
      householdName: membership?.household.name ?? null,
      codes,
      subscription,
      phase: entitlementsFor(subscription, this.now()).phase,
      household,
      export: {
        exportedAt: this.now().toISOString(),
        account: {
          id: account.id,
          username: account.username,
          createdAt: account.createdAt,
        },
        consent: consentRecord(account),
        household: membership
          ? { id: membership.household.id, name: membership.household.name, members }
          : null,
        items: household.items.map((item) => ({
          id: item.id,
          name: item.name,
          quantity: item.quantity,
          expiresOn: item.expiresOn,
          status: item.status,
        })),
        subscription,
        inviteCodes: codes,
      },
    };
  }

  private accountFor(token: string): AccountRecord | null {
    const accountId = this.sessions.get(token);
    if (!accountId) return null;
    return this.accounts.get(accountId) ?? null;
  }

  private freshCode(): string {
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const code = randomCode();
      if (!this.codes.has(code)) return code;
    }
    return randomCode();
  }
}

const CONSENT_SCOPE = ['bestand', 'foto', 'diktat', 'rezept'] as const;

function consentRecord(account: AccountRecord): {
  accountId: string;
  username: string;
  at: string;
  granted: boolean;
  scope: typeof CONSENT_SCOPE;
} | null {
  if (!account.consentAt) return null;
  return {
    accountId: account.id,
    username: account.username,
    at: account.consentAt,
    granted: account.consent,
    scope: CONSENT_SCOPE,
  };
}

function fail(error: string): Failure {
  return { ok: false, error };
}

function blankView(): AccountView {
  return {
    account: { id: '', username: '', createdAt: '', consent: false },
    role: null,
    householdName: null,
    codes: [],
    subscription: null,
    phase: 'not_started',
    household: emptyHousehold(),
    export: {},
  };
}

function normalizeFile(value: unknown): AccountFile {
  if (!value || typeof value !== 'object') return emptyAccountFile();
  const record = value as Partial<AccountFile>;
  return {
    accounts: Array.isArray(record.accounts) ? record.accounts : [],
    sessions: Array.isArray(record.sessions) ? record.sessions : [],
    codes: Array.isArray(record.codes) ? record.codes : [],
    subscriptions: Array.isArray(record.subscriptions) ? record.subscriptions : [],
    household:
      record.household && typeof record.household === 'object'
        ? {
            households: Array.isArray(record.household.households) ? record.household.households : [],
            members: Array.isArray(record.household.members) ? record.household.members : [],
            invites: Array.isArray(record.household.invites) ? record.household.invites : [],
            items: Array.isArray(record.household.items) ? record.household.items : [],
          }
        : emptyHousehold(),
  };
}
