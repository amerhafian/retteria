import type { HouseholdSubscription, SubscriptionStore } from "./types.ts";

export function createMemorySubscriptionStore(): SubscriptionStore {
  const records = new Map<string, HouseholdSubscription>();
  return {
    async get(householdId) {
      const found = records.get(householdId);
      return found ? structuredClone(found) : null;
    },
    async save(record) {
      records.set(record.householdId, structuredClone(record));
    },
  };
}
