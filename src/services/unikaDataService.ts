import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  setDoc, 
  deleteDoc, 
  onSnapshot,
  runTransaction
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import liveData from '../../live_data.json';
import { 
  Game, 
  Order, 
  User, 
  Admin, 
  WalletTopup, 
  BalanceAdjustment, 
  ChatMessage, 
  AdminChatMessage,
  AdminPresence,
  Settings,
  PromoCode
} from '../types';

/**
 * Deeply strips undefined values from an object or array so Firestore accepts it without errors.
 */
function cleanForFirestore<T>(data: T): T {
  if (data === null || data === undefined) {
    return null as unknown as T;
  }
  if (Array.isArray(data)) {
    return data.map(item => cleanForFirestore(item)).filter(item => item !== undefined) as unknown as T;
  }
  if (typeof data === 'object') {
    const cleaned: Record<string, any> = {};
    for (const [key, val] of Object.entries(data as Record<string, any>)) {
      if (val !== undefined) {
        cleaned[key] = cleanForFirestore(val);
      }
    }
    return cleaned as T;
  }
  return data;
}

export class UnikaDataService {
  private static instance: UnikaDataService;
  public isFirebaseConnected = false;

  // In-memory data store
  private games: Game[] = [];
  private orders: Order[] = [];
  private users: User[] = [];
  private admins: Admin[] = [];
  private topups: WalletTopup[] = [];
  private adjustments: BalanceAdjustment[] = [];
  private chats: ChatMessage[] = [];
  private adminChats: AdminChatMessage[] = [];
  private adminPresences: Record<string, string> = {};
  private promoCodes: PromoCode[] = [];
  private settings: Settings = {
    sliderGameIds: [],
    featuredGameIds: []
  };
  private currentUser: User | null = null;

  private constructor() {
    this.restoreCurrentUser();
    this.initFirebase();
  }

  public static getInstance(): UnikaDataService {
    if (!UnikaDataService.instance) {
      UnikaDataService.instance = new UnikaDataService();
    }
    return UnikaDataService.instance;
  }

  private restoreCurrentUser() {
    try {
      const stored = localStorage.getItem('unika_current_user');
      if (stored) {
        this.currentUser = JSON.parse(stored);
      }
    } catch (e) {
      console.warn('Could not restore current user', e);
    }
  }

  private async initFirebase() {
    try {
      this.isFirebaseConnected = true;
      this.setupFirestoreListeners();
      await this.seedInitialDataIfEmpty();
    } catch (err) {
      console.warn('Firebase initialization warning:', err);
    }
  }

  private async seedInitialDataIfEmpty() {
    try {
      const gamesSnap = await getDocs(collection(db, 'games'));
      if (gamesSnap.empty && liveData.games && liveData.games.length > 0) {
        console.log('[Firestore] Seeding baseline games into Firestore...');
        for (const g of liveData.games) {
          await setDoc(doc(db, 'games', String(g.id)), cleanForFirestore(g));
        }
      }

      const adminsSnap = await getDocs(collection(db, 'admins'));
      if (adminsSnap.empty && liveData.admins && liveData.admins.length > 0) {
        console.log('[Firestore] Seeding baseline admins into Firestore...');
        for (const a of liveData.admins) {
          await setDoc(doc(db, 'admins', String(a.id)), cleanForFirestore(a));
        }
      }

      const usersSnap = await getDocs(collection(db, 'users'));
      if (usersSnap.empty && liveData.users && liveData.users.length > 0) {
        console.log('[Firestore] Seeding baseline users into Firestore...');
        for (const u of liveData.users) {
          await setDoc(doc(db, 'users', String(u.id)), cleanForFirestore(u));
        }
      }

      const ordersSnap = await getDocs(collection(db, 'orders'));
      if (ordersSnap.empty && liveData.orders && liveData.orders.length > 0) {
        console.log('[Firestore] Seeding baseline orders into Firestore...');
        for (const o of liveData.orders) {
          await setDoc(doc(db, 'orders', String(o.id)), cleanForFirestore(o));
        }
      }

      if (liveData.settings) {
        const settingsSnap = await getDoc(doc(db, 'settings', 'general'));
        if (!settingsSnap.exists()) {
          console.log('[Firestore] Seeding baseline settings into Firestore...');
          await setDoc(doc(db, 'settings', 'general'), cleanForFirestore(liveData.settings));
        }
      }
    } catch (err) {
      console.warn('[Firestore] Error while auto-seeding baseline data:', err);
    }
  }

