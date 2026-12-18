import { InvalidHouseholdIdError } from "./errors.ts";

const HOUSEHOLD_ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;

export function assertHouseholdId(householdId: string): void {
  if (!HOUSEHOLD_ID.test(householdId)) {
    throw new InvalidHouseholdIdError();
  }
}
