import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { isOrderOwnedByUser } from '../utils/orderOwnership';
import { 
  User,
  Game, 
  GamePackage, 
  OrderStatus, 
  Admin, 
  Order, 
  WalletTopup,
  PromoCode,
  PromoCodeType,
  DiscountType,
  PaymentMethodItem
} from '../types';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import { 
  LayoutDashboard, 
  ShoppingBag, 
  MessageSquare, 
  Users, 
  ShieldCheck, 
  TrendingUp, 
  DollarSign, 
  Package, 
  Plus, 
  Check, 
  Clock, 
  AlertCircle, 
  X, 
  Trash2, 
  Send, 
  Eye, 
  EyeOff,
  Edit, 
  CheckCircle2, 
  Zap, 
  Sparkles,
  Camera,
  Search,
  Filter,
  LogOut,
  RefreshCw,
  Wallet,
  ExternalLink,
  Tag,
  Ticket,
  Percent,
  Calendar,
  FileText,
  CreditCard,
  PhoneCall,
  Edit3,
  Infinity as InfinityIcon,
  Copy,
  Download,
  Upload,
  RotateCcw,
  FileSpreadsheet,
  AlertTriangle,
  Server
} from 'lucide-react';
import { EditProductModal } from '../components/EditProductModal';
import { AVATAR_OPTIONS, DEFAULT_PAYMENT_METHODS, getActivePaymentNumber, getPaymentNumbersList } from '../data/initialData';
import { GOOGLE_SHEETS_SCHEMA_LIST } from '../data/sheetsSchema';
import appsScriptCode from '../../google-apps-script/Code.gs?raw';
import { 
  getRoleRank, 
  getRoleDisplayName, 
  getRoleBadgeClass, 
  getRoleDescription, 
  isTabAllowedForRole, 
  canManageStaffRole, 
  getCreatableRolesForActor 
} from '../utils/roleUtils';

