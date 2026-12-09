import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import emailjs from '@emailjs/browser';
import { 
  User, 
  Admin, 
  Game, 
  Order, 
  OrderStatus, 
  WalletTopup,
  BalanceAdjustment,
  ChatMessage, 
  AdminChatMessage,
  AdminPresence,
  Settings,
  ActivePage,
  OTPRecord,
  PromoCode
} from '../types';
import { unikaDataService, BackupDiagnostics } from '../services/unikaDataService';
import { googleSheetsBackupService } from '../services/googleSheetsBackupService';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface AppContextType {
  activePage: ActivePage;
  selectedGame: Game | null;
  selectedGameId: string | null;
  currentUser: User | null;
  currentAdmin: Admin | null;
  games: Game[];
  orders: Order[];
  admins: Admin[];
  users: User[];
  walletTopups: WalletTopup[];
  adjustments: BalanceAdjustment[];
  chats: ChatMessage[];
  adminChats: AdminChatMessage[];
  adminPresences: Record<string, string>;
  settings: Settings;
  promoCodes: PromoCode[];
  backupDiagnostics: BackupDiagnostics;
  toasts: Toast[];
  navigateTo: (page: ActivePage, game?: Game | null, gameId?: string) => void;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  saveSettings: (newSettings: Settings) => Promise<void>;
  // Promo Code
  savePromoCode: (promo: PromoCode) => Promise<boolean>;
  deletePromoCode: (id: string) => Promise<boolean>;
  validatePromoCode: (code: string, orderAmount: number, userEmail?: string) => { valid: boolean; discountAmount: number; error?: string; promo?: PromoCode };
  // User Auth
  loginUser: (email: string, pass: string) => Promise<boolean>;
  signupUser: (userData: { name: string; email: string; whatsapp: string; pass: string; photo?: string }) => Promise<boolean>;
  logoutUser: () => void;
  updateUserProfile: (updated: Partial<User>) => Promise<boolean>;
  adminUpdateUser: (userId: string, updatedData: Partial<User>) => Promise<boolean>;
  adminDeleteUser: (userId: string) => Promise<boolean>;
  // Admin Auth
  loginAdmin: (adminId: string, pass: string) => boolean;
  logoutAdmin: () => void;
  addNewAdmin: (newAdmin: { username: string; password?: string; role: string }) => Promise<boolean>;
  deleteAdmin: (id: string) => Promise<boolean>;
  // OTP / Forgot password
  requestOTP: (email: string, whatsapp: string) => Promise<{ success: boolean; code?: string; message: string }>;
  verifyOTPAndResetPass: (email: string, whatsapp: string, code: string, newPass: string) => boolean;
  // Orders
  placeOrder: (orderData: Partial<Order>) => Promise<Order | null>;
  updateOrderStatus: (orderId: string, status: OrderStatus, adminNote?: string) => Promise<void>;
  // Wallet
  submitWalletTopup: (topup: Partial<WalletTopup>) => Promise<boolean>;
  approveWalletTopup: (idOrTrx: string) => Promise<boolean>;
  updateWalletTopupStatus: (idOrTrx: string, status: 'Pending' | 'Completed' | 'Failed') => Promise<boolean>;
  adjustUserBalance: (userEmail: string, amount: number, type: 'add' | 'deduct', reason: string) => Promise<boolean>;
  // Games
  addGame: (game: Partial<Game>) => Promise<void>;
  updateGame: (gameId: string, updatedData: Partial<Game>) => Promise<void>;
  deleteGame: (gameId: string) => Promise<void>;
  toggleSlider: (gameId: string) => Promise<void>;
  toggleFeatured: (gameId: string) => Promise<void>;
  // Chat
  sendChatMessage: (text: string, role?: 'user' | 'admin', targetUserId?: string, targetUserName?: string) => Promise<void>;
  sendAdminChatMessage: (msg: Omit<AdminChatMessage, 'id' | 'timestamp'> & { id?: string; timestamp?: string }) => Promise<boolean>;
  reactToAdminChatMessage: (messageId: string, adminId: string, emoji: '✅' | '❌') => Promise<void>;
  updateAdminPresence: (admin: { id?: string; username?: string; role?: string }) => Promise<void>;
  refreshData: () => Promise<void>;
  // Secondary Google Sheets Backup & Failover
  saveGoogleSheetsConfig: (webhookUrl: string, autoSync: boolean, spreadsheetId?: string) => Promise<void>;
  pingGoogleSheets: (overrideUrl?: string) => Promise<{ success: boolean; sheets?: string[]; error?: string }>;
  backupAllToSheets: (overrideUrl?: string) => Promise<{ success: boolean; syncedAt?: string; error?: string }>;
  restoreFromSheets: (pushToFirebaseIfOnline?: boolean, overrideUrl?: string) => Promise<{ success: boolean; error?: string }>;
  recheckFirebaseConnection: () => Promise<boolean>;
  setForcedSheetsFailover: (enabled: boolean) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activePage, setActivePage] = useState<ActivePage>('home');
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);

  const [currentUser, setCurrentUser] = useState<User | null>(() => unikaDataService.getCurrentUser());
  const [currentAdmin, setCurrentAdmin] = useState<Admin | null>(() => {
    try {
      const saved = localStorage.getItem("unika_admin_user");
      if (saved) return JSON.parse(saved);
      if (localStorage.getItem("unika_is_admin") === 'true') {
        const list = unikaDataService.getAdmins();
        return list[0] || { id: 'admin-1', username: 'Rahin', role: 'SuperAdmin' };
      }
      return null;
    } catch {
      return null;
    }
  });

  const [games, setGames] = useState<Game[]>(() => unikaDataService.getGames());
  const [orders, setOrders] = useState<Order[]>(() => unikaDataService.getOrders());
  const [admins, setAdmins] = useState<Admin[]>(() => unikaDataService.getAdmins());
  const [users, setUsers] = useState<User[]>(() => unikaDataService.getUsers());
  const [walletTopups, setWalletTopups] = useState<WalletTopup[]>(() => unikaDataService.getWalletTopups());
  const [adjustments, setAdjustments] = useState<BalanceAdjustment[]>(() => unikaDataService.getAdjustments());
  const [chats, setChats] = useState<ChatMessage[]>(() => unikaDataService.getChats());
  const [adminChats, setAdminChats] = useState<AdminChatMessage[]>(() => unikaDataService.getAdminChats());
  const [adminPresences, setAdminPresences] = useState<Record<string, string>>(() => unikaDataService.getAdminPresences());
  const [settings, setSettings] = useState<Settings>(() => unikaDataService.getSettings());
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>(() => unikaDataService.getPromoCodes());
  const [backupDiagnostics, setBackupDiagnostics] = useState<BackupDiagnostics>(() => unikaDataService.getBackupDiagnostics());

  const [otpRecords, setOtpRecords] = useState<OTPRecord[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Function to reload state from unikaDataService
  const syncLocalState = useCallback(() => {
    setGames(unikaDataService.getGames());
    setOrders(unikaDataService.getOrders());
    setUsers(unikaDataService.getUsers());
    setAdmins(unikaDataService.getAdmins());
    setWalletTopups(unikaDataService.getWalletTopups());
    setAdjustments(unikaDataService.getAdjustments());
    setChats(unikaDataService.getChats());
    setAdminChats(unikaDataService.getAdminChats());
    setAdminPresences(unikaDataService.getAdminPresences());
    setSettings(unikaDataService.getSettings());
    setPromoCodes(unikaDataService.getPromoCodes());
    setCurrentUser(unikaDataService.getCurrentUser());
    setBackupDiagnostics(unikaDataService.getBackupDiagnostics());
  }, []);

  // Heartbeat active admin presence
  useEffect(() => {
    if (currentAdmin) {
      unikaDataService.updateAdminPresence(currentAdmin);
      const timer = setInterval(() => {
        unikaDataService.updateAdminPresence(currentAdmin);
      }, 15000);
      return () => clearInterval(timer);
    }
  }, [currentAdmin]);

  // Listen to background sync events
  useEffect(() => {
    window.addEventListener('unika_data_updated', syncLocalState);
    return () => window.removeEventListener('unika_data_updated', syncLocalState);
  }, [syncLocalState]);

  // Handle URL Hash Navigation: sync activePage with window.location.hash
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace(/^#\/?/, '').trim();
      if (!hash || hash === '') {
        setActivePage('home');
      } else if (hash === 'store') {
        setActivePage('store');
      } else if (hash.startsWith('store/')) {
        const gameId = hash.replace('store/', '');
        setSelectedGameId(gameId);
        const allGames = unikaDataService.getGames();
        const found = allGames.find(g => g.id === gameId);
        if (found) setSelectedGame(found);
        setActivePage('game-detail');
      } else if (hash === 'orders' || hash === 'my-orders') {
        setActivePage('my-orders');
      } else if (hash === 'privacy' || hash === 'privacy-policy') {
        setActivePage('privacy-policy');
      } else if (hash === 'support' || hash === 'support-chat') {
        setActivePage('support-chat');
      } else if (hash === 'login') {
        setActivePage('login');
      } else if (hash === 'signup') {
        setActivePage('signup');
      } else if (hash === 'profile') {
        setActivePage('profile');
      } else if (hash === 'admin-login') {
        setActivePage('admin-login');
      } else if (hash === 'admin' || hash === 'admin/dashboard' || hash === 'admin-dashboard') {
        setActivePage('admin-dashboard');
      }
    };

    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const navigateTo = (page: ActivePage, game: Game | null = null, gameId?: string) => {
    setActivePage(page);
    if (game) {
      setSelectedGame(game);
      setSelectedGameId(game.id);
    } else if (gameId) {
      setSelectedGameId(gameId);
      const found = games.find(g => g.id === gameId);
      if (found) setSelectedGame(found);
    }

    // Sync Hash
    let targetHash = '#/';
    if (page === 'store') targetHash = '#/store';
    else if (page === 'game-detail') targetHash = `#/store/${game?.id || gameId || selectedGameId || ''}`;
    else if (page === 'my-orders') targetHash = '#/orders';
    else if (page === 'privacy-policy') targetHash = '#/privacy';
    else if (page === 'support-chat') targetHash = '#/support';
    else if (page === 'login') targetHash = '#/login';
    else if (page === 'signup') targetHash = '#/signup';
    else if (page === 'profile') targetHash = '#/profile';
    else if (page === 'admin-login') targetHash = '#/admin-login';
    else if (page === 'admin-dashboard') targetHash = '#/admin';

    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // User Auth
  const loginUser = async (email: string, pass: string): Promise<boolean> => {
    const user = await unikaDataService.loginUser(email, pass);
    if (user) {
      setCurrentUser(user);
      showToast(`Welcome back, ${user.name}!`, 'success');
      return true;
    }
    showToast('Invalid email or password. Please try again.', 'error');
    return false;
  };

  const signupUser = async (userData: {
    name: string;
    email: string;
    whatsapp: string;
    pass: string;
    photo?: string;
  }): Promise<boolean> => {
    const cleanEmail = userData.email.toLowerCase().trim();
    const existing = users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      showToast('An account with this email already exists!', 'error');
      return false;
    }

    const newUser = await unikaDataService.registerUser(
      userData.name,
      userData.email,
      userData.whatsapp,
      userData.pass
    );
    if (userData.photo) {
      newUser.avatar = userData.photo;
      await unikaDataService.updateUser(newUser);
    }
    setCurrentUser(newUser);
    setUsers(unikaDataService.getUsers());
    showToast(`Account created successfully! Welcome to Unika Gaming, ${newUser.name}!`, 'success');
    return true;
  };

  const logoutUser = () => {
    localStorage.removeItem("unika_is_logged_in");
    localStorage.removeItem("unika_current_user");
    setCurrentUser(null);
    showToast('You have been logged out.', 'info');
    navigateTo('home');
  };

  const updateUserProfile = async (updated: Partial<User>): Promise<boolean> => {
    if (!currentUser) return false;
    const merged: User = { ...currentUser, ...updated };
    await unikaDataService.updateUser(merged);
    setCurrentUser(merged);
    showToast('Profile updated successfully!', 'success');
    return true;
  };

  const adminUpdateUser = async (userId: string, updatedData: Partial<User>): Promise<boolean> => {
    const target = users.find(u => u.id === userId);
    if (!target) {
      showToast('User not found', 'error');
      return false;
    }
    const updatedUser: User = { ...target, ...updatedData };
    const res = await unikaDataService.updateUser(updatedUser);
    if (res.success) {
      setUsers(unikaDataService.getUsers());
      if (currentUser && currentUser.id === userId) {
        setCurrentUser(updatedUser);
      }
      showToast(`User ${updatedUser.name} updated successfully!`, 'success');
      return true;
    } else {
      showToast('Failed to update user', 'error');
      return false;
    }
  };

  const adminDeleteUser = async (userId: string): Promise<boolean> => {
    const target = users.find(u => u.id === userId);
    if (!target) return false;
    const res = await unikaDataService.deleteUser(userId);
    if (res.success) {
      setUsers(unikaDataService.getUsers());
      showToast(`User ${target.name} removed successfully.`, 'info');
      return true;
    }
    showToast('Failed to delete user', 'error');
    return false;
  };

  // Admin Auth
  const loginAdmin = (adminId: string, pass: string): boolean => {
    const cleanId = adminId.trim().toLowerCase();
    const allAdmins = unikaDataService.getAdmins();
    const foundAdmin = allAdmins.find(
      (a) => (a.username.toLowerCase() === cleanId || a.adminId?.toLowerCase() === cleanId) && a.password === pass
    );

    if (foundAdmin) {
      setCurrentAdmin(foundAdmin);
      localStorage.setItem("unika_is_admin", 'true');
      localStorage.setItem("unika_admin_user", JSON.stringify(foundAdmin));
      showToast(`Access granted. Welcome, Admin ${foundAdmin.username}!`, 'success');
      return true;
    }

    // Direct fallback for Rahin / rahin5566 (Super Admin)
    if (cleanId === 'rahin' && pass === 'rahin5566') {
      const defaultAdmin: Admin = { id: 'admin-1', username: 'Rahin', role: 'Super Admin' };
      setCurrentAdmin(defaultAdmin);
      localStorage.setItem("unika_is_admin", 'true');
      localStorage.setItem("unika_admin_user", JSON.stringify(defaultAdmin));
      showToast(`Welcome back, Super Admin Rahin!`, 'success');
      return true;
    }

    if (cleanId === 'admin' && pass === 'unika123') {
      const defaultAdmin: Admin = { id: 'admin-0', username: 'admin', role: 'Super Admin' };
      setCurrentAdmin(defaultAdmin);
      localStorage.setItem("unika_is_admin", 'true');
      localStorage.setItem("unika_admin_user", JSON.stringify(defaultAdmin));
      showToast(`Welcome back, Super Admin!`, 'success');
      return true;
    }

    if (cleanId === 'manager' && (pass === 'manager123' || pass === '123456')) {
      const defaultAdmin: Admin = { id: 'admin-mgr', username: 'Manager', role: 'Manager' };
      setCurrentAdmin(defaultAdmin);
      localStorage.setItem("unika_is_admin", 'true');
      localStorage.setItem("unika_admin_user", JSON.stringify(defaultAdmin));
      showToast(`Welcome back, Manager!`, 'success');
      return true;
    }

    if ((cleanId === 'supporthr' || cleanId === 'support') && (pass === 'support123' || pass === '123456')) {
      const defaultAdmin: Admin = { id: 'admin-hr', username: 'SupportHR', role: 'Support & HR' };
      setCurrentAdmin(defaultAdmin);
      localStorage.setItem("unika_is_admin", 'true');
      localStorage.setItem("unika_admin_user", JSON.stringify(defaultAdmin));
      showToast(`Welcome back, Support & HR Desk!`, 'success');
      return true;
    }

    if ((cleanId === 'salessupport' || cleanId === 'sales') && (pass === 'sales123' || pass === '123456')) {
      const defaultAdmin: Admin = { id: 'admin-sales', username: 'SalesSupport', role: 'Sales & Support' };
      setCurrentAdmin(defaultAdmin);
      localStorage.setItem("unika_is_admin", 'true');
      localStorage.setItem("unika_admin_user", JSON.stringify(defaultAdmin));
      showToast(`Welcome back, Sales & Support!`, 'success');
      return true;
    }

    showToast('Incorrect Admin ID or Password.', 'error');
    return false;
  };

  const logoutAdmin = () => {
    localStorage.removeItem("unika_is_admin");
    localStorage.removeItem("unika_admin_user");
    setCurrentAdmin(null);
    showToast('Admin session closed.', 'info');
    navigateTo('home');
  };

  const addNewAdmin = async (newAdminData: { username: string; password?: string; role: string }): Promise<boolean> => {
    const exists = admins.some(
      (a) => a.username.toLowerCase() === newAdminData.username.toLowerCase().trim()
    );
    if (exists) {
      showToast(`Admin username "${newAdminData.username}" already exists!`, 'error');
      return false;
    }

    const newAdmin: Admin = {
      ...newAdminData,
      id: `adm-${Date.now()}`,
      createdAt: new Date().toISOString()
    };

    await unikaDataService.saveAdmin(newAdmin);
    setAdmins(unikaDataService.getAdmins());
    showToast(`New admin ${newAdmin.username} added successfully!`, 'success');
    return true;
  };

  const deleteAdmin = async (id: string): Promise<boolean> => {
    await unikaDataService.deleteAdmin(id);
    setAdmins(unikaDataService.getAdmins());
    showToast('Staff account deleted.', 'info');
    return true;
  };

  // OTP & Password Reset
  const requestOTP = async (email: string, whatsapp: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = whatsapp.trim();

    const user = users.find(
      (u) => u.email.toLowerCase() === cleanEmail || (u.phone && u.phone.replace(/\D/g, '').includes(cleanPhone.replace(/\D/g, '')))
    );

    if (!user) {
      return { 
        success: false, 
        message: 'No registered account found with this email or WhatsApp number.' 
      };
    }

    const generatedOTP = Math.floor(100000 + Math.random() * 900000).toString();
    const record: OTPRecord = {
      email: cleanEmail,
      whatsapp: cleanPhone,
      code: generatedOTP,
      expiresAt: Date.now() + 10 * 60 * 1000,
    };

    setOtpRecords((prev) => [...prev.filter((r) => r.email !== cleanEmail), record]);
    
    let isEmailSent = false;
    let warningMsg = '';

    const templateParams = {
      to_email: cleanEmail,
      email: cleanEmail,
      recipient: cleanEmail,
      user_email: cleanEmail,
      to_name: user.name,
      user_name: user.name,
      name: user.name,
      otp: generatedOTP,
      otp_code: generatedOTP,
      code: generatedOTP,
      passcode: generatedOTP,
      subject: 'Your Password Reset OTP - Unika Gaming',
      message: `Hello ${user.name},\n\nYour OTP for password reset is: ${generatedOTP}\n\nDo not share this code with anyone.\n\n- Unika Gaming Support`,
      reply_to: 'unikagamingshop@gmail.com'
    };

    // 1. Try sending directly from the browser using EmailJS SDK
    try {
      const serviceId = 'service_13wxlgp';
      const publicKey = 'tMFbQVbtEPobT6u2J';
      // Prioritize user template ID: template_iv577k5
      const templateIds = ['template_iv577k5', 'template_unika_otp', 'unika_otp', 'template_otp', 'template_default'];
      let sent = false;

      for (const tId of templateIds) {
        try {
          const res = await emailjs.send(serviceId, tId, templateParams, publicKey);
          if (res.status === 200) {
            isEmailSent = true;
            sent = true;
            break;
          }
        } catch (tErr: any) {
          console.warn(`EmailJS template ${tId} attempt:`, tErr?.text || tErr?.message);
        }
      }

      if (!sent) {
        // 2. Fallback to server endpoint
        const response = await fetch('/api/send-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: cleanEmail,
            userName: user.name,
            otpCode: generatedOTP,
            subject: 'Your Password Reset OTP - Unika Gaming',
            text: `Hello ${user.name},\n\nYour OTP for password reset is: ${generatedOTP}\n\nDo not share this code with anyone.\n\n- Unika Gaming Support`
          })
        });

        const data = await response.json();
        if (data && data.success) {
          isEmailSent = data.emailSent ?? false;
          warningMsg = data.warning || '';
        }
      }
    } catch (e: any) {
      console.warn('Email sending notice:', e);
      warningMsg = e?.message || 'Email delivery failed';
    }

    showToast(`OTP Code sent to ${cleanEmail}! Please check your inbox.`, 'success');

    return {
      success: true,
      emailSent: isEmailSent,
      message: `OTP sent to ${cleanEmail}`,
    };
  };

  const verifyOTPAndResetPass = (
    email: string,
    whatsapp: string,
    code: string,
    newPass: string
  ): boolean => {
    const cleanEmail = email.trim().toLowerCase();
    const record = otpRecords.find(
      (r) => (r.email === cleanEmail || r.whatsapp.includes(whatsapp)) && r.code === code.trim()
    );

    if (!record) {
      showToast('Invalid or expired OTP code. Please check and retry.', 'error');
      return false;
    }

    const targetUser = users.find(u => u.email.toLowerCase() === cleanEmail);
    if (targetUser) {
      targetUser.password = newPass;
      unikaDataService.updateUser(targetUser);
      setUsers(unikaDataService.getUsers());
    }

    if (currentUser && currentUser.email.toLowerCase() === cleanEmail) {
      setCurrentUser((prev) => (prev ? { ...prev, password: newPass } : null));
    }

    setOtpRecords((prev) => prev.filter((r) => r.email !== cleanEmail));
    showToast('Password reset successfully! You can now log in.', 'success');
    return true;
  };

  // Orders
  const placeOrder = async (orderData: Partial<Order>): Promise<Order | null> => {
    const orderId = `ORD-${Date.now().toString().slice(-6)}`;
    const isWalletPayment = (orderData.paymentMethod || '').toLowerCase().includes('wallet');

    if (isWalletPayment && !currentUser) {
      showToast('Please log in to pay using your wallet balance.', 'error');
      return null;
    }

    const newOrder: Order = {
      id: orderData.id || orderId,
      gameId: orderData.gameId || '',
      gameName: orderData.gameName || 'Game Currency',
      packageId: orderData.packageId || '',
      packageName: orderData.packageName || 'Package',
      price: Number(orderData.price) || 0,
      originalPrice: orderData.originalPrice !== undefined ? Number(orderData.originalPrice) : Number(orderData.price) || 0,
      discountAmount: Number(orderData.discountAmount) || 0,
      promoCode: orderData.promoCode ? orderData.promoCode.trim().toUpperCase() : undefined,
      paymentMethod: isWalletPayment ? 'Unika Wallet' : (orderData.paymentMethod || 'bKash'),
      transactionId: orderData.transactionId || '',
      userId: orderData.userId || '',
      zoneId: orderData.zoneId || '',
      customerEmail: orderData.customerEmail || currentUser?.email || 'guest@example.com',
      customerWhatsapp: orderData.customerWhatsapp || currentUser?.phone || '',
      date: new Date().toISOString(),
      status: isWalletPayment ? 'Pending' : 'Verifying Payment',
      accountId: currentUser ? currentUser.id : undefined,
      accountEmail: currentUser ? currentUser.email : undefined,
      isGuestOrder: !currentUser,
      robloxEmail: orderData.robloxEmail,
      robloxPass: orderData.robloxPass,
      secretCode: orderData.secretCode,
      birthdayName: orderData.birthdayName,
      birthdayNickname: orderData.birthdayNickname,
      birthdayNote: orderData.birthdayNote,
      birthdayPhoto: orderData.birthdayPhoto,
      adminNote: isWalletPayment
        ? 'Paid with Unika Wallet Balance. Order is Pending delivery.'
        : (orderData.adminNote || 'Awaiting payment verification.')
    };

    if (isWalletPayment && currentUser) {
      const deductRes = await unikaDataService.deductWalletBalance(currentUser.id, newOrder.price);
      if (!deductRes.success) {
        showToast(deductRes.error || 'Failed to deduct from wallet', 'error');
        return null;
      }
      newOrder.walletDeducted = true;
      newOrder.walletRefunded = false;
      newOrder.walletOwnerId = currentUser.id;
    }

    const saveRes = await unikaDataService.saveOrder(newOrder);
    if (!saveRes.success) {
      if (isWalletPayment && currentUser && newOrder.walletDeducted) {
        await unikaDataService.refundWalletBalance(currentUser.id, newOrder.price);
        setUsers(unikaDataService.getUsers());
        setCurrentUser(unikaDataService.getCurrentUser());
      }
      showToast('Failed to place order. Please try again.', 'error');
      return null;
    }

    if (newOrder.promoCode) {
      await unikaDataService.recordPromoUsage(newOrder.promoCode, newOrder.customerEmail);
      setPromoCodes(unikaDataService.getPromoCodes());
    }

    setOrders(unikaDataService.getOrders());
    setUsers(unikaDataService.getUsers());
    setCurrentUser(unikaDataService.getCurrentUser());

    showToast(
      isWalletPayment
        ? `Order ${newOrder.id} placed! ৳${newOrder.price} deducted from wallet.`
        : `Order ${newOrder.id} submitted for payment verification!`,
      'success'
    );
    return newOrder;
  };

  // Promo Code Methods
  const savePromoCode = async (promo: PromoCode): Promise<boolean> => {
    const res = await unikaDataService.savePromoCode(promo);
    if (res.success) {
      setPromoCodes(unikaDataService.getPromoCodes());
      showToast(`Promo code "${promo.code}" saved successfully!`, 'success');
      return true;
    } else {
      showToast(res.error || 'Failed to save promo code.', 'error');
      return false;
    }
  };

  const deletePromoCode = async (id: string): Promise<boolean> => {
    const res = await unikaDataService.deletePromoCode(id);
    if (res.success) {
      setPromoCodes(unikaDataService.getPromoCodes());
      showToast('Promo code deleted.', 'info');
      return true;
    } else {
      showToast('Failed to delete promo code.', 'error');
      return false;
    }
  };

  const validatePromoCode = (code: string, orderAmount: number, userEmail?: string) => {
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) {
      return { valid: false, discountAmount: 0, error: 'Please enter a promo code.' };
    }

    const promo = promoCodes.find(p => p.code === cleanCode);
    if (!promo) {
      return { valid: false, discountAmount: 0, error: 'Invalid promo code.' };
    }

    if (!promo.active) {
      return { valid: false, discountAmount: 0, error: 'This promo code is currently inactive.' };
    }

    // Minimum Order Amount check
    if (promo.minOrderAmount && promo.minOrderAmount > 0 && orderAmount < promo.minOrderAmount) {
      return { valid: false, discountAmount: 0, error: `Minimum order amount of ৳${promo.minOrderAmount} required to use this code.` };
    }

    // Type 2: Limited Time Promo Code
    if (promo.type === 'limited_time') {
      const now = new Date();
      if (promo.startDate) {
        const start = new Date(promo.startDate);
        if (now < start) {
          return { valid: false, discountAmount: 0, error: `This promo code will be active starting ${start.toLocaleString()}.` };
        }
      }
      if (promo.endDate) {
        const end = new Date(promo.endDate);
        if (now > end) {
          return { valid: false, discountAmount: 0, error: `This promo code expired on ${end.toLocaleString()}.` };
        }
      }
    }

    // Type 3: 1-Time Promo Code (or usage limits)
    if (promo.type === 'one_time') {
      const maxLimit = promo.maxUses || 1;
      if ((promo.usageCount || 0) >= maxLimit) {
        return { valid: false, discountAmount: 0, error: 'This 1-time promo code has already been used.' };
      }
      if (userEmail && Array.isArray(promo.usedByUsers) && promo.usedByUsers.map(e => e.toLowerCase()).includes(userEmail.toLowerCase().trim())) {
        return { valid: false, discountAmount: 0, error: 'You have already used this 1-time promo code.' };
      }
    } else {
      if (promo.maxUses && promo.maxUses > 0 && (promo.usageCount || 0) >= promo.maxUses) {
        return { valid: false, discountAmount: 0, error: 'This promo code has reached its maximum usage limit.' };
      }
      if (userEmail && Array.isArray(promo.usedByUsers) && promo.usedByUsers.map(e => e.toLowerCase()).includes(userEmail.toLowerCase().trim())) {
        return { valid: false, discountAmount: 0, error: 'You have already used this promo code.' };
      }
    }

    // Calculate Discount Amount
    let discount = 0;
    if (promo.discountType === 'percentage') {
      discount = (orderAmount * promo.discountValue) / 100;
      if (promo.maxDiscountAmount && promo.maxDiscountAmount > 0) {
        discount = Math.min(discount, promo.maxDiscountAmount);
      }
    } else {
      discount = promo.discountValue;
    }

    discount = Math.min(discount, orderAmount);
    discount = Math.round(discount * 100) / 100;

    return {
      valid: true,
      discountAmount: discount,
      promo
    };
  };

  const updateOrderStatus = async (orderId: string, status: OrderStatus, adminNote?: string): Promise<void> => {
    const list = unikaDataService.getOrders();
    const target = list.find(o => o.id === orderId);
    if (!target) return;

    const isWalletOrder = (target.paymentMethod || '').toLowerCase().includes('wallet') || Boolean(target.walletDeducted);
    const isRefundStatus = (st: OrderStatus) => st === 'Cancelled' || st === 'Failed' || st === 'Rejected';
    const wasCancelledOrFailed = isRefundStatus(target.status);
    const willBeCancelledOrFailed = isRefundStatus(status);
    const refundLookupKey = target.walletOwnerId || target.accountId || target.accountEmail || target.customerEmail || String(target.userId);
    const orderAmount = Number(target.price) || 0;

    let nextWalletRefunded = target.walletRefunded;
    let nextAdminNote = adminNote !== undefined ? adminNote : target.adminNote;
    let didRefund = false;

    if (isWalletOrder && !wasCancelledOrFailed && willBeCancelledOrFailed && !target.walletRefunded) {
      const refundRes = await unikaDataService.refundWalletBalance(refundLookupKey, orderAmount);
      if (!refundRes.success) {
        showToast(refundRes.error || 'Failed to refund wallet balance for this order.', 'error');
        return;
      }
      nextWalletRefunded = true;
      didRefund = true;
      if (adminNote === undefined) {
        nextAdminNote = `Order ${status.toLowerCase()}. ৳${orderAmount} refunded to user wallet.`;
      }

      const adj: BalanceAdjustment = {
        id: `adj-${Date.now()}`,
        adminName: currentAdmin?.username || 'System',
        adminEmail: currentAdmin?.username || 'system',
        userEmail: refundRes.user?.email || target.customerEmail,
        amount: orderAmount,
        type: 'add',
        reason: `Wallet refund for ${status.toLowerCase()} order #${target.id}`,
        date: new Date().toISOString()
      };
      await unikaDataService.saveAdjustment(adj);
      setUsers(unikaDataService.getUsers());
      setCurrentUser(unikaDataService.getCurrentUser());
      setAdjustments(unikaDataService.getAdjustments());
    } else if (isWalletOrder && wasCancelledOrFailed && !willBeCancelledOrFailed && target.walletRefunded) {
      const reDeductRes = await unikaDataService.deductWalletBalance(refundLookupKey, orderAmount);
      if (!reDeductRes.success) {
        showToast(reDeductRes.error || 'Cannot re-open order: insufficient user wallet balance.', 'error');
        return;
      }
      nextWalletRefunded = false;
      if (adminNote === undefined) {
        nextAdminNote = `Order re-opened (${status}). ৳${orderAmount} deducted from user wallet.`;
      }

      const adj: BalanceAdjustment = {
        id: `adj-${Date.now()}`,
        adminName: currentAdmin?.username || 'System',
        adminEmail: currentAdmin?.username || 'system',
        userEmail: reDeductRes.user?.email || target.customerEmail,
        amount: orderAmount,
        type: 'deduct',
        reason: `Wallet re-charged for re-opened order #${target.id}`,
        date: new Date().toISOString()
      };
      await unikaDataService.saveAdjustment(adj);
      setUsers(unikaDataService.getUsers());
      setCurrentUser(unikaDataService.getCurrentUser());
      setAdjustments(unikaDataService.getAdjustments());
    }

    const updated: Order = {
      ...target,
      status,
      adminNote: nextAdminNote,
      walletRefunded: nextWalletRefunded
    };
    await unikaDataService.saveOrder(updated);
    setOrders(unikaDataService.getOrders());
    if (didRefund) {
      showToast(`Order marked "${status}" and ৳${orderAmount} refunded to wallet!`, 'success');
    } else {
      showToast(`Order status updated to "${status}"`, 'info');
    }
  };

  // Wallet
  const submitWalletTopup = async (topup: Partial<WalletTopup>): Promise<boolean> => {
    const item: WalletTopup = {
      id: topup.id || `tp-${Date.now()}`,
      userId: topup.userId || currentUser?.id || '',
      userEmail: topup.userEmail || currentUser?.email || '',
      amount: Number(topup.amount) || 0,
      platform: topup.platform || 'bKash',
      transactionId: topup.transactionId || '',
      status: topup.status || 'Pending',
      date: topup.date || new Date().toISOString(),
      draftByRole: topup.draftByRole,
      draftByAdmin: topup.draftByAdmin
    };
    await unikaDataService.submitWalletTopup(item);
    setWalletTopups(unikaDataService.getWalletTopups());
    if (item.status === 'Draft') {
      showToast('Top-up request drafted successfully for approval.', 'success');
    } else {
      showToast('Top-up request submitted! Staff will verify and credit your balance.', 'success');
    }
    return true;
  };

  const approveWalletTopup = async (idOrTrx: string): Promise<boolean> => {
    const res = await unikaDataService.approveWalletTopup(idOrTrx);
    if (res.success) {
      setWalletTopups(unikaDataService.getWalletTopups());
      setUsers(unikaDataService.getUsers());
      setCurrentUser(unikaDataService.getCurrentUser());
      showToast('Wallet balance approved & credited to user!', 'success');
      return true;
    } else {
      showToast(res.error || 'Failed to approve wallet topup', 'error');
      return false;
    }
  };

  const updateWalletTopupStatus = async (idOrTrx: string, status: 'Pending' | 'Completed' | 'Failed'): Promise<boolean> => {
    const list = unikaDataService.getWalletTopups();
    const item = list.find(t => t.id === idOrTrx || t.transactionId === idOrTrx);
    if (!item) return false;
    item.status = status;
    await unikaDataService.updateWalletTopup(item);
    setWalletTopups(unikaDataService.getWalletTopups());
    showToast(`Wallet request marked as ${status}`, 'info');
    return true;
  };

  const adjustUserBalance = async (
    userEmail: string,
    amount: number,
    type: 'add' | 'deduct',
    reason: string
  ): Promise<boolean> => {
    const allUsers = unikaDataService.getUsers();
    const target = allUsers.find(u => u.email.toLowerCase().trim() === userEmail.toLowerCase().trim());
    if (!target) {
      showToast(`User ${userEmail} not found`, 'error');
      return false;
    }

    const currentBal = Number(target.walletBalance) || 0;
    const newBal = type === 'add' ? currentBal + amount : Math.max(0, currentBal - amount);
    target.walletBalance = newBal;
    await unikaDataService.updateUser(target);

    const adj: BalanceAdjustment = {
      id: `adj-${Date.now()}`,
      adminName: currentAdmin?.username || 'Admin',
      adminEmail: currentAdmin?.username || 'admin',
      userEmail: target.email,
      amount,
      type,
      reason,
      date: new Date().toISOString()
    };
    await unikaDataService.saveAdjustment(adj);

    setUsers(unikaDataService.getUsers());
    setAdjustments(unikaDataService.getAdjustments());
    setCurrentUser(unikaDataService.getCurrentUser());
    showToast(`Successfully ${type === 'add' ? 'added' : 'deducted'} ৳${amount} for ${userEmail}`, 'success');
    return true;
  };

  // Games
  const addGame = async (game: Partial<Game>): Promise<void> => {
    const newGame: Game = {
      id: game.id || `game-${Date.now()}`,
      name: game.name || 'New Game',
      category: game.category || 'Top Up',
      image: game.image || 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600&auto=format&fit=crop&q=80',
      badge: game.badge || game.name,
      packages: game.packages || [],
      isSlider: game.isSlider ?? false,
      isFeatured: game.isFeatured ?? true,
      createdAt: new Date().toISOString()
    };
    await unikaDataService.saveGame(newGame);
    setGames(unikaDataService.getGames());
    showToast(`Game "${newGame.name}" added successfully!`, 'success');
  };

  const updateGame = async (gameId: string, updatedData: Partial<Game>): Promise<void> => {
    const list = unikaDataService.getGames();
    const existing = list.find(g => g.id === gameId);
    if (!existing) return;
    const merged: Game = { ...existing, ...updatedData };
    await unikaDataService.saveGame(merged);
    setGames(unikaDataService.getGames());
    if (selectedGame?.id === gameId) {
      setSelectedGame(merged);
    }
    showToast(`Game "${merged.name}" updated!`, 'success');
  };

  const deleteGame = async (gameId: string): Promise<void> => {
    await unikaDataService.deleteGame(gameId);
    setGames(unikaDataService.getGames());
    showToast('Game removed from inventory.', 'info');
  };

  const toggleSlider = async (gameId: string): Promise<void> => {
    const g = games.find(item => item.id === gameId);
    if (!g) return;
    await updateGame(gameId, { isSlider: !g.isSlider });
  };

  const toggleFeatured = async (gameId: string): Promise<void> => {
    const g = games.find(item => item.id === gameId);
    if (!g) return;
    await updateGame(gameId, { isFeatured: !g.isFeatured });
  };

  // Chat
  const sendChatMessage = async (
    text: string, 
    role: 'user' | 'admin' = 'user',
    targetUserId?: string,
    targetUserName?: string
  ): Promise<void> => {
    const userId = targetUserId || currentUser?.email || 'guest@unikagaming.com';
    const userName = targetUserName || currentUser?.name || 'Customer';

    const msg: ChatMessage = {
      id: `chat-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      userId,
      userName: role === 'admin' ? 'Unika Support Staff' : userName,
      role,
      text,
      timestamp: new Date().toISOString()
    };

    await unikaDataService.saveChatMessage(msg);
    setChats(unikaDataService.getChats());
  };

  // Live Notification for incoming Admin Messages
  const [lastNotifiedChatId, setLastNotifiedChatId] = useState<string>('');

  useEffect(() => {
    if (!chats || chats.length === 0) return;
    const lastMsg = chats[chats.length - 1];
    
    // If the latest message is from Admin and hasn't been notified yet
    if (lastMsg && lastMsg.role === 'admin' && lastMsg.id !== lastNotifiedChatId) {
      const userEmail = currentUser?.email || 'guest';
      const isForUser = lastMsg.userId === userEmail || lastMsg.userId === currentUser?.id || lastMsg.userId === 'guest';
      
      if (isForUser) {
        setLastNotifiedChatId(lastMsg.id);
        const snippet = lastMsg.text.length > 60 ? lastMsg.text.substring(0, 60) + '...' : lastMsg.text;
        showToast(`💬 Admin Inbox: ${snippet}`, 'info');

        try {
          const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
          audio.volume = 0.4;
          audio.play().catch(() => {});
        } catch (e) {
          // ignore audio policy
        }
      }
    }
  }, [chats, currentUser, lastNotifiedChatId]);

  const saveSettings = async (newSettings: Settings) => {
    await unikaDataService.saveSettings(newSettings);
    setSettings(unikaDataService.getSettings());
    showToast('Settings saved successfully!', 'success');
  };

  const sendAdminChatMessage = async (msg: Omit<AdminChatMessage, 'id' | 'timestamp'> & { id?: string; timestamp?: string }) => {
    const res = await unikaDataService.sendAdminChatMessage(msg);
    if (res.success) {
      setAdminChats(unikaDataService.getAdminChats());
    }
    return res.success;
  };

  const reactToAdminChatMessage = async (messageId: string, adminId: string, emoji: '✅' | '❌') => {
    await unikaDataService.reactToAdminChatMessage(messageId, adminId, emoji);
    setAdminChats(unikaDataService.getAdminChats());
  };

  const updateAdminPresence = async (admin: { id?: string; username?: string; role?: string }) => {
    await unikaDataService.updateAdminPresence(admin);
    setAdminPresences(unikaDataService.getAdminPresences());
  };

  const refreshData = async () => {
    await unikaDataService.fetchInitialData();
    syncLocalState();
    showToast('Data synchronized with live server', 'info');
  };

  const saveGoogleSheetsConfig = async (webhookUrl: string, autoSync: boolean, spreadsheetId?: string) => {
    const trimmed = webhookUrl.trim();
    const cleanSheetId = spreadsheetId?.trim();
    googleSheetsBackupService.setConfig(trimmed, autoSync, cleanSheetId);
    const updatedSettings: Settings = {
      ...unikaDataService.getSettings(),
      googleSheetsWebhookUrl: trimmed,
      ...(cleanSheetId ? { googleSheetsSpreadsheetId: cleanSheetId } : {}),
      googleSheetsAutoSync: autoSync
    };
    await unikaDataService.saveSettings(updatedSettings);
    syncLocalState();
    showToast('Google Sheets backup settings saved!', 'success');
  };

  const pingGoogleSheets = async (overrideUrl?: string) => {
    const res = await googleSheetsBackupService.ping(overrideUrl);
    syncLocalState();
    return res;
  };

  const backupAllToSheets = async (overrideUrl?: string) => {
    const res = await unikaDataService.backupAllToSheets(overrideUrl);
    syncLocalState();
    return res;
  };

  const restoreFromSheets = async (pushToFirebaseIfOnline = false, overrideUrl?: string) => {
    const res = await unikaDataService.restoreFromSheets(pushToFirebaseIfOnline, overrideUrl);
    syncLocalState();
    return res;
  };

  const recheckFirebaseConnection = async () => {
    const online = await unikaDataService.recheckFirebaseConnection();
    syncLocalState();
    return online;
  };

  const setForcedSheetsFailover = async (enabled: boolean) => {
    await unikaDataService.setForcedFailover(enabled);
    syncLocalState();
  };

  return (
    <AppContext.Provider
      value={{
        activePage,
        selectedGame,
        selectedGameId,
        currentUser,
        currentAdmin,
        games,
        orders,
        admins,
        users,
        walletTopups,
        adjustments,
        chats,
        adminChats,
        adminPresences,
        settings,
        promoCodes,
        backupDiagnostics,
        toasts,
        navigateTo,
        showToast,
        saveSettings,
        savePromoCode,
        deletePromoCode,
        validatePromoCode,
        loginUser,
        signupUser,
        logoutUser,
        updateUserProfile,
        adminUpdateUser,
        adminDeleteUser,
        loginAdmin,
        logoutAdmin,
        addNewAdmin,
        deleteAdmin,
        requestOTP,
        verifyOTPAndResetPass,
        placeOrder,
        updateOrderStatus,
        submitWalletTopup,
        approveWalletTopup,
        updateWalletTopupStatus,
        adjustUserBalance,
        addGame,
        updateGame,
        deleteGame,
        toggleSlider,
        toggleFeatured,
        sendChatMessage,
        sendAdminChatMessage,
        reactToAdminChatMessage,
        updateAdminPresence,
        refreshData,
        saveGoogleSheetsConfig,
        pingGoogleSheets,
        backupAllToSheets,
        restoreFromSheets,
        recheckFirebaseConnection,
        setForcedSheetsFailover
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
