const fs = require('fs');
let code = fs.readFileSync('src/pages/AdminPanel.tsx', 'utf8');

// Add states right after promo code states
const promoStateAnchor = "  const [isSavingPromo, setIsSavingPromo] = useState(false);";
const msgStates = `  const [isSavingPromo, setIsSavingPromo] = useState(false);

  // Order Send Message Modal States
  const [showOrderMsgModal, setShowOrderMsgModal] = useState(false);
  const [messagingOrder, setMessagingOrder] = useState<Order | null>(null);
  const [orderMsgText, setOrderMsgText] = useState('');
  const [isSendingOrderMsg, setIsSendingOrderMsg] = useState(false);

  const handleOpenSendMessageModal = (order: Order) => {
    setMessagingOrder(order);
    setOrderMsgText(\`Hello! Regarding your order #\${order.id} (\${order.gameName} - \${order.packageName}): \`);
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
      showToast(\`Text message sent to \${messagingOrder.customerEmail}!\`, 'success');
      setShowOrderMsgModal(false);
      setOrderMsgText('');
    } catch (err) {
      showToast('Failed to send message.', 'error');
    } finally {
      setIsSendingOrderMsg(false);
    }
  };`;

code = code.replace(promoStateAnchor, msgStates);

// Add "Send Text" button in Orders row actions
const orderActionAnchor = `                              {/* Quick Action buttons */}
                              <div className="flex items-center gap-1.5 pt-1">`;

const sendBtnAction = `                              {/* Quick Action buttons */}
                              <div className="flex items-center gap-1.5 pt-1">
                                <button
                                  onClick={() => handleOpenSendMessageModal(order)}
                                  className="px-2.5 py-1 rounded-lg bg-sky-600/20 hover:bg-sky-600 text-sky-300 hover:text-white border border-sky-500/30 font-bold text-[10px] uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-all shrink-0"
                                  title="Send Text Message to Customer"
                                >
                                  <Send className="w-3 h-3" />
                                  <span>Send Text</span>
                                </button>`;

code = code.replace(orderActionAnchor, sendBtnAction);

// Insert Modal before showAdjustModal
const adjustModalAnchor = "{showAdjustModal && (";
const sendMsgModalJSX = `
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
                  onClick={() => setOrderMsgText(\`Your order #\${messagingOrder.id} has been completed successfully! Thank you for buying from Unika Gaming Shop.\`)}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-indigo-600 hover:text-white text-slate-300 rounded-lg text-[10px] font-bold transition-all cursor-pointer"
                >
                  "Order Completed!"
                </button>
                <button
                  type="button"
                  onClick={() => setOrderMsgText(\`Please check your Transaction ID (TrxID) for order #\${messagingOrder.id}. We couldn't verify the payment.\`)}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-amber-600 hover:text-white text-slate-300 rounded-lg text-[10px] font-bold transition-all cursor-pointer"
                >
                  "Verify TrxID"
                </button>
                <button
                  type="button"
                  onClick={() => setOrderMsgText(\`Your order #\${messagingOrder.id} is currently being processed. It will be delivered within 5-10 minutes!\`)}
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
`;

code = code.replace(adjustModalAnchor, sendMsgModalJSX + "\n      " + adjustModalAnchor);

fs.writeFileSync('src/pages/AdminPanel.tsx', code);
console.log("AdminPanel updated with Send Message Modal!");
