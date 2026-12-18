import assert from "node:assert/strict";
import test from "node:test";
import { roleDescription, sharedInventoryNote } from "../src/permissions";
import { readHouseholdScreen } from "../src/screen-model";
import { member, other, owner, reader, setupDirectory, setupHome, unwrap } from "./fixture";

test("a missing account stays signed out", () => {
  const directory = setupDirectory();
  assert.deepEqual(readHouseholdScreen(directory, null), { kind: "signed-out" });
  assert.equal(readHouseholdScreen(directory, { id: "x", email: "kaputt", displayName: "A" }).kind, "signed-out");
});

test("a pending invite is shown until it is accepted", () => {
  const directory = setupDirectory();
  unwrap(directory.createHousehold(owner, "Küche"));
  const invite = unwrap(directory.invite(owner, "Reader@Example.com", "leser"));
  const ownerModel = readHouseholdScreen(directory, owner);
  assert.equal(ownerModel.kind, "home");
  if (ownerModel.kind !== "home") return;
  assert.equal(ownerModel.outgoingInvites[0]?.email, "reader@example.com");
  assert.equal(ownerModel.canInvite, true);
  assert.equal(ownerModel.canDelete, true);

  const waiting = readHouseholdScreen(directory, { ...reader, email: "Reader@Example.com" });
  assert.equal(waiting.kind, "none");
  if (waiting.kind !== "none") return;
  assert.equal(waiting.invites[0]?.householdName, "Küche");
  assert.equal(waiting.invites[0]?.role, "leser");
  assert.equal(waiting.invites[0]?.id, invite.id);
});

test("Leser is read-only and Inhaber can manage the other rows", () => {
  const directory = setupHome();
  const readerModel = readHouseholdScreen(directory, reader);
  assert.equal(readerModel.kind, "home");
  if (readerModel.kind !== "home") return;
  assert.equal(readerModel.role, "leser");
  assert.equal(readerModel.description, roleDescription("leser"));
  assert.equal(readerModel.sharedInventoryNote, sharedInventoryNote);
  assert.equal(readerModel.canInvite, false);
  assert.equal(readerModel.canDelete, false);
  assert.equal(readerModel.members.some((row) => row.canRemove || row.canSetRole), false);

  const memberModel = readHouseholdScreen(directory, member);
  assert.equal(memberModel.kind, "home");
  if (memberModel.kind !== "home") return;
  assert.equal(memberModel.description, roleDescription("mitglied"));
  assert.equal(memberModel.canInvite, false);
  assert.equal(memberModel.members.some((row) => row.canRemove || row.canSetRole), false);

  const ownerModel = readHouseholdScreen(directory, owner);
  assert.equal(ownerModel.kind, "home");
  if (ownerModel.kind !== "home") return;
  assert.equal(ownerModel.description, roleDescription("inhaber"));
  const self = ownerModel.members.find((row) => row.isSelf);
  const editable = ownerModel.members.find((row) => row.role === "mitglied");
  assert.equal(self?.canRemove, false);
  assert.equal(self?.canSetRole, false);
  assert.equal(editable?.canRemove, true);
  assert.equal(editable?.canSetRole, true);
  assert.deepEqual(
    ownerModel.members.map((row) => row.role),
    ["inhaber", "mitglied", "leser"],
  );
});

test("an invite stays visible but blocked after the person starts a household", () => {
  const directory = setupDirectory();
  unwrap(directory.createHousehold(owner, "Küche"));
  unwrap(directory.invite(owner, other.email, "mitglied"));
  unwrap(directory.createHousehold(other, "WG"));
  const model = readHouseholdScreen(directory, other);
  assert.equal(model.kind, "home");
  if (model.kind !== "home") return;
  assert.equal(model.householdName, "WG");
  assert.equal(model.blockedInvites[0]?.householdName, "Küche");
  assert.equal(model.canDelete, true);
});
