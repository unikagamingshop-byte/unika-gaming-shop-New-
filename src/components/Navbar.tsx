import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Menu, 
  X, 
  MessageSquare, 
  Shield, 
  LogOut, 
  Sparkles,
  ChevronDown
} from 'lucide-react';

export const UNIKA_LOGO = 'https://lh3.googleusercontent.com/d/1xH4sDreOkgrsP5-0PZoFyRS6v6aI7pxk';

export const Navbar: React.FC = () => {
  const { 
    activePage, 
    navigateTo, 
    currentUser, 
    currentAdmin, 
    logoutUser,
    logoutAdmin
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { name: 'Home', page: 'home', hash: '#/' },
    { name: 'Store', page: 'store', hash: '#/store' },
    { name: 'Privacy Policy', page: 'privacy-policy', hash: '#/privacy' },
    { name: 'My Orders', page: 'my-orders', hash: '#/orders' },
    { name: 'IA Support', page: 'support-chat', isChatAction: true }
  ];

  const handleNav = (item: typeof navItems[0]) => {
    if (item.isChatAction) {
      window.dispatchEvent(new CustomEvent('open-ai-chat'));
      setMobileMenuOpen(false);
      return;
    }
    navigateTo(item.page as any);
    setMobileMenuOpen(false);
  };

  const isActive = (item: typeof navItems[0]) => {
    return activePage === item.page;
  };

  return (
    <nav id="main-navigation" className="sticky top-0 z-50 bg-slate-900/90 backdrop-blur-lg border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          {/* Logo */}
          <div className="flex items-center">
            <div 
              id="brand-logo" 
              onClick={() => navigateTo('home')}
              className="flex items-center space-x-2.5 sm:space-x-3 cursor-pointer select-none group"
            >
              <div className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-cyan-500 rounded-full blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200" />
                <img 
                  src={UNIKA_LOGO} 
                  className="relative h-10 w-10 sm:h-14 sm:w-14 rounded-full object-cover border-2 border-slate-800 group-hover:border-indigo-500 transition-all shadow-xl" 
                  alt="Unika Gaming Shop Logo"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              </div>
              <div>
                <h1 className="text-base sm:text-xl font-black text-white tracking-tight flex items-center gap-1">
                  UNIKA <span className="text-indigo-400">GAMING</span>
                </h1>
                <p className="text-[8px] sm:text-[9px] uppercase font-black tracking-widest text-slate-500">
                  Instant Gaming Store
                </p>
              </div>
            </div>
          </div>

          {/* Desktop & Tablet Nav Links */}
          <div className="hidden lg:block">
            <div className="ml-6 xl:ml-10 flex items-center space-x-1">
              {navItems.map((item) => {
                if (item.isChatAction) {
                  return (
                    <button
                      key={item.name}
                      id={`nav-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
                      onClick={() => handleNav(item)}
                      className="px-3.5 xl:px-4 py-2 rounded-full text-xs font-black uppercase tracking-widest text-slate-400 hover:text-white hover:bg-slate-800 transition-all flex items-center gap-2 group"
                    >
                      <span className="w-2 h-2 rounded-full bg-indigo-500 group-hover:animate-ping" />
                      {item.name}
                    </button>
                  );
                }

                const active = isActive(item);
                return (
                  <button
                    key={item.name}
                    id={`nav-${item.page}`}
                    onClick={() => handleNav(item)}
                    className={`px-3.5 xl:px-4 py-2 rounded-full text-xs font-black uppercase tracking-widest transition-all ${
                      active 
                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' 
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    {item.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Action: Auth / Profile / Admin */}
          <div className="hidden sm:flex items-center space-x-3 sm:space-x-4">
            {currentUser ? (
              <div className="flex items-center gap-2.5 sm:gap-3">
                <button
                  id="user-profile-btn"
                  onClick={() => navigateTo('profile')}
                  className="flex items-center gap-2.5 sm:gap-3 pl-2 pr-3.5 sm:pr-4 py-1.5 rounded-full bg-slate-800/80 border border-slate-700 hover:border-indigo-500 text-white transition-all group"
                >
                  <img 
                    src={currentUser.avatar || currentUser.photo || `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.name)}&background=4f46e5&color=fff&size=80`} 
                    alt={currentUser.name} 
                    className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover border border-indigo-500"
                  />
                  <div className="text-left">
                    <p className="text-xs font-black text-white group-hover:text-indigo-400 transition-colors line-clamp-1">
                      {currentUser.name}
                    </p>
                    <p className="text-[9px] font-bold text-indigo-400 font-mono">
                      ৳{currentUser.walletBalance || 0}
                    </p>
                  </div>
                </button>

                <button
                  id="logout-btn"
                  onClick={logoutUser}
                  title="Log out"
                  className="p-2 rounded-xl text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                id="login-btn"
                onClick={() => navigateTo('login')}
                className="px-5 sm:px-6 py-2 sm:py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest transition-all shadow-lg shadow-indigo-500/20 active:scale-95 cursor-pointer"
              >
                LOGIN SESSION
              </button>
            )}

            {currentAdmin && (
              <button
                id="admin-portal-shortcut"
                onClick={() => navigateTo('admin-dashboard')}
                title="Staff Portal"
                className="p-2 sm:p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 hover:bg-amber-500/20 transition-all flex items-center gap-1.5 text-xs font-black"
              >
                <Shield className="w-4 h-4" />
                <span className="hidden xl:inline">PORTAL</span>
              </button>
            )}
          </div>

          {/* Mobile phone right quick action (Phone only) */}
          <div className="flex sm:hidden items-center gap-2">
            {currentUser ? (
              <button
                onClick={() => navigateTo('profile')}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800/90 border border-indigo-500/40 text-white text-xs font-bold"
              >
                <img 
                  src={currentUser.avatar || currentUser.photo || `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.name)}&background=4f46e5&color=fff&size=60`} 
                  alt={currentUser.name}
                  className="w-5 h-5 rounded-full object-cover border border-indigo-400" 
                />
                <span className="font-mono text-[10px] text-indigo-400 font-black">৳{currentUser.walletBalance || 0}</span>
              </button>
            ) : (
              <button
                onClick={() => navigateTo('login')}
                className="px-3.5 py-1.5 rounded-full bg-indigo-600 text-white text-[10px] font-black uppercase tracking-wider shadow-md active:scale-95"
              >
                Login
              </button>
            )}

            <button
              id="mobile-menu-toggle"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-slate-900 border-b border-slate-800 px-4 pt-2 pb-6 space-y-2 animate-in slide-in-from-top duration-200">
          {navItems.map((item) => {
            if (item.isChatAction) {
              return (
                <button
                  key={item.name}
                  onClick={() => handleNav(item)}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-black uppercase tracking-widest text-slate-300 hover:bg-slate-800"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-indigo-500" />
                    <span>{item.name}</span>
                  </div>
                  <span className="text-[10px] text-indigo-400">Live</span>
                </button>
              );
            }

            const active = isActive(item);
            return (
              <button
                key={item.name}
                onClick={() => handleNav(item)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-black uppercase tracking-widest ${
                  active 
                    ? 'bg-indigo-600 text-white' 
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <span>{item.name}</span>
              </button>
            );
          })}

          <div className="pt-4 border-t border-slate-800/80 space-y-2">
            {currentUser ? (
              <>
                <button
                  onClick={() => { navigateTo('profile'); setMobileMenuOpen(false); }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl bg-slate-800 text-white font-bold text-sm"
                >
                  <img 
                    src={currentUser.avatar || currentUser.photo || `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.name)}&background=4f46e5&color=fff&size=80`} 
                    alt={currentUser.name} 
                    className="w-8 h-8 rounded-full object-cover border border-indigo-500"
                  />
                  <div className="text-left flex-1">
                    <div className="text-xs font-black">{currentUser.name}</div>
                    <div className="text-[10px] text-indigo-400 font-mono">Wallet: ৳{currentUser.walletBalance || 0}</div>
                  </div>
                </button>
                <button
                  onClick={() => { logoutUser(); setMobileMenuOpen(false); }}
                  className="w-full py-2.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 font-black text-xs uppercase tracking-widest"
                >
                  LOGOUT
                </button>
              </>
            ) : (
              <button
                onClick={() => { navigateTo('login'); setMobileMenuOpen(false); }}
                className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest text-center shadow-lg shadow-indigo-500/20"
              >
                LOGIN SESSION
              </button>
            )}

            <button
              onClick={() => { navigateTo('admin-login'); setMobileMenuOpen(false); }}
              className="w-full py-2.5 text-center text-[10px] text-slate-500 hover:text-slate-400 uppercase tracking-widest font-black"
            >
              STAFF PORTAL
            </button>
          </div>
        </div>
      )}
    </nav>
  );
};