export const AdminPanel: React.FC = () => {
  const { 
    currentAdmin, 
    logoutAdmin, 
    orders, 
    updateOrderStatus, 
    games, 
    addGame, 
    updateGame,
    deleteGame,
    toggleSlider,
    toggleFeatured,
    admins, 
    addNewAdmin, 
    deleteAdmin,
    chats, 
    sendChatMessage, 
    walletTopups,
    submitWalletTopup,
    approveWalletTopup,
    updateWalletTopupStatus,
    adjustUserBalance,
    users,
    adminUpdateUser,
    adminDeleteUser,
    promoCodes,
    settings,
    saveSettings,
    savePromoCode,
    deletePromoCode,
    refreshData,
    showToast,
    navigateTo,
    adminChats,
    adminPresences,
    sendAdminChatMessage,
    reactToAdminChatMessage,
    backupDiagnostics,
    saveGoogleSheetsConfig,
    pingGoogleSheets,
    backupAllToSheets,
    restoreFromSheets,
    recheckFirebaseConnection,
    setForcedSheetsFailover
  } = useApp();

  // Current Logged In Admin Role & Permissions
  const userRole = currentAdmin?.role || 'Super Admin';
  const roleRank = getRoleRank(userRole);
  const roleDisplayName = getRoleDisplayName(userRole);

  // Active Admin Sub-Tab
  const [activeTab, setActiveTab] = useState<
    'analytics' | 'orders' | 'products' | 'users' | 'promocodes' | 'wallet' | 'admins' | 'chat' | 'adminchat' | 'privacy' | 'payment' | 'sheets_backup'
  >('analytics');

  // Auto-redirect to first permitted tab if activeTab is not allowed for userRole
  useEffect(() => {
    if (!isTabAllowedForRole(activeTab, userRole)) {
      const allTabs: (
        'analytics' | 'orders' | 'products' | 'users' | 'promocodes' | 'wallet' | 'admins' | 'chat' | 'adminchat' | 'privacy' | 'payment' | 'sheets_backup'
      )[] = [
        'analytics', 'orders', 'products', 'users', 'promocodes', 'wallet', 'admins', 'chat', 'adminchat', 'privacy', 'payment', 'sheets_backup'
      ];
      const firstAllowed = allTabs.find((t) => isTabAllowedForRole(t, userRole));
      if (firstAllowed) {
        setActiveTab(firstAllowed);
      }
    }
  }, [userRole, activeTab]);

  // Google Sheets Secondary Backup & Auto-Failover Manager State
  const [sheetsWebhookInput, setSheetsWebhookInput] = useState<string>(
    settings?.googleSheetsWebhookUrl || backupDiagnostics?.sheetsStatus?.webhookUrl || ''
  );
  const [sheetsSpreadsheetIdInput, setSheetsSpreadsheetIdInput] = useState<string>(
    settings?.googleSheetsSpreadsheetId || backupDiagnostics?.sheetsStatus?.spreadsheetId || ''
  );
  const [sheetsAutoSyncInput, setSheetsAutoSyncInput] = useState<boolean>(
    settings?.googleSheetsAutoSync !== undefined
      ? settings.googleSheetsAutoSync
      : backupDiagnostics?.sheetsStatus?.autoSync ?? true
  );
  const [isSavingSheetsCfg, setIsSavingSheetsCfg] = useState(false);
  const [isPingingSheets, setIsPingingSheets] = useState(false);
  const [isBackingUpSheets, setIsBackingUpSheets] = useState(false);
  const [isRestoringSheets, setIsRestoringSheets] = useState(false);
  const [pushRestoreToFirebase, setPushRestoreToFirebase] = useState(false);
  const [isCheckingFirebase, setIsCheckingFirebase] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedSheetName, setCopiedSheetName] = useState<string | null>(null);

  useEffect(() => {
    const remoteUrl = settings?.googleSheetsWebhookUrl || backupDiagnostics?.sheetsStatus?.webhookUrl || '';
    if (remoteUrl && !sheetsWebhookInput) {
      setSheetsWebhookInput(remoteUrl);
    }
    const remoteSheetId = settings?.googleSheetsSpreadsheetId || backupDiagnostics?.sheetsStatus?.spreadsheetId || '';
    if (remoteSheetId && !sheetsSpreadsheetIdInput) {
      setSheetsSpreadsheetIdInput(remoteSheetId);
    }
    if (typeof settings?.googleSheetsAutoSync === 'boolean') {
      setSheetsAutoSyncInput(settings.googleSheetsAutoSync);
    }
  }, [
    settings?.googleSheetsWebhookUrl,
    settings?.googleSheetsSpreadsheetId,
    settings?.googleSheetsAutoSync,
    backupDiagnostics?.sheetsStatus?.webhookUrl,
    backupDiagnostics?.sheetsStatus?.spreadsheetId
  ]);

  const handleSaveSheetsConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSheetsCfg(true);
    try {
      await saveGoogleSheetsConfig(
        sheetsWebhookInput.trim(),
        sheetsAutoSyncInput,
        sheetsSpreadsheetIdInput.trim()
      );
    } catch {
      showToast('Failed to save Google Sheets configuration', 'error');
    } finally {
      setIsSavingSheetsCfg(false);
    }
  };

  const handleTestSheetsPing = async () => {
    setIsPingingSheets(true);
    try {
      const res = await pingGoogleSheets(sheetsWebhookInput.trim() || undefined);
      if (res.success) {
        showToast(`Connected! Sheets ready (${res.sheets?.length || 11} tabs verified).`, 'success');
      } else {
        showToast(res.error || 'Could not connect to Google Sheets Web App.', 'error');
      }
    } finally {
      setIsPingingSheets(false);
    }
  };

  const handleBackupAllToSheets = async () => {
    setIsBackingUpSheets(true);
    try {
      const res = await backupAllToSheets(sheetsWebhookInput.trim() || undefined);
      if (res.success) {
        showToast('All collections backed up to Google Sheets successfully!', 'success');
      } else {
        showToast(res.error || 'Backup to Google Sheets failed.', 'error');
      }
    } finally {
      setIsBackingUpSheets(false);
    }
  };

  const handleRestoreFromSheets = async () => {
    setIsRestoringSheets(true);
    try {
      const res = await restoreFromSheets(pushRestoreToFirebase, sheetsWebhookInput.trim() || undefined);
      if (res.success) {
        showToast(
          pushRestoreToFirebase
            ? 'Data restored from Google Sheets & pushed to Firebase!'
            : 'Data loaded from Google Sheets backup into live store!',
          'success'
        );
      } else {
        showToast(res.error || 'Failed to restore from Google Sheets.', 'error');
      }
    } finally {
      setIsRestoringSheets(false);
    }
  };

  const handleRecheckFirebase = async () => {
    setIsCheckingFirebase(true);
    try {
      const online = await recheckFirebaseConnection();
      if (online) {
        showToast('Firebase Firestore is online and active!', 'success');
      } else {
        showToast('Firebase is still offline. Google Sheets backup continues serving the store.', 'info');
      }
    } finally {
      setIsCheckingFirebase(false);
    }
  };

  const handleCopyAppsScript = async () => {
    try {
      await navigator.clipboard.writeText(appsScriptCode);
      setCopiedCode(true);
      showToast('Google Apps Script (Code.gs) copied to clipboard!', 'success');
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      showToast('Copy failed. Please select the script text manually.', 'error');
    }
  };

  const handleCopySheetHeaders = async (sheetName: string, columns: string[], format: 'tsv' | 'csv') => {
    try {
      const text = format === 'tsv' ? columns.join('\t') : columns.join(', ');
      await navigator.clipboard.writeText(text);
      setCopiedSheetName(sheetName);
      showToast(`Copied ${columns.length} columns for "${sheetName}"!`, 'success');
      setTimeout(() => setCopiedSheetName(null), 2000);
    } catch {
      showToast('Copy failed', 'error');
    }
  };

  // Support & HR Draft Topup Request State
  const [showDraftTopupModal, setShowDraftTopupModal] = useState(false);
  const [draftUserEmail, setDraftUserEmail] = useState('');
  const [draftAmount, setDraftAmount] = useState<number>(100);
  const [draftPlatform, setDraftPlatform] = useState('bKash');
  const [draftTrxId, setDraftTrxId] = useState('');
  const [draftNote, setDraftNote] = useState('');

  // Promo Code Management States
  const [promoSearchQuery, setPromoSearchQuery] = useState('');
  const [promoTypeFilter, setPromoTypeFilter] = useState<'All' | PromoCodeType>('All');
  const [showPromoModal, setShowPromoModal] = useState(false);
  const [editingPromo, setEditingPromo] = useState<PromoCode | null>(null);

  // Promo Code Form Fields
  const [formPromoCode, setFormPromoCode] = useState('');
  const [formPromoType, setFormPromoType] = useState<PromoCodeType>('permanent');
  const [formDiscountType, setFormDiscountType] = useState<DiscountType>('percentage');
  const [formDiscountValue, setFormDiscountValue] = useState<number>(10);
  const [formMinOrderAmount, setFormMinOrderAmount] = useState<number>(0);
  const [formMaxDiscountAmount, setFormMaxDiscountAmount] = useState<number>(0);
  const [formStartDate, setFormStartDate] = useState('');
  const [formEndDate, setFormEndDate] = useState('');
  const [formMaxUses, setFormMaxUses] = useState<number>(1);
  const [formPromoActive, setFormPromoActive] = useState(true);
  const [isSavingPromo, setIsSavingPromo] = useState(false);

  // Privacy Policy Manager States
  const DEFAULT_PRIVACY_TEXT = `Unika Gaming Shop Privacy Policy

Effective Date: January 1, 2026

At Unika Gaming Shop, we prioritize the privacy and security of our gaming community. This Privacy Policy outlines how we collect, use, and safeguard your personal information when you purchase game recharge, top-ups, gift cards, or subscriptions through our platform.

1. Information We Collect
- Contact Information: Email address and WhatsApp contact number for order status updates and delivery notifications.
- Gaming Account Details: Player ID (UID), Zone ID, or in-game credentials provided strictly for processing direct top-ups.
- Payment Transaction Identifiers: Mobile banking transaction IDs (TrxID) used to verify deposits via bKash, Nagad, or Upay.

2. How We Use Your Information
- To process, verify, and complete your game currency orders promptly.
- To send instant status notifications regarding order fulfillment or support messages.
- We NEVER sell, rent, or trade your personal or gaming account information to third parties.

3. Security & Data Protection
- Sensitive credentials provided for in-game purchases are handled over encrypted channels and accessed strictly during dispatch.

4. Contact Us
- If you have questions regarding this Privacy Policy, please reach out via our 24/7 Support Desk or WhatsApp support (+880 1410-537867).`;

  const [privacyPolicyInput, setPrivacyPolicyInput] = useState<string>(
    settings?.privacyPolicyText || DEFAULT_PRIVACY_TEXT
  );
  const [isSavingPrivacy, setIsSavingPrivacy] = useState(false);

  useEffect(() => {
    if (settings?.privacyPolicyText) {
      setPrivacyPolicyInput(settings.privacyPolicyText);
    } else if (!privacyPolicyInput) {
      setPrivacyPolicyInput(DEFAULT_PRIVACY_TEXT);
    }
  }, [settings?.privacyPolicyText]);

  const handleSavePrivacyPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingPrivacy(true);
    try {
      await saveSettings({
        ...settings,
        privacyPolicyText: privacyPolicyInput
      });
      showToast('Privacy Policy updated successfully!', 'success');
    } catch (err) {
      showToast('Failed to save Privacy Policy', 'error');
    } finally {
      setIsSavingPrivacy(false);
    }
  };

  // Payment Methods Manager States & Functions
  const paymentMethodsList: PaymentMethodItem[] = 
    settings?.paymentMethods && settings.paymentMethods.length > 0
      ? settings.paymentMethods
      : DEFAULT_PAYMENT_METHODS;

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [editingPayment, setEditingPayment] = useState<PaymentMethodItem | null>(null);

  const [payName, setPayName] = useState('');
  const [payNumbers, setPayNumbers] = useState<string[]>(['']);
  const [payRotationInterval, setPayRotationInterval] = useState<number>(1);
  const [payType, setPayType] = useState('Personal (Send Money)');
  const [payInstruction, setPayInstruction] = useState('');
  const [payActive, setPayActive] = useState(true);
  const [isSavingPayment, setIsSavingPayment] = useState(false);

  const openAddPaymentModal = () => {
    setEditingPayment(null);
    setPayName('');
    setPayNumbers(['']);
    setPayRotationInterval(1);
    setPayType('Personal (Send Money)');
    setPayInstruction('');
    setPayActive(true);
    setShowPaymentModal(true);
  };

  const openEditPaymentModal = (pm: PaymentMethodItem) => {
    setEditingPayment(pm);
    setPayName(pm.name);
    const existingNums = getPaymentNumbersList(pm);
    setPayNumbers(existingNums.length > 0 ? existingNums : ['']);
    setPayRotationInterval(pm.rotationIntervalHours || 1);
    setPayType(pm.type);
    setPayInstruction(pm.instruction || '');
    setPayActive(pm.isActive);
    setShowPaymentModal(true);
  };

  const handleAddNumberRow = () => {
    setPayNumbers(prev => [...prev, '']);
  };

  const handleRemoveNumberRow = (index: number) => {
    setPayNumbers(prev => prev.filter((_, i) => i !== index));
  };

  const handleNumberChange = (index: number, val: string) => {
    setPayNumbers(prev => {
      const copy = [...prev];
      copy[index] = val;
      return copy;
    });
  };

  const handleSavePaymentMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedNumbers = payNumbers.map(n => n.trim()).filter(Boolean);

    if (!payName.trim()) {
      showToast('Payment method name is required.', 'error');
      return;
    }
    if (cleanedNumbers.length === 0) {
      showToast('Please enter at least 1 valid payment phone number.', 'error');
      return;
    }

    setIsSavingPayment(true);
    try {
      let updatedList: PaymentMethodItem[];
      const rotInterval = Math.max(1, Number(payRotationInterval) || 1);

      if (editingPayment) {
        updatedList = paymentMethodsList.map(pm => 
          pm.id === editingPayment.id
            ? { 
                ...pm, 
                name: payName.trim(), 
                number: cleanedNumbers[0], 
                numbers: cleanedNumbers,
                rotationIntervalHours: rotInterval,
                type: payType.trim(), 
                instruction: payInstruction.trim(), 
                isActive: payActive 
              }
            : pm
        );
      } else {
        const newPm: PaymentMethodItem = {
          id: 'pay-' + Date.now(),
          name: payName.trim(),
          number: cleanedNumbers[0],
          numbers: cleanedNumbers,
          rotationIntervalHours: rotInterval,
          type: payType.trim() || 'Personal (Send Money)',
          instruction: payInstruction.trim(),
          isActive: payActive
        };
        updatedList = [...paymentMethodsList, newPm];
      }

      await saveSettings({
        ...settings,
        paymentMethods: updatedList
      });

      showToast(`Payment method "${payName}" saved successfully!`, 'success');
      setShowPaymentModal(false);
    } catch (err) {
      showToast('Failed to save payment method.', 'error');
    } finally {
      setIsSavingPayment(false);
    }
  };

  const handleTogglePaymentStatus = async (pmId: string) => {
    const updatedList = paymentMethodsList.map(pm => 
      pm.id === pmId ? { ...pm, isActive: !pm.isActive } : pm
    );
    await saveSettings({ ...settings, paymentMethods: updatedList });
    showToast('Payment method status updated.', 'info');
  };

  const handleDeletePaymentMethod = async (pmId: string, name: string) => {
    if (!confirm(`Are you sure you want to delete payment method "${name}"?`)) return;
    const updatedList = paymentMethodsList.filter(pm => pm.id !== pmId);
    await saveSettings({ ...settings, paymentMethods: updatedList });
    showToast(`Payment method "${name}" deleted.`, 'info');
  };

  // Order Send Message Modal States
  const [showOrderMsgModal, setShowOrderMsgModal] = useState(false);
  const [messagingOrder, setMessagingOrder] = useState<Order | null>(null);
  const [orderMsgText, setOrderMsgText] = useState('');
  const [isSendingOrderMsg, setIsSendingOrderMsg] = useState(false);

  const handleOpenSendMessageModal = (order: Order) => {
    setMessagingOrder(order);
    setOrderMsgText(`Hello! Regarding your order #${order.id} (${order.gameName} - ${order.packageName}): `);
    setShowOrderMsgModal(true);
  };

  const handleSendOrderMessageSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messagingOrder) return;
    if (!orderMsgText.trim()) {
      showToast('Please type a message to send.', 'error');
      return;
    }

    setIsSendingOrderMsg(true);
    try {
      const recipientId = messagingOrder.customerEmail || messagingOrder.userId || 'guest';
      await sendChatMessage(orderMsgText.trim(), 'admin', recipientId, messagingOrder.customerEmail);
      showToast(`Text message sent to ${messagingOrder.customerEmail}!`, 'success');
      setShowOrderMsgModal(false);
      setOrderMsgText('');
    } catch (err) {
      showToast('Failed to send message.', 'error');
    } finally {
      setIsSendingOrderMsg(false);
    }
  };

  const handleOpenCreatePromo = () => {
    setEditingPromo(null);
    setFormPromoCode('');
    setFormPromoType('permanent');
    setFormDiscountType('percentage');
    setFormDiscountValue(10);
    setFormMinOrderAmount(0);
    setFormMaxDiscountAmount(0);
    
    const now = new Date();
    const future = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    setFormStartDate(now.toISOString().slice(0, 16));
    setFormEndDate(future.toISOString().slice(0, 16));
    setFormMaxUses(1);
    setFormPromoActive(true);
    setShowPromoModal(true);
  };

  const handleOpenEditPromo = (promo: PromoCode) => {
    setEditingPromo(promo);
    setFormPromoCode(promo.code);
    setFormPromoType(promo.type);
    setFormDiscountType(promo.discountType);
    setFormDiscountValue(promo.discountValue);
    setFormMinOrderAmount(promo.minOrderAmount || 0);
    setFormMaxDiscountAmount(promo.maxDiscountAmount || 0);
    setFormStartDate(promo.startDate ? new Date(promo.startDate).toISOString().slice(0, 16) : '');
    setFormEndDate(promo.endDate ? new Date(promo.endDate).toISOString().slice(0, 16) : '');
    setFormMaxUses(promo.maxUses || 1);
    setFormPromoActive(promo.active);
    setShowPromoModal(true);
  };

  const handleSavePromoCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formPromoCode.trim()) {
      showToast('Please enter a promo code name', 'error');
      return;
    }
    if (formDiscountValue <= 0) {
      showToast('Discount value must be greater than 0', 'error');
      return;
    }
    if (formPromoType === 'limited_time') {
      if (!formStartDate || !formEndDate) {
        showToast('Please set both start and end date for limited-time promo code', 'error');
        return;
      }
      if (new Date(formStartDate) >= new Date(formEndDate)) {
        showToast('End date must be after start date', 'error');
        return;
      }
    }

    setIsSavingPromo(true);
    try {
      const payload: PromoCode = {
        id: editingPromo ? editingPromo.id : 'PROMO-' + Date.now(),
        code: formPromoCode.trim().toUpperCase(),
        type: formPromoType,
        discountType: formDiscountType,
        discountValue: Number(formDiscountValue),
        minOrderAmount: formMinOrderAmount > 0 ? Number(formMinOrderAmount) : undefined,
        maxDiscountAmount: formMaxDiscountAmount > 0 ? Number(formMaxDiscountAmount) : undefined,
        startDate: formPromoType === 'limited_time' ? new Date(formStartDate).toISOString() : undefined,
        endDate: formPromoType === 'limited_time' ? new Date(formEndDate).toISOString() : undefined,
        usageCount: editingPromo ? editingPromo.usageCount : 0,
        maxUses: formPromoType === 'one_time' ? 1 : (formMaxUses > 0 ? Number(formMaxUses) : undefined),
        usedByUsers: editingPromo ? editingPromo.usedByUsers || [] : [],
        active: formPromoActive,
        createdAt: editingPromo ? editingPromo.createdAt : new Date().toISOString()
      };

      const success = await savePromoCode(payload);
      if (success) {
        setShowPromoModal(false);
      }
    } finally {
      setIsSavingPromo(false);
    }
  };

  const handleTogglePromoActive = async (promo: PromoCode) => {
    const updated = { ...promo, active: !promo.active };
    await savePromoCode(updated);
  };

  const handleDeletePromo = async (promo: PromoCode) => {
    if (window.confirm(`Are you sure you want to delete promo code "${promo.code}"?`)) {
      await deletePromoCode(promo.id);
    }
  };

  // Filtered Promo Codes
  const filteredPromoCodes = useMemo(() => {
    return (promoCodes || []).filter(p => {
      const matchesType = promoTypeFilter === 'All' || p.type === promoTypeFilter;
      const q = promoSearchQuery.toLowerCase().trim();
      const matchesQuery = !q || p.code.toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [promoCodes, promoTypeFilter, promoSearchQuery]);

  // Orders Tab filters
  const [orderStatusFilter, setOrderStatusFilter] = useState<'All' | OrderStatus>('All');
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({});

  // User Management states
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [revealedUserPasswords, setRevealedUserPasswords] = useState<Record<string, boolean>>({});
  const [showEditUserModal, setShowEditUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editUserName, setEditUserName] = useState('');
  const [editUserEmail, setEditUserEmail] = useState('');
  const [editUserPhone, setEditUserPhone] = useState('');
  const [editUserPassword, setEditUserPassword] = useState('');
  const [editUserBalance, setEditUserBalance] = useState<number>(0);
  const [editUserPhoto, setEditUserPhoto] = useState('');
  const [isSavingUser, setIsSavingUser] = useState(false);
  const [editUserTab, setEditUserTab] = useState<'info' | 'orders' | 'topups'>('info');

  const handleOpenEditUser = (user: User) => {
    setEditingUser(user);
    setEditUserName(user.name || '');
    setEditUserEmail(user.email || '');
    setEditUserPhone(user.whatsapp ? String(user.whatsapp) : (user.phone ? String(user.phone) : ''));
    setEditUserPassword(user.password || '');
    setEditUserBalance(Number(user.walletBalance) || 0);
    setEditUserPhoto(user.photo || user.avatar || '');
    setEditUserTab('info');
    setShowEditUserModal(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setIsSavingUser(true);
    try {
      const updates: Partial<User> = {
        name: editUserName.trim(),
        email: editUserEmail.trim(),
        whatsapp: editUserPhone.trim(),
        phone: editUserPhone.trim(),
        password: editUserPassword.trim(),
        walletBalance: Number(editUserBalance) || 0,
        photo: editUserPhoto,
        avatar: editUserPhoto
      };
      await adminUpdateUser(editingUser.id, updates);
      setShowEditUserModal(false);
      setEditingUser(null);
    } finally {
      setIsSavingUser(false);
    }
  };

  const handleDeleteUser = async (user: User) => {
    if (window.confirm(`Are you sure you want to delete user "${user.name}" (${user.email})? This action cannot be undone.`)) {
      await adminDeleteUser(user.id);
      if (editingUser?.id === user.id) {
        setShowEditUserModal(false);
        setEditingUser(null);
      }
    }
  };

  const filteredUsers = useMemo(() => {
    if (!userSearchQuery.trim()) return users;
    const q = userSearchQuery.toLowerCase().trim();
    return users.filter(u => 
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.whatsapp && String(u.whatsapp).toLowerCase().includes(q)) ||
      (u.phone && String(u.phone).toLowerCase().includes(q)) ||
      u.id.toLowerCase().includes(q)
    );
  }, [users, userSearchQuery]);

  const totalUserBalances = useMemo(() => {
    return users.reduce((acc, u) => acc + (Number(u.walletBalance) || 0), 0);
  }, [users]);

  // Chat Tab states
  const [selectedUserEmail, setSelectedUserEmail] = useState<string>('');
  const [replyText, setReplyText] = useState('');

  // Admin Internal Chat states
  const [selectedChatAdminId, setSelectedChatAdminId] = useState<string>('all');
  const [adminChatInput, setAdminChatInput] = useState('');
  const [adminChatImage, setAdminChatImage] = useState('');
  
  const handleSendAdminChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminChatInput.trim() && !adminChatImage) return;
    
    // @ts-ignore
    await sendAdminChatMessage({
      senderId: currentAdmin?.id || 'admin',
      senderName: currentAdmin?.username || 'Admin',
      senderRole: currentAdmin?.role || 'Staff',
      recipientId: selectedChatAdminId,
      text: adminChatInput.trim(),
      image: adminChatImage
    });
    setAdminChatInput('');
    setAdminChatImage('');
  };

  const filteredAdminChats = useMemo(() => {
    return adminChats.filter(msg => {
      if (selectedChatAdminId === 'all') {
        return msg.recipientId === 'all' || !msg.recipientId;
      } else {
        return (msg.senderId === currentAdmin?.id && msg.recipientId === selectedChatAdminId) ||
               (msg.senderId === selectedChatAdminId && msg.recipientId === currentAdmin?.id);
      }
    });
  }, [adminChats, selectedChatAdminId, currentAdmin?.id]);

  // Edit Product Modal & Catalog filters
  const [editingProduct, setEditingProduct] = useState<Game | null>(null);
  const [productSearchQuery, setProductSearchQuery] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('All');

  // Add Product Modal
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [newGameName, setNewGameName] = useState('');
  const [newGameCategory, setNewGameCategory] = useState('Top Up');
  const [newGameImage, setNewGameImage] = useState('');
  const [newGamePackages, setNewGamePackages] = useState<GamePackage[]>([
    { id: 'p1', label: '100 Diamonds', price: 85, bonus: '+10 Bonus' },
    { id: 'p2', label: '310 Diamonds', price: 250, bonus: '+35 Bonus' }
  ]);
  const [newPkgLabel, setNewPkgLabel] = useState('');
  const [newPkgPrice, setNewPkgPrice] = useState<number>(0);
  const [newPkgBonus, setNewPkgBonus] = useState('');

  // Add Admin Modal
  const [showAddAdminModal, setShowAddAdminModal] = useState(false);
  const [newAdminUsername, setNewAdminUsername] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [newAdminRole, setNewAdminRole] = useState<'SuperAdmin' | 'Staff'>('Staff');

  // Balance Adjustment Modal/Form
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [adjustEmail, setAdjustEmail] = useState('');
  const [adjustAmount, setAdjustAmount] = useState<number>(100);
  const [adjustType, setAdjustType] = useState<'add' | 'deduct'>('add');
  const [adjustReason, setAdjustReason] = useState('Promotional Bonus');


  // Analytics Metrics
  const metrics = useMemo(() => {
    const totalRev = orders
      .filter((o) => o.status === 'Completed' || o.status === 'Processing')
      .reduce((sum, o) => sum + (Number(o.price) || 0), 0);

    const pendingOrdersCount = orders.filter((o) => o.status === 'Pending' || o.status === 'Verifying Payment').length;
    const pendingTopupsCount = walletTopups.filter((t) => t.status === 'Pending').length;

    return {
      totalRevenue: totalRev,
      totalOrders: orders.length,
      pendingOrders: pendingOrdersCount,
      pendingTopups: pendingTopupsCount,
      totalUsers: users.length,
      totalGames: games.length
    };
  }, [orders, walletTopups, users, games]);

  // Analytics Chart Data
  const revenueChartData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return days.map((d, i) => ({
      day: d,
      revenue: Math.floor((metrics.totalRevenue / 7) * (0.6 + (i * 0.15))),
      orders: Math.floor((orders.length / 7) * (0.7 + (i * 0.12)))
    }));
  }, [metrics.totalRevenue, orders.length]);

  const categoryDistribution = useMemo(() => {
    const map: Record<string, number> = {};
    games.forEach((g) => {
      const cat = g.category || 'Top Up';
      map[cat] = (map[cat] || 0) + 1;
    });
    return Object.entries(map).map(([name, value], i) => ({
      name,
      value,
      color: ['#6366f1', '#06b6d4', '#ec4899', '#f59e0b', '#10b981'][i % 5]
    }));
  }, [games]);

  // Product categories list
  const productCategories = useMemo(() => {
    const set = new Set<string>();
    games.forEach((g) => {
      if (g.category) set.add(g.category.trim());
    });
    return ['All', ...Array.from(set)];
  }, [games]);

  // Filtered Products for Catalog Management
  const filteredProducts = useMemo(() => {
    return games.filter((game) => {
      const matchesCategory =
        productCategoryFilter === 'All' ||
        (game.category && game.category.toLowerCase().trim() === productCategoryFilter.toLowerCase().trim());
      const q = productSearchQuery.toLowerCase().trim();
      const matchesQuery =
        !q ||
        (game.name && game.name.toLowerCase().includes(q)) ||
        (game.category && game.category.toLowerCase().includes(q)) ||
        (game.packages && game.packages.some((p) => (p.label || p.name || '').toLowerCase().includes(q)));

      return matchesCategory && matchesQuery;
    });
  }, [games, productCategoryFilter, productSearchQuery]);

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesStatus = orderStatusFilter === 'All' || order.status === orderStatusFilter;
      const q = orderSearchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        order.id.toLowerCase().includes(q) ||
        order.gameName.toLowerCase().includes(q) ||
        order.customerEmail.toLowerCase().includes(q) ||
        order.customerWhatsapp.includes(q) ||
        (order.transactionId && order.transactionId.toLowerCase().includes(q)) ||
        order.userId.toLowerCase().includes(q);

      return matchesStatus && matchesSearch;
    });
  }, [orders, orderStatusFilter, orderSearchQuery]);

  // Chat sessions grouped by user
  const chatSessions = useMemo(() => {
    const map: Record<string, { userId: string; userName: string; lastMsg: string; time: string; count: number }> = {};
    chats.forEach((c) => {
      const id = c.userId || 'guest';
      if (!map[id]) {
        map[id] = {
          userId: id,
          userName: c.userName || id,
          lastMsg: c.text,
          time: c.timestamp,
          count: 1
        };
      } else {
        map[id].lastMsg = c.text;
        map[id].time = c.timestamp;
        map[id].count += 1;
      }
    });
    return Object.values(map).reverse();
  }, [chats]);

  // Active chat session
  const activeSessionMessages = useMemo(() => {
    if (!selectedUserEmail && chatSessions.length > 0) {
      return chats.filter((c) => c.userId === chatSessions[0].userId);
    }
    return chats.filter((c) => c.userId === selectedUserEmail);
  }, [chats, selectedUserEmail, chatSessions]);


  const handleSendAdminReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;

    const targetUser = selectedUserEmail || chatSessions[0]?.userId || 'customer';
    await sendChatMessage(replyText.trim(), 'admin', targetUser, 'Admin Rahin');
    setReplyText('');
    showToast('Reply dispatched to user!', 'success');
  };

  const handleAddProductPackage = () => {
    if (!newPkgLabel.trim() || !newPkgPrice) {
      showToast('Please enter package name and price', 'error');
      return;
    }
    const newPkg: GamePackage = {
      id: `p-${Date.now()}`,
      label: newPkgLabel.trim(),
      price: Number(newPkgPrice),
      bonus: newPkgBonus.trim() || undefined
    };
    setNewGamePackages((prev) => [...prev, newPkg]);
    setNewPkgLabel('');
    setNewPkgPrice(0);
    setNewPkgBonus('');
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGameName.trim()) {
      showToast('Please enter game name', 'error');
      return;
    }
    if (newGamePackages.length === 0) {
      showToast('Please add at least one recharge package', 'error');
      return;
    }

    await addGame({
      name: newGameName.trim(),
      category: newGameCategory,
      image: newGameImage.trim() || 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600&auto=format&fit=crop&q=80',
      packages: newGamePackages,
      isFeatured: true
    });

    setShowAddProductModal(false);
    setNewGameName('');
    setNewGameImage('');
    setNewGamePackages([
      { id: 'p1', label: '100 Diamonds', price: 85, bonus: '+10 Bonus' },
      { id: 'p2', label: '310 Diamonds', price: 250, bonus: '+35 Bonus' }
    ]);
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminUsername.trim() || !newAdminPassword) {
      showToast('Please enter both username and password', 'error');
      return;
    }
    const allowedCreatable = getCreatableRolesForActor(userRole);
    if (allowedCreatable.length === 0) {
      showToast('Your role does not have permissions to add staff accounts.', 'error');
      return;
    }
    const targetRole = allowedCreatable.includes(newAdminRole as any) ? newAdminRole : allowedCreatable[0];
    const success = await addNewAdmin({
      username: newAdminUsername.trim(),
      password: newAdminPassword,
      role: targetRole
    });
    if (success) {
      setShowAddAdminModal(false);
      setNewAdminUsername('');
      setNewAdminPassword('');
    }
  };

  const handleManualAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (roleRank !== 1 && roleRank !== 2) {
      showToast('You do not have permission to manually adjust balances.', 'error');
      return;
    }
    if (!adjustEmail.trim() || !adjustAmount || adjustAmount <= 0) {
      showToast('Please specify valid user email and positive amount', 'error');
      return;
    }
    const ok = await adjustUserBalance(adjustEmail.trim(), Number(adjustAmount), adjustType, adjustReason.trim());
    if (ok) {
      setShowAdjustModal(false);
      setAdjustEmail('');
      setAdjustAmount(100);
      setAdjustReason('');
    }
  };

  return (
    <div className="space-y-8 py-6 max-w-7xl mx-auto">
      {/* Top Header & Session Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/40 text-indigo-400 flex items-center justify-center font-bold">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-white">
                Admin Control Center
              </h1>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-black uppercase border ${getRoleBadgeClass(userRole)}`}>
                {roleDisplayName}
              </span>
            </div>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              Logged in as: <strong className="text-indigo-400">{currentAdmin?.username || 'Rahin'}</strong> • {getRoleDescription(userRole)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {backupDiagnostics.isUsingSheetsPrimary ? (
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-mono">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
              <span>Google Sheets Failover: Active</span>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>
                {backupDiagnostics.firebaseStatus === 'connecting'
                  ? 'Firebase Firestore: Connecting'
                  : 'Firebase Firestore: Live'}
              </span>
            </div>
          )}
          <button
            onClick={logoutAdmin}
            className="px-4 py-2 rounded-xl bg-rose-600/15 border border-rose-500/30 text-rose-400 hover:bg-rose-600 hover:text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* Admin Tab Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none border-b border-slate-800">
        {[
          { id: 'analytics', label: 'Analytics & Overview', icon: LayoutDashboard },
          { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingBag, badge: metrics.pendingOrders },
          { id: 'products', label: `Products (${games.length})`, icon: Package },
          { id: 'users', label: `Users (${users?.length || 0})`, icon: Users },
          { id: 'promocodes', label: `Promo Codes (${promoCodes?.length || 0})`, icon: Tag },
          { id: 'wallet', label: `Wallet & Topups`, icon: Wallet, badge: metrics.pendingTopups },
          { id: 'admins', label: `Staff & Admins (${admins.length})`, icon: ShieldCheck },
          { id: 'chat', label: 'Live Support Desk', icon: MessageSquare },
          { id: 'adminchat', label: 'Internal Staff Chat', icon: Users },
          { id: 'privacy', label: 'Privacy Policy', icon: FileText },
          { id: 'payment', label: 'Payment Methods & Numbers', icon: PhoneCall },
          { id: 'sheets_backup', label: 'Google Sheets Backup', icon: FileSpreadsheet }
        ]
        .filter((tab) => isTabAllowedForRole(tab.id, userRole))
        .map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex items-center gap-2.5 shrink-0 cursor-pointer ${
                active
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                  : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {Boolean(tab.badge && tab.badge > 0) && (
                <span className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 font-bold text-[10px] flex items-center justify-center ml-1 animate-pulse">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: ANALYTICS & OVERVIEW */}
      {activeTab === 'analytics' && (
        <div className="space-y-8">
          {/* Key Metric Blocks */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-1">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Total Revenue</span>
              <p className="text-2xl sm:text-3xl font-black text-white font-mono">৳{metrics.totalRevenue}</p>
              <span className="text-[10px] text-emerald-400 font-bold">+18% this week</span>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-1">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Total Orders</span>
              <p className="text-2xl sm:text-3xl font-black text-white font-mono">{metrics.totalOrders}</p>
              <span className="text-[10px] text-indigo-400 font-bold">Processed</span>
            </div>

            <div className="bg-slate-900 border border-amber-500/30 bg-amber-950/10 rounded-3xl p-5 space-y-1">
              <span className="text-[10px] font-black uppercase tracking-widest text-amber-400">Pending Orders</span>
              <p className="text-2xl sm:text-3xl font-black text-amber-300 font-mono">{metrics.pendingOrders}</p>
              <span className="text-[10px] text-amber-500 font-bold">Needs verification</span>
            </div>

            <div className="bg-slate-900 border border-indigo-500/30 bg-indigo-950/10 rounded-3xl p-5 space-y-1">
              <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">Wallet Requests</span>
              <p className="text-2xl sm:text-3xl font-black text-indigo-300 font-mono">{metrics.pendingTopups}</p>
              <span className="text-[10px] text-indigo-400 font-bold">Awaiting credit</span>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-1">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Registered Users</span>
              <p className="text-2xl sm:text-3xl font-black text-white font-mono">{metrics.totalUsers}</p>
              <span className="text-[10px] text-slate-400 font-bold">In database</span>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-1">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Catalog Games</span>
              <p className="text-2xl sm:text-3xl font-black text-white font-mono">{metrics.totalGames}</p>
              <span className="text-[10px] text-slate-400 font-bold">Online titles</span>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Revenue Trend Area Chart */}
            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-white">Daily Revenue Volume (৳)</h3>
                <span className="text-xs text-indigo-400 font-bold">Estimated Trend</span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenueChartData}>
                    <defs>
                      <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="day" stroke="#64748b" textAnchor="middle" />
                    <YAxis stroke="#64748b" />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                      formatter={(val: any) => [`৳${val}`, 'Revenue']}
                    />
                    <Area type="monotone" dataKey="revenue" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#revGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Category Breakdown Pie */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
              <h3 className="text-base font-black text-white">Category Distribution</h3>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={categoryDistribution} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70}>
                      {categoryDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5 text-xs">
                {categoryDistribution.map((c) => (
                  <div key={c.name} className="flex items-center justify-between text-slate-400">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                      <span>{c.name}</span>
                    </div>
                    <span className="font-mono font-bold text-white">{c.value} titles</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ORDERS MANAGEMENT */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          {/* Controls Bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="text"
                value={orderSearchQuery}
                onChange={(e) => setOrderSearchQuery(e.target.value)}
                placeholder="Search orders, TrxID, emails..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-xl text-white text-xs focus:outline-none"
              />
            </div>

            {/* Status Filter buttons */}
            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 text-[11px] font-bold uppercase">
              {(['All', 'Verifying Payment', 'Pending', 'Processing', 'Completed', 'Cancelled', 'Failed'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setOrderStatusFilter(st)}
                  className={`px-3.5 py-2 rounded-xl transition-all ${
                    orderStatusFilter === st
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-950/80 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Orders Table / Cards */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/80 border-b border-slate-800 uppercase font-black text-slate-400 text-[10px] tracking-wider">
                  <tr>
                    <th className="p-4">Order ID & Date</th>
                    <th className="p-4">Product & Package</th>
                    <th className="p-4">Customer Info</th>
                    <th className="p-4">Target Credentials</th>
                    <th className="p-4">Payment & Trx</th>
                    <th className="p-4">Status & Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {filteredOrders.length > 0 ? (
                    filteredOrders.map((order) => {
                      const isRevealed = revealedSecrets[order.id];
                      return (
                        <tr key={order.id} className="hover:bg-slate-800/40 transition-colors">
                          {/* Order ID & Date */}
                          <td className="p-4 align-top">
                            <p className="font-mono font-black text-indigo-400 text-sm">{order.id}</p>
                            <p className="text-slate-500 font-mono mt-1 text-[10px]">
                              {new Date(order.date).toLocaleString()}
                            </p>
                          </td>

                          {/* Product & Package */}
                          <td className="p-4 align-top">
                            <p className="font-bold text-white text-sm">{order.gameName}</p>
                            <p className="text-slate-400 text-xs">{order.packageName}</p>
                            <p className="text-indigo-400 font-mono font-bold mt-1 text-sm">৳{order.price}</p>
                          </td>

                          {/* Customer Info */}
                          <td className="p-4 align-top">
                            <p className="text-white font-medium">{order.customerEmail}</p>
                            <p className="text-slate-400 font-mono mt-0.5">{order.customerWhatsapp}</p>
                          </td>

                          {/* Target Credentials */}
                          <td className="p-4 align-top font-mono">
                            {order.birthdayName ? (
                              <div className="space-y-1 bg-slate-950/60 p-2 rounded-xl border border-slate-800">
                                <p className="text-slate-300">Name: {order.birthdayName}</p>
                                {order.birthdayNickname && <p className="text-slate-400">Nick: {order.birthdayNickname}</p>}
                                {order.birthdayNote && <p className="text-slate-400 truncate max-w-[150px]" title={order.birthdayNote}>Note: {order.birthdayNote}</p>}
                                {order.birthdayPhoto && (
                                  <a href={order.birthdayPhoto} target="_blank" rel="noreferrer" className="text-indigo-400 hover:underline">View Photo</a>
                                )}
                              </div>
                            ) : order.robloxEmail ? (
                              <div className="space-y-1 bg-slate-950/60 p-2 rounded-xl border border-slate-800">
                                <p className="text-slate-300">Login: {order.robloxEmail}</p>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-slate-400">Pass:</span>
                                  <span className="text-white font-bold">
                                    {isRevealed ? order.robloxPass : '••••••••'}
                                  </span>
                                  <button
                                    onClick={() =>
                                      setRevealedSecrets((prev) => ({
                                        ...prev,
                                        [order.id]: !isRevealed
                                      }))
                                    }
                                    className="text-indigo-400 hover:text-indigo-300 ml-1"
                                    title="Toggle show password"
                                  >
                                    {isRevealed ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                                  </button>
                                </div>
                                {order.secretCode && (
                                  <p className="text-amber-400 text-[10px]">2FA: {order.secretCode}</p>
                                )}
                              </div>
                            ) : order.userId === order.customerEmail ? (
                              <div className="bg-slate-950/60 p-2 rounded-xl border border-slate-800">
                                <p className="text-slate-300">Delivery Email Only</p>
                              </div>
                            ) : (
                              <div>
                                <p className="text-white font-bold">UID: {order.userId}</p>
                                {order.zoneId && <p className="text-slate-400">Zone: {order.zoneId}</p>}
                              </div>
                            )}
                          </td>

                          {/* Payment & Trx */}
                          <td className="p-4 align-top font-mono">
                            <p className="text-white font-bold">{order.paymentMethod}</p>
                            <p className="text-indigo-400 text-[11px] font-bold mt-0.5">
                              {order.transactionId || order.trxId || 'None'}
                            </p>
                            {order.walletRefunded && (
                              <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[9px] font-black uppercase">
                                Refunded to Wallet
                              </span>
                            )}
                          </td>

                          {/* Status & Actions */}
                          <td className="p-4 align-top">
                            <div className="space-y-2">
                              <select
                                value={order.status}
                                onChange={(e) => updateOrderStatus(order.id, e.target.value as any)}
                                className={`px-3 py-1.5 rounded-xl font-black uppercase text-[10px] border focus:outline-none cursor-pointer ${
                                  order.status === 'Completed'
                                    ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-400'
                                    : order.status === 'Processing'
                                    ? 'bg-indigo-950/60 border-indigo-500/40 text-indigo-400'
                                    : order.status === 'Pending'
                                    ? 'bg-sky-950/60 border-sky-500/40 text-sky-400'
                                    : order.status === 'Failed' || order.status === 'Cancelled' || order.status === 'Rejected'
                                    ? 'bg-rose-950/60 border-rose-500/40 text-rose-400'
                                    : 'bg-amber-950/60 border-amber-500/40 text-amber-400'
                                }`}
                              >
                                <option value="Verifying Payment">Verifying Payment</option>
                                <option value="Pending">Pending</option>
                                <option value="Processing">Processing</option>
                                <option value="Completed">Completed</option>
                                <option value="Cancelled">Cancelled</option>
                                <option value="Failed">Failed</option>
                              </select>

                              {/* Quick Action buttons */}
                              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                <button
                                  onClick={() => handleOpenSendMessageModal(order)}
                                  className="px-2.5 py-1 rounded-lg bg-sky-600/20 hover:bg-sky-600 text-sky-300 hover:text-white border border-sky-500/30 font-bold text-[10px] uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-all shrink-0"
                                  title="Send Text Message to Customer"
                                >
                                  <Send className="w-3 h-3" />
                                  <span>Send Text</span>
                                </button>
                                {order.status === 'Verifying Payment' && (
                                  <button
                                    onClick={() => updateOrderStatus(order.id, 'Pending', 'Payment verified. Ready for top-up.')}
                                    className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold text-[10px] uppercase cursor-pointer"
                                    title="Mark Payment Verified (Pending)"
                                  >
                                    Verify
                                  </button>
                                )}
                                {(order.status === 'Pending' || order.status === 'Verifying Payment') && (
                                  <button
                                    onClick={() => updateOrderStatus(order.id, 'Processing', 'Payment verified. Dispatching.')}
                                    className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] uppercase cursor-pointer"
                                    title="Mark Processing"
                                  >
                                    Process
                                  </button>
                                )}
                                {order.status !== 'Completed' && order.status !== 'Cancelled' && order.status !== 'Failed' && (
                                  <button
                                    onClick={() => updateOrderStatus(order.id, 'Completed', 'Order completed and delivered.')}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] uppercase cursor-pointer"
                                    title="Mark Completed"
                                  >
                                    Done
                                  </button>
                                )}
                                {order.status !== 'Cancelled' && order.status !== 'Completed' && order.status !== 'Failed' && (
                                  <button
                                    onClick={() => updateOrderStatus(order.id, 'Cancelled')}
                                    className="px-2.5 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 font-bold text-[10px] uppercase cursor-pointer"
                                    title="Cancel Order (Refunds wallet if paid via Unika Wallet)"
                                  >
                                    Cancel
                                  </button>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-500">
                        No orders match your filter criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PRODUCTS & GAMES MANAGEMENT */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-white">Catalog Inventory ({games.length} Games)</h2>
              <p className="text-slate-400 text-xs">Manage games, edit prices, update currency packages, and toggle visibility.</p>
            </div>
            <button
              onClick={() => setShowAddProductModal(true)}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-indigo-600/20 cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Product</span>
            </button>
          </div>

          {/* Search & Category Filter Bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-5 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl">
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="text"
                value={productSearchQuery}
                onChange={(e) => setProductSearchQuery(e.target.value)}
                placeholder="Search products, category, packages..."
                className="w-full pl-10 pr-8 py-2.5 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-xl text-white text-xs focus:outline-none"
              />
              {productSearchQuery && (
                <button
                  onClick={() => setProductSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 text-[11px] font-bold uppercase">
              {productCategories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setProductCategoryFilter(cat)}
                  className={`px-3.5 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                    productCategoryFilter === cat
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'bg-slate-950/80 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Products Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.length > 0 ? (
              filteredProducts.map((game) => (
                <div
                  key={game.id}
                  className="bg-slate-900 border border-slate-800 rounded-3xl p-5 flex flex-col justify-between shadow-lg relative group hover:border-slate-700 transition-all gap-4"
                >
                  <div className="flex gap-4 items-start">
                    <img
                      src={game.image}
                      alt={game.name}
                      className="w-20 h-24 rounded-2xl object-cover border border-slate-700 shrink-0 bg-slate-800"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600&auto=format&fit=crop&q=80';
                      }}
                    />

                    <div className="flex-1 space-y-1.5 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-full bg-indigo-600/20 text-indigo-400 font-bold text-[9px] uppercase">
                          {game.category}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {game.packages?.length || 0} pkgs
                        </span>
                        {game.badge && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-black uppercase">
                            {game.badge}
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-black text-white truncate" title={game.name}>
                        {game.name}
                      </h3>

                      <p className="text-[11px] text-slate-400 font-mono">
                        {game.packages && game.packages[0] ? `From ৳${game.packages[0].price}` : 'No pricing set'}
                      </p>

                      <div className="flex items-center gap-1.5 pt-1">
                        <button
                          onClick={() => toggleSlider(game.id)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition-all cursor-pointer ${
                            game.isSlider
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          {game.isSlider ? 'Slider ON' : 'Slider OFF'}
                        </button>

                        <button
                          onClick={() => toggleFeatured(game.id)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition-all cursor-pointer ${
                            game.isFeatured
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          {game.isFeatured ? 'Featured' : 'Standard'}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Card Bottom Actions */}
                  <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                    <button
                      onClick={() => setEditingProduct(game)}
                      className="flex-1 py-2 px-3 bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/30 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>Edit Product</span>
                    </button>

                    <button
                      onClick={() => navigateTo('game-detail', game, game.id)}
                      className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors shrink-0 cursor-pointer"
                      title="View in Store"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => {
                        if (confirm(`Delete game "${game.name}"? This will remove it from Firebase Firestore.`)) {
                          deleteGame(game.id);
                        }
                      }}
                      className="p-2 text-slate-500 hover:text-rose-400 hover:bg-slate-800 rounded-xl transition-colors shrink-0 cursor-pointer"
                      title="Delete product"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full py-12 text-center text-slate-500 bg-slate-900 border border-slate-800 rounded-3xl space-y-2">
                <p className="text-base font-bold text-slate-400">No products found matching "{productSearchQuery}"</p>
                <p className="text-xs">Try adjusting your search query or category filter.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: USERS MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-white">Registered Users ({users.length})</h2>
              <p className="text-slate-400 text-xs">View full customer profiles, edit user details, passwords & wallet balances.</p>
            </div>

            {/* Search Input */}
            <div className="relative max-w-xs w-full">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={userSearchQuery}
                onChange={(e) => setUserSearchQuery(e.target.value)}
                placeholder="Search name, email, phone..."
                className="w-full pl-9 pr-8 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
              />
              {userSearchQuery && (
                <button
                  onClick={() => setUserSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Quick Stats Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Users</p>
                <p className="text-xl font-black text-white">{users.length}</p>
              </div>
              <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl">
                <Users className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total User Balances</p>
                <p className="text-xl font-black text-emerald-400">৳{totalUserBalances.toLocaleString()}</p>
              </div>
              <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl">
                <Wallet className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total User Orders</p>
                <p className="text-xl font-black text-amber-400">{orders.length}</p>
              </div>
              <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl">
                <ShoppingBag className="w-5 h-5" />
              </div>
            </div>
          </div>
          
          <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-slate-950/50 border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px]">User Profile</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px]">Contact Info</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px]">Password</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px]">Joined</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px] text-right">Wallet Balance</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px] text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {filteredUsers.map((u) => {
                    const isPassRevealed = !!revealedUserPasswords[u.id];
                    const userPhoto = u.photo || u.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + u.name;

                    return (
                      <tr key={u.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={userPhoto}
                              alt={u.name}
                              className="w-10 h-10 rounded-full object-cover border border-slate-700 bg-slate-950 shrink-0"
                            />
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="text-white font-bold">{u.name}</p>
                                <span className="text-[9px] font-mono bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700">
                                  {u.id}
                                </span>
                              </div>
                              <p className="text-slate-400 text-xs font-mono">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-slate-300 font-mono text-xs">
                          {u.whatsapp || u.phone || '-'}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-slate-300">
                              {isPassRevealed ? (u.password || '(No pass set)') : '••••••••'}
                            </span>
                            {u.password && (
                              <button
                                type="button"
                                onClick={() => setRevealedUserPasswords(prev => ({ ...prev, [u.id]: !prev[u.id] }))}
                                className="text-slate-500 hover:text-indigo-400 p-1 rounded hover:bg-slate-800 transition-colors"
                                title={isPassRevealed ? "Hide Password" : "Show Password"}
                              >
                                {isPassRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="p-4 text-slate-400 text-xs">
                          {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : (u.joinDate || '-')}
                        </td>
                        <td className="p-4 text-right">
                          <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 rounded-lg font-bold font-mono text-sm border border-emerald-500/20">
                            ৳{u.walletBalance || 0}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleOpenEditUser(u)}
                              className="px-3 py-1.5 bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600 hover:text-white border border-indigo-500/30 rounded-lg font-bold text-[10px] uppercase tracking-wider transition-all flex items-center gap-1 cursor-pointer"
                              title="Edit User Info"
                            >
                              <Edit className="w-3 h-3" />
                              <span>Edit / View</span>
                            </button>

                            {(roleRank === 1 || roleRank === 2) && (
                              <button
                                onClick={() => {
                                  setAdjustEmail(u.email);
                                  setShowAdjustModal(true);
                                }}
                                className="px-2.5 py-1.5 bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600 hover:text-white border border-emerald-500/30 rounded-lg font-bold text-[10px] uppercase tracking-wider transition-all flex items-center gap-1 cursor-pointer"
                                title="Adjust Wallet Balance"
                              >
                                <Zap className="w-3 h-3" />
                                <span>Balance</span>
                              </button>
                            )}

                            <button
                              onClick={() => handleDeleteUser(u)}
                              className="p-1.5 bg-slate-800 text-slate-400 hover:bg-rose-600/20 hover:text-rose-400 border border-slate-700 hover:border-rose-500/30 rounded-lg transition-all cursor-pointer"
                              title="Delete User"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-500">
                        {userSearchQuery ? `No users matching "${userSearchQuery}"` : 'No registered users found.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

            {/* TAB: PROMO CODES MANAGEMENT */}
      {activeTab === 'promocodes' && (
        <div className="space-y-6">
          {/* Header & Primary Action */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-white flex items-center gap-2">
                <Tag className="w-5 h-5 text-indigo-400" />
                <span>Promo Code System ({promoCodes?.length || 0})</span>
              </h2>
              <p className="text-slate-400 text-xs mt-0.5">
                Manage permanent, limited-time (date ranged), and 1-time usage promotional discount codes.
              </p>
            </div>

            <button
              onClick={handleOpenCreatePromo}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Create Promo Code</span>
            </button>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Promo Codes</p>
                <p className="text-2xl font-black text-white mt-1">{promoCodes?.length || 0}</p>
              </div>
              <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl">
                <Ticket className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">1. Permanent Codes</p>
                <p className="text-2xl font-black text-indigo-300 mt-1">
                  {promoCodes?.filter(p => p.type === 'permanent' && p.active).length || 0} Active
                </p>
              </div>
              <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl">
                <InfinityIcon className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400">2. Limited Time Codes</p>
                <p className="text-2xl font-black text-amber-300 mt-1">
                  {promoCodes?.filter(p => p.type === 'limited_time' && p.active).length || 0} Active
                </p>
              </div>
              <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl">
                <Calendar className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-purple-400">3. 1-Time Codes</p>
                <p className="text-2xl font-black text-purple-300 mt-1">
                  {promoCodes?.filter(p => p.type === 'one_time' && p.active).length || 0} Available
                </p>
              </div>
              <div className="p-3 bg-purple-500/10 text-purple-400 rounded-xl">
                <Zap className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto scrollbar-none">
              {(['All', 'permanent', 'limited_time', 'one_time'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setPromoTypeFilter(t)}
                  className={`px-3.5 py-1.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${
                    promoTypeFilter === t
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  {t === 'All' ? 'All Types' : t === 'permanent' ? '1. Permanent' : t === 'limited_time' ? '2. Limited Time' : '3. 1-Time'}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={promoSearchQuery}
                onChange={(e) => setPromoSearchQuery(e.target.value)}
                placeholder="Search promo code..."
                className="w-full pl-9 pr-8 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
              />
              {promoSearchQuery && (
                <button
                  onClick={() => setPromoSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Table of Promo Codes */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-slate-950/60 border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px]">Promo Code</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px]">System Type</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px]">Discount Value</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px]">Validity / Date Window</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px]">Usage Count</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px]">Min Order</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px]">Status</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px] text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {filteredPromoCodes.map((p) => {
                    const isExpired = p.type === 'limited_time' && p.endDate && new Date() > new Date(p.endDate);
                    const isNotStarted = p.type === 'limited_time' && p.startDate && new Date() < new Date(p.startDate);
                    const isExhausted = p.type === 'one_time' && (p.usageCount || 0) >= (p.maxUses || 1);

                    return (
                      <tr key={p.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <span className="px-3 py-1 bg-indigo-500/10 text-indigo-300 font-mono font-black text-sm rounded-xl border border-indigo-500/30 tracking-wider">
                              {p.code}
                            </span>
                          </div>
                        </td>

                        <td className="p-4">
                          {p.type === 'permanent' && (
                            <span className="px-2.5 py-1 bg-indigo-500/10 text-indigo-400 rounded-lg text-xs font-bold border border-indigo-500/20 flex items-center gap-1.5 w-fit">
                              <InfinityIcon className="w-3.5 h-3.5" />
                              <span>Permanent</span>
                            </span>
                          )}
                          {p.type === 'limited_time' && (
                            <span className="px-2.5 py-1 bg-amber-500/10 text-amber-400 rounded-lg text-xs font-bold border border-amber-500/20 flex items-center gap-1.5 w-fit">
                              <Calendar className="w-3.5 h-3.5" />
                              <span>Limited Time</span>
                            </span>
                          )}
                          {p.type === 'one_time' && (
                            <span className="px-2.5 py-1 bg-purple-500/10 text-purple-400 rounded-lg text-xs font-bold border border-purple-500/20 flex items-center gap-1.5 w-fit">
                              <Zap className="w-3.5 h-3.5" />
                              <span>1-Time Use</span>
                            </span>
                          )}
                        </td>

                        <td className="p-4">
                          <span className="font-mono font-bold text-emerald-400 text-sm">
                            {p.discountType === 'percentage' ? `${p.discountValue}% OFF` : `৳${p.discountValue} OFF`}
                          </span>
                          {p.discountType === 'percentage' && p.maxDiscountAmount ? (
                            <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                              Max ৳{p.maxDiscountAmount} cap
                            </p>
                          ) : null}
                        </td>

                        <td className="p-4 text-xs font-mono">
                          {p.type === 'permanent' && (
                            <span className="text-slate-400">Always Valid</span>
                          )}
                          {p.type === 'limited_time' && (
                            <div className="space-y-0.5">
                              <p className="text-slate-300">
                                <strong className="text-slate-500">From:</strong> {p.startDate ? new Date(p.startDate).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : 'Now'}
                              </p>
                              <p className="text-slate-300">
                                <strong className="text-slate-500">To:</strong> {p.endDate ? new Date(p.endDate).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : 'No End'}
                              </p>
                              {isExpired && (
                                <span className="text-[10px] text-rose-400 font-bold bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/20">Expired</span>
                              )}
                              {isNotStarted && (
                                <span className="text-[10px] text-amber-400 font-bold bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">Upcoming</span>
                              )}
                            </div>
                          )}
                          {p.type === 'one_time' && (
                            <span className={isExhausted ? 'text-rose-400 font-bold' : 'text-slate-300'}>
                              {isExhausted ? 'Exhausted (Used)' : 'Single Use Available'}
                            </span>
                          )}
                        </td>

                        <td className="p-4 text-xs font-mono text-slate-300">
                          <span className="font-bold text-white">{p.usageCount || 0}</span>
                          {p.type === 'one_time' ? ' / 1' : p.maxUses ? ` / ${p.maxUses}` : ' uses'}
                        </td>

                        <td className="p-4 text-xs font-mono">
                          {p.minOrderAmount ? (
                            <span className="text-amber-400 font-bold">৳{p.minOrderAmount}</span>
                          ) : (
                            <span className="text-slate-500">No Minimum</span>
                          )}
                        </td>

                        <td className="p-4">
                          <button
                            onClick={() => handleTogglePromoActive(p)}
                            className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer border ${
                              p.active
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                                : 'bg-slate-800 text-slate-500 border-slate-700 hover:text-slate-300'
                            }`}
                          >
                            {p.active ? 'Active' : 'Disabled'}
                          </button>
                        </td>

                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleOpenEditPromo(p)}
                              className="p-1.5 bg-slate-800 text-indigo-400 hover:bg-indigo-600 hover:text-white rounded-lg transition-all border border-slate-700 cursor-pointer"
                              title="Edit Promo Code"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => handleDeletePromo(p)}
                              className="p-1.5 bg-slate-800 text-slate-400 hover:bg-rose-600 hover:text-white rounded-lg transition-all border border-slate-700 cursor-pointer"
                              title="Delete Promo Code"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredPromoCodes.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-500">
                        {promoSearchQuery ? `No promo codes matching "${promoSearchQuery}"` : 'No promo codes set up yet. Click "Create Promo Code" to add one.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}


      {/* TAB 4: WALLET & BALANCE ADJUSTMENT */}
      {activeTab === 'wallet' && (
        <div className="space-y-8">
          {/* Support & HR Role Banner */}
          {roleRank === 3 && (
            <div className="p-4 rounded-2xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-between gap-4 text-xs font-mono">
              <div className="flex items-center gap-2 text-sky-300">
                <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
                <span>
                  <strong>Support & HR Role:</strong> You can view topups and draft requests. Complete payment approval requires Manager or Super Admin confirmation.
                </span>
              </div>
              <button
                onClick={() => setShowDraftTopupModal(true)}
                className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-black rounded-xl uppercase tracking-wider cursor-pointer shrink-0"
              >
                + Draft Topup Request
              </button>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-white">Wallet Top-Up Requests & Balances</h2>
              <p className="text-slate-400 text-xs">Verify customer deposits, draft requests, or credit user balances.</p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowDraftTopupModal(true)}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer border border-slate-700"
              >
                <Plus className="w-4 h-4 text-indigo-400" />
                <span>Draft Top-up Request</span>
              </button>

              {(roleRank === 1 || roleRank === 2) && (
                <button
                  onClick={() => setShowAdjustModal(true)}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/20"
                >
                  <Zap className="w-4 h-4" />
                  <span>Manual Balance Adjustment</span>
                </button>
              )}
            </div>
          </div>

          {/* Pending / Draft Top-ups Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" />
                <span>Wallet Top-Up Requests & Drafts ({walletTopups.length})</span>
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/80 border-b border-slate-800 uppercase font-black text-slate-400 text-[10px]">
                  <tr>
                    <th className="p-4">Date</th>
                    <th className="p-4">Customer Email</th>
                    <th className="p-4">Amount</th>
                    <th className="p-4">Platform & TrxID</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {walletTopups.length > 0 ? (
                    walletTopups.map((topup) => (
                      <tr key={topup.id || topup.transactionId} className="hover:bg-slate-800/40">
                        <td className="p-4 text-slate-400 font-mono text-[11px]">
                          {new Date(topup.date).toLocaleDateString()}
                        </td>
                        <td className="p-4 font-bold text-white">
                          {topup.userEmail}
                          {topup.draftByRole && (
                            <span className="block text-[10px] text-purple-400 font-mono font-normal">
                              Drafted by {topup.draftByAdmin} ({topup.draftByRole})
                            </span>
                          )}
                        </td>
                        <td className="p-4 font-mono font-black text-indigo-400 text-sm">৳{topup.amount}</td>
                        <td className="p-4 font-mono">
                          {topup.status === 'Draft' && topup.platform === 'Manual Draft' ? (
                            <span className="text-white font-bold text-xs">{topup.note || 'No reason provided'}</span>
                          ) : (
                            <>
                              <span className="text-white font-bold">{topup.platform}</span> •{' '}
                              <span className="text-slate-400">{topup.transactionId}</span>
                            </>
                          )}
                        </td>
                        <td className="p-4">
                          <span
                            className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${
                              topup.status === 'Completed'
                                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                : topup.status === 'Failed'
                                ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                                : topup.status === 'Draft'
                                ? 'bg-purple-500/15 text-purple-400 border border-purple-500/30'
                                : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                            }`}
                          >
                            {topup.status}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          {topup.status === 'Pending' || topup.status === 'Draft' ? (
                            <div className="flex items-center justify-end gap-2">
                              {roleRank === 1 || roleRank === 2 ? (
                                <button
                                  onClick={() => approveWalletTopup(topup.id || topup.transactionId)}
                                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[10px] uppercase cursor-pointer"
                                >
                                  Approve & Credit
                                </button>
                              ) : (
                                <button
                                  onClick={() => showToast('Draft submitted! Manager or Super Admin approval required to complete payment.', 'info')}
                                  className="px-3 py-1.5 bg-purple-600/20 text-purple-300 border border-purple-500/30 hover:bg-purple-600 hover:text-white rounded-lg font-bold text-[10px] uppercase cursor-pointer"
                                >
                                  Awaiting Approval
                                </button>
                              )}

                              <button
                                onClick={() => updateWalletTopupStatus(topup.id || topup.transactionId, 'Failed')}
                                className="px-3 py-1.5 bg-rose-600/20 text-rose-400 hover:bg-rose-600 hover:text-white rounded-lg font-bold text-[10px] uppercase cursor-pointer"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-slate-500 text-[10px] font-mono">Processed</span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-slate-500 font-mono">
                        No wallet top-up requests or drafts recorded.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: STAFF & ADMINS */}
      {activeTab === 'admins' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-white">Authorized Staff & Admin Hierarchy</h2>
              <p className="text-slate-400 text-xs">
                {roleRank === 1
                  ? 'Super Admin: Full control over all system roles and account actions.'
                  : roleRank === 2
                  ? 'Manager Role: Can add or delete staff accounts of lower rank only (Support & HR, Sales & Support).'
                  : 'Role-based access view.'}
              </p>
            </div>

            {(roleRank === 1 || roleRank === 2) && (
              <button
                onClick={() => {
                  const creatable = getCreatableRolesForActor(userRole);
                  if (creatable.length > 0) {
                    setNewAdminRole(creatable[0]);
                  }
                  setShowAddAdminModal(true);
                }}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/20 shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add Staff Member</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {admins.map((adm) => {
              const isSelf = currentAdmin?.id === adm.id || currentAdmin?.username.toLowerCase() === adm.username.toLowerCase();
              const isHeadAdmin = adm.username.toLowerCase() === 'rahin' || adm.username.toLowerCase() === 'admin';
              const canDeleteThisStaff = canManageStaffRole(userRole, adm.role) && !isSelf && !isHeadAdmin;

              return (
                <div
                  key={adm.id || adm.username}
                  className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-lg flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase border ${getRoleBadgeClass(adm.role)}`}>
                        {getRoleDisplayName(adm.role)}
                      </span>
                      {isHeadAdmin && (
                        <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] font-mono font-bold">
                          Head Admin
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-xl font-black text-white">{adm.username}</h3>
                      <p className="text-xs text-slate-400 font-sans mt-1">
                        {getRoleDescription(adm.role)}
                      </p>
                    </div>

                    <p className="text-xs text-slate-500 font-mono">
                      ID: {adm.id} • Joined {adm.createdAt ? new Date(adm.createdAt).toLocaleDateString() : 'Active'}
                    </p>
                  </div>

                  {!isHeadAdmin && (
                    canDeleteThisStaff ? (
                      <button
                        onClick={() => {
                          if (confirm(`Are you sure you want to remove staff member "${adm.username}" (${getRoleDisplayName(adm.role)})?`)) {
                            deleteAdmin(adm.id);
                          }
                        }}
                        className="w-full py-2 bg-rose-600/10 border border-rose-500/20 hover:bg-rose-600 text-rose-400 hover:text-white rounded-xl font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                      >
                        Delete Staff Account
                      </button>
                    ) : (
                      <div className="w-full py-2 bg-slate-950 border border-slate-800/80 text-slate-500 rounded-xl font-bold text-[10px] uppercase text-center tracking-wider font-mono">
                        {isSelf ? 'Current Active Account' : 'Protected (Equal / Higher Rank)'}
                      </div>
                    )
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 6: SUPPORT CHAT DESK */}
      {activeTab === 'chat' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl min-h-[600px]">
          {/* Chat Sessions List */}
          <div className="lg:col-span-4 border-r border-slate-800 p-4 space-y-3">
            <h3 className="text-sm font-black text-white uppercase tracking-wider px-2">
              User Conversations ({chatSessions.length})
            </h3>

            <div className="space-y-1.5 overflow-y-auto max-h-[500px]">
              {chatSessions.length > 0 ? (
                chatSessions.map((session) => {
                  const isSelected = (selectedUserEmail || chatSessions[0]?.userId) === session.userId;
                  return (
                    <div
                      key={session.userId}
                      onClick={() => setSelectedUserEmail(session.userId)}
                      className={`p-3 rounded-2xl cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-indigo-600 text-white shadow-md'
                          : 'bg-slate-950/60 hover:bg-slate-800 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-black text-xs truncate">{session.userName}</span>
                        <span className={`text-[9px] font-mono ${isSelected ? 'text-indigo-200' : 'text-slate-500'}`}>
                          {new Date(session.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className={`text-xs truncate mt-1 ${isSelected ? 'text-indigo-100' : 'text-slate-400'}`}>
                        {session.lastMsg}
                      </p>
                    </div>
                  );
                })
              ) : (
                <p className="text-xs text-slate-500 p-4 text-center">No chat conversations recorded yet.</p>
              )}
            </div>
          </div>

          {/* Active Chat Thread */}
          <div className="lg:col-span-8 flex flex-col justify-between p-6">
            <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
              <div>
                <h4 className="text-white font-black text-base">
                  Conversation with {selectedUserEmail || chatSessions[0]?.userName || 'Customer'}
                </h4>
                <p className="text-slate-500 text-xs font-mono">Live Unika Support Dispatch</p>
              </div>
            </div>

            {/* Messages Stream */}
            <div className="flex-1 overflow-y-auto py-6 space-y-4 max-h-[420px]">
              {activeSessionMessages.map((msg) => {
                const isAdmin = msg.role === 'admin';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}
                  >
                    <span className="text-[10px] text-slate-500 font-mono mb-1">
                      {isAdmin ? 'Staff (Admin Rahin)' : msg.userName || 'Customer'}
                    </span>
                    <div
                      className={`max-w-md p-4 rounded-2xl text-xs leading-relaxed ${
                        isAdmin
                          ? 'bg-indigo-600 text-white rounded-br-none shadow-md'
                          : 'bg-slate-800 text-slate-200 rounded-bl-none border border-slate-700'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Admin Reply Input */}
            <form onSubmit={handleSendAdminReply} className="flex items-center gap-3 pt-4 border-t border-slate-800">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Type admin reply to customer..."
                className="flex-1 px-4 py-3 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-2xl text-white text-xs focus:outline-none"
              />
              <button
                type="submit"
                disabled={!replyText.trim()}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-2xl font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* INTERNAL STAFF CHAT */}
      {activeTab === 'adminchat' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-6 shadow-xl h-[700px] flex gap-4 overflow-hidden">
          {/* Chat Sidebar */}
          <div className="w-1/3 max-w-[250px] border-r border-slate-800 pr-4 flex flex-col gap-2">
            <h2 className="text-sm font-black text-white uppercase mb-2">Staff Contacts</h2>
            <button
              onClick={() => setSelectedChatAdminId('all')}
              className={`flex items-center gap-3 p-3 rounded-xl transition-all text-left ${selectedChatAdminId === 'all' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800 text-slate-300'}`}
            >
              <div className="w-10 h-10 rounded-full bg-indigo-500/20 text-indigo-100 flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-xs uppercase">Group Chat</p>
                <p className="text-[10px] opacity-70">All Staff Members</p>
              </div>
            </button>
            <div className="h-px bg-slate-800 my-2"></div>
            <div className="overflow-y-auto flex-1 space-y-2 pr-1 scrollbar-thin scrollbar-thumb-slate-700">
              {admins
                .filter(a => a.id !== currentAdmin?.id)
                .sort((a, b) => {
                  const aOnline = adminPresences[a.id] && (Date.now() - new Date(adminPresences[a.id]).getTime() < 30000);
                  const bOnline = adminPresences[b.id] && (Date.now() - new Date(adminPresences[b.id]).getTime() < 30000);
                  return Number(bOnline) - Number(aOnline);
                })
                .map(admin => {
                  const isOnline = adminPresences[admin.id] && (Date.now() - new Date(adminPresences[admin.id]).getTime() < 30000);
                  const active = selectedChatAdminId === admin.id;
                  return (
                    <button
                      key={admin.id}
                      onClick={() => setSelectedChatAdminId(admin.id)}
                      className={`w-full flex items-center gap-3 p-2 rounded-xl transition-all text-left ${active ? 'bg-slate-800 text-white' : 'hover:bg-slate-800/50 text-slate-400'}`}
                    >
                      <div className="relative shrink-0">
                        <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center font-bold text-xs uppercase text-slate-300">
                          {admin.username.charAt(0)}
                        </div>
                        <div className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-slate-900 ${isOnline ? 'bg-emerald-500' : 'bg-slate-600'}`}></div>
                      </div>
                      <div className="overflow-hidden">
                        <p className="font-bold text-xs truncate">{admin.username}</p>
                        <p className="text-[10px] truncate opacity-70">{admin.role}</p>
                      </div>
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Chat Area */}
          <div className="flex-1 flex flex-col min-w-0">
            <div className="border-b border-slate-800 pb-4 mb-4 shrink-0 flex justify-between items-center">
              <div>
                <h3 className="text-lg font-black text-white">
                  {selectedChatAdminId === 'all' 
                    ? 'Group Chat' 
                    : admins.find(a => a.id === selectedChatAdminId)?.username || 'Direct Message'}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {selectedChatAdminId === 'all' 
                    ? 'Messages here are visible to all staff.' 
                    : 'End-to-end encrypted personal messages.'}
                </p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-2 scrollbar-thin scrollbar-thumb-slate-700 pb-4">
              {filteredAdminChats.length === 0 ? (
                <div className="text-center py-10">
                  <MessageSquare className="w-12 h-12 text-slate-700 mx-auto mb-3" />
                  <p className="text-slate-400 text-sm font-medium">No messages yet.</p>
                  <p className="text-slate-500 text-xs mt-1">Start the conversation!</p>
                </div>
              ) : (
                filteredAdminChats.map((msg) => {
                  const isMe = msg.senderId === currentAdmin?.id;
                  const hasReactions = msg.reactions && Object.keys(msg.reactions).length > 0;
                  
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} group`}
                    >
                      <span className="text-[10px] text-slate-500 font-mono mb-1">
                        {msg.senderName} ({msg.senderRole}) • {new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </span>
                      <div className="flex items-end gap-2 max-w-[80%]">
                        {!isMe && currentAdmin && (
                          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity mb-2">
                            <button onClick={() => reactToAdminChatMessage(msg.id, currentAdmin.id, '✅')} className="p-1 hover:bg-slate-700 rounded text-xs transition-colors">✅</button>
                            <button onClick={() => reactToAdminChatMessage(msg.id, currentAdmin.id, '❌')} className="p-1 hover:bg-slate-700 rounded text-xs transition-colors">❌</button>
                          </div>
                        )}
                        <div
                          className={`p-3.5 rounded-2xl text-xs leading-relaxed flex flex-col gap-2 relative ${
                            isMe
                              ? 'bg-indigo-600 text-white rounded-br-none shadow-md'
                              : 'bg-slate-800 text-slate-200 rounded-bl-none border border-slate-700'
                          }`}
                        >
                          {msg.text && <p>{msg.text}</p>}
                          {msg.image && (
                            <a href={msg.image} target="_blank" rel="noopener noreferrer">
                              <img src={msg.image} alt="Attached" className="max-w-full rounded-xl border border-black/20" />
                            </a>
                          )}
                          
                          {/* Reactions Display */}
                          {hasReactions && (
                            <div className={`flex flex-wrap gap-1 mt-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
                              {Object.entries(msg.reactions!).map(([rAdminId, emoji]) => (
                                <div key={rAdminId} className="px-1.5 py-0.5 bg-slate-900/50 rounded text-[10px]" title={admins.find(a => a.id === rAdminId)?.username || 'Unknown'}>
                                  {emoji}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        {isMe && currentAdmin && (
                          <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity mb-2">
                            <button onClick={() => reactToAdminChatMessage(msg.id, currentAdmin.id, '✅')} className="p-1 hover:bg-slate-700 rounded text-xs transition-colors">✅</button>
                            <button onClick={() => reactToAdminChatMessage(msg.id, currentAdmin.id, '❌')} className="p-1 hover:bg-slate-700 rounded text-xs transition-colors">❌</button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form onSubmit={handleSendAdminChatMessage} className="flex items-end gap-3 pt-4 border-t border-slate-800 shrink-0">
              <label className="p-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-2xl cursor-pointer transition-colors shrink-0">
                <Camera className="w-5 h-5" />
                <input 
                  type="file" 
                  accept="image/*"
                  className="hidden" 
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = () => setAdminChatImage(reader.result as string);
                      reader.readAsDataURL(file);
                    }
                  }}
                />
              </label>
              <div className="flex-1 flex flex-col gap-2 min-w-0">
                {adminChatImage && (
                  <div className="relative w-fit">
                    <img src={adminChatImage} alt="Upload preview" className="h-16 rounded-lg border border-slate-700" />
                    <button type="button" onClick={() => setAdminChatImage('')} className="absolute -top-2 -right-2 bg-rose-600 text-white p-1 rounded-full"><X className="w-3 h-3" /></button>
                  </div>
                )}
                <input
                  type="text"
                  value={adminChatInput}
                  onChange={(e) => setAdminChatInput(e.target.value)}
                  placeholder="Message..."
                  className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-2xl text-white text-xs focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={!adminChatInput.trim() && !adminChatImage}
                className="px-5 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-2xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer h-[42px] shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 8: PRIVACY POLICY MANAGER */}
      {activeTab === 'privacy' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-indigo-600/20 text-indigo-400 rounded-2xl border border-indigo-500/30">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-black text-white">Privacy Policy Content Manager</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Update the Privacy Policy text rendered live for customers at <strong className="text-indigo-400">/#/privacy</strong>.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigateTo('privacy-policy')}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer w-fit"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Preview Live Page</span>
            </button>
          </div>

          <form onSubmit={handleSavePrivacyPolicy} className="space-y-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Privacy Policy Document Text (Supports formatted paragraphs & headers)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setPrivacyPolicyInput(DEFAULT_PRIVACY_TEXT);
                    showToast('Reset to default privacy policy template', 'info');
                  }}
                  className="text-xs text-indigo-400 hover:text-indigo-300 font-bold underline cursor-pointer"
                >
                  Load Default Template
                </button>
              </div>

              <textarea
                required
                rows={16}
                value={privacyPolicyInput}
                onChange={(e) => setPrivacyPolicyInput(e.target.value)}
                placeholder="Enter Privacy Policy content here..."
                className="w-full p-5 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-2xl text-white font-mono text-xs focus:outline-none leading-relaxed resize-y"
              />
              <p className="text-[11px] text-slate-500">
                Tip: You can edit headings, numbered lists, bullet points, and contact information directly in this text box.
              </p>
            </div>

            <div className="flex items-center gap-4 pt-2">
              <button
                type="submit"
                disabled={isSavingPrivacy}
                className="px-8 py-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-indigo-600/30 active:scale-95 cursor-pointer flex items-center gap-2"
              >
                <Check className="w-4 h-4" />
                <span>{isSavingPrivacy ? 'Saving Changes...' : 'Save & Publish Privacy Policy'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 9: PAYMENT METHODS & NUMBERS MANAGER */}
      {activeTab === 'payment' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-indigo-600/20 text-indigo-400 rounded-2xl border border-indigo-500/30">
                <CreditCard className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-black text-white">Payment Methods & Numbers Manager</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Manage payment methods, add multiple numbers, and configure automatic hourly number rotation.
                </p>
              </div>
            </div>

            <button
              onClick={openAddPaymentModal}
              className="px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition-all cursor-pointer w-fit"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Payment Method</span>
            </button>
          </div>

          {/* Payment Methods Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {paymentMethodsList.map((pm) => {
              const rotInfo = getActivePaymentNumber(pm);
              return (
                <div 
                  key={pm.id} 
                  className={`bg-slate-950/80 border p-5 rounded-2xl space-y-4 relative transition-all ${
                    pm.isActive ? 'border-slate-800 hover:border-slate-700' : 'border-slate-800/50 opacity-60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 font-black flex items-center justify-center text-sm uppercase">
                        {pm.name.charAt(0)}
                      </div>
                      <div>
                        <h3 className="text-base font-black text-white flex items-center gap-2">
                          <span>{pm.name}</span>
                          {!pm.isActive && (
                            <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 text-[9px] uppercase font-bold border border-rose-500/30">
                              Disabled
                            </span>
                          )}
                        </h3>
                        <p className="text-[11px] text-slate-400 font-medium">{pm.type}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditPaymentModal(pm)}
                        className="p-2 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded-xl transition-all cursor-pointer"
                        title="Edit Payment Method & Numbers"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePaymentMethod(pm.id, pm.name)}
                        className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-xl transition-all cursor-pointer"
                        title="Delete Payment Method"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Active Display Number Box */}
                  <div className="bg-slate-900/90 border border-slate-800/80 rounded-xl p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-1">
                        <PhoneCall className="w-3 h-3 text-emerald-400" />
                        <span>Active Number Shown To Customers</span>
                      </span>

                      {rotInfo.isRotating ? (
                        <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[9px] font-bold border border-indigo-500/30 flex items-center gap-1">
                          <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                          <span>Rotates Every {rotInfo.rotationIntervalHours}h</span>
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 text-[9px] font-bold border border-slate-700">
                          Fixed (1 No.)
                        </span>
                      )}
                    </div>

                    <p className="text-xl font-mono font-black text-emerald-400 select-all tracking-wide">
                      {rotInfo.activeNumber || 'No number set'}
                    </p>
                  </div>

                  {/* Configured Numbers Badge List */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-400">
                        Configured Numbers ({rotInfo.allNumbers.length}):
                      </span>
                      {rotInfo.isRotating && (
                        <span className="text-[10px] text-indigo-400 font-medium">
                          Active slot #{rotInfo.currentIndex + 1}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {rotInfo.allNumbers.map((num, idx) => {
                        const isActiveNow = num === rotInfo.activeNumber;
                        return (
                          <span 
                            key={idx}
                            className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition-all ${
                              isActiveNow 
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 ring-1 ring-emerald-500/30' 
                                : 'bg-slate-900/80 text-slate-400 border-slate-800'
                            }`}
                          >
                            {num} {isActiveNow && <span className="text-emerald-400 text-[10px] ml-1">● Active</span>}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {pm.instruction && (
                    <p className="text-xs text-slate-400 line-clamp-2 pt-1 border-t border-slate-900">
                      {pm.instruction}
                    </p>
                  )}

                  <div className="pt-2 border-t border-slate-900 flex items-center justify-between">
                    <span className="text-xs text-slate-400 font-medium">Checkout Display</span>
                    <button
                      type="button"
                      onClick={() => handleTogglePaymentStatus(pm.id)}
                      className={`px-3 py-1 rounded-full text-[10px] font-black uppercase transition-all cursor-pointer ${
                        pm.isActive
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}
                    >
                      {pm.isActive ? 'Active' : 'Disabled'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 10: GOOGLE SHEETS SECONDARY BACKUP & AUTO-FAILOVER */}
      {activeTab === 'sheets_backup' && (
        <div className="space-y-6">
          {/* Status & Failover Banner */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-emerald-500/15 text-emerald-400 rounded-2xl border border-emerald-500/30">
                  <FileSpreadsheet className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-white">
                    Google Sheets Secondary Backup & Auto-Failover
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Mirrors store records to Google Sheets and automatically takes over if Firebase goes offline or hits quota.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleRecheckFirebase}
                  disabled={isCheckingFirebase}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isCheckingFirebase ? 'animate-spin' : ''}`} />
                  <span>{isCheckingFirebase ? 'Checking...' : 'Recheck Firebase'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setForcedSheetsFailover(!backupDiagnostics.forcedSheetsFailover)}
                  className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer border ${
                    backupDiagnostics.forcedSheetsFailover
                      ? 'bg-amber-600 hover:bg-amber-500 text-white border-amber-400/40'
                      : 'bg-slate-950 hover:bg-slate-800 text-amber-300 border-amber-500/30'
                  }`}
                >
                  <Server className="w-3.5 h-3.5" />
                  <span>
                    {backupDiagnostics.forcedSheetsFailover
                      ? 'Exit Failover Test Mode'
                      : 'Simulate Firebase Off (Test Sheets)'}
                  </span>
                </button>
              </div>
            </div>

            {/* Live Health Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-1.5">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                  Active Data Engine
                </span>
                <p
                  className={`text-base font-black ${
                    backupDiagnostics.isUsingSheetsPrimary ? 'text-amber-400' : 'text-emerald-400'
                  }`}
                >
                  {backupDiagnostics.isUsingSheetsPrimary
                    ? 'Google Sheets (Auto-Failover)'
                    : 'Firebase Firestore (Primary)'}
                </p>
                <p className="text-[11px] text-slate-400">
                  {backupDiagnostics.forcedSheetsFailover
                    ? 'Manual failover test active'
                    : backupDiagnostics.isUsingSheetsPrimary
                      ? 'Automatically running from secondary Google Sheets backup'
                      : 'Primary real-time Firestore active'}
                </p>
              </div>

              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-1.5">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                  Firebase Health
                </span>
                <p
                  className={`text-base font-black ${
                    backupDiagnostics.firebaseStatus === 'online'
                      ? 'text-emerald-400'
                      : backupDiagnostics.firebaseStatus === 'offline'
                        ? 'text-rose-400'
                        : 'text-sky-400'
                  }`}
                >
                  {backupDiagnostics.firebaseStatus.toUpperCase()}
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  {backupDiagnostics.lastFirebaseError
                    ? `Last Error: ${backupDiagnostics.lastFirebaseError}`
                    : 'Healthy connection (recovery probe runs every 45s when offline)'}
                </p>
              </div>

              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-1.5">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                  Sheets Sync Activity
                </span>
                <p className="text-base font-black text-indigo-400">
                  {backupDiagnostics.sheetsStatus.isConfigured ? 'Configured & Ready' : 'Needs Web App URL'}
                </p>
                <p className="text-[11px] text-slate-400">
                  Last Sync:{' '}
                  {backupDiagnostics.sheetsStatus.lastSyncAt
                    ? new Date(backupDiagnostics.sheetsStatus.lastSyncAt).toLocaleString()
                    : 'Never'}
                </p>
              </div>
            </div>

            {backupDiagnostics.sheetsStatus.lastError && (
              <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>Sheets Sync Warning: {backupDiagnostics.sheetsStatus.lastError}</span>
              </div>
            )}

            {/* Webhook Configuration & Manual Backup / Restore */}
            <form onSubmit={handleSaveSheetsConfig} className="bg-slate-950/70 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
                <div className="lg:col-span-5 space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Google Apps Script Web App URL
                  </label>
                  <input
                    type="url"
                    value={sheetsWebhookInput}
                    onChange={(e) => setSheetsWebhookInput(e.target.value)}
                    placeholder="https://script.google.com/macros/s/AKfy.../exec"
                    className="w-full px-4 py-3 bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl text-white text-xs font-mono focus:outline-none"
                  />
                </div>

                <div className="lg:col-span-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                      Google Sheet ID
                    </label>
                    {sheetsSpreadsheetIdInput.trim() && (
                      <a
                        href={`https://docs.google.com/spreadsheets/d/${sheetsSpreadsheetIdInput.trim()}/edit`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                      >
                        <span>Open Sheet</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <input
                    type="text"
                    value={sheetsSpreadsheetIdInput}
                    onChange={(e) => setSheetsSpreadsheetIdInput(e.target.value)}
                    placeholder="1cNhBol8IjCcbrSWnwPs..."
                    className="w-full px-4 py-3 bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl text-emerald-300 text-xs font-mono focus:outline-none"
                  />
                </div>

                <div className="lg:col-span-4 flex flex-wrap sm:flex-nowrap items-center gap-2.5">
                  <button
                    type="submit"
                    disabled={isSavingSheetsCfg}
                    className="flex-1 py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
                  >
                    {isSavingSheetsCfg ? 'Saving...' : 'Save Config'}
                  </button>
                  <button
                    type="button"
                    onClick={handleTestSheetsPing}
                    disabled={isPingingSheets}
                    className="py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl font-bold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
                  >
                    {isPingingSheets ? 'Pinging...' : 'Test Ping'}
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-800/80">
                <label className="flex items-center gap-2.5 cursor-pointer text-xs text-slate-300 font-semibold">
                  <input
                    type="checkbox"
                    checked={sheetsAutoSyncInput}
                    onChange={(e) => setSheetsAutoSyncInput(e.target.checked)}
                    className="w-4 h-4 rounded accent-indigo-600 cursor-pointer"
                  />
                  <span>Auto-mirror every Firebase create/update/delete to Google Sheets in real time</span>
                </label>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleBackupAllToSheets}
                    disabled={isBackingUpSheets}
                    className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer disabled:opacity-50 shadow-lg shadow-emerald-600/20"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isBackingUpSheets ? 'Backing Up...' : 'Backup All Now'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRestoreFromSheets}
                    disabled={isRestoringSheets}
                    className="px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{isRestoringSheets ? 'Restoring...' : 'Restore From Sheets'}</span>
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer text-[11px] text-slate-400">
                <input
                  type="checkbox"
                  checked={pushRestoreToFirebase}
                  onChange={(e) => setPushRestoreToFirebase(e.target.checked)}
                  className="w-3.5 h-3.5 rounded accent-amber-500 cursor-pointer"
                />
                <span>When clicking "Restore From Sheets", also push restored records back into Firebase if online</span>
              </label>
            </form>
          </div>

          {/* Google Apps Script (Code.gs) Setup Section */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-5 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-black text-white">
                  Google Apps Script (Code.gs)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Paste this into Google Sheets → Extensions → Apps Script, run <code className="text-indigo-300">setupSheets</code> once, and Deploy as Web App (Execute as: Me, Access: Anyone).
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyAppsScript}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer w-fit shrink-0"
              >
                {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedCode ? 'Copied Code.gs' : 'Copy Full Code.gs'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 space-y-1">
                <span className="text-[10px] font-black uppercase text-indigo-400">Step 1</span>
                <p className="text-slate-300 font-semibold">Create a Google Sheet and open Extensions → Apps Script.</p>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 space-y-1">
                <span className="text-[10px] font-black uppercase text-indigo-400">Step 2</span>
                <p className="text-slate-300 font-semibold">Replace Code.gs with this script and save.</p>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 space-y-1">
                <span className="text-[10px] font-black uppercase text-indigo-400">Step 3</span>
                <p className="text-slate-300 font-semibold">Run <code className="text-emerald-400">setupSheets()</code> once to auto-create all 11 tabs & headers.</p>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 space-y-1">
                <span className="text-[10px] font-black uppercase text-indigo-400">Step 4</span>
                <p className="text-slate-300 font-semibold">Deploy → New deployment → Web app (Anyone) & paste URL above.</p>
              </div>
            </div>

            <pre className="bg-slate-950 border border-slate-800 rounded-2xl p-4 text-[11px] font-mono text-emerald-300 overflow-x-auto max-h-80 overflow-y-auto leading-relaxed">
              {appsScriptCode}
            </pre>
          </div>

          {/* All 11 Google Sheet Names & Column Names Reference */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-5 shadow-xl">
            <div className="border-b border-slate-800 pb-4">
              <h3 className="text-lg font-black text-white">
                All Google Sheet Names & Exact Column Names ({GOOGLE_SHEETS_SCHEMA_LIST.length} Sheets)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Running <code className="text-indigo-300">setupSheets()</code> creates every sheet tab and Row 1 column header automatically, or use the copy buttons below.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {GOOGLE_SHEETS_SCHEMA_LIST.map((schema) => (
                <div
                  key={schema.sheetName}
                  className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 font-mono font-black text-xs">
                          {schema.sheetName}
                        </span>
                        <span className="text-[11px] font-mono text-slate-500">
                          {schema.columns.length} columns
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">{schema.description}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopySheetHeaders(schema.sheetName, schema.columns, 'tsv')}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedSheetName === schema.sheetName ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>Copy Row 1 Headers</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {schema.columns.map((col, idx) => (
                      <code
                        key={col}
                        className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[11px] font-mono text-emerald-300"
                      >
                        <span className="text-slate-500 mr-1">{idx + 1}.</span>
                        {col}
                      </code>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT PAYMENT METHOD */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-xl rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl relative animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-indigo-400" />
                <span>{editingPayment ? 'Edit Payment Method & Numbers' : 'Add New Payment Method'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePaymentMethod} className="space-y-5">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Payment Method Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={payName}
                  onChange={(e) => setPayName(e.target.value)}
                  placeholder="e.g. bKash, Nagad, Upay, Rocket, CellFin"
                  className="w-full px-4 py-3 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-white text-sm focus:outline-none font-bold"
                />
              </div>

              {/* Dynamic Multiple Numbers Input Section */}
              <div className="space-y-3 bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                    <PhoneCall className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Phone Numbers / Accounts <span className="text-rose-500">*</span></span>
                  </label>
                  <button
                    type="button"
                    onClick={handleAddNumberRow}
                    className="px-3 py-1 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 rounded-lg text-xs font-bold border border-indigo-500/30 flex items-center gap-1 cursor-pointer transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Number</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {payNumbers.map((numVal, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <div className="w-7 h-10 bg-slate-900 border border-slate-800 text-slate-400 text-xs font-mono font-bold flex items-center justify-center rounded-xl shrink-0">
                        #{idx + 1}
                      </div>
                      <input
                        type="text"
                        required={idx === 0}
                        value={numVal}
                        onChange={(e) => handleNumberChange(idx, e.target.value)}
                        placeholder={`e.g. 01${idx}00000000`}
                        className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-emerald-400 font-mono text-sm font-bold focus:outline-none"
                      />
                      {payNumbers.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveNumberRow(idx)}
                          className="p-2.5 text-slate-500 hover:text-rose-400 hover:bg-slate-800 rounded-xl transition-all cursor-pointer shrink-0"
                          title="Remove this number"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Auto Rotation Info Banner */}
                {payNumbers.filter(n => n.trim()).length > 1 ? (
                  <div className="p-3 bg-indigo-950/40 border border-indigo-800/50 rounded-xl text-xs text-indigo-300 flex items-start gap-2.5 mt-2">
                    <RefreshCw className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5 animate-spin" />
                    <div>
                      <p className="font-bold text-white">Hourly Rotation Active ({payNumbers.filter(n => n.trim()).length} Numbers)</p>
                      <p className="text-[11px] text-indigo-300/80 mt-0.5">
                        Because you have 2 or more numbers, the displayed checkout number will automatically rotate every {payRotationInterval} hour(s).
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-2.5 bg-slate-900/80 border border-slate-800 rounded-xl text-xs text-slate-400 flex items-center gap-2 mt-2">
                    <Clock className="w-4 h-4 text-slate-500 shrink-0" />
                    <span>Single number mode: 1 number set. This number will remain fixed.</span>
                  </div>
                )}
              </div>

              {/* Rotation Time Interval Selector */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Rotation Interval Time (For Multiple Numbers)</span>
                </label>
                <select
                  value={payRotationInterval}
                  onChange={(e) => setPayRotationInterval(Number(e.target.value))}
                  className="w-full px-4 py-3 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-white text-sm focus:outline-none"
                >
                  <option value={1}>Every 1 Hour (Standard Default)</option>
                  <option value={2}>Every 2 Hours</option>
                  <option value={3}>Every 3 Hours</option>
                  <option value={6}>Every 6 Hours</option>
                  <option value={12}>Every 12 Hours</option>
                  <option value={24}>Every 24 Hours (Daily)</option>
                </select>
                <p className="text-[11px] text-slate-500">
                  If 1 number is saved, rotation interval will be ignored and that single number stays fixed.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Account Type / Option Type
                </label>
                <select
                  value={payType}
                  onChange={(e) => setPayType(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-white text-sm focus:outline-none"
                >
                  <option value="Personal (Send Money)">Personal (Send Money)</option>
                  <option value="Agent (Cash In)">Agent (Cash In)</option>
                  <option value="Merchant (Payment)">Merchant (Payment)</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Custom Channel">Custom Channel</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Instructions for Customer (Optional)
                </label>
                <textarea
                  rows={2}
                  value={payInstruction}
                  onChange={(e) => setPayInstruction(e.target.value)}
                  placeholder="e.g. Send Money option only..."
                  className="w-full p-3 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-white text-xs focus:outline-none leading-relaxed"
                />
              </div>

              <div className="flex items-center gap-3 pt-1">
                <input
                  type="checkbox"
                  id="payActiveCheck"
                  checked={payActive}
                  onChange={(e) => setPayActive(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-800 text-indigo-600 focus:ring-0 cursor-pointer"
                />
                <label htmlFor="payActiveCheck" className="text-xs font-bold text-slate-300 cursor-pointer select-none">
                  Enable this Payment Method for customer checkout
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(false)}
                  className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs uppercase cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingPayment}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase cursor-pointer flex items-center gap-2 shadow-lg shadow-indigo-600/30"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSavingPayment ? 'Saving...' : 'Save Payment Method'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT PRODUCT */}
      <EditProductModal
        game={editingProduct}
        isOpen={!!editingProduct}
        onClose={() => setEditingProduct(null)}
        onSave={async (gameId, updatedData) => {
          await updateGame(gameId, updatedData);
          setEditingProduct(null);
        }}
      />

      {/* MODAL: ADD PRODUCT */}
      {showAddProductModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-xl font-black text-white">Add New Product to Store</h3>
              <button onClick={() => setShowAddProductModal(false)} className="text-slate-500 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProduct} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Game Name</label>
                <input
                  type="text"
                  required
                  value={newGameName}
                  onChange={(e) => setNewGameName(e.target.value)}
                  placeholder="e.g. Apex Legends Mobile"
                  className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 rounded-xl text-white text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Category</label>
                <select
                  value={newGameCategory}
                  onChange={(e) => setNewGameCategory(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 rounded-xl text-white text-xs"
                >
                  <option value="Top Up">Top Up</option>
                  <option value="Login Top Up">Login Top Up</option>
                  <option value="Subscription">Subscription</option>
                  <option value="Game Pass">Game Pass</option>
                  <option value="Gift Cards">Gift Cards</option>
                  <option value="Birthday Gift Card">Birthday Gift Card</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">
                  Main Thumbnail Image (Photo Upload OR Image URL) *
                </label>
                <div className="flex gap-3 items-center">
                  <input
                    type="url"
                    value={newGameImage}
                    onChange={(e) => setNewGameImage(e.target.value)}
                    placeholder="Paste Image URL (https://...)"
                    className="flex-1 px-4 py-3 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-xl text-white text-xs font-mono focus:outline-none transition-colors"
                  />
                  <label className="px-4 py-3 bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all shrink-0">
                    <Camera className="w-4 h-4" />
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            setNewGameImage(reader.result as string);
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </label>
                  {newGameImage && (
                    <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-700 bg-slate-800 shrink-0">
                      <img 
                        src={newGameImage} 
                        alt="Thumbnail preview" 
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600&auto=format&fit=crop&q=80';
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Package builder */}
              <div className="space-y-3 pt-2 border-t border-slate-800">
                <h4 className="text-xs font-bold uppercase text-slate-300">Packages ({newGamePackages.length})</h4>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {newGamePackages.map((p, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 bg-slate-950 rounded-lg text-xs">
                      <span className="text-white font-bold">{p.label}</span>
                      <span className="text-indigo-400 font-mono">৳{p.price}</span>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Package Label"
                    value={newPkgLabel}
                    onChange={(e) => setNewPkgLabel(e.target.value)}
                    className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white text-xs"
                  />
                  <input
                    type="number"
                    placeholder="Price ৳"
                    value={newPkgPrice || ''}
                    onChange={(e) => setNewPkgPrice(Number(e.target.value))}
                    className="w-24 px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleAddProductPackage}
                    className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold"
                  >
                    + Add
                  </button>
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="submit"
                  className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider"
                >
                  Save Product to Catalog
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddProductModal(false)}
                  className="px-5 py-3 bg-slate-800 text-slate-400 hover:text-white rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD ADMIN */}
      {showAddAdminModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-xl font-black text-white">Create Staff / Admin Account</h3>
                <p className="text-xs text-slate-400 mt-0.5">Creating account as {roleDisplayName}</p>
              </div>
              <button onClick={() => setShowAddAdminModal(false)} className="text-slate-500 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAdmin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Admin Username / ID</label>
                <input
                  type="text"
                  required
                  value={newAdminUsername}
                  onChange={(e) => setNewAdminUsername(e.target.value)}
                  placeholder="e.g. staff_nafis"
                  className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 rounded-xl text-white text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={newAdminPassword}
                  onChange={(e) => setNewAdminPassword(e.target.value)}
                  placeholder="Enter staff password"
                  className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 rounded-xl text-white text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Assigned Role ({roleRank === 2 ? 'Lower Rank Roles Only' : 'All Roles'})
                </label>
                <select
                  value={newAdminRole}
                  onChange={(e) => setNewAdminRole(e.target.value as any)}
                  className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 rounded-xl text-white text-xs font-bold"
                >
                  {getCreatableRolesForActor(userRole).map((r) => (
                    <option key={r} value={r}>
                      {getRoleDisplayName(r)} — {getRoleDescription(r)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="submit"
                  className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider cursor-pointer"
                >
                  Create Staff Member
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddAdminModal(false)}
                  className="px-5 py-3 bg-slate-800 text-slate-400 hover:text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: MANUAL BALANCE ADJUSTMENT */}

      {/* MODAL: EDIT & VIEW USER INFO */}
      {showEditUserModal && editingUser && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto space-y-6 shadow-2xl">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-4">
                <img
                  src={editUserPhoto || editingUser.photo || editingUser.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + editingUser.name}
                  alt={editingUser.name}
                  className="w-14 h-14 rounded-full object-cover border-2 border-indigo-500/50 bg-slate-950 shrink-0"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-black text-white">{editingUser.name}</h3>
                    <span className="px-2 py-0.5 bg-indigo-500/10 text-indigo-400 font-mono text-[10px] font-bold rounded-md border border-indigo-500/20">
                      {editingUser.id}
                    </span>
                  </div>
                  <p className="text-slate-400 text-xs font-mono">{editingUser.email}</p>
                  <p className="text-slate-500 text-[10px] mt-0.5">
                    Joined: {editingUser.createdAt ? new Date(editingUser.createdAt).toLocaleDateString() : (editingUser.joinDate || 'N/A')}
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setShowEditUserModal(false);
                  setEditingUser(null);
                }}
                className="text-slate-500 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="flex border-b border-slate-800 gap-4">
              <button
                type="button"
                onClick={() => setEditUserTab('info')}
                className={`pb-3 text-xs font-bold uppercase tracking-wider transition-all border-b-2 ${
                  editUserTab === 'info'
                    ? 'border-indigo-500 text-indigo-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Profile & Security Info
              </button>

              <button
                type="button"
                onClick={() => setEditUserTab('orders')}
                className={`pb-3 text-xs font-bold uppercase tracking-wider transition-all border-b-2 ${
                  editUserTab === 'orders'
                    ? 'border-indigo-500 text-indigo-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Orders ({orders.filter(o => isOrderOwnedByUser(o, editingUser)).length})
              </button>

              <button
                type="button"
                onClick={() => setEditUserTab('topups')}
                className={`pb-3 text-xs font-bold uppercase tracking-wider transition-all border-b-2 ${
                  editUserTab === 'topups'
                    ? 'border-indigo-500 text-indigo-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Wallet Top-Ups ({walletTopups.filter(t => t.userEmail?.toLowerCase() === editingUser.email?.toLowerCase()).length})
              </button>
            </div>

            {/* TAB 1: EDIT PROFILE & SECURITY */}
            {editUserTab === 'info' && (
              <form onSubmit={handleSaveUser} className="space-y-5">
                {/* Profile Photo Selection */}
                <div className="space-y-3">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Profile Photo / Avatar
                  </label>
                  
                  <div className="flex flex-wrap gap-3">
                    {AVATAR_OPTIONS.map((url, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setEditUserPhoto(url)}
                        className={`w-12 h-12 rounded-full overflow-hidden border-2 transition-all ${
                          editUserPhoto === url
                            ? 'border-indigo-500 scale-110 shadow-[0_0_15px_rgba(99,102,241,0.5)]'
                            : 'border-transparent opacity-60 hover:opacity-100'
                        }`}
                      >
                        <img src={url} alt="Avatar option" className="w-full h-full object-cover bg-slate-950" />
                      </button>
                    ))}
                  </div>

                  <div className="pt-1">
                    <label className="flex items-center justify-center w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 border-dashed hover:border-indigo-500 rounded-xl text-slate-400 text-xs cursor-pointer transition-all hover:bg-slate-900 group">
                      <Camera className="w-4 h-4 mr-2 group-hover:text-indigo-400 transition-colors" />
                      <span className="group-hover:text-indigo-400 transition-colors">Upload Custom Photo File</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setEditUserPhoto(reader.result as string);
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={editUserName}
                      onChange={(e) => setEditUserName(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Email Address</label>
                    <input
                      type="email"
                      required
                      value={editUserEmail}
                      onChange={(e) => setEditUserEmail(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-300 mb-1">WhatsApp / Phone</label>
                    <input
                      type="tel"
                      value={editUserPhone}
                      onChange={(e) => setEditUserPhone(e.target.value)}
                      placeholder="e.g. 01700000000"
                      className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Account Password</label>
                    <input
                      type="text"
                      value={editUserPassword}
                      onChange={(e) => setEditUserPassword(e.target.value)}
                      placeholder="User Password"
                      className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-amber-300 text-xs focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                      Wallet Balance (৳)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editUserBalance}
                      onChange={(e) => setEditUserBalance(Number(e.target.value))}
                      className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-emerald-400 text-sm font-bold font-mono focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="pt-4 flex flex-wrap gap-3 border-t border-slate-800">
                  <button
                    type="submit"
                    disabled={isSavingUser}
                    className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-lg disabled:opacity-50"
                  >
                    {isSavingUser ? 'Saving Changes...' : 'Save User Info'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteUser(editingUser)}
                    className="px-4 py-3 bg-rose-600/20 text-rose-400 hover:bg-rose-600 hover:text-white border border-rose-500/30 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                  >
                    Delete Account
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowEditUserModal(false);
                      setEditingUser(null);
                    }}
                    className="px-5 py-3 bg-slate-800 text-slate-400 hover:text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {/* TAB 2: USER ORDERS */}
            {editUserTab === 'orders' && (
              <div className="space-y-4">
                <div className="bg-slate-950/50 border border-slate-800 rounded-2xl overflow-hidden">
                  <table className="w-full text-left text-xs whitespace-nowrap">
                    <thead className="bg-slate-900 border-b border-slate-800 text-slate-400 font-bold uppercase text-[10px]">
                      <tr>
                        <th className="p-3">Order ID</th>
                        <th className="p-3">Item</th>
                        <th className="p-3">Total</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/50">
                      {orders
                        .filter(o => isOrderOwnedByUser(o, editingUser))
                        .map((ord) => (
                          <tr key={ord.id} className="hover:bg-slate-800/20">
                            <td className="p-3 font-mono font-bold text-indigo-400">{ord.id}</td>
                            <td className="p-3">
                              <p className="font-bold text-white">{ord.gameName}</p>
                              <p className="text-[10px] text-slate-400">{ord.packageName}</p>
                            </td>
                            <td className="p-3 font-mono font-bold text-emerald-400">৳{ord.price}</td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                ord.status === 'Completed' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                                ord.status === 'Processing' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' :
                                ord.status === 'Pending' ? 'bg-sky-500/10 text-sky-400 border border-sky-500/20' :
                                ord.status === 'Cancelled' || ord.status === 'Failed' || ord.status === 'Rejected' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                                'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                              }`}>
                                {ord.status}
                              </span>
                            </td>
                            <td className="p-3 text-slate-400">{ord.date ? new Date(ord.date).toLocaleDateString() : '-'}</td>
                          </tr>
                        ))}
                      {orders.filter(o => isOrderOwnedByUser(o, editingUser)).length === 0 && (
                        <tr>
                          <td colSpan={5} className="p-6 text-center text-slate-500">
                            This user has not placed any orders yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 3: USER TOPUPS */}
            {editUserTab === 'topups' && (
              <div className="space-y-4">
                <div className="bg-slate-950/50 border border-slate-800 rounded-2xl overflow-hidden">
                  <table className="w-full text-left text-xs whitespace-nowrap">
                    <thead className="bg-slate-900 border-b border-slate-800 text-slate-400 font-bold uppercase text-[10px]">
                      <tr>
                        <th className="p-3">Trx ID</th>
                        <th className="p-3">Method</th>
                        <th className="p-3">Amount</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/50">
                      {walletTopups
                        .filter(t => t.userEmail?.toLowerCase() === editingUser.email?.toLowerCase())
                        .map((t) => (
                          <tr key={t.id || t.trxId} className="hover:bg-slate-800/20">
                            <td className="p-3 font-mono font-bold text-indigo-400">{t.trxId}</td>
                            <td className="p-3 text-white font-bold">{t.platform}</td>
                            <td className="p-3 font-mono font-bold text-emerald-400">৳{t.amount}</td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                t.status === 'Completed' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                                t.status === 'Failed' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                                'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                              }`}>
                                {t.status}
                              </span>
                            </td>
                            <td className="p-3 text-slate-400">{t.date ? new Date(t.date).toLocaleDateString() : '-'}</td>
                          </tr>
                        ))}
                      {walletTopups.filter(t => t.userEmail?.toLowerCase() === editingUser.email?.toLowerCase()).length === 0 && (
                        <tr>
                          <td colSpan={5} className="p-6 text-center text-slate-500">
                            No top-up history found for this user.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      
      {/* MODAL: CREATE / EDIT PROMO CODE */}
      {showPromoModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-lg w-full max-h-[90vh] overflow-y-auto space-y-6 shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-2xl border border-indigo-500/20">
                  <Tag className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-white">
                    {editingPromo ? 'Edit Promo Code' : 'Create New Promo Code'}
                  </h3>
                  <p className="text-slate-400 text-xs">
                    Configure discount values and choose 1 of the 3 system types.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowPromoModal(false)}
                className="text-slate-500 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePromoCodeSubmit} className="space-y-5">
              {/* Promo Code Input */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                  Promo Code Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formPromoCode}
                  onChange={(e) => setFormPromoCode(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                  placeholder="e.g. SUMMER2026 or UNIKA50"
                  className="w-full px-4 py-3 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-white font-mono text-base font-bold uppercase tracking-wider focus:outline-none"
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  Code will automatically convert to uppercase without spaces.
                </p>
              </div>

              {/* 3 System Types Selector */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Choose Promo Code Type <span className="text-rose-500">*</span>
                </label>

                <div className="grid grid-cols-1 gap-2.5">
                  {/* Option 1: Permanent */}
                  <div
                    onClick={() => setFormPromoType('permanent')}
                    className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3 ${
                      formPromoType === 'permanent'
                        ? 'bg-indigo-600/15 border-indigo-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className={`p-2 rounded-xl mt-0.5 ${formPromoType === 'permanent' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-500'}`}>
                      <InfinityIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-xs text-white">1. Permanent Promo Code</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Never expires. Can be redeemed unlimited times by customers.
                      </p>
                    </div>
                  </div>

                  {/* Option 2: Limited Time */}
                  <div
                    onClick={() => setFormPromoType('limited_time')}
                    className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3 ${
                      formPromoType === 'limited_time'
                        ? 'bg-amber-600/15 border-amber-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className={`p-2 rounded-xl mt-0.5 ${formPromoType === 'limited_time' ? 'bg-amber-600 text-white' : 'bg-slate-900 text-slate-500'}`}>
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-xs text-white">2. Limited Time Promo Code</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Has a Start Date & End Date. Usable only within this timeframe.
                      </p>
                    </div>
                  </div>

                  {/* Option 3: 1-Time */}
                  <div
                    onClick={() => setFormPromoType('one_time')}
                    className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3 ${
                      formPromoType === 'one_time'
                        ? 'bg-purple-600/15 border-purple-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className={`p-2 rounded-xl mt-0.5 ${formPromoType === 'one_time' ? 'bg-purple-600 text-white' : 'bg-slate-900 text-slate-500'}`}>
                      <Zap className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-xs text-white">3. 1-Time Promo Code</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Single use code. Expires permanently after 1 customer redeems it.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Discount Type & Value */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                    Discount Type
                  </label>
                  <select
                    value={formDiscountType}
                    onChange={(e) => setFormDiscountType(e.target.value as DiscountType)}
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs font-bold focus:outline-none focus:border-indigo-500"
                  >
                    <option value="percentage">Percentage (% OFF)</option>
                    <option value="fixed">Fixed Amount (৳ OFF)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                    Discount Value ({formDiscountType === 'percentage' ? '%' : '৳'})
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={formDiscountValue}
                    onChange={(e) => setFormDiscountValue(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-emerald-400 text-sm font-bold font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Limited Time Date Settings */}
              {formPromoType === 'limited_time' && (
                <div className="p-4 bg-amber-500/5 border border-amber-500/20 rounded-2xl space-y-3">
                  <p className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4" />
                    <span>Limited Time Schedule Settings</span>
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                        Start Date & Time
                      </label>
                      <input
                        type="datetime-local"
                        required
                        value={formStartDate}
                        onChange={(e) => setFormStartDate(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs font-mono focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                        End Date & Time
                      </label>
                      <input
                        type="datetime-local"
                        required
                        value={formEndDate}
                        onChange={(e) => setFormEndDate(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs font-mono focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Min Order & Max Discount Cap */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                    Min Order Required (৳)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formMinOrderAmount}
                    onChange={(e) => setFormMinOrderAmount(Number(e.target.value))}
                    placeholder="0 for no min"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs font-mono focus:outline-none focus:border-indigo-500"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Leave 0 for no minimum</p>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                    Max Discount Cap (৳)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formMaxDiscountAmount}
                    onChange={(e) => setFormMaxDiscountAmount(Number(e.target.value))}
                    placeholder="0 for no cap"
                    disabled={formDiscountType === 'fixed'}
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs font-mono focus:outline-none focus:border-indigo-500 disabled:opacity-40"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Cap for % discount</p>
                </div>
              </div>

              {/* Status Toggle */}
              <div className="flex items-center justify-between p-3.5 bg-slate-950 rounded-2xl border border-slate-800">
                <div>
                  <p className="text-xs font-bold text-white">Enable Promo Code</p>
                  <p className="text-[10px] text-slate-400">Allow customers to redeem this code during checkout</p>
                </div>

                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formPromoActive}
                    onChange={(e) => setFormPromoActive(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                </label>
              </div>

              {/* Submit Buttons */}
              <div className="pt-3 flex gap-3">
                <button
                  type="submit"
                  disabled={isSavingPromo}
                  className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-lg disabled:opacity-50"
                >
                  {isSavingPromo ? 'Saving...' : editingPromo ? 'Update Promo Code' : 'Create Promo Code'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowPromoModal(false)}
                  className="px-5 py-3 bg-slate-800 text-slate-400 hover:text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      
      {/* MODAL: SEND TEXT MESSAGE TO USER */}
      {showOrderMsgModal && messagingOrder && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-6 shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-sky-500/10 text-sky-400 rounded-2xl border border-sky-500/20">
                  <MessageSquare className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-white">Send Text Message</h3>
                  <p className="text-slate-400 text-xs">
                    Direct message to <strong className="text-white">{messagingOrder.customerEmail}</strong>
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowOrderMsgModal(false)}
                className="text-slate-500 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Order Brief Box */}
            <div className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-xs space-y-1 font-mono">
              <div className="flex justify-between">
                <span className="text-slate-500">Order ID:</span>
                <span className="text-indigo-400 font-bold">{messagingOrder.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Product & Pack:</span>
                <span className="text-white font-bold">{messagingOrder.gameName} ({messagingOrder.packageName})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Customer Phone:</span>
                <span className="text-white font-bold">{messagingOrder.customerWhatsapp || 'N/A'}</span>
              </div>
            </div>

            {/* Quick Templates */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Quick Text Presets:
              </label>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setOrderMsgText(`Your order #${messagingOrder.id} has been completed successfully! Thank you for buying from Unika Gaming Shop.`)}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-indigo-600 hover:text-white text-slate-300 rounded-lg text-[10px] font-bold transition-all cursor-pointer"
                >
                  "Order Completed!"
                </button>
                <button
                  type="button"
                  onClick={() => setOrderMsgText(`Please check your Transaction ID (TrxID) for order #${messagingOrder.id}. We couldn't verify the payment.`)}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-amber-600 hover:text-white text-slate-300 rounded-lg text-[10px] font-bold transition-all cursor-pointer"
                >
                  "Verify TrxID"
                </button>
                <button
                  type="button"
                  onClick={() => setOrderMsgText(`Your order #${messagingOrder.id} is currently being processed. It will be delivered within 5-10 minutes!`)}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-300 rounded-lg text-[10px] font-bold transition-all cursor-pointer"
                >
                  "Processing Soon"
                </button>
              </div>
            </div>

            <form onSubmit={handleSendOrderMessageSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  Message Content <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={4}
                  value={orderMsgText}
                  onChange={(e) => setOrderMsgText(e.target.value)}
                  placeholder="Type message text here..."
                  className="w-full p-4 bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-2xl text-white text-xs font-mono focus:outline-none resize-none"
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  This text message will instantly deliver to the customer's live chat session.
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={isSendingOrderMsg}
                  className="flex-1 py-3 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-sky-600/20 transition-all cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>{isSendingOrderMsg ? 'Sending...' : 'Send Message Now'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowOrderMsgModal(false)}
                  className="px-5 py-3 bg-slate-800 text-slate-400 hover:text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAdjustModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-xl font-black text-white">Manual Balance Adjustment</h3>
              <button onClick={() => setShowAdjustModal(false)} className="text-slate-500 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleManualAdjustment} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Target User Email</label>
                <input
                  type="email"
                  required
                  value={adjustEmail}
                  onChange={(e) => setAdjustEmail(e.target.value)}
                  placeholder="user@example.com"
                  className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 rounded-xl text-white text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Action Type</label>
                  <select
                    value={adjustType}
                    onChange={(e) => setAdjustType(e.target.value as any)}
                    className="w-full px-3 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-white text-xs"
                  >
                    <option value="add">Add Balance (+)</option>
                    <option value="deduct">Deduct Balance (-)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Amount (৳)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={adjustAmount}
                    onChange={(e) => setAdjustAmount(Number(e.target.value))}
                    className="w-full px-3 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-white text-xs font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Reason / Note</label>
                <input
                  type="text"
                  required
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="e.g. Promotional gift / Refund / Cash deposit"
                  className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 rounded-xl text-white text-xs"
                />
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="submit"
                  className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider cursor-pointer"
                >
                  Apply Adjustment
                </button>
                <button
                  type="button"
                  onClick={() => setShowAdjustModal(false)}
                  className="px-5 py-3 bg-slate-800 text-slate-400 hover:text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: DRAFT WALLET TOPUP REQUEST */}
      {showDraftTopupModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-6 shadow-2xl relative">
            <button
              onClick={() => setShowDraftTopupModal(false)}
              className="absolute top-6 right-6 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <h3 className="text-xl font-black text-white flex items-center gap-2">
                <Wallet className="w-5 h-5 text-indigo-400" />
                <span>Draft Wallet Top-up Request</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                {roleRank === 3
                  ? 'Support & HR: Create a top-up request. It will await Manager or Super Admin approval.'
                  : 'Create a top-up draft or transaction entry.'}
              </p>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!draftUserEmail.trim() || draftAmount <= 0) {
                  showToast('Please enter a valid customer email and positive amount.', 'error');
                  return;
                }
                await submitWalletTopup({
                  userEmail: draftUserEmail.trim(),
                  amount: Number(draftAmount),
                  platform: 'Manual Draft',
                  transactionId: `DRAFT-${Date.now().toString().slice(-6)}`,
                  status: 'Draft',
                  draftByRole: roleDisplayName,
                  draftByAdmin: currentAdmin?.username || 'Staff',
                  note: draftNote
                });
                showToast(`Top-up request for ৳${draftAmount} drafted! Awaiting Manager / Super Admin approval.`, 'success');
                setShowDraftTopupModal(false);
                setDraftUserEmail('');
                setDraftAmount(100);
                setDraftNote('');
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Customer Account Email
                </label>
                <input
                  type="email"
                  required
                  value={draftUserEmail}
                  onChange={(e) => setDraftUserEmail(e.target.value)}
                  placeholder="e.g. customer@gmail.com"
                  className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 rounded-xl text-white text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Topup Amount (৳ BDT)
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={draftAmount}
                  onChange={(e) => setDraftAmount(Number(e.target.value))}
                  className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 rounded-xl text-white text-xs font-mono font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Reason / Note <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={draftNote}
                  onChange={(e) => setDraftNote(e.target.value)}
                  placeholder="e.g. Disputed charge resolved, Custom reward, etc."
                  className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 rounded-xl text-white text-xs"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowDraftTopupModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl font-bold text-xs uppercase cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-xs uppercase cursor-pointer"
                >
                  Submit Draft Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