  private setupFirestoreListeners() {
    // 1. Games Listener
    onSnapshot(collection(db, 'games'), (snapshot) => {
      const remoteGames: Game[] = [];
      snapshot.forEach(docSnap => {
        remoteGames.push({ id: docSnap.id, ...docSnap.data() } as Game);
      });
      // Sort to ensure consistent order (e.g., featured first, or by ID)
      remoteGames.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
      this.games = remoteGames;
      this.triggerLocalUpdate();
    }, (err) => console.warn('Firestore games listener error:', err));

    // 2. Orders Listener
    onSnapshot(collection(db, 'orders'), (snapshot) => {
      const remoteOrders: Order[] = [];
      snapshot.forEach(docSnap => {
        remoteOrders.push({ id: docSnap.id, ...docSnap.data() } as Order);
      });
      remoteOrders.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
      this.orders = remoteOrders;
      this.triggerLocalUpdate();
    }, (err) => console.warn('Firestore orders listener error:', err));

    // 3. Users Listener
    onSnapshot(collection(db, 'users'), (snapshot) => {
      const remoteUsers: User[] = [];
      snapshot.forEach(docSnap => {
        remoteUsers.push({ id: docSnap.id, ...docSnap.data() } as User);
      });
      this.users = remoteUsers;
      
      // Update current user if they exist in the new data
      if (this.currentUser) {
        const updatedMe = this.users.find(u => u.id === this.currentUser?.id);
        if (updatedMe) {
          this.currentUser = updatedMe;
          localStorage.setItem('unika_current_user', JSON.stringify(updatedMe));
        }
      }
      this.triggerLocalUpdate();
    }, (err) => console.warn('Firestore users listener error:', err));

    // 4. Admins Listener
    onSnapshot(collection(db, 'admins'), (snapshot) => {
      const remoteAdmins: Admin[] = [];
      snapshot.forEach(docSnap => {
        remoteAdmins.push({ id: docSnap.id, ...docSnap.data() } as Admin);
      });
      this.admins = remoteAdmins;
      this.triggerLocalUpdate();
    }, (err) => console.warn('Firestore admins listener error:', err));

    // 5. Settings Listener
    onSnapshot(doc(db, 'settings', 'general'), (docSnap) => {
      if (docSnap.exists()) {
        this.settings = docSnap.data() as Settings;
        this.triggerLocalUpdate();
      }
    }, (err) => console.warn('Firestore settings listener error:', err));

    // 6. Chats Listener
    onSnapshot(collection(db, 'chats'), (snapshot) => {
      const remoteChats: ChatMessage[] = [];
      snapshot.forEach(docSnap => {
        remoteChats.push({ id: docSnap.id, ...docSnap.data() } as ChatMessage);
      });
      remoteChats.sort((a, b) => new Date(a.timestamp || 0).getTime() - new Date(b.timestamp || 0).getTime());
      this.chats = remoteChats;
      this.triggerLocalUpdate();
    }, (err) => console.warn('Firestore chats listener error:', err));

    // 7. Wallet Top-ups Listener
    onSnapshot(collection(db, 'topups'), (snapshot) => {
      const remoteTopups: WalletTopup[] = [];
      snapshot.forEach(docSnap => {
        remoteTopups.push({ id: docSnap.id, ...docSnap.data() } as WalletTopup);
      });
      remoteTopups.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
      this.topups = remoteTopups;
      this.triggerLocalUpdate();
    }, (err) => console.warn('Firestore topups listener error:', err));

    // 8. Balance Adjustments Listener
    onSnapshot(collection(db, 'adjustments'), (snapshot) => {
      const remoteAdjustments: BalanceAdjustment[] = [];
      snapshot.forEach(docSnap => {
        remoteAdjustments.push({ id: docSnap.id, ...docSnap.data() } as BalanceAdjustment);
      });
      remoteAdjustments.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
      this.adjustments = remoteAdjustments;
      this.triggerLocalUpdate();
    }, (err) => console.warn('Firestore adjustments listener error:', err));

    // 9. Promo Codes Listener
    onSnapshot(collection(db, 'promocodes'), (snapshot) => {
      const remotePromos: PromoCode[] = [];
      snapshot.forEach(docSnap => {
        remotePromos.push({ id: docSnap.id, ...docSnap.data() } as PromoCode);
      });
      remotePromos.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      this.promoCodes = remotePromos;
      this.triggerLocalUpdate();
    }, (err) => console.warn('Firestore promocodes listener error:', err));

    // 10. Admin Internal Chats Listener
    onSnapshot(collection(db, 'admin_chats'), (snapshot) => {
      const remoteAdminChats: AdminChatMessage[] = [];
      snapshot.forEach(docSnap => {
        remoteAdminChats.push({ id: docSnap.id, ...docSnap.data() } as AdminChatMessage);
      });
      remoteAdminChats.sort((a, b) => new Date(a.timestamp || 0).getTime() - new Date(b.timestamp || 0).getTime());
      this.adminChats = remoteAdminChats;
      this.triggerLocalUpdate();
    }, (err) => console.warn('Firestore admin_chats listener error:', err));

    // 11. Admin Online Presences Listener
    onSnapshot(collection(db, 'admin_presences'), (snapshot) => {
      const remotePresences: Record<string, string> = {};
      snapshot.forEach(docSnap => {
        const data = docSnap.data();
        if (data.adminId && data.lastActive) {
          remotePresences[data.adminId] = data.lastActive;
          if (data.username) {
            remotePresences[data.username.toLowerCase()] = data.lastActive;
          }
        }
      });
      this.adminPresences = remotePresences;
      this.triggerLocalUpdate();
    }, (err) => console.warn('Firestore admin_presences listener error:', err));
  }

