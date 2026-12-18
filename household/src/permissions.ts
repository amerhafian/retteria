import type { Member, Role } from "./data/types";

export function canViewInventory(role: Role): boolean {
  return role === "inhaber" || role === "mitglied" || role === "leser";
}

export function canCapture(role: Role): boolean {
  return role === "inhaber" || role === "mitglied";
}

export function canEditInventory(role: Role): boolean {
  return canCapture(role);
}

export function roleReceivesReminders(role: Role): boolean {
  return role === "inhaber" || role === "mitglied";
}

export function canInvite(role: Role): boolean {
  return role === "inhaber";
}

export function canRemoveMembers(role: Role): boolean {
  return role === "inhaber";
}

export function canSetRoles(role: Role): boolean {
  return role === "inhaber";
}

export function canDeleteHousehold(role: Role): boolean {
  return role === "inhaber";
}

export function roleLabel(role: Role): string {
  if (role === "inhaber") return "Inhaber";
  if (role === "mitglied") return "Mitglied";
  return "Leser";
}

export function roleDescription(role: Role): string {
  if (role === "inhaber") {
    return "Du lädst ein, entfernst Mitglieder und löschst den Haushalt. Du erfasst, korrigierst und markierst Einträge und bekommst Erinnerungen.";
  }
  if (role === "mitglied") {
    return "Du erfasst, korrigierst und markierst Einträge als verbraucht oder entsorgt. Du bekommst Erinnerungen.";
  }
  return "Du siehst den gemeinsamen Bestand nur. Du änderst nichts und bekommst keine Erinnerungen.";
}

export const sharedInventoryNote =
  "Der Bestand ist pro Haushalt geteilt. Jede Rolle sieht dieselben Einträge.";

export function reminderRecipients(members: readonly Member[]): Member[] {
  return members.filter((member) => roleReceivesReminders(member.role));
}
