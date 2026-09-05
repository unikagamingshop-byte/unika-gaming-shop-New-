const fs = require('fs');
let code = fs.readFileSync('src/pages/GameDetailPage.tsx', 'utf8');

// Add types and lucide icons
code = code.replace("import { Game, GamePackage } from '../types';", "import { Game, GamePackage, PromoCode } from '../types';");
code = code.replace("  Edit\n} from 'lucide-react';", "  Edit,\n  Tag,\n  Ticket,\n  Percent,\n  X\n} from 'lucide-react';");

// Destructure validatePromoCode
code = code.replace("    placeOrder, \n    showToast \n  } = useApp();", "    placeOrder, \n    validatePromoCode,\n    showToast \n  } = useApp();");

// Add state variables inside GameDetailPage
const stateAnchor = "  const [orderConfirmed, setOrderConfirmed] = useState<any>(null);";
const promoStates = `  const [orderConfirmed, setOrderConfirmed] = useState<any>(null);

  // Promo Code States
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null);
  const [appliedDiscount, setAppliedDiscount] = useState<number>(0);
  const [promoError, setPromoError] = useState<string>('');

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
      showToast(\`Promo code "\${result.promo.code}" applied! You saved ৳\${result.discountAmount}.\`, 'success');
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
  }, [selectedPackage]);`;

code = code.replace(stateAnchor, promoStates);

// Update order submission logic inside handleOrderSubmit
const submitAnchor = "    const createdOrder = await placeOrder({";
const updatedSubmit = `    const originalPrice = selectedPackage.price;
    const finalPrice = Math.max(0, originalPrice - appliedDiscount);

    if (paymentMethod === 'wallet' && currentUser) {
      if ((currentUser.walletBalance || 0) < finalPrice) {
        showToast('Insufficient wallet balance to place this order.', 'error');
        return;
      }
    }

    const createdOrder = await placeOrder({
      price: finalPrice,
      originalPrice: originalPrice,
      discountAmount: appliedDiscount,
      promoCode: appliedPromo?.code,`;

code = code.replace("      price: selectedPackage.price,", "      price: Math.max(0, selectedPackage.price - appliedDiscount),\n      originalPrice: selectedPackage.price,\n      discountAmount: appliedDiscount,\n      promoCode: appliedPromo?.code,");

// Add Promo Code UI before Step 4: Summary & Place Order
const step4Anchor = "{/* Step 4: Summary & Place Order */}";
const promoCodeUI = `        {/* Promo Code Section */}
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
                    setPromoInput(e.target.value.toUpperCase().replace(/\\s+/g, ''));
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

        {/* Step 4: Summary & Place Order */}`;

code = code.replace(step4Anchor, promoCodeUI);

// Update price breakdown display in Step 4
const priceAnchor = `            <div className="text-3xl sm:text-4xl font-black text-white font-mono flex items-center gap-2 mt-1">
              <span className="text-indigo-400">৳</span>
              <span>{selectedPackage ? selectedPackage.price : 0}</span>
            </div>`;

const priceDisplay = `            <div className="text-3xl sm:text-4xl font-black text-white font-mono flex items-center gap-3 mt-1">
              <span className="text-indigo-400">৳</span>
              {appliedDiscount > 0 ? (
                <>
                  <span className="text-slate-500 line-through text-xl">
                    {selectedPackage ? selectedPackage.price : 0}
                  </span>
                  <span className="text-emerald-400">
                    {Math.max(0, (selectedPackage?.price || 0) - appliedDiscount)}
                  </span>
                  <span className="text-xs font-sans font-bold px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-xl">
                    Saved ৳{appliedDiscount}
                  </span>
                </>
              ) : (
                <span>{selectedPackage ? selectedPackage.price : 0}</span>
              )}
            </div>`;

code = code.replace(priceAnchor, priceDisplay);

fs.writeFileSync('src/pages/GameDetailPage.tsx', code);
console.log("GameDetailPage updated with Promo Code support!");