  public triggerLocalUpdate() {
    window.dispatchEvent(new CustomEvent('unika_data_updated'));
  }

  public async fetchInitialData(): Promise<boolean> {
    return true; // No-op, data streams via onSnapshot
  }

  // ==========================================
  // GAMES CRUD
  // ==========================================
  public getGames(): Game[] {
    return this.games;
  }

  public async saveGame(game: Game): Promise<{ success: boolean }> {
    try {
      const cleanGame = cleanForFirestore(game);
      await setDoc(doc(db, 'games', String(game.id)), cleanGame);
      return { success: true };
    } catch (err) {
      console.error(err);
      return { success: false };
    }
  }

  public async deleteGame(id: string): Promise<{ success: boolean }> {
    try {
      await deleteDoc(doc(db, 'games', String(id)));
      return { success: true };
    } catch (err) {
      console.error(err);
      return { success: false };
    }
  }

  // ==========================================
  // ORDERS CRUD
  // ==========================================
  public getOrders(): Order[] {
    return this.orders;
  }

  public async saveOrder(order: Order): Promise<{ success: boolean }> {
    try {
      if (!order.id) {
        order.id = 'ORD' + Date.now();
      }
      const cleanOrder = cleanForFirestore(order);
      await setDoc(doc(db, 'orders', String(order.id)), cleanOrder);
      return { success: true };
    } catch (err) {
      console.error(err);
      return { success: false };
    }
  }

  // ==========================================
  // USERS CRUD
  // ==========================================
  public getUsers(): User[] {
    return this.users;
  }

  public getCurrentUser(): User | null {
    return this.currentUser;
  }

