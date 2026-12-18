import assert from "node:assert/strict";
import { createHouseholdDirectory, type HouseholdDirectory } from "../src/data/directory";
import type { Person, Result } from "../src/data/types";

export const owner: Person = { id: "owner", email: "owner@example.com", displayName: "Oma" };
export const member: Person = { id: "member", email: "member@example.com", displayName: "Kim" };
export const reader: Person = { id: "reader", email: "reader@example.com", displayName: "Lea" };
export const other: Person = { id: "other", email: "other@example.com", displayName: "Noor" };

export function setupDirectory(): HouseholdDirectory {
  let n = 0;
  let t = 0;
  return createHouseholdDirectory(undefined, {
    now: () => {
      t += 1;
      return `2026-12-18T08:00:00.${String(t).padStart(3, "0")}Z`;
    },
    newId: () => {
      n += 1;
      return `id-${n}`;
    },
  });
}

export function setupHome(): HouseholdDirectory {
  const directory = setupDirectory();
  unwrap(directory.createHousehold(owner, "Küche"));
  const memberInvite = unwrap(directory.invite(owner, member.email, "mitglied"));
  const readerInvite = unwrap(directory.invite(owner, reader.email, "leser"));
  unwrap(directory.acceptInvite(member, memberInvite.id));
  unwrap(directory.acceptInvite(reader, readerInvite.id));
  return directory;
}

export function unwrap<T>(result: Result<T>): T {
  if (!result.ok) assert.fail(result.error);
  return result.value;
}
