import { createContext, useContext, useMemo, useReducer, useState, type ReactNode } from 'react';
import { berlinToday, type ProductInput } from './domain';
import { initialState, reduce, type PlanChoice, type Role, type State } from './household';

type Store = State & {
  today: string;
  addProducts: (items: ProductInput[]) => void;
  setStatus: (id: string, status: 'verbraucht' | 'entsorgt') => void;
  setRole: (role: Role) => void;
  setPlan: (plan: PlanChoice) => void;
  invite: (name: string, role: 'mitglied' | 'leser') => void;
  setMemberRole: (id: string, role: 'mitglied' | 'leser') => void;
  removeMember: (id: string) => void;
  deleteHousehold: () => void;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [today] = useState(() => berlinToday());
  const [state, dispatch] = useReducer(reduce, today, initialState);
  const value = useMemo<Store>(
    () => ({
      ...state,
      today,
      addProducts: (items) => dispatch({ type: 'add', items }),
      setStatus: (id, status) => dispatch({ type: 'status', id, status }),
      setRole: (role) => dispatch({ type: 'role', role }),
      setPlan: (plan) => dispatch({ type: 'plan', plan }),
      invite: (name, role) => dispatch({ type: 'invite', name, role }),
      setMemberRole: (id, role) => dispatch({ type: 'member-role', id, role }),
      removeMember: (id) => dispatch({ type: 'remove', id }),
      deleteHousehold: () => dispatch({ type: 'delete-household' }),
    }),
    [state, today],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used within StoreProvider');
  return store;
}