  public async loginUser(email: string, pass: string): Promise<User | null> {
    const user = this.users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === pass);
    if (user) {
      this.currentUser = user;
      localStorage.setItem('unika_current_user', JSON.stringify(user));
      return user;
    }
    return null;
  }

  public logoutUser() {
    this.currentUser = null;
    localStorage.removeItem('unika_current_user');
  }

  public async registerUser(name: string, email: string, phone: string, pass: string, photo?: string): Promise<User> {
    const existing = this.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      throw new Error('Email already registered.');
    }
    const newUser: User = {
      id: 'USR' + Date.now(),
      name,
      email,
      whatsapp: phone,
      password: pass,
      photo: photo || '',
      joinDate: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      walletBalance: 0,
      totalSpent: 0,
      orderCount: 0
    };
    
    await setDoc(doc(db, 'users', newUser.id), cleanForFirestore(newUser));
    this.currentUser = newUser;
    localStorage.setItem('unika_current_user', JSON.stringify(newUser));
    return newUser;
  }

  public async updateUser(user: User): Promise<{ success: boolean }> {
    try {
      await setDoc(doc(db, 'users', String(user.id)), cleanForFirestore(user), { merge: true });
      if (this.currentUser?.id === user.id) {
        this.currentUser = { ...this.currentUser, ...user };
        localStorage.setItem('unika_current_user', JSON.stringify(this.currentUser));
      }
      return { success: true };
    } catch (err) {
      console.error(err);
      return { success: false };
    }
  }

  public async deleteUser(id: string): Promise<{ success: boolean }> {
    try {
      await deleteDoc(doc(db, 'users', String(id)));
      return { success: true };
    } catch (err) {
      console.error(err);
      return { success: false };
    }
  }

  public async deductWalletBalance(userIdOrEmail: string, amount: number): Promise<{ success: boolean; newBalance?: number; user?: User; error?: string }> {
    try {
      const cleanKey = String(userIdOrEmail || '').trim();
      const user = this.users.find(
        u => u.id === cleanKey || u.email?.toLowerCase().trim() === cleanKey.toLowerCase()
      );
      if (!user) return { success: false, error: 'User not found' };

      const debitAmount = Number(amount) || 0;
      if (debitAmount < 0) return { success: false, error: 'Invalid deduction amount.' };

      const userRef = doc(db, 'users', String(user.id));
      const newBalance = await runTransaction(db, async (transaction) => {
        const userSnap = await transaction.get(userRef);
        const currentBalance = userSnap.exists()
          ? Number(userSnap.data().walletBalance || 0)
          : Number(user.walletBalance || 0);

        if (currentBalance < debitAmount) {
          throw new Error(`Insufficient wallet balance. Available: ৳${currentBalance}`);
        }

        const updatedBalance = Math.max(0, Math.round((currentBalance - debitAmount) * 100) / 100);
        if (userSnap.exists()) {
          transaction.update(userRef, { walletBalance: updatedBalance });
        } else {
          transaction.set(userRef, cleanForFirestore({ ...user, walletBalance: updatedBalance }), { merge: true });
        }
        return updatedBalance;
      });

      const updatedUser: User = { ...user, walletBalance: newBalance };
      this.users = this.users.map(u => (u.id === user.id ? updatedUser : u));
      if (this.currentUser?.id === user.id || this.currentUser?.email?.toLowerCase() === user.email?.toLowerCase()) {
        this.currentUser = { ...this.currentUser, walletBalance: newBalance };
        localStorage.setItem('unika_current_user', JSON.stringify(this.currentUser));
      }
      this.triggerLocalUpdate();
      return { success: true, newBalance, user: updatedUser };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Database error' };
    }
  }

  public async refundWalletBalance(userIdOrEmail: string, amount: number): Promise<{ success: boolean; newBalance?: number; user?: User; error?: string }> {
    try {
      const cleanKey = String(userIdOrEmail || '').trim();
      const user = this.users.find(
        u => u.id === cleanKey || u.email?.toLowerCase().trim() === cleanKey.toLowerCase()
      );
      if (!user) return { success: false, error: 'User account not found for wallet refund.' };

      const creditAmount = Number(amount) || 0;
      if (creditAmount <= 0) return { success: true, newBalance: Number(user.walletBalance || 0), user };

      const userRef = doc(db, 'users', String(user.id));
      const newBalance = await runTransaction(db, async (transaction) => {
        const userSnap = await transaction.get(userRef);
        const currentBalance = userSnap.exists()
          ? Number(userSnap.data().walletBalance || 0)
          : Number(user.walletBalance || 0);

        const updatedBalance = Math.round((currentBalance + creditAmount) * 100) / 100;
        if (userSnap.exists()) {
          transaction.update(userRef, { walletBalance: updatedBalance });
        } else {
          transaction.set(userRef, cleanForFirestore({ ...user, walletBalance: updatedBalance }), { merge: true });
        }
        return updatedBalance;
      });

      const updatedUser: User = { ...user, walletBalance: newBalance };
      this.users = this.users.map(u => (u.id === user.id ? updatedUser : u));
      if (this.currentUser?.id === user.id || this.currentUser?.email?.toLowerCase() === user.email?.toLowerCase()) {
        this.currentUser = { ...this.currentUser, walletBalance: newBalance };
        localStorage.setItem('unika_current_user', JSON.stringify(this.currentUser));
      }
      this.triggerLocalUpdate();
      return { success: true, newBalance, user: updatedUser };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Database error during refund' };
    }
  }

  // ==========================================
  // ADMINS CRUD
  // ==========================================
  public getAdmins(): Admin[] {
    return this.admins;
  }

  public async saveAdmin(admin: Admin): Promise<{ success: boolean }> {
    try {
      if (!admin.id) admin.id = 'ADM' + Date.now();
      const cleanAdmin = cleanForFirestore(admin);
      await setDoc(doc(db, 'admins', String(admin.id)), cleanAdmin);
      return { success: true };
    } catch (err) {
      console.error(err);
      return { success: false };
    }
  }

  public async deleteAdmin(id: string): Promise<{ success: boolean }> {
    try {
      await deleteDoc(doc(db, 'admins', String(id)));
      return { success: true };
    } catch (err) {
      console.error(err);
      return { success: false };
    }
  }

  // ==========================================
  // SETTINGS CRUD
  // ==========================================
  public getSettings(): Settings {
    return this.settings;
  }

  public async saveSettings(settings: Settings) {
    try {
      await setDoc(doc(db, 'settings', 'general'), cleanForFirestore(settings));
    } catch (err) {
      console.error(err);
    }
  }

  // ==========================================
  // CHATS CRUD
  // ==========================================
  public getChats(): ChatMessage[] {
    return this.chats;
  }

  public async saveChatMessage(msg: ChatMessage): Promise<{ success: boolean; error?: string }> {
    try {
      if (!msg.id) msg.id = 'MSG' + Date.now() + Math.floor(Math.random() * 1000);
      const cleanMsg = cleanForFirestore(msg);
      await setDoc(doc(db, 'chats', String(msg.id)), cleanMsg);
      return { success: true };
    } catch (e) {
      return { success: false, error: 'Database error' };
    }
  }

  // ==========================================
  // WALLET TOPUPS
  // ==========================================
  public getWalletTopups(): WalletTopup[] {
    return this.topups;
  }

  public async submitWalletTopup(topup: WalletTopup): Promise<{ success: boolean }> {
    try {
      if (!topup.id) topup.id = 'WT' + Date.now();
      await setDoc(doc(db, 'topups', String(topup.id)), cleanForFirestore(topup));
      return { success: true };
    } catch (err) {
      console.error(err);
      return { success: false };
    }
  }

  public async updateWalletTopup(topup: WalletTopup): Promise<{ success: boolean; error?: string }> {
    try {
      await setDoc(doc(db, 'topups', String(topup.id)), cleanForFirestore(topup), { merge: true });
      return { success: true };
    } catch (e) {
      return { success: false, error: 'Database error' };
    }
  }

  public async approveWalletTopup(idOrTrx: string): Promise<{ success: boolean; error?: string }> {
    try {
      const topup = this.topups.find(t => t.id === idOrTrx || t.transactionId === idOrTrx);
      if (!topup) return { success: false, error: 'Topup request not found.' };
      if (topup.status === 'Completed') return { success: false, error: 'Already completed.' };

      const user = this.users.find(u => u.email === topup.userEmail);
      if (!user) return { success: false, error: 'User not found for this topup.' };

      const currentBalance = Number(user.walletBalance || 0);
      const updatedUser = { ...user, walletBalance: currentBalance + Number(topup.amount) };
      
      await setDoc(doc(db, 'users', String(user.id)), cleanForFirestore(updatedUser), { merge: true });

      const targetTopup = { ...topup, status: 'Completed' as const };
      await setDoc(doc(db, 'topups', String(targetTopup.id)), cleanForFirestore(targetTopup), { merge: true });

      return { success: true };
    } catch (err) {
      console.error(err);
      return { success: false, error: 'Database error' };
    }
  }

  // ==========================================
  // BALANCE ADJUSTMENTS
  // ==========================================
  public getAdjustments(): BalanceAdjustment[] {
    return this.adjustments;
  }

  public async saveAdjustment(adj: BalanceAdjustment): Promise<{ success: boolean }> {
    try {
      if (!adj.id) adj.id = 'ADJ' + Date.now();
      await setDoc(doc(db, 'adjustments', String(adj.id)), cleanForFirestore(adj));
      return { success: true };
    } catch (err) {
      console.error(err);
      return { success: false };
    }
  }

  // ==========================================
  // PROMO CODES CRUD
  // ==========================================
  public getPromoCodes(): PromoCode[] {
    return this.promoCodes;
  }

  public async savePromoCode(promo: PromoCode): Promise<{ success: boolean; error?: string }> {
    try {
      if (!promo.id) {
        promo.id = 'PROMO-' + Date.now();
      }
      promo.code = promo.code.trim().toUpperCase();
      
      const existing = this.promoCodes.find(p => p.code === promo.code && p.id !== promo.id);
      if (existing) {
        return { success: false, error: 'A promo code with this exact code already exists.' };
      }

      await setDoc(doc(db, 'promocodes', String(promo.id)), cleanForFirestore(promo));
      return { success: true };
    } catch (err) {
      console.error(err);
      return { success: false, error: 'Failed to save promo code' };
    }
  }

  public async deletePromoCode(id: string): Promise<{ success: boolean }> {
    try {
      await deleteDoc(doc(db, 'promocodes', String(id)));
      return { success: true };
    } catch (err) {
      console.error(err);
      return { success: false };
    }
  }

  public async recordPromoUsage(code: string, userEmailOrId: string): Promise<boolean> {
    try {
      const cleanCode = code.trim().toUpperCase();
      const target = this.promoCodes.find(p => p.code === cleanCode);
      if (!target) return false;

      const updatedCount = (target.usageCount || 0) + 1;
      const usedBy = Array.isArray(target.usedByUsers) ? [...target.usedByUsers] : [];
      if (userEmailOrId && !usedBy.includes(userEmailOrId)) {
        usedBy.push(userEmailOrId);
      }

      const updated: PromoCode = {
        ...target,
        usageCount: updatedCount,
        usedByUsers: usedBy
      };

      await setDoc(doc(db, 'promocodes', String(target.id)), cleanForFirestore(updated), { merge: true });
      return true;
    } catch (err) {
      console.error('Error recording promo usage:', err);
      return false;
    }
  }

  // ==========================================
  // ADMIN INTERNAL CHAT & ONLINE PRESENCE
  // ==========================================
  public getAdminChats(): AdminChatMessage[] {
    return this.adminChats;
  }

  public async sendAdminChatMessage(msg: Omit<AdminChatMessage, 'id' | 'timestamp'> & { id?: string; timestamp?: string }): Promise<{ success: boolean }> {
    try {
      const id = msg.id || 'AC-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6);
      const timestamp = msg.timestamp || new Date().toISOString();
      const newMsg: AdminChatMessage = {
        ...msg,
        id,
        timestamp,
        recipientId: msg.recipientId || 'all'
      };

      await setDoc(doc(db, 'admin_chats', String(id)), cleanForFirestore(newMsg));
      return { success: true };
    } catch (err) {
      console.error('Error sending admin chat message:', err);
      return { success: false };
    }
  }

  public async reactToAdminChatMessage(messageId: string, adminId: string, emoji: '✅' | '❌'): Promise<void> {
    try {
      const targetMsg = this.adminChats.find(m => m.id === messageId);
      if (!targetMsg) return;
      const currentReactions = targetMsg.reactions || {};
      
      // toggle logic: if it's already this emoji by this admin, remove it, else add/update it
      if (currentReactions[adminId] === emoji) {
        delete currentReactions[adminId];
      } else {
        currentReactions[adminId] = emoji;
      }

      await setDoc(doc(db, 'admin_chats', String(messageId)), { reactions: currentReactions }, { merge: true });
    } catch (err) {
      console.error('Error reacting to admin chat message:', err);
    }
  }

  public getAdminPresences(): Record<string, string> {
    return this.adminPresences;
  }

  public async updateAdminPresence(admin: { id?: string; username?: string; role?: string }): Promise<void> {
    try {
      const adminId = admin.id || admin.username || 'admin';
      const lastActive = new Date().toISOString();
      
      this.adminPresences[adminId] = lastActive;
      if (admin.username) {
        this.adminPresences[admin.username.toLowerCase()] = lastActive;
      }
      
      const payload = {
        adminId,
        username: admin.username || adminId,
        role: admin.role || 'Staff',
        lastActive
      };

      await setDoc(doc(db, 'admin_presences', String(adminId)), cleanForFirestore(payload), { merge: true });
    } catch (err) {
      console.warn('Error updating admin presence:', err);
    }
  }
}

export const unikaDataService = UnikaDataService.getInstance();
