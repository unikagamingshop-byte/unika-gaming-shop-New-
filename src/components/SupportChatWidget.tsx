import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { 
  MessageSquare, 
  X, 
  Send, 
  Shield, 
  CheckCheck, 
  Clock, 
  Sparkles,
  PhoneCall
} from 'lucide-react';

export const SupportChatWidget: React.FC = () => {
  const { 
    currentUser, 
    chats, 
    sendChatMessage 
  } = useApp();

  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Listen for custom event to open chat widget
  useEffect(() => {
    const handleOpenChat = (e: Event) => {
      setIsOpen(true);
      const customEvent = e as CustomEvent;
      if (customEvent.detail?.orderId) {
        setInputText(`Inquiry regarding Order ID: ${customEvent.detail.orderId}. `);
      }
    };
    window.addEventListener('open-ai-chat', handleOpenChat);
    return () => window.removeEventListener('open-ai-chat', handleOpenChat);
  }, []);

  const [lastSeenMsgId, setLastSeenMsgId] = useState<string>(() => {
    try {
      return localStorage.getItem('unika_last_seen_admin_msg') || '';
    } catch {
      return '';
    }
  });

  // Filter messages for current user or guest
  const userIdentifier = currentUser ? (currentUser.email || currentUser.id) : 'guest';
  const relevantChats = chats.filter(
    (c) => c.userId === userIdentifier || c.userName === currentUser?.name || (!currentUser && c.userId === 'guest')
  );

  const adminMessages = relevantChats.filter(c => c.role === 'admin');
  const latestAdminMsg = adminMessages.length > 0 ? adminMessages[adminMessages.length - 1] : null;

  // Has unread admin messages if latest admin msg ID isn't lastSeenMsgId
  const hasUnreadAdminMessages = Boolean(
    latestAdminMsg && latestAdminMsg.id !== lastSeenMsgId
  );

  // Auto-mark as seen/watched when the user opens the chat box
  useEffect(() => {
    if (isOpen && latestAdminMsg) {
      setLastSeenMsgId(latestAdminMsg.id);
      try {
        localStorage.setItem('unika_last_seen_admin_msg', latestAdminMsg.id);
      } catch (e) {
        // ignore storage errors
      }
    }
  }, [isOpen, latestAdminMsg]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, relevantChats.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const text = inputText.trim();
    setInputText('');
    setIsTyping(true);

    try {
      await sendChatMessage(text, 'user');
    } finally {
      setIsTyping(false);
    }
  };

  const quickQuestions = [
    'How long does Free Fire top-up take?',
    'I just sent bKash payment, when will it be verified?',
    'How do I find my MLBB Zone ID?',
    'What is the Unika WhatsApp hotline?'
  ];

  return (
    <>
      {/* Floating Trigger Button */}
      <div id="floating-support-chat-btn" className="fixed bottom-20 sm:bottom-6 right-3.5 sm:right-6 z-40 flex flex-col items-end gap-2">
        {hasUnreadAdminMessages && !isOpen && (
          <div 
            onClick={() => setIsOpen(true)}
            className="px-3 py-1.5 bg-sky-500 hover:bg-sky-400 text-white text-[11px] font-black rounded-xl shadow-2xl animate-bounce flex items-center gap-1.5 border border-sky-300/40 cursor-pointer select-none"
          >
            <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
            <span>New Admin Message!</span>
          </div>
        )}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="relative flex items-center gap-2.5 px-3.5 sm:px-4 py-3 sm:py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs uppercase tracking-wider shadow-2xl shadow-indigo-600/40 hover:scale-105 active:scale-95 transition-all cursor-pointer"
        >
          <MessageSquare className="w-4 h-4 fill-current" />
          <span className="hidden sm:inline">24/7 Support</span>
          {hasUnreadAdminMessages ? (
            <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black absolute -top-2 -right-2 border-2 border-slate-900 shadow-md">
              NEW
            </span>
          ) : (
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping absolute -top-1 -right-1" />
          )}
        </button>
      </div>

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-16 sm:bottom-20 right-2 sm:right-6 z-50 w-[calc(100vw-1rem)] sm:w-[380px] h-[520px] max-h-[calc(100vh-5rem)] bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden backdrop-blur-2xl">
          {/* Header */}
          <div className="bg-slate-950 px-5 py-4 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-9 h-9 rounded-xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400 font-bold">
                  <Shield className="w-5 h-5" />
                </div>
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-slate-950" />
              </div>
              <div>
                <h4 className="text-white font-black text-sm">Unika Live Desk</h4>
                <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Rahin & Staff Online</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <a
                href="https://wa.me/8801410537867"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 text-slate-400 hover:text-emerald-400 hover:bg-slate-800 rounded-xl transition-colors"
                title="WhatsApp Direct"
              >
                <PhoneCall className="w-4 h-4" />
              </a>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
            {/* Greeting */}
            <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-3.5 space-y-1 text-slate-300">
              <p className="font-bold text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                Welcome to Unika Gaming Shop!
              </p>
              <p className="text-[11px] leading-relaxed text-slate-400">
                How can we assist you today? Ask about game currencies, order delivery, or wallet top-up.
              </p>
            </div>

            {/* Quick Inquiry Chips */}
            {relevantChats.length === 0 && (
              <div className="space-y-1.5 pt-2">
                <span className="text-[10px] uppercase font-bold text-slate-500">Suggested Questions:</span>
                <div className="flex flex-col gap-1.5">
                  {quickQuestions.map((q, idx) => (
                    <button
                      key={idx}
                      onClick={() => setInputText(q)}
                      className="text-left p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-indigo-500 text-[11px] text-slate-300 hover:text-white transition-all cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Message Stream */}
            {relevantChats.map((msg) => {
              const isAdmin = msg.role === 'admin';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isAdmin ? 'items-start' : 'items-end'}`}
                >
                  <span className="text-[9px] text-slate-500 font-mono mb-1">
                    {isAdmin ? (msg.adminName || 'Admin Rahin') : 'You'} •{' '}
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <div
                    className={`max-w-[85%] p-3.5 rounded-2xl leading-relaxed text-xs ${
                      isAdmin
                        ? 'bg-slate-800 text-slate-200 rounded-tl-none border border-slate-700'
                        : 'bg-indigo-600 text-white rounded-br-none shadow-md'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })}

            {isTyping && (
              <div className="flex items-center gap-1.5 text-slate-500 text-[10px] font-mono p-2">
                <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" />
                <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.4s]" />
                <span className="ml-1 text-slate-400">Agent is reviewing...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Message Input */}
          <form onSubmit={handleSend} className="p-3 bg-slate-950 border-t border-slate-800 flex items-center gap-2">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask a question or type TrxID..."
              className="flex-1 px-3.5 py-2.5 bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl text-white text-xs focus:outline-none"
            />
            <button
              type="submit"
              disabled={!inputText.trim()}
              className="p-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl transition-all cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
