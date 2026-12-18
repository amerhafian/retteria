import assert from "node:assert/strict";
import test from "node:test";
import { createHouseholdDirectory } from "../src/data/directory";
import { member, other, owner, reader, setupDirectory, setupHome, unwrap } from "./fixture";

test("the creator is Inhaber and cannot start a second household", () => {
  const directory = setupDirectory();
  const household = unwrap(directory.createHousehold(owner, "  Küche  "));
  assert.equal(household.name, "Küche");
  assert.equal(directory.membership(owner.id)?.self.role, "inhaber");
  assert.equal(directory.createHousehold(owner, "Zweit").ok, false);
  assert.equal(directory.createHousehold({ ...owner, displayName: " " }, "Neu").ok, false);
});

test("household name is required and limited", () => {
  const directory = setupDirectory();
  const blank = directory.createHousehold(owner, "   ");
  assert.equal(blank.ok, false);
  if (!blank.ok) assert.equal(blank.error, "name-fehlt");
  const long = directory.createHousehold(owner, "a".repeat(81));
  assert.equal(long.ok, false);
  if (!long.ok) assert.equal(long.error, "name-zu-lang");
});

test("Inhaber invites Mitglied and Leser, who then share one inventory", () => {
  const directory = setupHome();
  const milk = unwrap(directory.captureItem(owner, { name: "Milch", quantity: "1 l", expiresOn: "2026-12-20" }));
  unwrap(directory.editItem(member, milk.id, { quantity: "500 ml", status: "verbraucht" }));
  const seenBy = [owner, member, reader].map((person) => unwrap(directory.listInventory(person)).map((item) => item.id));
  assert.deepEqual(seenBy[1], seenBy[0]);
  assert.deepEqual(seenBy[2], seenBy[0]);
  assert.equal(unwrap(directory.listInventory(reader))[0]?.status, "verbraucht");
  assert.equal(unwrap(directory.listInventory(reader))[0]?.updatedBy, member.id);
});

test("Leser cannot capture or edit, and a failed change does not notify", () => {
  const directory = setupHome();
  let calls = 0;
  directory.subscribe(() => {
    calls += 1;
  });
  const captured = directory.captureItem(reader, { name: "Saft", quantity: "1" });
  assert.equal(captured.ok, false);
  if (!captured.ok) assert.equal(captured.error, "keine-berechtigung");
  const milk = unwrap(directory.captureItem(member, { name: "Milch", quantity: "1" }));
  const edited = directory.editItem(reader, milk.id, { status: "entsorgt" });
  assert.equal(edited.ok, false);
  if (!edited.ok) assert.equal(edited.error, "keine-berechtigung");
  assert.equal(unwrap(directory.listInventory(owner))[0]?.status, "aktiv");
  assert.equal(calls, 1);
});

test("Inhaber can mark an item entsorgt and correct the date", () => {
  const directory = setupHome();
  const item = unwrap(directory.captureItem(member, { name: "Joghurt", quantity: "2" }));
  const updated = unwrap(directory.editItem(owner, item.id, { status: "entsorgt", expiresOn: "2026-12-24" }));
  assert.equal(updated.status, "entsorgt");
  assert.equal(updated.expiresOn, "2026-12-24");
  const cleared = unwrap(directory.editItem(member, item.id, { expiresOn: null }));
  assert.equal(cleared.expiresOn, null);
  const invalid = directory.editItem(member, item.id, { expiresOn: "2026-02-31" });
  assert.equal(invalid.ok, false);
  if (!invalid.ok) assert.equal(invalid.error, "datum-ungueltig");
});

test("inventory stays inside the household", () => {
  const directory = setupHome();
  unwrap(directory.captureItem(member, { name: "Milch", quantity: "1" }));
  unwrap(directory.createHousehold(other, "WG"));
  unwrap(directory.captureItem(other, { name: "Reis", quantity: "1 kg" }));
  assert.deepEqual(
    unwrap(directory.listInventory(owner)).map((item) => item.name),
    ["Milch"],
  );
  assert.deepEqual(
    unwrap(directory.listInventory(other)).map((item) => item.name),
    ["Reis"],
  );
  const foreign = unwrap(directory.listInventory(other))[0];
  assert.ok(foreign);
  const leaked = directory.editItem(owner, foreign.id, { name: "Anders" });
  assert.equal(leaked.ok, false);
  if (!leaked.ok) assert.equal(leaked.error, "artikel-nicht-gefunden");
  assert.equal(unwrap(directory.listInventory(other))[0]?.name, "Reis");
});

test("removing a member keeps the shared item and drops their access", () => {
  const directory = setupHome();
  unwrap(directory.captureItem(member, { name: "Milch", quantity: "1" }));
  unwrap(directory.removeMember(owner, member.id));
  assert.equal(directory.membership(member.id), null);
  assert.equal(directory.listInventory(member).ok, false);
  assert.equal(unwrap(directory.listInventory(reader))[0]?.name, "Milch");
  const removedOwner = directory.removeMember(owner, owner.id);
  assert.equal(removedOwner.ok, false);
  if (!removedOwner.ok) assert.equal(removedOwner.error, "inhaber-bleibt");
});

