import React from 'react';
import { useApp } from '../context/AppContext';
import { UNIKA_LOGO } from './Navbar';
import { Shield, MessageSquare } from 'lucide-react';

export const Footer: React.FC = () => {
  const { navigateTo } = useApp();

  return (
    <footer id="main-footer" className="bg-slate-900 border-t border-slate-800 text-slate-400 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12">
          {/* Col 1 & 2: Brand, Info, Socials */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center space-x-3">
              <div className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-cyan-500 rounded-full blur opacity-25" />
                <img 
                  src={UNIKA_LOGO} 
                  className="relative h-12 w-12 rounded-full object-cover border-2 border-slate-800" 
                  alt="Unika Gaming Logo" 
                />
              </div>
              <div>
                <h3 className="text-xl font-black text-white tracking-tight">
                  UNIKA <span className="text-indigo-400">GAMING</span>
                </h3>
                <p className="text-[9px] uppercase font-black tracking-widest text-slate-500">
                  Instant Top-Up Partner
                </p>
              </div>
            </div>

            <p className="text-slate-400 text-sm max-w-sm leading-relaxed">
              The premier gaming currency, game top-up, and digital entertainment subscription platform in Bangladesh. Fast delivery, 100% genuine codes, and secure local bKash/Nagad verification.
            </p>

            <div className="flex items-center space-x-4 pt-2">
              <a 
                href="https://www.facebook.com/profile.php?id=61589286403536" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-400 hover:text-white hover:border-indigo-500 transition-all group"
                aria-label="Facebook"
              >
                <span className="font-black text-sm group-hover:scale-110 transition-transform">f</span>
              </a>
              <a 
                href="https://x.com/unikagamingshop" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-400 hover:text-white hover:border-indigo-500 transition-all group"
                aria-label="Twitter / X"
              >
                <span className="font-black text-sm group-hover:scale-110 transition-transform">𝕏</span>
              </a>
              <a 
                href="https://wa.me/8801410537867" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-400 hover:text-emerald-400 hover:border-emerald-500 transition-all group"
                aria-label="WhatsApp"
              >
                <span className="font-black text-sm group-hover:scale-110 transition-transform">WA</span>
              </a>
            </div>
          </div>

          {/* Col 3: Quick Links */}
          <div className="space-y-4">
            <h4 className="text-white font-black text-xs uppercase tracking-widest">
              Quick Links
            </h4>
            <ul className="space-y-3 text-sm font-medium">
              <li>
                <button onClick={() => navigateTo('home')} className="hover:text-indigo-400 transition-colors">
                  Home
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('store')} className="hover:text-indigo-400 transition-colors">
                  Store Catalog
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('my-orders')} className="hover:text-indigo-400 transition-colors">
                  My Orders
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('privacy-policy')} className="hover:text-indigo-400 transition-colors">
                  Privacy Policy
                </button>
              </li>
            </ul>
          </div>

          {/* Col 4: Popular Titles */}
          <div className="space-y-4">
            <h4 className="text-white font-black text-xs uppercase tracking-widest">
              Popular Games
            </h4>
            <ul className="space-y-3 text-sm font-medium">
              <li>
                <button onClick={() => navigateTo('game-detail', null, 'free-fire')} className="hover:text-indigo-400 transition-colors">
                  Free Fire Diamonds
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('game-detail', null, 'unika')} className="hover:text-indigo-400 transition-colors">
                  PUBG Mobile UC
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('game-detail', null, 'roblox-')} className="hover:text-indigo-400 transition-colors">
                  Roblox Robux
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('game-detail', null, 'nextflix-')} className="hover:text-indigo-400 transition-colors">
                  Netflix Subscription
                </button>
              </li>
            </ul>
          </div>

          {/* Col 5: System & Support */}
          <div className="space-y-4">
            <h4 className="text-white font-black text-xs uppercase tracking-widest">
              System & Help
            </h4>
            <ul className="space-y-3 text-sm font-medium">
              <li>
                <button onClick={() => navigateTo('support-chat')} className="hover:text-indigo-400 transition-colors flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />
                  Help Center & FAQ
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('admin-login')} className="hover:text-indigo-400 transition-colors flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-indigo-400" />
                  Staff Portal
                </button>
              </li>
              <li className="pt-2">
                <div className="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-xs">
                  <p className="font-bold text-white mb-1">Operating Hours</p>
                  <p className="text-indigo-300 font-mono text-[11px]">10 AM - 10 PM</p>
                  <p className="text-[10px] text-slate-500">GMT+6 Bangladesh</p>
                </div>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-slate-800/80 mt-12 pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <p>© 2026 Unika Gaming Shop. partner With Orynx Digital</p>
            <span className="hidden sm:inline-block text-slate-700">•</span>
            <span className="inline-flex items-center gap-1.5 text-emerald-400/90 font-mono text-[11px]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              Firebase Firestore Active
            </span>
          </div>
          <div className="flex items-center space-x-6">
            <button onClick={() => navigateTo('privacy-policy')} className="hover:text-slate-400 transition-colors">
              Privacy Policy
            </button>
            <button onClick={() => navigateTo('support-chat')} className="hover:text-slate-400 transition-colors">
              Support Desk
            </button>
            <button onClick={() => navigateTo('admin-login')} className="hover:text-slate-400 transition-colors">
              Staff
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
