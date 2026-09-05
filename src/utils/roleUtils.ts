import { AdminRole } from '../types';

export const ADMIN_ROLES = {
  SUPER_ADMIN: 'Super Admin',
  MANAGER: 'Manager',
  SUPPORT_HR: 'Support & HR',
  SALES_SUPPORT: 'Sales & Support'
} as const;

export function getRoleRank(role: string = ''): number {
  const norm = role.toLowerCase().trim();
  if (norm.includes('super')) return 1;
  if (norm.includes('manager')) return 2;
  if (norm.includes('support') && (norm.includes('hr') || norm.includes('human'))) return 3;
  if ((norm.includes('sales') || norm.includes('sells')) && norm.includes('support')) return 4;
  return 4; // default lowest rank
}

export function getRoleDisplayName(role: string = ''): string {
  const rank = getRoleRank(role);
  if (rank === 1) return 'Super Admin';
  if (rank === 2) return 'Manager';
  if (rank === 3) return 'Support & HR';
  if (rank === 4) return 'Sales & Support';
  return role || 'Staff';
}

export function getRoleBadgeClass(role: string = ''): string {
  const rank = getRoleRank(role);
  if (rank === 1) return 'bg-purple-600/20 text-purple-400 border-purple-500/30';
  if (rank === 2) return 'bg-indigo-600/20 text-indigo-400 border-indigo-500/30';
  if (rank === 3) return 'bg-sky-600/20 text-sky-400 border-sky-500/30';
  if (rank === 4) return 'bg-amber-600/20 text-amber-400 border-amber-500/30';
  return 'bg-slate-800 text-slate-300 border-slate-700';
}

export function getRoleDescription(role: string = ''): string {
  const rank = getRoleRank(role);
  if (rank === 1) return 'Full system control & unrestricted administrative access';
  if (rank === 2) return 'Control over Orders, Promo Codes, Chat, Wallet Topups, Products, and lower-rank staff accounts';
  if (rank === 3) return 'User chat support, user account checking & editing, and drafting wallet topup requests for approval';
  if (rank === 4) return 'Live chat customer support & order fulfillment views';
  return 'Staff account with basic permissions';
}

export function isTabAllowedForRole(tabId: string, role: string = ''): boolean {
  if (tabId === 'adminchat') return true; // Internal Admin Team Chat accessible to all staff/admin accounts
  const rank = getRoleRank(role);
  if (rank === 1) return true; // Super Admin has access to everything
  
  if (rank === 2) {
    // Manager: Orders, Promo code off and on, chat with users, wallet topups, products add, add staff
    return ['analytics', 'orders', 'products', 'promocodes', 'wallet', 'chat', 'admins', 'adminchat'].includes(tabId);
  }
  
  if (rank === 3) {
    // Support & HR: chat with user, check user and change them, wallet topup (draft/request)
    return ['chat', 'users', 'wallet', 'adminchat'].includes(tabId);
  }
  
  if (rank === 4) {
    // Sales & Support: live support chat, orders
    return ['chat', 'orders', 'adminchat'].includes(tabId);
  }

  return false;
}

export function canManageStaffRole(actorRole: string = '', targetRole: string = ''): boolean {
  const actorRank = getRoleRank(actorRole);
  const targetRank = getRoleRank(targetRole);
  
  if (actorRank === 1) return true; // Super Admin can manage anyone
  if (actorRank === 2) {
    // Manager can ONLY manage lower rank than him (ranks 3 and 4)
    return targetRank > 2;
  }
  return false; // Ranks 3 & 4 cannot manage staff
}

export function getCreatableRolesForActor(actorRole: string = ''): AdminRole[] {
  const actorRank = getRoleRank(actorRole);
  if (actorRank === 1) {
    return ['Super Admin', 'Manager', 'Support & HR', 'Sales & Support'];
  }
  if (actorRank === 2) {
    // Manager can only create staff lower rank than him
    return ['Support & HR', 'Sales & Support'];
  }
  return [];
}
