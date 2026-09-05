import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  X, 
  KeyRound, 
  Mail, 
  PhoneCall, 
  ShieldCheck, 
  ArrowRight, 
  Lock, 
  CheckCircle2, 
  RefreshCw, 
  Sparkles 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { requestOTP, verifyOTPAndResetPass, showToast } = useApp();

  const [step, setStep] = useState<'contact' | 'otp' | 'newpass'>('contact');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resendTimer, setResendTimer] = useState(60);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !whatsapp.trim()) {
      showToast('Please provide both your registered Email and WhatsApp number.', 'error');
      return;
    }

    setLoading(true);
    
    // Send OTP via EmailJS to user's email
    const res = await requestOTP(email, whatsapp);
    
    setLoading(false);
    if (res.success) {
      setStep('otp');
      setResendTimer(60);
      showToast('OTP has been sent to your email!', 'success');
    } else {
      showToast(res.message || 'Failed to send OTP.', 'error');
    }
  };

  const handleVerifyOTP = (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode.trim() || otpCode.trim().length < 6) {
      showToast('Please enter the 6-digit OTP code sent to your email.', 'error');
      return;
    }

    setStep('newpass');
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword) {
      showToast('Please enter a new password.', 'error');
      return;
    }
    if (newPassword.length < 6) {
      showToast('Password must be at least 6 characters.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Passwords do not match!', 'error');
      return;
    }

    const success = verifyOTPAndResetPass(email, whatsapp, otpCode, newPassword);
    if (success) {
      onSuccess();
      onClose();
    }
  };

  return (
    <div id="forgot-password-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-md bg-[#111114] border border-slate-800 rounded-xl p-6 sm:p-8 shadow-2xl relative overflow-hidden"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-lg bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Step Indicator */}
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className={`h-1.5 rounded-full transition-all ${step === 'contact' ? 'w-8 bg-cyan-500' : 'w-2 bg-slate-800'}`} />
          <div className={`h-1.5 rounded-full transition-all ${step === 'otp' ? 'w-8 bg-cyan-500' : 'w-2 bg-slate-800'}`} />
          <div className={`h-1.5 rounded-full transition-all ${step === 'newpass' ? 'w-8 bg-cyan-500' : 'w-2 bg-slate-800'}`} />
        </div>

        {/* Step 1: Contact Details (Email + WhatsApp) */}
        {step === 'contact' && (
          <div>
            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto mb-3 shadow-lg shadow-cyan-500/20">
                <KeyRound className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-black text-white font-['Outfit'] uppercase tracking-tight">Reset Your Password</h3>
              <p className="text-xs text-slate-400 mt-1 font-mono">
                Enter your registered Email & WhatsApp number. We will send an OTP code for instant verification.
              </p>
            </div>

            <form onSubmit={handleSendOTP} className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    id="forgot-email-input"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. yourname@example.com"
                    className="w-full pl-10 pr-4 py-2.5 bg-[#0A0A0C] border border-slate-800 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  WhatsApp Number
                </label>
                <div className="relative">
                  <PhoneCall className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    id="forgot-whatsapp-input"
                    type="text"
                    required
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="e.g. +8801700000000"
                    className="w-full pl-10 pr-4 py-2.5 bg-[#0A0A0C] border border-slate-800 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <button
                id="forgot-submit-btn"
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs uppercase tracking-wider font-mono shadow-lg shadow-cyan-500/20 transition-all flex items-center justify-center gap-2"
              >
                {loading ? 'Generating OTP...' : 'Send Verification OTP'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {/* Step 2: OTP Verification */}
        {step === 'otp' && (
          <div>
            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto mb-3 shadow-lg shadow-cyan-500/20">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-black text-white font-['Outfit'] uppercase tracking-tight">Enter 6-Digit OTP</h3>
              <p className="text-xs text-slate-400 mt-1 font-mono">
                OTP dispatched to <strong className="text-white">{email}</strong> and WhatsApp <strong className="text-cyan-400">{whatsapp}</strong>
              </p>
            </div>

            <form onSubmit={handleVerifyOTP} className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5 text-center">
                  Verification Code
                </label>
                <input
                  id="forgot-otp-input"
                  type="text"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="• • • • • •"
                  className="w-full text-center text-2xl font-mono font-black tracking-[0.4em] py-3 bg-[#0A0A0C] border border-slate-800 rounded-lg text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span>Didn't receive code?</span>
                <button
                  type="button"
                  onClick={async () => {
                    await requestOTP(email, whatsapp);
                    setResendTimer(60);
                  }}
                  className="text-cyan-400 font-bold hover:underline flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" /> Resend OTP
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStep('contact')}
                  className="py-2.5 rounded-lg bg-slate-800 text-slate-300 font-mono font-bold text-xs hover:bg-slate-700 transition-colors"
                >
                  Back
                </button>
                <button
                  id="forgot-verify-btn"
                  type="submit"
                  className="py-2.5 rounded-lg bg-cyan-500 text-slate-950 font-black text-xs uppercase tracking-wider font-mono hover:bg-cyan-400 transition-all flex items-center justify-center gap-1.5 shadow-md shadow-cyan-500/20"
                >
                  Verify Code <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Step 3: Set New Password */}
        {step === 'newpass' && (
          <div>
            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto mb-3 shadow-lg shadow-cyan-500/20">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-black text-white font-['Outfit'] uppercase tracking-tight">Set New Password</h3>
              <p className="text-xs text-slate-400 mt-1 font-mono">
                Create a strong new password for your Unika Gaming account.
              </p>
            </div>

            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    id="forgot-new-password"
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full pl-10 pr-4 py-2.5 bg-[#0A0A0C] border border-slate-800 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    id="forgot-confirm-password"
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full pl-10 pr-4 py-2.5 bg-[#0A0A0C] border border-slate-800 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <button
                id="forgot-finish-btn"
                type="submit"
                className="w-full py-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs uppercase tracking-wider font-mono shadow-lg shadow-cyan-500/20 transition-all flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-5 h-5" />
                Change Password & Complete
              </button>
            </form>
          </div>
        )}
      </motion.div>
    </div>
  );
};
