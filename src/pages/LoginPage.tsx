import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { ForgotPasswordModal } from '../components/ForgotPasswordModal';
import { 
  LogIn, 
  Mail, 
  Lock, 
  ArrowRight, 
  KeyRound 
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { loginUser, navigateTo, showToast } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      showToast('Please enter both your email and password.', 'error');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const success = loginUser(email, password);
      setLoading(false);
      if (success) {
        navigateTo('home');
      }
    }, 400);
  };

  return (
    <div id="login-page" className="max-w-md mx-auto py-8 sm:py-12">
      <div className="bg-[#111114] border border-slate-800 rounded-xl p-6 sm:p-10 shadow-2xl space-y-6 relative overflow-hidden">
        {/* Glow corner */}
        <div className="absolute -top-12 -right-12 w-32 h-32 bg-cyan-500/10 rounded-full blur-2xl pointer-events-none" />

        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto mb-2 shadow-lg shadow-cyan-500/20">
            <LogIn className="w-7 h-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white font-['Outfit'] uppercase italic tracking-tight">
            Welcome Back
          </h1>
          <p className="text-xs text-slate-400 font-mono">
            Sign in to track orders, manage player IDs, and access instant delivery discounts.
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                id="login-email-input"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. yourname@example.com"
                className="w-full pl-10 pr-4 py-3 bg-[#0A0A0C] border border-slate-800 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
                Password
              </label>
              {/* Forget Password Link */}
              <button
                id="forgot-password-link"
                type="button"
                onClick={() => setShowForgotModal(true)}
                className="text-xs font-mono font-bold text-cyan-400 hover:text-cyan-300 hover:underline flex items-center gap-1"
              >
                <KeyRound className="w-3 h-3" />
                Forgot Password?
              </button>
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                id="login-password-input"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your account password"
                className="w-full pl-10 pr-4 py-3 bg-[#0A0A0C] border border-slate-800 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <button
            id="login-submit-btn"
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs uppercase tracking-wider font-mono shadow-lg shadow-cyan-500/20 transition-all flex items-center justify-center gap-2"
          >
            <span>{loading ? 'Authenticating...' : 'Sign In to Unika'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Switch to Signup */}
        <div className="text-center pt-2 text-xs font-mono text-slate-400">
          Don't have an account yet?{' '}
          <button
            id="switch-to-signup-btn"
            onClick={() => navigateTo('signup')}
            className="font-bold text-cyan-400 hover:underline ml-1"
          >
            Create an Account
          </button>
        </div>
      </div>

      {/* Forgot Password OTP Modal */}
      <ForgotPasswordModal
        isOpen={showForgotModal}
        onClose={() => setShowForgotModal(false)}
        onSuccess={() => {
          showToast('Password updated! You can now log in.', 'success');
        }}
      />
    </div>
  );
};
