import { sampleProducts } from './domain';
import { createHouseholdDirectory, type HouseholdDirectory } from './roles/data/directory';
import type { HouseholdData, Person } from './roles/data/types';

export const demoPeople = {
  du: { id: 'du', email: 'du@haushalt.retteria', displayName: 'Du' },
  mitglied: { id: 'mitglied-1', email: 'mitglied@haushalt.retteria', displayName: 'Mitglied' },
  leser: { id: 'leser-1', email: 'leser@haushalt.retteria', displayName: 'Leser' },
} as const satisfies Record<string, Person>;

export function demoHouseholdData(today: string): HouseholdData {
  const createdAt = `${today}T08:00:00.000Z`;
  const householdId = 'haus';
  return {
    households: [{ id: householdId, name: 'Zuhause', createdAt }],
    members: [
      { ...demoPeople.du, role: 'inhaber', joinedAt: createdAt, householdId },
      { ...demoPeople.mitglied, role: 'mitglied', joinedAt: createdAt, householdId },
      { ...demoPeople.leser, role: 'leser', joinedAt: createdAt, householdId },
    ],
    invites: [],
    items: sampleProducts(today).map((product) => ({
      id: product.id,
      householdId,
      name: product.name,
      quantity: product.quantity,
      expiresOn: product.expiresOn,
      status: 'aktiv' as const,
      createdBy: demoPeople.du.id,
      updatedBy: demoPeople.du.id,
      createdAt,
      updatedAt: createdAt,
    })),
  };
}

export function createDemoDirectory(today: string): HouseholdDirectory {
  return createHouseholdDirectory(demoHouseholdData(today), {
    now: () => new Date().toISOString(),
  });
}
