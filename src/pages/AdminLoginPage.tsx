import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Shield, 
  Lock, 
  UserCheck, 
  ArrowRight
} from 'lucide-react';

export const AdminLoginPage: React.FC = () => {
  const { loginAdmin, navigateTo, showToast } = useApp();

  const [adminId, setAdminId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminId.trim() || !password) {
      showToast('Please enter both Admin ID and Password.', 'error');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const success = loginAdmin(adminId.trim(), password);
      setLoading(false);
      if (success) {
        navigateTo('admin-dashboard');
      }
    }, 400);
  };

  return (
    <div id="admin-login-page" className="max-w-md mx-auto py-8 sm:py-16">
      <div className="bg-[#111114] border border-cyan-500/30 rounded-xl p-6 sm:p-10 shadow-2xl space-y-6 relative overflow-hidden">
        {/* Glow corner */}
        <div className="absolute -top-12 -right-12 w-32 h-32 bg-cyan-500/10 rounded-full blur-2xl pointer-events-none" />

        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-xl bg-cyan-950/60 border border-cyan-500/40 flex items-center justify-center text-cyan-400 mx-auto mb-2 shadow-lg shadow-cyan-500/20">
            <Shield className="w-8 h-8 text-cyan-400" />
          </div>
          <div className="inline-block px-2.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 text-[10px] font-mono font-bold uppercase tracking-widest border border-cyan-500/30">
            Authorized Personnel Only
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white font-['Outfit'] uppercase italic tracking-tight">
            Admin Portal Access
          </h1>
          <p className="text-xs text-slate-400 font-mono">
            Sign in with your assigned Administrator ID and password to access the management dashboard.
          </p>
        </div>

        {/* Credentials Form */}
        <form onSubmit={handleAdminLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
              Admin ID
            </label>
            <div className="relative">
              <UserCheck className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-cyan-400" />
              <input
                id="admin-id-input"
                type="text"
                required
                value={adminId}
                onChange={(e) => setAdminId(e.target.value)}
                placeholder="Enter Admin ID"
                className="w-full pl-10 pr-4 py-3 bg-[#0A0A0C] border border-slate-800 rounded-lg text-sm font-mono font-bold text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
              Admin Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-cyan-400" />
              <input
                id="admin-password-input"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter Admin Password"
                className="w-full pl-10 pr-4 py-3 bg-[#0A0A0C] border border-slate-800 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <button
            id="admin-login-submit-btn"
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs uppercase tracking-wider font-mono shadow-lg shadow-cyan-500/20 transition-all flex items-center justify-center gap-2"
          >
            <span>{loading ? 'Verifying Admin Access...' : 'Unlock Admin Dashboard'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Back to Client Store */}
        <div className="border-t border-slate-800 pt-4 text-center">
          <button
            onClick={() => navigateTo('home')}
            className="text-xs font-mono text-slate-400 hover:text-cyan-400"
          >
            ← Return to Unika Gaming Shop Store
          </button>
        </div>
      </div>
    </div>
  );
};
