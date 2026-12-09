import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Package, 
  Search, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  MessageSquare, 
  ExternalLink,
  ChevronRight,
  ShieldAlert
} from 'lucide-react';

export const MyOrdersPage: React.FC = () => {
  const { orders, currentUser, navigateTo } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Verifying Payment' | 'Pending' | 'Processing' | 'Completed' | 'Cancelled' | 'Failed'>('ALL');

  // Filter orders
  const displayedOrders = React.useMemo(() => {
    return orders.filter(order => {
      const q = searchQuery.trim().toLowerCase();

      // Is it owned by the current logged-in user?
      const isMyOrder = currentUser 
        ? (order.customerEmail?.toLowerCase() === currentUser.email?.toLowerCase() || 
           order.walletOwnerId === currentUser.id ||
           order.userId === currentUser.id || 
           (currentUser.phone && order.customerWhatsapp && String(order.customerWhatsapp).includes(String(currentUser.phone))))
        : false;

      // Does it match the search query?
      const matchesSearch = q ? (
        order.id.toLowerCase().includes(q) ||
        order.gameName.toLowerCase().includes(q) ||
        String(order.packageName).toLowerCase().includes(q) ||
        (order.transactionId && String(order.transactionId).toLowerCase().includes(q)) ||
        (order.trxId && String(order.trxId).toLowerCase().includes(q)) ||
        (order.customerEmail && order.customerEmail.toLowerCase().includes(q)) ||
        (order.customerWhatsapp && String(order.customerWhatsapp).includes(q))
      ) : true;

      const matchesStatus = statusFilter === 'ALL' || order.status === statusFilter;

      // Display logic based on auth state
      if (currentUser) {
        // If logged in, show their orders. Apply search filter if present.
        return isMyOrder && matchesSearch && matchesStatus;
      } else {
        // If guest (not logged in), show nothing by default.
        if (!q) return false;

        // For guests, only allow exact matches on specific fields to protect privacy.
        const guestMatch = 
          order.id.toLowerCase() === q ||
          (order.transactionId && String(order.transactionId).toLowerCase() === q) ||
          (order.trxId && String(order.trxId).toLowerCase() === q) ||
          (order.customerWhatsapp && String(order.customerWhatsapp) === q) ||
          (order.customerEmail && order.customerEmail.toLowerCase() === q);

        return guestMatch && matchesStatus;
      }
    });
  }, [orders, currentUser, searchQuery, statusFilter]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-black uppercase">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Completed
          </span>
        );
      case 'Processing':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 text-xs font-black uppercase">
            <Clock className="w-3.5 h-3.5 animate-spin" />
            Processing
          </span>
        );
      case 'Verifying Payment':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-black uppercase">
            <Clock className="w-3.5 h-3.5" />
            Verifying Payment
          </span>
        );
      case 'Pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-400 text-xs font-black uppercase">
            <Clock className="w-3.5 h-3.5" />
            Pending
          </span>
        );
      case 'Cancelled':
      case 'Failed':
      case 'Rejected':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs font-black uppercase">
            <XCircle className="w-3.5 h-3.5" />
            {status}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-500/15 border border-slate-500/30 text-slate-300 text-xs font-black uppercase">
            <Clock className="w-3.5 h-3.5" />
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-5 sm:space-y-8 py-2 sm:py-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="text-center space-y-2 sm:space-y-4 max-w-2xl mx-auto">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight">
          MY ORDERS & TRACKING
        </h1>
        <p className="text-slate-400 text-xs sm:text-sm md:text-base max-w-xl mx-auto">
          Track real-time delivery status of your game top-ups, voucher serials, and transactions.
        </p>
      </div>

      {/* Lookup & Filter Box */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 space-y-3 sm:space-y-4 shadow-xl">
        <div className="relative">
          <Search className="absolute left-3.5 sm:left-4 top-1/2 -translate-y-1/2 w-4 sm:w-5 h-4 sm:h-5 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Order ID, TrxID, Email, or Phone..."
            className="w-full pl-10 sm:pl-12 pr-4 py-3 sm:py-3.5 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-xl sm:rounded-2xl text-white text-xs sm:text-sm font-medium focus:outline-none"
          />
        </div>

        {/* Status Filters */}
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 scrollbar-none text-[10px] sm:text-xs font-bold uppercase -mx-1 px-1">
          {(['ALL', 'Verifying Payment', 'Pending', 'Processing', 'Completed', 'Cancelled', 'Failed'] as const).map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl transition-all shrink-0 active:scale-95 ${
                statusFilter === status
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'bg-slate-950/60 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Orders List */}
      <div className="space-y-3.5 sm:space-y-4">
        {displayedOrders.length > 0 ? (
          displayedOrders.map((order) => (
            <div
              key={order.id}
              id={`order-card-${order.id}`}
              className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl sm:rounded-3xl p-4 sm:p-6 transition-all space-y-3.5 sm:space-y-4 shadow-lg"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 border-b border-slate-800 pb-3 sm:pb-4">
                <div>
                  <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                    <span className="text-xs sm:text-sm font-mono font-black text-indigo-400">
                      {order.id}
                    </span>
                    <span className="text-slate-600">•</span>
                    <span className="text-[10px] sm:text-xs text-slate-400">
                      {new Date(order.date).toLocaleString()}
                    </span>
                  </div>
                  <h3 className="text-base sm:text-xl font-black text-white mt-1">
                    {order.gameName} — <span className="text-slate-300 font-semibold">{order.packageName}</span>
                  </h3>
                </div>

                <div className="self-start sm:self-auto">
                  {getStatusBadge(order.status)}
                </div>
              </div>

              {/* Order Meta Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4 text-xs">
                <div className="bg-slate-950/60 p-2.5 sm:p-3 rounded-xl sm:rounded-2xl border border-slate-800/80">
                  <p className="text-[10px] text-slate-500 font-bold uppercase">Amount</p>
                  <p className="text-white font-mono font-black text-sm sm:text-base mt-0.5">
                    ৳{order.price}
                  </p>
                </div>

                <div className="bg-slate-950/60 p-2.5 sm:p-3 rounded-xl sm:rounded-2xl border border-slate-800/80">
                  <p className="text-[10px] text-slate-500 font-bold uppercase">Target ID</p>
                  <p className="text-white font-mono font-bold truncate mt-0.5" title={order.userId}>
                    {order.userId || 'N/A'}
                  </p>
                </div>

                <div className="bg-slate-950/60 p-2.5 sm:p-3 rounded-xl sm:rounded-2xl border border-slate-800/80">
                  <p className="text-[10px] text-slate-500 font-bold uppercase">Payment Channel</p>
                  <p className="text-white font-bold truncate mt-0.5">
                    {order.paymentMethod}
                  </p>
                </div>

                <div className="bg-slate-950/60 p-2.5 sm:p-3 rounded-xl sm:rounded-2xl border border-slate-800/80">
                  <p className="text-[10px] text-slate-500 font-bold uppercase">TrxID</p>
                  <p className="text-indigo-400 font-mono font-bold truncate mt-0.5" title={String(order.transactionId || order.trxId || '')}>
                    {order.transactionId || order.trxId || 'None'}
                  </p>
                </div>
              </div>

              {/* Admin Note if present */}
              {order.adminNote && (
                <div className="bg-indigo-950/20 border border-indigo-500/20 rounded-xl sm:rounded-2xl p-3 sm:p-3.5 text-xs text-indigo-300 flex items-start gap-2 sm:gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 text-indigo-400 mt-0.5" />
                  <div>
                    <span className="font-bold text-white block">Status Note:</span>
                    {order.adminNote}
                  </div>
                </div>
              )}

              {/* Support link for order */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-800/50 text-xs">
                <span className="text-slate-500 text-[11px] sm:text-xs">Need assistance with this order?</span>
                <button
                  onClick={() => {
                    window.dispatchEvent(new CustomEvent('open-ai-chat', { detail: { orderId: order.id } }));
                  }}
                  className="text-indigo-400 hover:text-indigo-300 font-bold flex items-center gap-1.5 cursor-pointer text-xs"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Contact Support</span>
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-20 bg-slate-900/40 border border-dashed border-slate-800 rounded-3xl p-8 space-y-4">
            <Package className="w-12 h-12 text-slate-600 mx-auto" />
            <h3 className="text-lg font-bold text-white">No orders found</h3>
            <p className="text-slate-400 text-xs max-w-sm mx-auto">
              {currentUser 
                ? "You haven't placed any orders with this account yet, or no orders match your search." 
                : "No orders found. If you ordered as a guest, search above with your exact Order ID or WhatsApp number."}
            </p>
            <button
              onClick={() => navigateTo('store')}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider"
            >
              Browse Games in Store
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
