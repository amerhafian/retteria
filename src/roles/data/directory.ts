import {
  canCapture,
  canDeleteHousehold,
  canEditInventory,
  canInvite,
  canRemoveMembers,
  canSetRoles,
  canViewInventory,
  roleReceivesReminders,
} from "../permissions";
import {
  err,
  isAssignableRole,
  isEmail,
  isInventoryStatus,
  isIsoDate,
  isRole,
  normalizePerson,
  ok,
  type AssignableRole,
  type CaptureInput,
  type Household,
  type HouseholdData,
  type InventoryItem,
  type Invite,
  type ItemPatch,
  type Member,
  type MemberRecord,
  type Person,
  type Result,
} from "./types";

const HOUSEHOLD_NAME_MAX = 80;
const ITEM_NAME_MAX = 120;
const QUANTITY_MAX = 40;

export type Membership = {
  household: Household;
  self: Member;
  members: Member[];
};

export type IncomingInvite = {
  id: string;
  householdId: string;
  householdName: string;
  email: string;
  role: AssignableRole;
};

export type DirectoryOptions = {
  now?: () => string;
  newId?: () => string;
};

type ActorContext = {
  person: Person;
  householdId: string;
  member: Member;
};

/**
 * One person belongs to one household. Inventory rows live on that household
 * and are visible to every role. Inhaber manages membership. Mitglied and
 * Inhaber change rows. Leser does not, and is omitted from reminders.
 */
export class HouseholdDirectory {
  private readonly households = new Map<string, Household>();
  private readonly members = new Map<string, Member[]>();
  private readonly userHousehold = new Map<string, string>();
  private readonly invites = new Map<string, Invite>();
  private readonly items = new Map<string, InventoryItem>();
  private readonly listeners = new Set<() => void>();
  private readonly now: () => string;
  private readonly newId: () => string;

