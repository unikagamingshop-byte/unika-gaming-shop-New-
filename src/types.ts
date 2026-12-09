export interface GamePackage {
  id: string;
  label?: string;
  name?: string;
  amount?: number | string;
  price: number;
  bonus?: string;
  type?: string;
  tag?: string;
  inStock?: boolean;
  originalPrice?: number;
}

export type GameCurrencyPackage = GamePackage;

export interface Game {
  id: string;
  name?: string;
  title?: string;
  slug?: string;
  category: string;
  image?: string;
  bannerUrl?: string;
  iconUrl?: string;
  currencyName?: string;
  idTypeLabel?: string;
  idPlaceholder?: string;
  hasServerZone?: boolean;
  zoneLabel?: string;
  zonePlaceholder?: string;
  serverList?: string[];
  badge?: string;
  packages: GamePackage[];
  isSlider?: boolean | string;
  isFeatured?: boolean | string;
  isTopSelling?: boolean | string;
  active?: boolean | string;
  deliverySpeed?: string;
  rating?: number;
  salesCount?: number;
  createdAt?: string;
  description?: string;
}

export type GameCategory = 'All' | 'Battle Royale' | 'FPS' | 'MOBA' | 'RPG' | 'Sandbox' | 'Gift Cards' | 'Top Up' | 'Subscription' | 'PC Game';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string | number;
  whatsapp?: string | number;
  password?: string;
  joinDate?: string;
  createdAt?: string;
  avatar?: string;
  photo?: string;
  totalSpent?: number | string;
  orderCount?: number | string;
  walletBalance?: number | string;
}

export type AdminRole = 'Super Admin' | 'Manager' | 'Support & HR' | 'Sales & Support' | 'SuperAdmin' | 'Staff' | string;

export interface Admin {
  id: string;
  username?: string;
  name?: string;
  adminId?: string;
  password?: string;
  role: AdminRole;
  whatsapp?: string;
  isPrimary?: boolean;
  createdAt?: string;
}

export type AdminUser = Admin;

export type OrderStatus = 'Verifying Payment' | 'Pending' | 'Processing' | 'Payment Done' | 'Completed' | 'Cancelled' | 'Failed' | 'Rejected';

export type PromoCodeType = 'permanent' | 'limited_time' | 'one_time';
export type DiscountType = 'percentage' | 'fixed';

export interface PromoCode {
  id: string;
  code: string;
  type: PromoCodeType;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number;
  startDate?: string;
  endDate?: string;
  usageCount: number;
  maxUses?: number;
  usedByUsers?: string[];
  active: boolean;
  createdAt: string;
}

export interface Order {
  id: string;
  orderNumber?: string;
  gameId: string;
  gameName: string;
  packageId?: string;
  packageName: string | number;
  price: number;
  originalPrice?: number;
  discountAmount?: number;
  promoCode?: string;
  paymentMethod: string;
  transactionId?: string | number;
  trxId?: string | number;
  userId: string | number;
  zoneId?: string;
  customerName?: string;
  userName?: string;
  customerEmail: string;
  customerWhatsapp?: string | number;
  customerPhone?: string | number;
  date: string;
  status: OrderStatus;
  robloxEmail?: string;
  robloxPass?: string;
  secretCode?: string;
  adminNote?: string;
  birthdayName?: string;
  birthdayNickname?: string;
  birthdayNote?: string;
  birthdayPhoto?: string;
  walletDeducted?: boolean;
  walletRefunded?: boolean;
  walletOwnerId?: string;
  accountId?: string;
  accountEmail?: string;
  isGuestOrder?: boolean;
}

export interface WalletTopup {
  id: string;
  userId?: string | number;
  userEmail: string;
  amount: number;
  platform: string;
  transactionId: string | number;
  status: 'Draft' | 'Pending' | 'Completed' | 'Failed';
  date: string;
  draftByRole?: string;
  draftByAdmin?: string;
  note?: string;
}

export interface BalanceAdjustment {
  id: string;
  adminName: string;
  adminEmail: string;
  userEmail: string;
  amount: number;
  type: 'add' | 'deduct' | 'subtract';
  reason: string;
  date: string;
}

export interface ChatMessage {
  id: string;
  userId?: string;
  userName?: string;
  role?: 'user' | 'admin' | string;
  text: string;
  timestamp: string;
  conversationId?: string;
  senderId?: string;
  senderName?: string;
  senderRole?: string;
  isRead?: boolean;
  adminName?: string;
}

export interface AdminChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  recipientId?: string; // 'all' or target admin ID
  text: string;
  image?: string; // screenshot base64 or URL
  timestamp: string;
  reactions?: Record<string, '✅' | '❌'>; // adminId -> emoji
}

export interface AdminPresence {
  adminId: string;
  username: string;
  role: string;
  lastActive: string; // ISO string
}

export interface ChatConversation {
  id: string;
  userId: string;
  userName: string;
  userEmail?: string;
  userWhatsapp?: string;
  lastMessage: string;
  lastMessageTimestamp: string;
  unreadCountByUser: number;
  unreadCountByAdmin: number;
  status: 'active' | 'closed';
}

export interface PaymentMethodItem {
  id: string;
  name: string;
  number: string;
  numbers?: string[];
  rotationIntervalHours?: number;
  type: string;
  instruction?: string;
  isActive: boolean;
}

export interface Settings {
  sliderGameIds: string[];
  featuredGameIds: string[];
  privacyPolicyText?: string;
  paymentMethods?: PaymentMethodItem[];
  googleSheetsWebhookUrl?: string;
  googleSheetsSpreadsheetId?: string;
  googleSheetsAutoSync?: boolean;
}

export interface OTPRecord {
  email: string;
  whatsapp: string;
  code: string;
  expiresAt: number;
}

export type ActivePage = 
  | 'home'
  | 'store'
  | 'game-detail'
  | 'privacy-policy'
  | 'my-orders'
  | 'support-chat'
  | 'login'
  | 'signup'
  | 'profile'
  | 'admin-login'
  | 'admin-dashboard';
