const fs = require('fs');
let code = fs.readFileSync('src/pages/AdminPanel.tsx', 'utf8');

// 1. Add FileText to lucide-react imports
code = code.replace("  Calendar,\n  Infinity as InfinityIcon", "  Calendar,\n  FileText,\n  Infinity as InfinityIcon");

// 2. Destructure settings and saveSettings from useApp()
code = code.replace("    promoCodes,\n    savePromoCode,", "    promoCodes,\n    settings,\n    saveSettings,\n    savePromoCode,");

// 3. Update activeTab type
code = code.replace("const [activeTab, setActiveTab] = useState<'analytics' | 'orders' | 'products' | 'users' | 'promocodes' | 'wallet' | 'admins' | 'chat'>('analytics');", "const [activeTab, setActiveTab] = useState<'analytics' | 'orders' | 'products' | 'users' | 'promocodes' | 'wallet' | 'admins' | 'chat' | 'privacy'>('analytics');");

// 4. Add state for privacy policy form
const promoStateAnchor = "  const [isSavingPromo, setIsSavingPromo] = useState(false);";
const privacyState = `  const [isSavingPromo, setIsSavingPromo] = useState(false);

  // Privacy Policy Manager States
  const [privacyPolicyInput, setPrivacyPolicyInput] = useState<string>(
    settings?.privacyPolicyText || \`Unika Gaming Shop Privacy Policy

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
- If you have questions regarding this Privacy Policy, please reach out via our 24/7 Support Desk or WhatsApp support.\`
  );
  const [isSavingPrivacy, setIsSavingPrivacy] = useState(false);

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
  };`;

code = code.replace(promoStateAnchor, privacyState);

// 5. Add Privacy Policy to Tab Navigation list
const tabNavAnchor = "          { id: 'chat', label: 'Live Support Desk', icon: MessageSquare }";
const tabNavNew = "          { id: 'chat', label: 'Live Support Desk', icon: MessageSquare },\n          { id: 'privacy', label: 'Privacy Policy', icon: FileText }";

code = code.replace(tabNavAnchor, tabNavNew);

// 6. Add Privacy Policy tab content before closing main div
const chatTabEndAnchor = "{/* TAB 7: LIVE SUPPORT DESK */}";

const privacyTabJSX = `{/* TAB 8: PRIVACY POLICY MANAGER */}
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
                    setPrivacyPolicyInput(\`Unika Gaming Shop Privacy Policy

Effective Date: January 1, 2026

At Unika Gaming Shop, we prioritize the privacy and security of our gaming community. This Privacy Policy outlines how we collect, use, and safeguard your personal information when you purchase game recharge, top-ups, gift cards, or subscriptions through our platform.

1. Information We Collect
- Contact Information: Email address and WhatsApp contact number for order delivery.
- Gaming Account Details: Player ID (UID), Zone ID, or credentials provided for direct top-ups.
- Payment Identifiers: Mobile banking transaction IDs (TrxID) to verify bKash, Nagad, or Upay deposits.

2. How We Use Your Information
- To process, verify, and complete your game currency orders promptly.
- To send instant status notifications regarding order fulfillment or support messages.
- We NEVER sell, rent, or trade your personal or gaming account information to third parties.

3. Security & Data Protection
- Sensitive credentials provided for in-game purchases are handled over encrypted channels and accessed strictly during dispatch.

4. Contact Us
- If you have questions regarding this policy, reach out via our 24/7 Support Desk or WhatsApp support.\`);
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

      {/* TAB 7: LIVE SUPPORT DESK */}`;

code = code.replace(chatTabEndAnchor, privacyTabJSX);

fs.writeFileSync('src/pages/AdminPanel.tsx', code);
console.log("AdminPanel updated with Privacy Policy Manager!");