  constructor(initial?: HouseholdData, options?: DirectoryOptions) {
    this.now = options?.now ?? (() => new Date().toISOString());
    this.newId = options?.newId ?? (() => crypto.randomUUID());
    if (initial) this.load(initial);
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  snapshot(): HouseholdData {
    const members: MemberRecord[] = [];
    for (const [householdId, rows] of this.members) {
      for (const member of rows) members.push({ ...member, householdId });
    }
    return {
      households: byId([...this.households.values()].map((household) => ({ ...household }))),
      members: members.sort((a, b) => a.id.localeCompare(b.id)),
      invites: byId([...this.invites.values()].map((invite) => ({ ...invite }))),
      items: byId([...this.items.values()].map((item) => ({ ...item }))),
    };
  }

  createHousehold(actor: Person, name: string): Result<Household> {
    const person = normalizePerson(actor);
    if (!person) return err("person-fehlt");
    if (this.userHousehold.has(person.id)) return err("bereits-im-haushalt");
    if (this.memberByEmail(person.email)) return err("person-schon-im-haushalt");
    const householdName = name.trim();
    if (!householdName) return err("name-fehlt");
    if (householdName.length > HOUSEHOLD_NAME_MAX) return err("name-zu-lang");

    const createdAt = this.now();
    const household: Household = { id: this.freshId(), name: householdName, createdAt };
    const member: Member = { ...person, role: "inhaber", joinedAt: createdAt };
    this.households.set(household.id, household);
    this.members.set(household.id, [member]);
    this.userHousehold.set(person.id, household.id);
    this.emit();
    return ok({ ...household });
  }

  invite(actor: Person, email: string, role: string): Result<Invite> {
    const context = this.actorContext(actor);
    if (!context.ok) return context;
    if (!canInvite(context.value.member.role)) return err("keine-berechtigung");
    if (!isAssignableRole(role)) return err("rolle-ungueltig");
    const normalized = email.trim().toLowerCase();
    if (!isEmail(normalized)) return err("email-ungueltig");
    if (this.membersOf(context.value.householdId).some((member) => member.email === normalized)) {
      return err("bereits-mitglied");
    }
    if (this.memberByEmail(normalized)) return err("person-schon-im-haushalt");
    if (this.inviteByEmail(normalized)) return err("bereits-eingeladen");

    const invite: Invite = {
      id: this.freshId(),
      householdId: context.value.householdId,
      email: normalized,
      role,
      invitedBy: context.value.person.id,
      createdAt: this.now(),
    };
    this.invites.set(invite.id, invite);
    this.emit();
    return ok({ ...invite });
  }

  revokeInvite(actor: Person, inviteId: string): Result<void> {
    const context = this.actorContext(actor);
    if (!context.ok) return context;
    if (!canInvite(context.value.member.role)) return err("keine-berechtigung");
    const invite = this.invites.get(inviteId);
    if (!invite || invite.householdId !== context.value.householdId) return err("einladung-ungueltig");
    this.invites.delete(inviteId);
    this.emit();
    return ok(undefined);
  }

  acceptInvite(actor: Person, inviteId: string): Result<Member> {
    const person = normalizePerson(actor);
    if (!person) return err("person-fehlt");
    const invite = this.invites.get(inviteId);
    if (!invite || invite.email !== person.email) return err("einladung-ungueltig");
    if (this.userHousehold.has(person.id)) return err("bereits-im-haushalt");
    if (this.memberByEmail(person.email)) return err("person-schon-im-haushalt");

    const member: Member = { ...person, role: invite.role, joinedAt: this.now() };
    this.members.set(invite.householdId, [...this.membersOf(invite.householdId), member]);
    this.userHousehold.set(person.id, invite.householdId);
    this.invites.delete(invite.id);
    this.emit();
    return ok({ ...member });
  }

  admit(actor: Person, person: Person, role: string): Result<Member> {
    const context = this.actorContext(actor);
    if (!context.ok) return context;
    if (!canInvite(context.value.member.role)) return err("keine-berechtigung");
    if (!isAssignableRole(role)) return err("rolle-ungueltig");
    const next = normalizePerson(person);
    if (!next) return err("person-fehlt");
    if (this.userHousehold.has(next.id)) return err("bereits-im-haushalt");
    if (this.memberByEmail(next.email)) return err("person-schon-im-haushalt");
    const member: Member = { ...next, role, joinedAt: this.now() };
    this.members.set(context.value.householdId, [...this.membersOf(context.value.householdId), member]);
    this.userHousehold.set(next.id, context.value.householdId);
    this.emit();
    return ok({ ...member });
  }

  depart(actor: Person): Result<void> {
    const person = normalizePerson(actor);
    if (!person) return err("person-fehlt");
    const context = this.actorContext(person);
    if (!context.ok) return context;
    if (context.value.member.role === "inhaber") return this.deleteHousehold(person);
    this.members.set(
      context.value.householdId,
      this.membersOf(context.value.householdId).filter((member) => member.id !== person.id),
    );
    this.userHousehold.delete(person.id);
    this.emit();
    return ok(undefined);
  }

  replaceItems(actor: Person, items: InventoryItem[]): Result<void> {
    const context = this.actorContext(actor);
    if (!context.ok) return context;
    if (!canEditInventory(context.value.member.role)) return err("keine-berechtigung");
    const next = new Map<string, InventoryItem>();
    for (const item of items) {
      const name = item.name.trim();
      const quantity = item.quantity.trim();
      if (item.householdId !== context.value.householdId || !item.id.trim() || next.has(item.id)) {
        return err("keine-berechtigung");
      }
      if (!name || !quantity || name.length > ITEM_NAME_MAX || quantity.length > QUANTITY_MAX) return err("artikel-name-fehlt");
      if (item.expiresOn !== null && !isIsoDate(item.expiresOn)) return err("datum-ungueltig");
      if (!isInventoryStatus(item.status)) return err("status-ungueltig");
      next.set(item.id, { ...item, name, quantity });
    }
    for (const [id, item] of this.items) {
      if (item.householdId === context.value.householdId) this.items.delete(id);
    }
    for (const [id, item] of next) this.items.set(id, item);
    this.emit();
    return ok(undefined);
  }

  replace(data: HouseholdData): void {
    this.households.clear();
    this.members.clear();
    this.userHousehold.clear();
    this.invites.clear();
    this.items.clear();
    this.load(data);
    this.emit();
  }

  removeMember(actor: Person, userId: string): Result<void> {
    const context = this.actorContext(actor);
    if (!context.ok) return context;
    if (!canRemoveMembers(context.value.member.role)) return err("keine-berechtigung");
    const rows = this.membersOf(context.value.householdId);
    const target = rows.find((member) => member.id === userId);
    if (!target) return err("nicht-gefunden");
    if (target.role === "inhaber" || target.id === context.value.person.id) return err("inhaber-bleibt");
    this.members.set(
      context.value.householdId,
      rows.filter((member) => member.id !== userId),
    );
    this.userHousehold.delete(userId);
    this.emit();
    return ok(undefined);
  }

  setRole(actor: Person, userId: string, role: string): Result<Member> {
    const context = this.actorContext(actor);
    if (!context.ok) return context;
    if (!canSetRoles(context.value.member.role)) return err("keine-berechtigung");
    if (!isAssignableRole(role)) return err("rolle-ungueltig");
    const rows = this.membersOf(context.value.householdId);
    const target = rows.find((member) => member.id === userId);
    if (!target) return err("nicht-gefunden");
    if (target.role === "inhaber" || target.id === context.value.person.id) return err("inhaber-bleibt");
    const updated: Member = { ...target, role };
    this.members.set(
      context.value.householdId,
      rows.map((member) => (member.id === userId ? updated : member)),
    );
    this.emit();
    return ok({ ...updated });
  }

  deleteHousehold(actor: Person): Result<void> {
    const context = this.actorContext(actor);
    if (!context.ok) return context;
    if (!canDeleteHousehold(context.value.member.role)) return err("keine-berechtigung");
    const householdId = context.value.householdId;
    for (const member of this.membersOf(householdId)) this.userHousehold.delete(member.id);
    for (const [inviteId, invite] of this.invites) {
      if (invite.householdId === householdId) this.invites.delete(inviteId);
    }
    for (const [itemId, item] of this.items) {
      if (item.householdId === householdId) this.items.delete(itemId);
    }
    this.members.delete(householdId);
    this.households.delete(householdId);
    this.emit();
    return ok(undefined);
  }

  captureItem(actor: Person, input: CaptureInput): Result<InventoryItem> {
    const context = this.actorContext(actor);
    if (!context.ok) return context;
    if (!canCapture(context.value.member.role)) return err("keine-berechtigung");
    const name = input.name.trim();
    const quantity = input.quantity.trim();
    if (!name) return err("artikel-name-fehlt");
    if (!quantity) return err("artikel-menge-fehlt");
    if (name.length > ITEM_NAME_MAX || quantity.length > QUANTITY_MAX) return err("artikel-zu-lang");
    let expiresOn: string | null = null;
    if (input.expiresOn !== undefined && input.expiresOn !== null) {
      if (!isIsoDate(input.expiresOn)) return err("datum-ungueltig");
      expiresOn = input.expiresOn;
    }
    const timestamp = this.now();
    const item: InventoryItem = {
      id: this.freshId(),
      householdId: context.value.householdId,
      name,
      quantity,
      expiresOn,
      status: "aktiv",
      createdBy: context.value.person.id,
      updatedBy: context.value.person.id,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    this.items.set(item.id, item);
    this.emit();
    return ok({ ...item });
  }

  editItem(actor: Person, itemId: string, patch: ItemPatch): Result<InventoryItem> {
    const context = this.actorContext(actor);
    if (!context.ok) return context;
    if (!canEditInventory(context.value.member.role)) return err("keine-berechtigung");
    const current = this.items.get(itemId);
    if (!current || current.householdId !== context.value.householdId) return err("artikel-nicht-gefunden");

    let name = current.name;
    if (patch.name !== undefined) {
      name = patch.name.trim();
      if (!name) return err("artikel-name-fehlt");
      if (name.length > ITEM_NAME_MAX) return err("artikel-zu-lang");
    }
    let quantity = current.quantity;
    if (patch.quantity !== undefined) {
      quantity = patch.quantity.trim();
      if (!quantity) return err("artikel-menge-fehlt");
      if (quantity.length > QUANTITY_MAX) return err("artikel-zu-lang");
    }
    let expiresOn = current.expiresOn;
    if (patch.expiresOn !== undefined) {
      if (patch.expiresOn === null) expiresOn = null;
      else if (!isIsoDate(patch.expiresOn)) return err("datum-ungueltig");
      else expiresOn = patch.expiresOn;
    }
    let status = current.status;
    if (patch.status !== undefined) {
      if (!isInventoryStatus(patch.status)) return err("status-ungueltig");
      status = patch.status;
    }

    if (
      name === current.name &&
      quantity === current.quantity &&
      expiresOn === current.expiresOn &&
      status === current.status
    ) {
      return ok({ ...current });
    }

    const updated: InventoryItem = {
      ...current,
      name,
      quantity,
      expiresOn,
      status,
      updatedBy: context.value.person.id,
      updatedAt: this.now(),
    };
    this.items.set(itemId, updated);
    this.emit();
    return ok({ ...updated });
  }

  deleteItem(actor: Person, itemId: string): Result<void> {
    const context = this.actorContext(actor);
    if (!context.ok) return context;
    if (!canEditInventory(context.value.member.role)) return err("keine-berechtigung");
    const current = this.items.get(itemId);
    if (!current || current.householdId !== context.value.householdId) return err("artikel-nicht-gefunden");
    this.items.delete(itemId);
    this.emit();
    return ok(undefined);
  }

  listInventory(actor: Person): Result<InventoryItem[]> {
    const context = this.actorContext(actor);
    if (!context.ok) return context;
    if (!canViewInventory(context.value.member.role)) return err("keine-berechtigung");
    const rows = [...this.items.values()]
      .filter((item) => item.householdId === context.value.householdId)
      .map((item) => ({ ...item }))
      .sort((a, b) => a.name.localeCompare(b.name, "de") || a.id.localeCompare(b.id));
    return ok(rows);
  }

  reminderRecipients(householdId: string): Member[] {
    return sortMembers(this.membersOf(householdId).filter((member) => roleReceivesReminders(member.role))).map(
      (member) => ({ ...member }),
    );
  }

  membership(userId: string): Membership | null {
    const householdId = this.userHousehold.get(userId);
    if (!householdId) return null;
    const household = this.households.get(householdId);
    if (!household) return null;
    const members = sortMembers(this.membersOf(householdId)).map((member) => ({ ...member }));
    const self = members.find((member) => member.id === userId);
    if (!self) return null;
    return { household: { ...household }, self, members };
  }

  incomingInvites(email: string): IncomingInvite[] {
    const normalized = email.trim().toLowerCase();
    const rows: IncomingInvite[] = [];
    for (const invite of this.invites.values()) {
      if (invite.email !== normalized) continue;
      const household = this.households.get(invite.householdId);
      if (!household) continue;
      rows.push({
        id: invite.id,
        householdId: invite.householdId,
        householdName: household.name,
        email: invite.email,
        role: invite.role,
      });
    }
    rows.sort((a, b) => a.householdName.localeCompare(b.householdName, "de") || a.id.localeCompare(b.id));
    return rows;
  }

  outgoingInvites(actor: Person): Result<Invite[]> {
    const context = this.actorContext(actor);
    if (!context.ok) return context;
    if (!canInvite(context.value.member.role)) return err("keine-berechtigung");
    const rows = [...this.invites.values()]
      .filter((invite) => invite.householdId === context.value.householdId)
      .map((invite) => ({ ...invite }))
      .sort((a, b) => a.email.localeCompare(b.email, "de") || a.id.localeCompare(b.id));
    return ok(rows);
  }

  private actorContext(actor: Person): Result<ActorContext> {
    const person = normalizePerson(actor);
    if (!person) return err("person-fehlt");
    const householdId = this.userHousehold.get(person.id);
    if (!householdId) return err("kein-haushalt");
    const member = this.membersOf(householdId).find((item) => item.id === person.id);
    if (!member) return err("kein-haushalt");
    return ok({ person, householdId, member });
  }

  private membersOf(householdId: string): Member[] {
    return this.members.get(householdId) ?? [];
  }

  private memberByEmail(email: string): Member | null {
    for (const rows of this.members.values()) {
      const found = rows.find((member) => member.email === email);
      if (found) return found;
    }
    return null;
  }

  private inviteByEmail(email: string): Invite | null {
    for (const invite of this.invites.values()) {
      if (invite.email === email) return invite;
    }
    return null;
  }

  private freshId(): string {
    const id = this.newId();
    if (this.households.has(id) || this.invites.has(id) || this.items.has(id)) {
      throw new Error("Household data is inconsistent");
    }
    return id;
  }

  private emit(): void {
    for (const listener of this.listeners) listener();
  }

  private load(data: HouseholdData): void {
    const households = new Map<string, Household>();
    for (const household of data.households) {
      const name = household.name.trim();
      if (!household.id.trim() || !name || name.length > HOUSEHOLD_NAME_MAX || households.has(household.id)) {
        throw new Error("Household data is inconsistent");
      }
      households.set(household.id, { id: household.id, name, createdAt: household.createdAt });
    }

    const members = new Map<string, Member[]>();
    const userHousehold = new Map<string, string>();
    const emails = new Set<string>();
    const inhaberCount = new Map<string, number>();
    for (const record of data.members) {
      if (!households.has(record.householdId) || !isRole(record.role)) {
        throw new Error("Household data is inconsistent");
      }
      const person = normalizePerson(record);
      if (!person || userHousehold.has(person.id) || emails.has(person.email)) {
        throw new Error("Household data is inconsistent");
      }
      const member: Member = { ...person, role: record.role, joinedAt: record.joinedAt };
      const rows = members.get(record.householdId) ?? [];
      rows.push(member);
      members.set(record.householdId, rows);
      userHousehold.set(person.id, record.householdId);
      emails.add(person.email);
      if (member.role === "inhaber") inhaberCount.set(record.householdId, (inhaberCount.get(record.householdId) ?? 0) + 1);
    }
    for (const householdId of households.keys()) {
      if (inhaberCount.get(householdId) !== 1) throw new Error("Household data is inconsistent");
    }

    const invites = new Map<string, Invite>();
    const invitedEmails = new Set<string>();
    for (const invite of data.invites) {
      const email = invite.email.trim().toLowerCase();
      if (
        !households.has(invite.householdId) ||
        !invite.id.trim() ||
        invites.has(invite.id) ||
        !isAssignableRole(invite.role) ||
        !isEmail(email) ||
        emails.has(email) ||
        invitedEmails.has(email)
      ) {
        throw new Error("Household data is inconsistent");
      }
      invites.set(invite.id, { ...invite, email });
      invitedEmails.add(email);
    }

    const items = new Map<string, InventoryItem>();
    for (const item of data.items) {
      const name = item.name.trim();
      const quantity = item.quantity.trim();
      if (
        !households.has(item.householdId) ||
        !item.id.trim() ||
        items.has(item.id) ||
        invites.has(item.id) ||
        households.has(item.id) ||
        !name ||
        !quantity ||
        name.length > ITEM_NAME_MAX ||
        quantity.length > QUANTITY_MAX ||
        !isInventoryStatus(item.status) ||
        (item.expiresOn !== null && !isIsoDate(item.expiresOn))
      ) {
        throw new Error("Household data is inconsistent");
      }
      items.set(item.id, { ...item, name, quantity });
    }

    for (const [id, household] of households) this.households.set(id, household);
    for (const [id, rows] of members) this.members.set(id, rows);
    for (const [userId, householdId] of userHousehold) this.userHousehold.set(userId, householdId);
    for (const [id, invite] of invites) this.invites.set(id, invite);
    for (const [id, item] of items) this.items.set(id, item);
  }
}

export function createHouseholdDirectory(initial?: HouseholdData, options?: DirectoryOptions): HouseholdDirectory {
  return new HouseholdDirectory(initial, options);
}

function sortMembers(members: readonly Member[]): Member[] {
  return [...members].sort((a, b) => {
    const byRole = roleRank(a.role) - roleRank(b.role);
    if (byRole !== 0) return byRole;
    return a.displayName.localeCompare(b.displayName, "de") || a.id.localeCompare(b.id);
  });
}

function roleRank(role: Member["role"]): number {
  if (role === "inhaber") return 0;
  if (role === "mitglied") return 1;
  return 2;
}

function byId<T extends { id: string }>(rows: T[]): T[] {
  return rows.sort((a, b) => a.id.localeCompare(b.id));
}
