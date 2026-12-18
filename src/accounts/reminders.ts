import { berlinToday, reminderProducts, type Product, type Role } from '../domain';
import { entitlementsFor } from '../subscription/entitlements';
import type { HouseholdSubscription } from '../subscription/types';

/** Inhaber and Mitglied, and only while the household is in trial or paid. */
export function reminderList(
  products: Product[],
  role: Role | null,
  subscription: HouseholdSubscription | null,
  now: Date,
): Product[] {
  if (role !== 'inhaber' && role !== 'mitglied') return [];
  const phase = entitlementsFor(subscription, now).phase;
  if (phase !== 'trial' && phase !== 'subscribed') return [];
  return reminderProducts(products, berlinToday(now));
}
