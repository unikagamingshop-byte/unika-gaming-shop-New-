import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  MessageSquare, 
  PhoneCall, 
  HelpCircle, 
  Clock, 
  ChevronDown, 
  ChevronUp, 
  Send, 
  CheckCircle2,
  ExternalLink
} from 'lucide-react';

export const SupportChatPage: React.FC = () => {
  const { currentUser, sendChatMessage, showToast } = useApp();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [messageText, setMessageText] = useState('');
  const [isSending, setIsSending] = useState(false);

  const faqs = [
    {
      q: 'How fast is gaming currency delivered?',
      a: 'Most top-ups (Free Fire, PUBG Mobile, MLBB) are processed within 2 to 10 minutes once payment verification is completed. Subscriptions or manual account top-ups may take between 15-30 minutes.'
    },
    {
      q: 'What should I do if my order is delayed?',
      a: 'Check your order status under "My Orders". Ensure the Transaction ID (TrxID) entered matches your SMS. If status shows "Pending" for more than 15 minutes, please message us on WhatsApp or through live chat with your Order ID.'
    },
    {
      q: 'Can I pay using my Unika Wallet balance?',
      a: 'Yes! If you have sufficient balance in your wallet, you can select "Unika Wallet" at checkout for instant debit and automatic order processing without waiting for manual verification.'
    },
    {
      q: 'How do I top up my wallet balance?',
      a: 'Visit your Profile page by clicking on your avatar in the navigation bar. Go to the "Wallet" tab, select your payment channel (bKash/Nagad/Upay), enter the amount and TrxID, and submit. Our staff will approve it promptly.'
    },
    {
      q: 'What if I entered an incorrect Player ID (UID)?',
      a: 'Contact us immediately through WhatsApp or Live Chat before the order status transitions to "Completed". Once delivered to an incorrect ID on game servers, transactions cannot be reversed.'
    }
  ];

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim()) return;

    setIsSending(true);
    try {
      await sendChatMessage(messageText.trim(), 'user');
      setMessageText('');
      showToast('Message sent to Unika Support! Opening live chat...', 'success');
      window.dispatchEvent(new CustomEvent('open-ai-chat'));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-8 space-y-12">
      {/* Header */}
      <div className="text-center space-y-4 max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 text-xs font-black uppercase tracking-widest">
          <MessageSquare className="w-3.5 h-3.5" />
          Customer Help & Live Dispatch
        </div>
        <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight">
          SUPPORT & HELP DESK
        </h1>
        <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
          Need help with an order, recharge verification, or game points? Our team is available 24/7.
        </p>
      </div>

      {/* Direct Contact Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* WhatsApp Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-4 hover:border-emerald-500/40 transition-all flex flex-col justify-between shadow-xl">
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-lg">
              WA
            </div>
            <h3 className="text-xl font-black text-white">Direct WhatsApp Hotline</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Fastest response for urgent order escalation, verification issues, or payment queries directly with our staff.
            </p>
            <p className="text-emerald-400 font-mono font-bold text-lg pt-1">
              +880 1410-537867
            </p>
          </div>

          <a
            href="https://wa.me/8801410537867"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider text-center flex items-center justify-center gap-2 transition-all"
          >
            <span>Open WhatsApp Chat</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>

        {/* Live Support Widget Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-4 hover:border-indigo-500/40 transition-all flex flex-col justify-between shadow-xl">
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
              <MessageSquare className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-black text-white">Interactive Live Support</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Instant AI and staff-connected live chat widget for tracking orders, checking inventory, and troubleshooting.
            </p>
            <div className="flex items-center gap-2 pt-1 text-xs text-indigo-300 font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Agents Active Right Now</span>
            </div>
          </div>

          <button
            onClick={() => window.dispatchEvent(new CustomEvent('open-ai-chat'))}
            className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider text-center flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <span>Launch Live Chat</span>
            <MessageSquare className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Quick Message Box */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-4 shadow-xl">
        <h3 className="text-xl font-black text-white">Send a Quick Message to Desk</h3>
        <p className="text-slate-400 text-xs sm:text-sm">
          Have a general question? Drop your query here and our live support system will follow up.
        </p>

        <form onSubmit={handleSendMessage} className="space-y-4">
          <textarea
            rows={3}
            required
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            placeholder="Describe your issue or question (include Order ID if applicable)..."
            className="w-full p-4 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-2xl text-white text-sm focus:outline-none placeholder:text-slate-500"
          />

          <button
            type="submit"
            disabled={isSending || !messageText.trim()}
            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{isSending ? 'Sending...' : 'Send Message'}</span>
          </button>
        </form>
      </div>

      {/* Frequently Asked Questions */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-10 space-y-6 shadow-xl">
        <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
          <HelpCircle className="w-6 h-6 text-indigo-400" />
          <h2 className="text-2xl font-black text-white tracking-tight">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={idx}
                className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-950/60 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full p-5 text-left flex items-center justify-between gap-4 font-bold text-white text-sm hover:text-indigo-400 transition-colors cursor-pointer"
                >
                  <span>{faq.q}</span>
                  {isOpen ? <ChevronUp className="w-4 h-4 shrink-0 text-slate-400" /> : <ChevronDown className="w-4 h-4 shrink-0 text-slate-400" />}
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 text-xs text-slate-400 leading-relaxed border-t border-slate-800/60 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
