import { Order, User } from '../types';

/**
 * Strictly determines whether an order belongs to a single specific user account.
 * Prevents cross-user leaks caused by shared phone numbers, partial phone substring
 * matches, delivery emails entered for someone else, or game Player UIDs.
 */
export function isOrderOwnedByUser(order: Order, user: User | null | undefined): boolean {
  if (!user || !order) return false;

  // Orders placed as a guest never belong to any registered user's personal order list.
  if (order.isGuestOrder === true) {
    return false;
  }

  // Primary strict ownership: order placed while logged in records accountId.
  if (order.accountId) {
    return String(order.accountId) === String(user.id);
  }

  // Wallet orders always belong strictly to the wallet owner's account ID.
  if (order.walletOwnerId) {
    return String(order.walletOwnerId) === String(user.id);
  }

  // Explicit account email recorded at order creation.
  if (order.accountEmail) {
    const accEmail = order.accountEmail.toLowerCase().trim();
    const userEmail = (user.email || '').toLowerCase().trim();
    return Boolean(accEmail && userEmail && accEmail !== 'guest@example.com' && accEmail === userEmail);
  }

  // Legacy orders created before accountId existed: match ONLY exact customerEmail
  // (never phone/WhatsApp or game Player UID).
  const orderEmail = (order.customerEmail || '').toLowerCase().trim();
  const userEmail = (user.email || '').toLowerCase().trim();
  return Boolean(orderEmail && userEmail && orderEmail !== 'guest@example.com' && orderEmail === userEmail);
}
