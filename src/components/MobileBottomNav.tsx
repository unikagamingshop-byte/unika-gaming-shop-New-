import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  Home, 
  Gamepad2, 
  Package, 
  MessageSquare, 
  User, 
  Shield 
} from 'lucide-react';

export const MobileBottomNav: React.FC = () => {
  const { 
    activePage, 
    navigateTo, 
    currentUser, 
    currentAdmin,
    orders, 
    chats 
  } = useApp();

  // Calculate pending orders count for badge
  const pendingOrdersCount = React.useMemo(() => {
    if (!currentUser) return 0;
    return orders.filter(
      (o) => 
        (o.userId === currentUser.id || o.walletOwnerId === currentUser.id || o.customerEmail?.toLowerCase() === currentUser.email?.toLowerCase()) &&
        (o.status === 'Verifying Payment' || o.status === 'Pending' || o.status === 'Processing')
    ).length;
  }, [orders, currentUser]);

  // Check for admin chat activity
  const userIdentifier = currentUser ? (currentUser.email || currentUser.id) : 'guest';
  const hasUnread = chats.some(c => c.role === 'admin' && (c.userId === userIdentifier || (!currentUser && c.userId === 'guest')));

  // Don't show bottom nav if in admin dashboard
  if (activePage === 'admin-dashboard') {
    return null;
  }

  const navButtons = [
    {
      id: 'home',
      label: 'Home',
      icon: Home,
      page: 'home',
      isActive: activePage === 'home'
    },
    {
      id: 'store',
      label: 'Store',
      icon: Gamepad2,
      page: 'store',
      isActive: activePage === 'store' || activePage === 'game-detail'
    },
    {
      id: 'orders',
      label: 'Orders',
      icon: Package,
      page: 'my-orders',
      badge: pendingOrdersCount > 0 ? pendingOrdersCount : null,
      isActive: activePage === 'my-orders'
    },
    {
      id: 'support',
      label: 'Support',
      icon: MessageSquare,
      isAction: true,
      hasDot: hasUnread,
      action: () => {
        window.dispatchEvent(new CustomEvent('open-ai-chat'));
      },
      isActive: activePage === 'support-chat'
    },
    {
      id: 'profile',
      label: currentUser ? 'Profile' : 'Login',
      icon: User,
      page: currentUser ? 'profile' : 'login',
      isActive: activePage === 'profile' || activePage === 'login' || activePage === 'signup'
    }
  ];

  return (
    <div 
      id="mobile-bottom-navigation"
      className="fixed bottom-0 left-0 right-0 z-40 bg-slate-900/95 backdrop-blur-xl border-t border-slate-800/90 px-2 py-1.5 flex items-center justify-around sm:hidden shadow-[0_-10px_25px_-5px_rgba(0,0,0,0.5)] transition-all"
      style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 6px), 8px)' }}
    >
      {navButtons.map((btn) => {
        const Icon = btn.icon;
        const active = btn.isActive;

        return (
          <button
            key={btn.id}
            id={`mobile-tab-${btn.id}`}
            onClick={() => {
              if (btn.isAction && btn.action) {
                btn.action();
              } else if (btn.page) {
                navigateTo(btn.page as any);
              }
            }}
            className={`flex flex-col items-center justify-center flex-1 py-1.5 px-1 relative transition-all active:scale-90 select-none ${
              active 
                ? 'text-indigo-400 font-bold' 
                : 'text-slate-400 hover:text-slate-200 font-medium'
            }`}
          >
            {/* Active Glow Pill Indicator */}
            {active && (
              <span className="absolute -top-1.5 w-8 h-1 bg-indigo-500 rounded-full shadow-[0_0_10px_rgba(99,102,241,0.8)]" />
            )}

            <div className="relative">
              {btn.id === 'profile' && currentUser && currentUser.avatar ? (
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className={`w-5 h-5 rounded-full object-cover border ${
                    active ? 'border-indigo-400 ring-2 ring-indigo-500/30' : 'border-slate-700'
                  }`}
                />
              ) : (
                <Icon className={`w-5 h-5 transition-transform ${active ? 'scale-110' : ''}`} />
              )}

              {/* Number Badge */}
              {btn.badge && (
                <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-indigo-600 text-white text-[9px] font-black flex items-center justify-center border border-slate-900 shadow-sm animate-pulse">
                  {btn.badge}
                </span>
              )}

              {/* Dot indicator */}
              {btn.hasDot && !btn.badge && (
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400 border border-slate-900 animate-ping" />
              )}
            </div>

            <span className={`text-[10px] mt-1 tracking-tight leading-none ${active ? 'font-black text-indigo-400' : 'text-slate-400'}`}>
              {btn.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};
