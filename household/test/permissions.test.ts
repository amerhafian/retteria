import assert from "node:assert/strict";
import test from "node:test";
import {
  canCapture,
  canDeleteHousehold,
  canEditInventory,
  canInvite,
  canRemoveMembers,
  canSetRoles,
  canViewInventory,
  reminderRecipients,
  roleDescription,
  roleReceivesReminders,
} from "../src/permissions";
import type { Member, Role } from "../src/data/types";

test("role capabilities follow Inhaber, Mitglied, and Leser", () => {
  const cases = [
    ["inhaber", true, true, true],
    ["mitglied", true, true, false],
    ["leser", false, false, false],
  ] as const;
  for (const [role, change, reminders, manage] of cases) {
    assert.equal(canViewInventory(role), true);
    assert.equal(canCapture(role), change);
    assert.equal(canEditInventory(role), change);
    assert.equal(roleReceivesReminders(role), reminders);
    assert.equal(canInvite(role), manage);
    assert.equal(canRemoveMembers(role), manage);
    assert.equal(canSetRoles(role), manage);
    assert.equal(canDeleteHousehold(role), manage);
  }
});

test("role copy names the reminder rule", () => {
  assert.match(roleDescription("inhaber"), /Erinnerungen/);
  assert.match(roleDescription("inhaber"), /löschst den Haushalt/);
  assert.match(roleDescription("mitglied"), /verbraucht oder entsorgt/);
  assert.match(roleDescription("mitglied"), /bekommst Erinnerungen/);
  assert.equal(roleDescription("mitglied").includes("löschst"), false);
  assert.match(roleDescription("leser"), /keine Erinnerungen/);
  assert.match(roleDescription("leser"), /änderst nichts/);
});

test("reminder recipients leave Leser out", () => {
  const members: Member[] = [
    person("inhaber"),
    person("mitglied"),
    person("leser"),
  ];
  assert.deepEqual(
    reminderRecipients(members).map((member) => member.role),
    ["inhaber", "mitglied"],
  );
});

function person(role: Role): Member {
  return {
    id: role,
    email: `${role}@example.com`,
    displayName: role,
    role,
    joinedAt: "2026-12-18T08:00:00.000Z",
  };
}
