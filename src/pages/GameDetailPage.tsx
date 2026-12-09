import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Game, GamePackage, PromoCode } from '../types';
import { DEFAULT_PAYMENT_METHODS, getActivePaymentNumber } from '../data/initialData';
import { 
  ArrowLeft, 
  ShieldCheck, 
  Zap, 
  Copy, 
  Check, 
  Wallet, 
  CreditCard, 
  Sparkles, 
  Info,
  CheckCircle2,
  Lock,
  MessageSquare,
  Edit,
  Tag,
  Ticket,
  Percent,
  X,
  RefreshCw
} from 'lucide-react';


export const GameDetailPage: React.FC = () => {
  const { 
    selectedGame, 
    selectedGameId, 
    games, 
    navigateTo, 
    currentUser, 
    currentAdmin,
    updateGame,
    placeOrder, 
    validatePromoCode,
    settings,
    showToast 
  } = useApp();



  // Determine which game to display
  const game = React.useMemo(() => {
    if (selectedGame) return selectedGame;
    if (selectedGameId) {
      const found = games.find(g => g.id === selectedGameId);
      if (found) return found;
    }
    return games[0];
  }, [selectedGame, selectedGameId, games]);

  const [selectedPackage, setSelectedPackage] = useState<GamePackage | null>(null);
  const [playerId, setPlayerId] = useState('');
  const [zoneId, setZoneId] = useState('');
  const [robloxEmail, setRobloxEmail] = useState('');
  const [robloxPass, setRobloxPass] = useState('');
  const [secretCode, setSecretCode] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerWhatsapp, setCustomerWhatsapp] = useState('');
  
  // Birthday Gift Card specific
  const [birthdayName, setBirthdayName] = useState('');
  const [birthdayNickname, setBirthdayNickname] = useState('');
  const [birthdayNote, setBirthdayNote] = useState('');
  const [birthdayPhoto, setBirthdayPhoto] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<string>('bKash');
  const [transactionId, setTransactionId] = useState('');
  const [copiedNumber, setCopiedNumber] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderConfirmed, setOrderConfirmed] = useState<any>(null);

  // Promo Code States
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null);
  const [appliedDiscount, setAppliedDiscount] = useState<number>(0);
  const [promoError, setPromoError] = useState<string>('');
  const payableAmount = selectedPackage ? Math.max(0, selectedPackage.price - appliedDiscount) : 0;

  const handleApplyPromo = () => {
    if (!selectedPackage) {
      showToast('Please select a package first.', 'error');
      return;
    }
    if (!promoInput.trim()) {
      setPromoError('Please enter a promo code.');
      return;
    }

    const emailToValidate = customerEmail || currentUser?.email || 'guest@example.com';
    const result = validatePromoCode(promoInput, selectedPackage.price, emailToValidate);

    if (result.valid && result.promo) {
      setAppliedPromo(result.promo);
      setAppliedDiscount(result.discountAmount);
      setPromoError('');
      showToast(`Promo code "${result.promo.code}" applied! You saved ৳${result.discountAmount}.`, 'success');
    } else {
      setAppliedPromo(null);
      setAppliedDiscount(0);
      setPromoError(result.error || 'Invalid promo code');
      showToast(result.error || 'Invalid promo code', 'error');
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setAppliedDiscount(0);
    setPromoError('');
    setPromoInput('');
    showToast('Promo code removed.', 'info');
  };

  useEffect(() => {
    if (appliedPromo && selectedPackage) {
      const emailToValidate = customerEmail || currentUser?.email || 'guest@example.com';
      const result = validatePromoCode(appliedPromo.code, selectedPackage.price, emailToValidate);
      if (result.valid) {
        setAppliedDiscount(result.discountAmount);
      } else {
        setAppliedPromo(null);
        setAppliedDiscount(0);
        setPromoError(result.error || 'Promo code no longer applicable to this package.');
      }
    }
  }, [selectedPackage]);

  // Reset selected package when game changes so user must explicitly pick one
  useEffect(() => {
    setSelectedPackage(null);
  }, [game]);

  // Sync checkout contact defaults strictly with the active logged-in user
  useEffect(() => {
    if (currentUser) {
      setCustomerEmail(currentUser.email || '');
      setCustomerWhatsapp(String(currentUser.phone || currentUser.whatsapp || ''));
    } else {
      setCustomerEmail('');
      setCustomerWhatsapp('');
    }
  }, [currentUser?.id]);

  if (!game) {
    return (
      <div className="text-center py-24 space-y-4">
        <h2 className="text-2xl font-black text-white">Product Not Found</h2>
        <p className="text-slate-400 text-sm">Please return to our store catalog to select a valid title.</p>
        <button
          onClick={() => navigateTo('store')}
          className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider"
        >
          Return to Store
        </button>
      </div>
    );
  }

  const categoryLower = game.category?.toLowerCase() || '';
  const isBirthdayGift = categoryLower.includes('birthday');
  const isGiftCard = categoryLower === 'gift cards' || categoryLower === 'gift card' || categoryLower.includes('gift card');
  const isLoginRequired = categoryLower.includes('login') || categoryLower.includes('subscription') || categoryLower.includes('game pass'); 
  const isUIDOnly = !isBirthdayGift && !isGiftCard && !isLoginRequired; // Regular Topup

  const isMLBB = game.id.toLowerCase().includes('mobile-legend') || game.name.toLowerCase().includes('mobile legend') || game.id.toLowerCase().includes('mlbb');

  const rawPaymentMethods = settings?.paymentMethods && settings.paymentMethods.length > 0
    ? settings.paymentMethods
    : DEFAULT_PAYMENT_METHODS;
  const activePaymentMethods = rawPaymentMethods.filter(pm => pm.isActive);

  const activeSelectedPaymentObj = activePaymentMethods.find(
    pm => pm.name.toLowerCase() === paymentMethod.toLowerCase()
  ) || activePaymentMethods[0];

  const paymentRotInfo = activeSelectedPaymentObj 
    ? getActivePaymentNumber(activeSelectedPaymentObj)
    : { activeNumber: '01410537867', isRotating: false, rotationIntervalHours: 1, allNumbers: ['01410537867'] };

  const currentPaymentNumber = paymentRotInfo.activeNumber || '01410537867';

  const copyPaymentNumber = () => {
    navigator.clipboard.writeText(currentPaymentNumber);
    setCopiedNumber(true);
    showToast(`${activeSelectedPaymentObj?.name || 'Payment'} number copied: ${currentPaymentNumber}`, 'success');
    setTimeout(() => setCopiedNumber(false), 2500);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedPackage) {
      showToast('Please select a top-up package first.', 'error');
      return;
    }

    if (isLoginRequired) {
      if (!robloxEmail.trim() || !robloxPass.trim()) {
        showToast('Please enter the Account Email and Password.', 'error');
        return;
      }
    } else if (isBirthdayGift) {
      if (!birthdayName.trim()) {
        showToast('Please enter the birthday person\'s name.', 'error');
        return;
      }
    } else if (isUIDOnly) {
      if (!playerId.trim()) {
        showToast('Please enter your Player ID (UID).', 'error');
        return;
      }
    }

    if (!customerEmail.trim()) {
      showToast('Please provide your email address.', 'error');
      return;
    }

    if (!isGiftCard && !isBirthdayGift) {
      if (!customerWhatsapp.trim()) {
        showToast('Please provide your WhatsApp contact number.', 'error');
        return;
      }
    }

    if (paymentMethod !== 'wallet') {
      if (!transactionId.trim()) {
        showToast('Please enter the transaction ID (TrxID) from your payment SMS.', 'error');
        return;
      }
    } else {
      if (!currentUser) {
        showToast('Please log in to pay using your wallet balance.', 'error');
        return;
      }
      const userWalletBal = Number(currentUser.walletBalance || 0);
      if (userWalletBal < payableAmount) {
        showToast(`Insufficient wallet balance. You have ৳${userWalletBal}, but total amount is ৳${payableAmount}.`, 'error');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const order = await placeOrder({
        gameId: game.id,
        gameName: game.name,
        packageId: selectedPackage.id,
        packageName: selectedPackage.label,
        price: payableAmount,
        originalPrice: selectedPackage.price,
        discountAmount: appliedDiscount,
        promoCode: appliedPromo?.code,
        paymentMethod: paymentMethod === 'wallet' ? 'Unika Wallet' : paymentMethod,
        transactionId: paymentMethod === 'wallet' ? `WALLET-PAID-${Date.now()}` : transactionId.trim(),
        userId: playerId.trim() || robloxEmail.trim() || customerEmail.trim(),
        zoneId: zoneId.trim(),
        customerEmail: customerEmail.trim(),
        customerWhatsapp: customerWhatsapp.trim(),
        robloxEmail: robloxEmail.trim(),
        robloxPass: robloxPass.trim(),
        secretCode: secretCode.trim(),
        birthdayName: birthdayName.trim(),
        birthdayNickname: birthdayNickname.trim(),
        birthdayNote: birthdayNote.trim(),
        birthdayPhoto: birthdayPhoto.trim()
      });

      if (order) {
        setOrderConfirmed(order);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 py-6 max-w-6xl mx-auto">
      {/* Navigation / Actions Bar */}
      <div className="flex items-center justify-between gap-4">
        <button
          onClick={() => navigateTo('store')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700 transition-colors text-xs font-bold uppercase tracking-wider cursor-pointer shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Store</span>
        </button>


      </div>

      {/* Game Header Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-slate-900 border border-slate-800 p-6 sm:p-8 flex flex-col md:flex-row items-center gap-8 shadow-xl">
        <div className="relative w-36 sm:w-44 aspect-[3/4] rounded-2xl overflow-hidden shrink-0 border-2 border-indigo-500/40 shadow-2xl">
          <img 
            src={game.image} 
            alt={game.name} 
            className="w-full h-full object-cover" 
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
        </div>

        <div className="space-y-3 flex-1 text-center md:text-left">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
            <span className="px-3 py-1 rounded-full bg-indigo-600 text-white font-black text-[10px] uppercase tracking-wider">
              {game.category}
            </span>
            <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold text-[10px] uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Instant Automated Delivery
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight">
            {game.name}
          </h1>

          <p className="text-slate-400 text-sm max-w-2xl leading-relaxed">
            {game.description || `Official top-up service for ${game.name}. Select your package below, enter your credentials, and enjoy instant delivery to your gaming account.`}
          </p>

          <div className="flex items-center justify-center md:justify-start gap-6 pt-2 text-xs font-bold text-slate-400">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-indigo-400" />
              <span>100% Genuine</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-indigo-400" />
              <span>Direct Top-Up</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Order Form */}
      <form onSubmit={handlePlaceOrder} className="space-y-8">
        {/* Step 1: Select Package */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black text-sm">
                1
              </div>
              <h2 className="text-xl font-black text-white tracking-tight">
                Select Package / Currency Option
              </h2>
            </div>
            {selectedPackage && (
              <span className="text-sm font-bold text-indigo-400 font-mono">
                Selected: {selectedPackage.label} (৳{selectedPackage.price})
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {game.packages && game.packages.map((pkg) => {
              const isSelected = selectedPackage?.id === pkg.id;
              return (
                <div
                  key={pkg.id}
                  id={`pkg-select-${pkg.id}`}
                  onClick={() => setSelectedPackage(pkg)}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer select-none flex flex-col justify-between text-center relative ${
                    isSelected
                      ? 'bg-indigo-600/15 border-indigo-500 shadow-lg shadow-indigo-600/20 scale-[1.02]'
                      : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {isSelected && (
                    <div className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-indigo-500 text-white flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </div>
                  )}

                  <div className="py-2">
                    <p className="text-white font-black text-sm sm:text-base leading-snug line-clamp-2">
                      {pkg.label}
                    </p>
                    {pkg.bonus && (
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 text-[10px] font-bold">
                        +{pkg.bonus}
                      </span>
                    )}
                  </div>

                  <div className="mt-2 pt-2 border-t border-white/5">
                    <p className="text-indigo-400 font-mono font-black text-base sm:text-lg">
                      ৳{pkg.price}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {!selectedPackage ? (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 sm:p-12 text-center space-y-4 shadow-xl">
            <div className="w-16 h-16 rounded-3xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center mx-auto shadow-lg shadow-indigo-600/20">
              <Zap className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-black text-white">Select a Recharge Package Above</h3>
              <p className="text-slate-400 text-xs sm:text-sm max-w-md mx-auto leading-relaxed">
                Choose your desired package or currency top-up option above to unlock order details and payment methods.
              </p>
            </div>
          </div>
        ) : (
          <>
        {/* Step 2: Account Credentials */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
          <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
            <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black text-sm">
              2
            </div>
            <h2 className="text-xl font-black text-white tracking-tight">
              Enter Account Credentials
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {isLoginRequired ? (
              <>
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Account Email / Username <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={robloxEmail}
                    onChange={(e) => setRobloxEmail(e.target.value)}
                    placeholder="e.g. gamer@gmail.com or username"
                    className="w-full px-4 py-3.5 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-2xl text-white text-sm focus:outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Account Password <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    value={robloxPass}
                    onChange={(e) => setRobloxPass(e.target.value)}
                    placeholder="Enter account password"
                    className="w-full px-4 py-3.5 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-2xl text-white text-sm focus:outline-none"
                  />
                </div>

                <div className="md:col-span-2 space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    2-Step Backup / Secret Code (Optional)
                  </label>
                  <input
                    type="text"
                    value={secretCode}
                    onChange={(e) => setSecretCode(e.target.value)}
                    placeholder="Provide 2FA backup code if two-step verification is enabled"
                    className="w-full px-4 py-3.5 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-2xl text-white text-sm focus:outline-none"
                  />
                  <p className="text-[11px] text-slate-500">
                    Password and backup codes are encrypted and safely stored.
                  </p>
                </div>
              </>
            ) : isBirthdayGift ? (
              <>
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Birthday Boy / Girl Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={birthdayName}
                    onChange={(e) => setBirthdayName(e.target.value)}
                    placeholder="Enter their full name"
                    className="w-full px-4 py-3.5 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-2xl text-white text-sm focus:outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Their Nickname
                  </label>
                  <input
                    type="text"
                    value={birthdayNickname}
                    onChange={(e) => setBirthdayNickname(e.target.value)}
                    placeholder="Enter nickname (optional)"
                    className="w-full px-4 py-3.5 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-2xl text-white text-sm focus:outline-none"
                  />
                </div>

                <div className="md:col-span-2 space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Birthday Wish / Note
                  </label>
                  <textarea
                    value={birthdayNote}
                    onChange={(e) => setBirthdayNote(e.target.value)}
                    placeholder="Write a sweet message for the birthday..."
                    className="w-full px-4 py-3.5 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-2xl text-white text-sm focus:outline-none h-24 resize-none"
                  />
                </div>

                <div className="md:col-span-2 space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Photo URL (Optional)
                  </label>
                  <input
                    type="text"
                    value={birthdayPhoto}
                    onChange={(e) => setBirthdayPhoto(e.target.value)}
                    placeholder="Paste an image link here"
                    className="w-full px-4 py-3.5 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-2xl text-white text-sm focus:outline-none"
                  />
                </div>
              </>
            ) : isGiftCard ? (
              <>
                <div className="md:col-span-2 space-y-2">
                  <p className="text-sm text-slate-400">Gift Cards only require your delivery email. Please proceed to the payment section.</p>
                </div>
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Player ID / UID <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={playerId}
                    onChange={(e) => setPlayerId(e.target.value)}
                    placeholder="Enter your in-game User ID (e.g. 59283719)"
                    className="w-full px-4 py-3.5 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-2xl text-white text-sm focus:outline-none"
                  />
                </div>

                {isMLBB ? (
                  <div className="space-y-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                      Zone ID <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={zoneId}
                      onChange={(e) => setZoneId(e.target.value)}
                      placeholder="e.g. 2145"
                      className="w-full px-4 py-3.5 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-2xl text-white text-sm focus:outline-none"
                    />
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                      Zone / Server (Optional)
                    </label>
                    <input
                      type="text"
                      value={zoneId}
                      onChange={(e) => setZoneId(e.target.value)}
                      placeholder="e.g. Asia / Global"
                      className="w-full px-4 py-3.5 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-2xl text-white text-sm focus:outline-none"
                    />
                  </div>
                )}
              </>
            )}

            {/* Notification Contacts */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                Delivery / Notification Email <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="your.email@example.com"
                className="w-full px-4 py-3.5 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-2xl text-white text-sm focus:outline-none"
              />
            </div>

            {(!isGiftCard && !isBirthdayGift) && (
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  WhatsApp Contact Number <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={customerWhatsapp}
                  onChange={(e) => setCustomerWhatsapp(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full px-4 py-3.5 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-2xl text-white text-sm focus:outline-none"
                />
              </div>
            )}
          </div>
        </div>

        {/* Promo Code Section */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-3 shadow-xl">
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-indigo-400" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">Have a Promo Code?</h3>
          </div>

          {!appliedPromo ? (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => {
                    setPromoInput(e.target.value.toUpperCase().replace(/\s+/g, ''));
                    setPromoError('');
                  }}
                  placeholder="Enter code (e.g. SUMMER20)"
                  className="w-full px-4 py-3 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-2xl text-white font-mono font-bold text-sm uppercase tracking-wider focus:outline-none"
                />
                {promoInput && (
                  <button
                    type="button"
                    onClick={() => setPromoInput('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleApplyPromo}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-lg shadow-indigo-600/20 active:scale-95 shrink-0"
              >
                Apply Code
              </button>
            </div>
          ) : (
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-500/20 text-emerald-400 rounded-xl">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-black text-emerald-400 text-base tracking-wider">
                      {appliedPromo.code}
                    </span>
                    <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 font-bold text-[10px] rounded-full uppercase">
                      Applied
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Discount: <strong className="text-emerald-400 font-mono">৳{appliedDiscount.toFixed(2)} OFF</strong>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRemovePromo}
                className="px-3.5 py-1.5 bg-rose-500/15 text-rose-400 hover:bg-rose-500 hover:text-white border border-rose-500/30 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Remove
              </button>
            </div>
          )}

          {promoError && (
            <p className="text-xs text-rose-400 font-medium flex items-center gap-1 mt-1">
              <X className="w-3.5 h-3.5 shrink-0" />
              <span>{promoError}</span>
            </p>
          )}
        </div>

        {/* Step 3: Payment Method */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black text-sm">
                3
              </div>
              <h2 className="text-xl font-black text-white tracking-tight">
                Select Payment Method
              </h2>
            </div>
            {currentUser && (
              <span className="text-xs font-bold text-slate-400">
                Wallet Balance: <strong className="text-indigo-400 font-mono">৳{currentUser.walletBalance || 0}</strong>
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {activePaymentMethods.map((pm) => (
              <div
                key={pm.id}
                id={`pay-method-${pm.id}`}
                onClick={() => setPaymentMethod(pm.name)}
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all text-center flex flex-col items-center justify-center ${
                  paymentMethod.toLowerCase() === pm.name.toLowerCase()
                    ? 'bg-indigo-600/15 border-indigo-500 shadow-lg shadow-indigo-600/20'
                    : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                }`}
              >
                <span className="text-sm font-black text-white">{pm.name}</span>
                <span className="text-[10px] text-slate-400 mt-1">{pm.type}</span>
              </div>
            ))}

            {/* Wallet */}
            <div
              id="pay-method-wallet"
              onClick={() => setPaymentMethod('wallet')}
              className={`p-4 rounded-2xl border-2 cursor-pointer transition-all text-center flex flex-col items-center justify-center ${
                paymentMethod === 'wallet'
                  ? 'bg-indigo-600/15 border-indigo-500 shadow-lg shadow-indigo-600/20'
                  : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
              }`}
            >
              <span className="text-sm font-black text-indigo-400">Unika Wallet</span>
              <span className="text-[10px] text-slate-500 mt-1">Instant Auto-Debit</span>
            </div>
          </div>

          {/* Payment Instructions according to selected method */}
          {paymentMethod !== 'wallet' ? (
            <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                    <span>{activeSelectedPaymentObj?.name || paymentMethod} {activeSelectedPaymentObj?.type ? `(${activeSelectedPaymentObj.type})` : ''}</span>
                    {paymentRotInfo.isRotating && (
                      <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[10px] font-bold border border-indigo-500/30 flex items-center gap-1">
                        <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                        <span>Rotates Every {paymentRotInfo.rotationIntervalHours}h</span>
                      </span>
                    )}
                  </p>
                  <p className="text-xl sm:text-2xl font-black font-mono text-emerald-400 mt-1">
                    {currentPaymentNumber}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={copyPaymentNumber}
                  className="px-4 py-2 rounded-xl bg-indigo-600/20 border border-indigo-500/40 text-indigo-400 hover:bg-indigo-600 hover:text-white font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  {copiedNumber ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedNumber ? 'Copied to Clipboard' : 'Copy Number'}</span>
                </button>
              </div>

              <div className="text-xs text-slate-400 space-y-1 bg-slate-900/60 p-3.5 rounded-xl border border-slate-800">
                <p className="font-bold text-slate-300">How to pay:</p>
                <p>1. Open your <strong>{activeSelectedPaymentObj?.name || paymentMethod}</strong> app and select option <strong>{activeSelectedPaymentObj?.type || 'Send Money'}</strong>.</p>
                <p>2. Send exact amount <strong className="text-indigo-400 font-mono">৳{payableAmount}</strong> to <strong className="text-white font-mono">{currentPaymentNumber}</strong>.</p>
                {activeSelectedPaymentObj?.instruction && (
                  <p className="text-indigo-300 font-medium pt-1">Note: {activeSelectedPaymentObj.instruction}</p>
                )}
                <p>3. Copy the <strong>Transaction ID (TrxID)</strong> from confirmation SMS/app and paste below.</p>
              </div>

              <div className="space-y-2 pt-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Transaction ID (TrxID) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value.toUpperCase())}
                  placeholder="e.g. BL92KJ18A"
                  className="w-full px-4 py-3.5 bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-2xl text-white font-mono text-base font-bold focus:outline-none"
                />
              </div>
            </div>
          ) : (
            <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-3">
                <Wallet className="w-6 h-6 text-indigo-400" />
                <div>
                  <h4 className="text-sm font-black text-white">Instant Wallet Deduction</h4>
                  <p className="text-xs text-slate-400">
                    Your balance: <strong className="text-indigo-400 font-mono">৳{Number(currentUser?.walletBalance || 0)}</strong>. Amount needed: <strong className="text-white font-mono">৳{payableAmount}</strong>.
                  </p>
                </div>
              </div>

              {!currentUser ? (
                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400 text-xs">
                  Please log in to your Unika account to pay instantly from your wallet balance.
                </div>
              ) : Number(currentUser.walletBalance || 0) < payableAmount ? (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 text-xs flex items-center justify-between">
                  <span>Insufficient balance. Please top up your wallet in your profile.</span>
                  <button
                    type="button"
                    onClick={() => navigateTo('profile')}
                    className="underline font-bold"
                  >
                    Top Up Wallet
                  </button>
                </div>
              ) : (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Sufficient balance! ৳{payableAmount} will be deducted from your wallet and your order status will be set to Pending.</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Step 4: Summary & Place Order */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl sm:rounded-3xl p-5 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-5 sm:gap-6 shadow-2xl">
          <div className="text-center sm:text-left w-full sm:w-auto">
            <span className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-widest">
              Total Order Amount
            </span>
            <div className="text-2xl sm:text-4xl font-black text-white font-mono flex items-center justify-center sm:justify-start gap-2.5 sm:gap-3 mt-0.5 sm:mt-1">
              <span className="text-indigo-400">৳</span>
              {appliedDiscount > 0 ? (
                <>
                  <span className="text-slate-500 line-through text-lg sm:text-xl">
                    {selectedPackage ? selectedPackage.price : 0}
                  </span>
                  <span className="text-emerald-400">
                    {Math.max(0, (selectedPackage?.price || 0) - appliedDiscount)}
                  </span>
                  <span className="text-[10px] sm:text-xs font-sans font-bold px-2 py-0.5 sm:px-2.5 sm:py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-xl">
                    Saved ৳{appliedDiscount}
                  </span>
                </>
              ) : (
                <span>{selectedPackage ? selectedPackage.price : 0}</span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Package: <strong className="text-white">{selectedPackage ? selectedPackage.label : 'None selected'}</strong>
            </p>
          </div>

          <button
            type="submit"
            id="place-order-submit-btn"
            disabled={isSubmitting || !selectedPackage}
            className="w-full sm:w-auto px-8 sm:px-10 py-3.5 sm:py-5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl sm:rounded-2xl font-black text-sm sm:text-lg transition-all shadow-xl shadow-indigo-600/30 active:scale-95 cursor-pointer uppercase tracking-wider"
          >
            {isSubmitting ? 'PROCESSING ORDER...' : 'CONFIRM & PLACE ORDER'}
          </button>
        </div>

        {/* Mobile Sticky Action Bar (Phone Only) */}
        {selectedPackage && (
          <div className="sm:hidden fixed bottom-[52px] left-0 right-0 z-30 bg-slate-900/95 backdrop-blur-xl border-t border-slate-800 px-4 py-2.5 flex items-center justify-between shadow-2xl">
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase truncate max-w-[150px]">
                {selectedPackage.label}
              </p>
              <p className="text-base font-black font-mono text-emerald-400">
                ৳{appliedDiscount > 0 ? Math.max(0, selectedPackage.price - appliedDiscount) : selectedPackage.price}
              </p>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-indigo-600/40 active:scale-95 transition-transform flex items-center gap-1.5"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Ordering...' : 'Order Now'}</span>
            </button>
          </div>
        )}
          </>
        )}
      </form>

      {/* Confirmed Order Modal */}
      {orderConfirmed && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-md w-full text-center space-y-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-2xl font-black text-white">Order Submitted!</h3>
              <p className="text-slate-400 text-xs mt-1">
                Order ID: <strong className="text-white font-mono">{orderConfirmed.id}</strong>
              </p>
            </div>

            <div className="bg-slate-950/80 rounded-2xl p-4 text-xs space-y-2 text-left border border-slate-800">
              <div className="flex justify-between">
                <span className="text-slate-500">Game:</span>
                <span className="text-white font-bold">{orderConfirmed.gameName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Package:</span>
                <span className="text-white font-bold">{orderConfirmed.packageName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Price:</span>
                <span className="text-indigo-400 font-mono font-bold">৳{orderConfirmed.price}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment:</span>
                <span className="text-white font-bold">{orderConfirmed.paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status:</span>
                <span className={`font-bold uppercase ${
                  orderConfirmed.status === 'Completed'
                    ? 'text-emerald-400'
                    : orderConfirmed.status === 'Processing'
                    ? 'text-indigo-400'
                    : orderConfirmed.status === 'Pending'
                    ? 'text-sky-400'
                    : orderConfirmed.status === 'Cancelled' || orderConfirmed.status === 'Failed' || orderConfirmed.status === 'Rejected'
                    ? 'text-rose-400'
                    : 'text-amber-400'
                }`}>
                  {orderConfirmed.status}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <button
                onClick={() => {
                  setOrderConfirmed(null);
                  navigateTo('my-orders');
                }}
                className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider transition-all"
              >
                Track in My Orders
              </button>

              <button
                onClick={() => {
                  setOrderConfirmed(null);
                  navigateTo('store');
                }}
                className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-bold text-xs uppercase tracking-wider transition-all"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        </div>
      )}


    </div>
  );
};
