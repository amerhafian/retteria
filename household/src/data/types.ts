export const ROLES = ["inhaber", "mitglied", "leser"] as const;
export type Role = (typeof ROLES)[number];
export type AssignableRole = Exclude<Role, "inhaber">;

export const INVENTORY_STATUSES = ["aktiv", "verbraucht", "entsorgt"] as const;
export type InventoryStatus = (typeof INVENTORY_STATUSES)[number];

export type Person = {
  id: string;
  email: string;
  displayName: string;
};

export type Household = {
  id: string;
  name: string;
  createdAt: string;
};

export type Member = Person & {
  role: Role;
  joinedAt: string;
};

export type MemberRecord = Member & {
  householdId: string;
};

export type Invite = {
  id: string;
  householdId: string;
  email: string;
  role: AssignableRole;
  invitedBy: string;
  createdAt: string;
};

export type InventoryItem = {
  id: string;
  householdId: string;
  name: string;
  quantity: string;
  expiresOn: string | null;
  status: InventoryStatus;
  createdBy: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
};

export type HouseholdData = {
  households: Household[];
  members: MemberRecord[];
  invites: Invite[];
  items: InventoryItem[];
};

export type CaptureInput = {
  name: string;
  quantity: string;
  expiresOn?: string | null;
};

export type ItemPatch = {
  name?: string;
  quantity?: string;
  expiresOn?: string | null;
  status?: InventoryStatus;
};

export type HouseholdError =
  | "name-fehlt"
  | "name-zu-lang"
  | "bereits-im-haushalt"
  | "person-schon-im-haushalt"
  | "keine-berechtigung"
  | "kein-haushalt"
  | "person-fehlt"
  | "nicht-gefunden"
  | "inhaber-bleibt"
  | "email-ungueltig"
  | "rolle-ungueltig"
  | "bereits-eingeladen"
  | "bereits-mitglied"
  | "einladung-ungueltig"
  | "artikel-name-fehlt"
  | "artikel-menge-fehlt"
  | "artikel-zu-lang"
  | "artikel-nicht-gefunden"
  | "datum-ungueltig"
  | "status-ungueltig";

export type Result<T> = { ok: true; value: T } | { ok: false; error: HouseholdError };

export function ok<T>(value: T): Result<T> {
  return { ok: true, value };
}

export function err<T>(error: HouseholdError): Result<T> {
  return { ok: false, error };
}

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function isAssignableRole(value: string): value is AssignableRole {
  return value === "mitglied" || value === "leser";
}

export function isRole(value: string): value is Role {
  return value === "inhaber" || isAssignableRole(value);
}

export function isInventoryStatus(value: string): value is InventoryStatus {
  return value === "aktiv" || value === "verbraucht" || value === "entsorgt";
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function normalizePerson(actor: Person): Person | null {
  const id = actor.id.trim();
  const email = actor.email.trim().toLowerCase();
  if (!id || !isEmail(email)) return null;
  const displayName = actor.displayName.trim() || email;
  return { id, email, displayName };
}
