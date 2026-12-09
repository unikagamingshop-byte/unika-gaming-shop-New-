export interface SheetSchemaInfo {
  sheetName: string;
  description: string;
  columns: string[];
}

export const GOOGLE_SHEETS_SCHEMA_LIST: SheetSchemaInfo[] = [
  {
    sheetName: 'games',
    description: 'Game catalog, images, categories, and JSON package lists',
    columns: [
      'id', 'name', 'title', 'slug', 'category', 'image', 'bannerUrl', 'iconUrl',
      'currencyName', 'idTypeLabel', 'idPlaceholder', 'hasServerZone', 'zoneLabel',
      'zonePlaceholder', 'serverList', 'badge', 'packages', 'isSlider', 'isFeatured',
      'isTopSelling', 'active', 'deliverySpeed', 'rating', 'salesCount', 'createdAt',
      'description'
    ]
  },
  {
    sheetName: 'orders',
    description: 'Customer orders, payment verification, wallet deductions & refunds',
    columns: [
      'id', 'orderNumber', 'gameId', 'gameName', 'packageId', 'packageName', 'price',
      'originalPrice', 'discountAmount', 'promoCode', 'paymentMethod', 'transactionId',
      'trxId', 'userId', 'zoneId', 'customerName', 'userName', 'customerEmail',
      'customerWhatsapp', 'customerPhone', 'date', 'status', 'robloxEmail', 'robloxPass',
      'secretCode', 'adminNote', 'birthdayName', 'birthdayNickname', 'birthdayNote',
      'birthdayPhoto', 'walletDeducted', 'walletRefunded', 'walletOwnerId',
      'accountId', 'accountEmail', 'isGuestOrder'
    ]
  },
  {
    sheetName: 'users',
    description: 'Registered customer accounts and wallet balances',
    columns: [
      'id', 'name', 'email', 'phone', 'whatsapp', 'password', 'joinDate', 'createdAt',
      'avatar', 'photo', 'totalSpent', 'orderCount', 'walletBalance'
    ]
  },
  {
    sheetName: 'admins',
    description: 'Admin and staff accounts with role assignments',
    columns: [
      'id', 'username', 'name', 'adminId', 'password', 'role', 'whatsapp', 'isPrimary', 'createdAt'
    ]
  },
  {
    sheetName: 'topups',
    description: 'Wallet add-balance / top-up requests',
    columns: [
      'id', 'userId', 'userEmail', 'amount', 'platform', 'transactionId', 'status',
      'date', 'draftByRole', 'draftByAdmin', 'note'
    ]
  },
  {
    sheetName: 'adjustments',
    description: 'Wallet balance additions, deductions, and order refund audit logs',
    columns: [
      'id', 'adminName', 'adminEmail', 'userEmail', 'amount', 'type', 'reason', 'date'
    ]
  },
  {
    sheetName: 'promocodes',
    description: 'Promo codes, discount settings, and usage tracking',
    columns: [
      'id', 'code', 'type', 'discountType', 'discountValue', 'minOrderAmount',
      'maxDiscountAmount', 'startDate', 'endDate', 'usageCount', 'maxUses',
      'usedByUsers', 'active', 'createdAt'
    ]
  },
  {
    sheetName: 'chats',
    description: 'Customer live support chat messages',
    columns: [
      'id', 'userId', 'userName', 'role', 'text', 'timestamp', 'conversationId',
      'senderId', 'senderName', 'senderRole', 'isRead', 'adminName'
    ]
  },
  {
    sheetName: 'admin_chats',
    description: 'Internal staff & admin chat messages',
    columns: [
      'id', 'senderId', 'senderName', 'senderRole', 'recipientId', 'text', 'image',
      'timestamp', 'reactions'
    ]
  },
  {
    sheetName: 'admin_presences',
    description: 'Online activity timestamps for admin staff',
    columns: [
      'adminId', 'username', 'role', 'lastActive'
    ]
  },
  {
    sheetName: 'settings',
    description: 'Store slider/featured lists, payment numbers, privacy policy & backup settings',
    columns: [
      'key', 'value'
    ]
  }
];
