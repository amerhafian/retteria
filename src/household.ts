import { canEdit, sampleProducts, type PlanChoice, type Product, type ProductInput, type Role } from './domain';

export type { PlanChoice, ProductInput, Role } from './domain';

export type Member = {
  id: string;
  name: string;
  role: Role;
};

export type State = {
  products: Product[];
  members: Member[];
  sessionRole: Role;
  plan: PlanChoice;
  nextId: number;
};

export type Action =
  | { type: 'add'; items: ProductInput[] }
  | { type: 'status'; id: string; status: 'verbraucht' | 'entsorgt' }
  | { type: 'role'; role: Role }
  | { type: 'plan'; plan: PlanChoice }
  | { type: 'invite'; name: string; role: 'mitglied' | 'leser' }
  | { type: 'member-role'; id: string; role: 'mitglied' | 'leser' }
  | { type: 'remove'; id: string }
  | { type: 'delete-household' };

export function initialState(today: string): State {
  return {
    products: sampleProducts(today),
    members: [
      { id: 'du', name: 'Du', role: 'inhaber' },
      { id: 'mitglied-1', name: 'Mitglied', role: 'mitglied' },
      { id: 'leser-1', name: 'Leser', role: 'leser' },
    ],
    sessionRole: 'inhaber',
    plan: 'probe',
    nextId: 1,
  };
}

export function reduce(state: State, action: Action): State {
  switch (action.type) {
    case 'add': {
      if (!canEdit(state.sessionRole) || action.items.length === 0) return state;
      let nextId = state.nextId;
      const added: Product[] = [];
      for (const item of action.items) {
        const name = item.name.trim();
        const quantity = item.quantity.trim();
        if (!name || !quantity || !item.expiresOn) continue;
        added.push({ id: `neu-${nextId}`, name, quantity, expiresOn: item.expiresOn, status: 'offen' });
        nextId += 1;
      }
      if (added.length === 0) return state;
      return { ...state, products: [...state.products, ...added], nextId };
    }
    case 'status': {
      if (!canEdit(state.sessionRole)) return state;
      return {
        ...state,
        products: state.products.map((product) =>
          product.id === action.id ? { ...product, status: action.status } : product,
        ),
      };
    }
    case 'role':
      return {
        ...state,
        sessionRole: action.role,
        members: state.members.map((member) => (member.id === 'du' ? { ...member, role: action.role } : member)),
      };
    case 'plan':
      return { ...state, plan: action.plan };
    case 'invite': {
      if (state.sessionRole !== 'inhaber') return state;
      const name = action.name.trim();
      if (!name || name.length > 40) return state;
      if (action.role !== 'mitglied' && action.role !== 'leser') return state;
      return {
        ...state,
        nextId: state.nextId + 1,
        members: [...state.members, { id: `einladung-${state.nextId}`, name, role: action.role }],
      };
    }
    case 'member-role': {
      if (state.sessionRole !== 'inhaber' || action.id === 'du') return state;
      return {
        ...state,
        members: state.members.map((member) => (member.id === action.id ? { ...member, role: action.role } : member)),
      };
    }
    case 'remove': {
      if (state.sessionRole !== 'inhaber' || action.id === 'du') return state;
      return { ...state, members: state.members.filter((member) => member.id !== action.id) };
    }
    case 'delete-household': {
      if (state.sessionRole !== 'inhaber') return state;
      return {
        ...state,
        products: [],
        members: [{ id: 'du', name: 'Du', role: 'inhaber' }],
        sessionRole: 'inhaber',
        nextId: 1,
      };
    }
    default:
      return state;
  }
}
