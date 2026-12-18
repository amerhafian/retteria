import type { HouseholdDirectory } from '../roles/data/directory';
import { err, isAssignableRole, ok, type InventoryItem, type Person } from '../roles/data/types';

type Hooks = {
  consent: () => boolean;
  run: (action: string, payload: Record<string, unknown>) => void;
};

export function attachAccountBridge(directory: HouseholdDirectory, hooks: Hooks): void {
  const removeMember = directory.removeMember.bind(directory);
  const setRole = directory.setRole.bind(directory);
  const deleteHousehold = directory.deleteHousehold.bind(directory);
  const captureItem = directory.captureItem.bind(directory);
  const editItem = directory.editItem.bind(directory);
  const deleteItem = directory.deleteItem.bind(directory);

  directory.createHousehold = (actor, name) => {
    const trimmed = name.trim();
    if (!trimmed) return err('name-fehlt');
    hooks.run('createHousehold', { name: trimmed });
    return ok({ id: 'ausstehend', name: trimmed, createdAt: new Date().toISOString() });
  };

  directory.invite = (actor, _email, role) => {
    if (!isAssignableRole(role)) return err('rolle-ungueltig');
    hooks.run('createCode', { role });
    const householdId = directory.membership(actor.id)?.household.id ?? 'haushalt';
    return ok({
      id: `code-${role}`,
      householdId,
      email: 'einladung@members.invalid',
      role,
      invitedBy: actor.id,
      createdAt: new Date().toISOString(),
    });
  };

  directory.removeMember = (actor, userId) => {
    const result = removeMember(actor, userId);
    if (result.ok) hooks.run('removeMember', { userId });
    return result;
  };

  directory.setRole = (actor, userId, role) => {
    const result = setRole(actor, userId, role);
    if (result.ok) hooks.run('setRole', { userId, role });
    return result;
  };

  directory.deleteHousehold = (actor) => {
    const result = deleteHousehold(actor);
    if (result.ok) hooks.run('deleteHousehold', {});
    return result;
  };

  directory.captureItem = (actor, input) => {
    if (!hooks.consent()) return err('keine-berechtigung');
    const result = captureItem(actor, input);
    if (result.ok) hooks.run('saveItems', { items: itemsOf(directory, actor) });
    return result;
  };

  directory.editItem = (actor, itemId, patch) => {
    const result = editItem(actor, itemId, patch);
    if (result.ok) hooks.run('saveItems', { items: itemsOf(directory, actor) });
    return result;
  };

  directory.deleteItem = (actor, itemId) => {
    const result = deleteItem(actor, itemId);
    if (result.ok) hooks.run('saveItems', { items: itemsOf(directory, actor) });
    return result;
  };
}

function itemsOf(directory: HouseholdDirectory, actor: Person): InventoryItem[] {
  const householdId = directory.membership(actor.id)?.household.id;
  if (!householdId) return [];
  return directory.snapshot().items.filter((item) => item.householdId === householdId);
}
