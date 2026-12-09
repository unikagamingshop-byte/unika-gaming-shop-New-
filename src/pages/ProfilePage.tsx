import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { isOrderOwnedByUser } from '../utils/orderOwnership';
import { DEFAULT_PAYMENT_METHODS, getActivePaymentNumber } from '../data/initialData';
import { AVATAR_OPTIONS } from '../data/initialData';
import { 
  User, 
  Wallet, 
  Settings, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Copy, 
  Check, 
  ArrowUpRight, 
  ShieldCheck,
  Package,
  History,
  Lock,
  PhoneCall,
  Mail,
  Camera,
  RefreshCw
} from 'lucide-react';

export const ProfilePage: React.FC = () => {
  const { 
    currentUser, 
    walletTopups, 
    adjustments,
    submitWalletTopup, 
    updateUserProfile, 
    navigateTo, 
    settings,
    showToast,
    orders 
  } = useApp();

  const [activeTab, setActiveTab] = useState<'wallet' | 'orders' | 'settings'>('wallet');

  // Top up state
  const [topupAmount, setTopupAmount] = useState<number>(200);
  const [platform, setPlatform] = useState<string>('bKash');
  const [trxId, setTrxId] = useState('');
  const [copiedNumber, setCopiedNumber] = useState(false);
  const [isSubmittingTopup, setIsSubmittingTopup] = useState(false);

  // Settings state
  const [editName, setEditName] = useState(currentUser?.name || '');
  const [editPhone, setEditPhone] = useState(currentUser?.phone || currentUser?.whatsapp || '');
  const [editPhoto, setEditPhoto] = useState(currentUser?.avatar || currentUser?.photo || '');
  const [oldPassword, setOldPassword] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  useEffect(() => {
    setEditName(currentUser?.name || '');
    setEditPhone(currentUser?.phone || currentUser?.whatsapp || '');
    setEditPhoto(currentUser?.avatar || currentUser?.photo || '');
  }, [currentUser?.id]);

  const rawPaymentMethods = settings?.paymentMethods && settings.paymentMethods.length > 0
    ? settings.paymentMethods
    : DEFAULT_PAYMENT_METHODS;
  const activePaymentMethods = rawPaymentMethods.filter(pm => pm.isActive);

  const selectedPaymentObj = activePaymentMethods.find(
    pm => pm.name.toLowerCase() === platform.toLowerCase()
  ) || activePaymentMethods[0];

  const topupRotInfo = selectedPaymentObj 
    ? getActivePaymentNumber(selectedPaymentObj)
    : { activeNumber: '01410537867', isRotating: false, rotationIntervalHours: 1, allNumbers: ['01410537867'] };

  const currentPaymentNumber = topupRotInfo.activeNumber || '01410537867';

  const copyNumber = () => {
    navigator.clipboard.writeText(currentPaymentNumber);
    setCopiedNumber(true);
    showToast(`${selectedPaymentObj?.name || 'Payment'} number copied: ${currentPaymentNumber}`, 'success');
    setTimeout(() => setCopiedNumber(false), 2000);
  };

  if (!currentUser) {
    return (
      <div className="text-center py-20 bg-slate-900 border border-slate-800 rounded-3xl p-8 max-w-md mx-auto space-y-4 shadow-xl">
        <User className="w-12 h-12 text-slate-500 mx-auto" />
        <h2 className="text-2xl font-black text-white">Login Required</h2>
        <p className="text-slate-400 text-sm">Please log in to manage your Unika profile, wallet balance, and top-ups.</p>
        <button
          onClick={() => navigateTo('login')}
          className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider"
        >
          Sign In Now
        </button>
      </div>
    );
  }

  const handleTopupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topupAmount || topupAmount < 20) {
      showToast('Minimum top-up amount is ৳20.', 'error');
      return;
    }
    if (!trxId.trim()) {
      showToast('Please enter the Transaction ID (TrxID).', 'error');
      return;
    }

    setIsSubmittingTopup(true);
    try {
      const res = await submitWalletTopup({
        amount: Number(topupAmount),
        platform,
        transactionId: trxId.trim().toUpperCase(),
        userEmail: currentUser.email
      });
      if (res) {
        setTrxId('');
      }
    } finally {
      setIsSubmittingTopup(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editPassword.trim() && oldPassword.trim() !== currentUser.password) {
      showToast('Current password is incorrect.', 'error');
      return;
    }

    setIsSavingSettings(true);
    try {
      const updates: Partial<typeof currentUser> = {
        name: editName.trim(),
        phone: editPhone.trim(),
        whatsapp: editPhone.trim(),
        photo: editPhoto.trim(),
        avatar: editPhoto.trim()
      };

      if (editPassword.trim()) {
        updates.password = editPassword.trim();
      }

      await updateUserProfile(updates);
      setEditPassword('');
      setOldPassword('');
    } finally {
      setIsSavingSettings(false);
    }
  };

  // User's topup history & admin balance adjustments
  const userTopups = walletTopups.filter(
    t => t.userEmail?.toLowerCase() === currentUser.email?.toLowerCase() || t.userId === currentUser.id
  );

  const userAdjustments = (adjustments || []).filter(
    a => a.userEmail?.toLowerCase() === currentUser.email?.toLowerCase()
  );

  const combinedWalletHistory = [
    ...userTopups.map((t) => ({
      id: t.id || String(t.transactionId),
      title: `+৳${t.amount} via ${t.platform}`,
      subtitle: `TrxID: ${t.transactionId}`,
      amount: t.amount,
      isAddition: true,
      reason: undefined,
      type: 'topup' as const,
      status: t.status,
      date: t.date
    })),
    ...userAdjustments.map((a) => ({
      id: a.id,
      title: `${a.type === 'add' ? '+' : '-'}৳${a.amount} Admin Funds`,
      subtitle: `Reason: ${a.reason || 'Admin Adjustment'} (by ${a.adminName || 'Admin'})`,
      amount: a.amount,
      isAddition: a.type === 'add',
      reason: a.reason,
      type: 'admin_adjustment' as const,
      status: 'Completed' as const,
      date: a.date
    }))
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // User's orders (strictly scoped to the currently logged-in user)
  const userOrders = orders.filter((o) => isOrderOwnedByUser(o, currentUser));

  return (
    <div className="max-w-5xl mx-auto py-8 space-y-8">
      {/* Top Banner Card with Stats */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 relative z-10">
          <img 
            src={currentUser.avatar || currentUser.photo || `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.name)}&background=4f46e5&color=fff&size=160`} 
            alt={currentUser.name} 
            className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl object-cover border-2 border-indigo-500/50 shadow-xl"
          />

          <div className="flex-1 text-center sm:text-left space-y-2">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <span className="px-3 py-1 rounded-full bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 text-[10px] font-black uppercase tracking-wider">
                Active Customer
              </span>
              <span className="text-xs text-slate-500">
                Joined {new Date(currentUser.createdAt || currentUser.joinDate || Date.now()).toLocaleDateString()}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-white">
              {currentUser.name}
            </h1>

            <p className="text-xs sm:text-sm text-slate-400 font-mono">
              {currentUser.email} • {currentUser.phone || currentUser.whatsapp || 'No WhatsApp set'}
            </p>
          </div>

          {/* Wallet Balance Highlight Block */}
          <div className="bg-slate-950/80 border border-indigo-500/30 rounded-2xl p-4 sm:p-5 text-center min-w-[180px] shadow-lg">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Wallet Balance
            </span>
            <div className="text-3xl sm:text-4xl font-black text-white font-mono mt-1">
              <span className="text-indigo-400">৳</span>
              <span>{currentUser.walletBalance || 0}</span>
            </div>
            <button
              onClick={() => setActiveTab('wallet')}
              className="mt-3 w-full py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] uppercase tracking-wider transition-colors"
            >
              + Add Funds
            </button>
          </div>
        </div>

        {/* Stats strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-8 pt-6 border-t border-slate-800/80 text-xs">
          <div>
            <span className="text-slate-500 uppercase font-bold text-[10px]">Total Lifetime Orders</span>
            <p className="text-white font-black text-lg mt-0.5">{userOrders.length}</p>
          </div>
          <div>
            <span className="text-slate-500 uppercase font-bold text-[10px]">Total Spent</span>
            <p className="text-indigo-400 font-mono font-black text-lg mt-0.5">৳{currentUser.totalSpent || 0}</p>
          </div>
          <div>
            <span className="text-slate-500 uppercase font-bold text-[10px]">Active Wallet Status</span>
            <p className="text-emerald-400 font-bold text-lg mt-0.5 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Verified
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
        <button
          onClick={() => setActiveTab('wallet')}
          className={`px-5 py-2.5 rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex items-center gap-2 ${
            activeTab === 'wallet'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <Wallet className="w-4 h-4" />
          <span>Wallet Top-Up</span>
        </button>

        <button
          onClick={() => setActiveTab('orders')}
          className={`px-5 py-2.5 rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex items-center gap-2 ${
            activeTab === 'orders'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>My Orders ({userOrders.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`px-5 py-2.5 rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex items-center gap-2 ${
            activeTab === 'settings'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>Account Settings</span>
        </button>
      </div>

      {/* Tab 1: Wallet & Top-Up */}
      {activeTab === 'wallet' && (
        <div className="space-y-8">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
            <div>
              <h2 className="text-xl font-black text-white">Add Funds to Wallet</h2>
              <p className="text-slate-400 text-xs sm:text-sm mt-1">
                Top up your Unika balance via bKash, Nagad, or Upay for instant checkout without needing manual payment verification on future purchases.
              </p>
            </div>

            <form onSubmit={handleTopupSubmit} className="space-y-6">
              {/* Preset Amounts */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Select or Enter Amount (৳)
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {[100, 200, 500, 1000, 2000, 5000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setTopupAmount(amt)}
                      className={`px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all ${
                        topupAmount === amt
                          ? 'bg-indigo-600 text-white shadow-md'
                          : 'bg-slate-950/80 text-slate-400 hover:text-white border border-slate-800'
                      }`}
                    >
                      ৳{amt}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={20}
                  required
                  value={topupAmount}
                  onChange={(e) => setTopupAmount(Number(e.target.value))}
                  placeholder="Enter custom amount"
                  className="w-full mt-2 px-4 py-3 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-2xl text-white font-mono text-base font-bold focus:outline-none"
                />
              </div>

              {/* Payment Platform */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Payment Platform
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {activePaymentMethods.map((pm) => (
                    <div
                      key={pm.id}
                      onClick={() => setPlatform(pm.name)}
                      className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all text-center ${
                        platform.toLowerCase() === pm.name.toLowerCase()
                          ? 'bg-indigo-600/15 border-indigo-500 text-white font-black'
                          : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <span className="text-sm">{pm.name}</span>
                      <span className="block text-[10px] text-slate-500 font-normal mt-0.5">{pm.type}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Instructions & Number */}
              <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] uppercase font-bold text-slate-400">
                        Send Money / Payment to {selectedPaymentObj?.name || platform} ({selectedPaymentObj?.type || 'Personal'}):
                      </span>
                      {topupRotInfo.isRotating && (
                        <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[9px] font-bold border border-indigo-500/30 flex items-center gap-1">
                          <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                          <span>Rotates Every {topupRotInfo.rotationIntervalHours}h</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xl sm:text-2xl font-black font-mono text-emerald-400 mt-0.5">
                      {currentPaymentNumber}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={copyNumber}
                    className="px-4 py-2 rounded-xl bg-indigo-600/20 border border-indigo-500/40 text-indigo-400 hover:bg-indigo-600 hover:text-white font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    {copiedNumber ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedNumber ? 'Copied' : 'Copy Number'}</span>
                  </button>
                </div>

                <p className="text-xs text-slate-400">
                  Send <strong className="text-white font-mono">৳{topupAmount}</strong> via {selectedPaymentObj?.type || 'Send Money'}. {selectedPaymentObj?.instruction ? `Note: ${selectedPaymentObj.instruction}. ` : ''}Once completed, enter the Transaction ID (TrxID) below.
                </p>
              </div>

              {/* TrxID */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Transaction ID (TrxID) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={trxId}
                  onChange={(e) => setTrxId(e.target.value.toUpperCase())}
                  placeholder="e.g. BL82XA91P"
                  className="w-full px-4 py-3.5 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-2xl text-white font-mono text-base font-bold focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmittingTopup}
                className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-2xl font-black text-sm uppercase tracking-wider transition-all shadow-xl shadow-indigo-600/30 cursor-pointer"
              >
                {isSubmittingTopup ? 'SUBMITTING REQUEST...' : 'SUBMIT TOP-UP REQUEST'}
              </button>
            </form>
          </div>

          {/* Top-up History */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-4 shadow-xl">
            <h3 className="text-lg font-black text-white flex items-center gap-2">
              <History className="w-5 h-5 text-indigo-400" />
              <span>Wallet Top-Up History</span>
            </h3>

            {combinedWalletHistory.length > 0 ? (
              <div className="divide-y divide-slate-800">
                {combinedWalletHistory.map((item) => (
                  <div key={item.id} className="py-4 flex items-center justify-between gap-4 text-xs">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <p className={`font-mono font-bold text-sm ${item.isAddition ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {item.title}
                        </p>
                        {item.type === 'admin_adjustment' && (
                          <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-bold text-[10px] uppercase border border-indigo-500/30">
                            Admin Grant
                          </span>
                        )}
                      </div>
                      <p className="text-slate-300 text-xs font-medium">
                        {item.subtitle}
                      </p>
                      <p className="text-slate-500 font-mono text-[10px]">
                        {new Date(item.date).toLocaleString()}
                      </p>
                    </div>

                    <div className="shrink-0">
                      {item.type === 'admin_adjustment' ? (
                        <span className="px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 font-bold uppercase text-[10px]">
                          Admin Credit
                        </span>
                      ) : item.status === 'Completed' ? (
                        <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-bold uppercase text-[10px]">
                          Approved
                        </span>
                      ) : item.status === 'Failed' ? (
                        <span className="px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-400 font-bold uppercase text-[10px]">
                          Rejected
                        </span>
                      ) : (
                        <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 font-bold uppercase text-[10px]">
                          Pending Approval
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-4 text-center">No wallet top-up requests recorded yet.</p>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Orders */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {userOrders.length > 0 ? (
            userOrders.map((o) => (
              <div key={o.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-indigo-400 font-mono font-bold text-xs">{o.id}</span>
                    <span className="text-slate-500">•</span>
                    <span className="text-slate-400 text-xs">{new Date(o.date).toLocaleDateString()}</span>
                  </div>
                  <h4 className="text-white font-bold text-base mt-1">{o.gameName} — {o.packageName}</h4>
                  <p className="text-xs text-slate-500 font-mono">UID: {o.userId} | Trx: {o.transactionId || o.trxId || 'N/A'}</p>
                </div>

                <div className="flex items-center gap-4">
                  <span className="text-white font-mono font-black text-base">৳{o.price}</span>
                  <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${
                    o.status === 'Completed' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' :
                    o.status === 'Processing' ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30' :
                    o.status === 'Pending' ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30' :
                    o.status === 'Cancelled' || o.status === 'Failed' || o.status === 'Rejected' ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30' :
                    'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                  }`}>
                    {o.status}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12 bg-slate-900/50 border border-slate-800 rounded-3xl p-6">
              <p className="text-slate-400 text-sm">You have not placed any orders yet.</p>
              <button
                onClick={() => navigateTo('store')}
                className="mt-3 px-5 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold uppercase tracking-wider"
              >
                Browse Store
              </button>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Account Settings */}
      {activeTab === 'settings' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl">
          <h2 className="text-xl font-black text-white mb-6">Profile & Account Settings</h2>

          <form onSubmit={handleSaveProfile} className="space-y-6 max-w-lg">
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                Full Name
              </label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-2xl text-white text-sm focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                WhatsApp Phone Number
              </label>
              <input
                type="tel"
                required
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-2xl text-white text-sm focus:outline-none"
              />
            </div>

            <div className="space-y-4">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                Profile Photo
              </label>
              
              <div className="flex flex-wrap gap-4 mb-2">
                {AVATAR_OPTIONS.map((url, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setEditPhoto(url)}
                    className={`w-14 h-14 rounded-full overflow-hidden border-2 transition-all ${editPhoto === url ? 'border-indigo-500 scale-110 shadow-[0_0_15px_rgba(99,102,241,0.5)]' : 'border-transparent opacity-60 hover:opacity-100 hover:scale-105'}`}
                  >
                    <img src={url} alt="Avatar option" className="w-full h-full object-cover bg-slate-800" />
                  </button>
                ))}
              </div>

              <div className="mt-4">
                <label className="flex items-center justify-center w-full px-4 py-3 bg-slate-950/80 border border-slate-800 border-dashed hover:border-indigo-500 rounded-2xl text-slate-400 text-sm cursor-pointer transition-all hover:bg-slate-900 group">
                  <Camera className="w-4 h-4 mr-2 group-hover:text-indigo-400 transition-colors" />
                  <span className="group-hover:text-indigo-400 transition-colors">Upload Custom Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          setEditPhoto(reader.result as string);
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                Change Password (Leave blank to keep current)
              </label>
              <div className="space-y-3">
                <input
                  type="password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="Current password"
                  className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-2xl text-white text-sm focus:outline-none"
                />
                <input
                  type="password"
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-2xl text-white text-sm focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSavingSettings}
              className="px-8 py-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-2xl font-bold text-xs uppercase tracking-wider transition-all"
            >
              {isSavingSettings ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