test("only Inhaber invites, changes roles, and deletes", () => {
  const directory = setupHome();
  assert.equal(directory.invite(member, other.email, "leser").ok, false);
  assert.equal(directory.invite(reader, other.email, "leser").ok, false);
  assert.equal(directory.setRole(member, reader.id, "mitglied").ok, false);
  assert.equal(directory.removeMember(reader, member.id).ok, false);
  const householdId = directory.membership(owner.id)?.household.id;
  assert.ok(householdId);
  assert.equal(directory.deleteHousehold(member).ok, false);
  assert.equal(directory.deleteHousehold(reader).ok, false);
  assert.equal(directory.membership(owner.id)?.household.id, householdId);

  const promoted = unwrap(directory.setRole(owner, reader.id, "mitglied"));
  assert.equal(promoted.role, "mitglied");
  assert.deepEqual(
    directory.reminderRecipients(householdId).map((person) => person.id),
    [owner.id, member.id, reader.id],
  );
  unwrap(directory.setRole(owner, reader.id, "leser"));
  assert.deepEqual(
    directory.reminderRecipients(householdId).map((person) => person.id),
    [owner.id, member.id],
  );

  unwrap(directory.captureItem(owner, { name: "Brot", quantity: "1" }));
  unwrap(directory.deleteHousehold(owner));
  assert.equal(directory.membership(owner.id), null);
  assert.equal(directory.membership(member.id), null);
  assert.equal(directory.membership(reader.id), null);
  assert.deepEqual(directory.reminderRecipients(householdId), []);
  assert.deepEqual(directory.snapshot().items, []);
  assert.deepEqual(directory.snapshot().invites, []);
});

test("invites use Mitglied or Leser and match email ignoring case", () => {
  const directory = setupDirectory();
  unwrap(directory.createHousehold(owner, "Küche"));
  const asOwner = directory.invite(owner, other.email, "inhaber");
  assert.equal(asOwner.ok, false);
  if (!asOwner.ok) assert.equal(asOwner.error, "rolle-ungueltig");
  const invalid = directory.invite(owner, "nicht-eine-mail", "leser");
  assert.equal(invalid.ok, false);
  if (!invalid.ok) assert.equal(invalid.error, "email-ungueltig");

  const invite = unwrap(directory.invite(owner, "Kim@Example.com", "mitglied"));
  assert.equal(invite.email, "kim@example.com");
  assert.equal(directory.invite(owner, "kim@example.com", "leser").ok, false);
  const wrongPerson = directory.acceptInvite(reader, invite.id);
  assert.equal(wrongPerson.ok, false);
  if (!wrongPerson.ok) assert.equal(wrongPerson.error, "einladung-ungueltig");
  unwrap(directory.acceptInvite({ ...member, email: "Kim@Example.com" }, invite.id));
  assert.equal(directory.membership(member.id)?.self.role, "mitglied");
  const again = directory.invite(owner, "kim@example.com", "leser");
  assert.equal(again.ok, false);
  if (!again.ok) assert.equal(again.error, "bereits-mitglied");
});

test("a pending invite can be revoked and cannot be accepted after joining elsewhere", () => {
  const directory = setupDirectory();
  unwrap(directory.createHousehold(owner, "Küche"));
  const invite = unwrap(directory.invite(owner, reader.email, "leser"));
  assert.equal(directory.revokeInvite(owner, invite.id).ok, true);
  assert.equal(directory.acceptInvite(reader, invite.id).ok, false);

  const again = unwrap(directory.invite(owner, reader.email, "leser"));
  unwrap(directory.createHousehold(reader, "Eigene"));
  const accepted = directory.acceptInvite(reader, again.id);
  assert.equal(accepted.ok, false);
  if (!accepted.ok) assert.equal(accepted.error, "bereits-im-haushalt");
  assert.equal(directory.incomingInvites(reader.email)[0]?.id, again.id);
  unwrap(directory.invite(owner, other.email, "mitglied"));
  const duplicate = directory.invite(reader, other.email, "leser");
  assert.equal(duplicate.ok, false);
  if (!duplicate.ok) assert.equal(duplicate.error, "bereits-eingeladen");
  assert.equal(unwrap(directory.invite(reader, "frei@example.com", "mitglied")).role, "mitglied");
});

test("snapshot reloads the same household and inventory", () => {
  const directory = setupHome();
  unwrap(directory.captureItem(member, { name: "Milch", quantity: "1 l", expiresOn: "2026-12-19" }));
  const snapshot = directory.snapshot();
  const restored = createHouseholdDirectory(snapshot);
  assert.deepEqual(restored.snapshot(), snapshot);
  const added = unwrap(restored.captureItem(owner, { name: "Brot", quantity: "1" }));
  assert.equal(unwrap(restored.listInventory(reader)).some((item) => item.id === added.id), true);
  assert.equal(restored.reminderRecipients(snapshot.households[0]?.id ?? "").some((person) => person.role === "leser"), false);
});

test("inconsistent snapshots are refused", () => {
  const directory = setupHome();
  const snapshot = directory.snapshot();
  const readerRecord = snapshot.members.find((row) => row.role === "leser");
  assert.ok(readerRecord);
  readerRecord.role = "inhaber";
  assert.throws(() => createHouseholdDirectory(snapshot), /inconsistent/);
});

test("capture rejects an empty quantity and an impossible date", () => {
  const directory = setupHome();
  const empty = directory.captureItem(member, { name: "Milch", quantity: " " });
  assert.equal(empty.ok, false);
  if (!empty.ok) assert.equal(empty.error, "artikel-menge-fehlt");
  const dated = directory.captureItem(member, { name: "Milch", quantity: "1", expiresOn: "2026-13-40" });
  assert.equal(dated.ok, false);
  if (!dated.ok) assert.equal(dated.error, "datum-ungueltig");
});

test("callers cannot mutate the stored inventory through a returned row", () => {
  const directory = setupHome();
  const item = unwrap(directory.captureItem(owner, { name: "Milch", quantity: "1" }));
  item.name = "Geändert";
  assert.equal(unwrap(directory.listInventory(reader))[0]?.name, "Milch");
});
