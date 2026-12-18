import type { HouseholdDirectory, IncomingInvite } from "./data/directory";
import {
  normalizePerson,
  ok,
  type AssignableRole,
  type Household,
  type Invite,
  type Member,
  type Person,
  type Result,
  type Role,
} from "./data/types";
import {
  canDeleteHousehold,
  canInvite,
  canRemoveMembers,
  canSetRoles,
  roleDescription,
  roleLabel,
  sharedInventoryNote,
} from "./permissions";

export type IncomingInviteModel = {
  id: string;
  householdName: string;
  role: AssignableRole;
  roleLabel: string;
};

export type OutgoingInviteModel = {
  id: string;
  email: string;
  role: AssignableRole;
  roleLabel: string;
};

export type MemberRowModel = {
  userId: string;
  displayName: string;
  email: string;
  role: Role;
  roleLabel: string;
  isSelf: boolean;
  canRemove: boolean;
  canSetRole: boolean;
};

export type HouseholdScreenModel =
  | { kind: "signed-out" }
  | { kind: "none"; invites: IncomingInviteModel[] }
  | {
      kind: "home";
      householdName: string;
      role: Role;
      roleLabel: string;
      description: string;
      sharedInventoryNote: string;
      canInvite: boolean;
      canDelete: boolean;
      members: MemberRowModel[];
      outgoingInvites: OutgoingInviteModel[];
      blockedInvites: IncomingInviteModel[];
    };

export type HouseholdScreenProps = {
  model: HouseholdScreenModel;
  notice: string | null;
  onCreate: (name: string) => Result<Household>;
  onInvite: (email: string, role: string) => Result<Invite>;
  onRevokeInvite: (inviteId: string) => Result<void>;
  onAcceptInvite: (inviteId: string) => Result<Member>;
  onRemoveMember: (userId: string) => Result<void>;
  onSetRole: (userId: string, role: string) => Result<Member>;
  onDeleteHousehold: () => Result<void>;
};

export function readHouseholdScreen(directory: HouseholdDirectory, actor: Person | null): HouseholdScreenModel {
  if (!actor) return { kind: "signed-out" };
  const person = normalizePerson(actor);
  if (!person) return { kind: "signed-out" };

  const invites = directory.incomingInvites(person.email).map(toIncoming);
  const membership = directory.membership(person.id);
  if (!membership) return { kind: "none", invites };

  const outgoingResult = canInvite(membership.self.role) ? directory.outgoingInvites(person) : ok<Invite[]>([]);
  const outgoing = outgoingResult.ok ? outgoingResult.value.map(toOutgoing) : [];
  const manageMembers = canRemoveMembers(membership.self.role);

  return {
    kind: "home",
    householdName: membership.household.name,
    role: membership.self.role,
    roleLabel: roleLabel(membership.self.role),
    description: roleDescription(membership.self.role),
    sharedInventoryNote,
    canInvite: canInvite(membership.self.role),
    canDelete: canDeleteHousehold(membership.self.role),
    members: membership.members.map((member) => ({
      userId: member.id,
      displayName: member.displayName,
      email: member.email,
      role: member.role,
      roleLabel: roleLabel(member.role),
      isSelf: member.id === person.id,
      canRemove: manageMembers && member.role !== "inhaber" && member.id !== person.id,
      canSetRole: canSetRoles(membership.self.role) && member.role !== "inhaber" && member.id !== person.id,
    })),
    outgoingInvites: outgoing,
    blockedInvites: invites,
  };
}

function toIncoming(invite: IncomingInvite): IncomingInviteModel {
  return {
    id: invite.id,
    householdName: invite.householdName,
    role: invite.role,
    roleLabel: roleLabel(invite.role),
  };
}

function toOutgoing(invite: Invite): OutgoingInviteModel {
  return {
    id: invite.id,
    email: invite.email,
    role: invite.role,
    roleLabel: roleLabel(invite.role),
  };
}
