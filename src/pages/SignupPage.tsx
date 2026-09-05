import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { AVATAR_OPTIONS } from '../data/initialData';
import { 
  UserPlus, 
  User, 
  Mail, 
  PhoneCall, 
  Lock, 
  Camera, 
  ArrowRight, 
  Check, 
  Sparkles,
  Upload
} from 'lucide-react';

export const SignupPage: React.FC = () => {
  const { signupUser, navigateTo, showToast } = useApp();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState(AVATAR_OPTIONS[0]);
  const [customPhotoUrl, setCustomPhotoUrl] = useState('');
  const [loading, setLoading] = useState(false);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setSelectedPhoto(reader.result);
          setCustomPhotoUrl('');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      showToast('Please enter your Name.', 'error');
      return;
    }

    if (!email.trim() || !email.includes('@')) {
      showToast('Please enter a valid Email address.', 'error');
      return;
    }

    if (!whatsapp.trim()) {
      showToast('Please enter your WhatsApp number.', 'error');
      return;
    }

    if (!password || password.length < 6) {
      showToast('Password must be at least 6 characters.', 'error');
      return;
    }

    if (password !== confirmPassword) {
      showToast('Password and Confirm Password do not match!', 'error');
      return;
    }

    const photoToUse = customPhotoUrl.trim() || selectedPhoto;

    setLoading(true);
    setTimeout(() => {
      const success = signupUser({
        name: name.trim(),
        email: email.trim(),
        whatsapp: whatsapp.trim(),
        pass: password,
        photo: photoToUse,
      });

      setLoading(false);
      if (success) {
        navigateTo('home');
      }
    }, 400);
  };

  return (
    <div id="signup-page" className="max-w-lg mx-auto py-8 sm:py-10">
      <div className="bg-[#111114] border border-slate-800 rounded-xl p-6 sm:p-10 shadow-2xl space-y-6 relative overflow-hidden">
        {/* Glow corner */}
        <div className="absolute -top-12 -right-12 w-32 h-32 bg-cyan-500/10 rounded-full blur-2xl pointer-events-none" />

        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto mb-2 shadow-lg shadow-cyan-500/20">
            <UserPlus className="w-7 h-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white font-['Outfit'] uppercase italic tracking-tight">
            Create Gamer Account
          </h1>
          <p className="text-xs text-slate-400 font-mono">
            Join Unika Gaming Shop for instant game currency delivery, order tracking, and exclusive discounts.
          </p>
        </div>

        {/* Signup Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Name Field */}
          <div>
            <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
              Name <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                id="signup-name-input"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Tanzim Ahmed"
                className="w-full pl-10 pr-4 py-2.5 bg-[#0A0A0C] border border-slate-800 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          {/* Email Field */}
          <div>
            <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
              Email <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                id="signup-email-input"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. tanzim.gamer@gmail.com"
                className="w-full pl-10 pr-4 py-2.5 bg-[#0A0A0C] border border-slate-800 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          {/* WhatsApp Number Field */}
          <div>
            <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
              WhatsApp Number <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <PhoneCall className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                id="signup-whatsapp-input"
                type="text"
                required
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="e.g. +8801912345678"
                className="w-full pl-10 pr-4 py-2.5 bg-[#0A0A0C] border border-slate-800 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1 font-mono">Used for order delivery status and OTP verification.</p>
          </div>

          {/* Password and Confirm Password */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Pass <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  id="signup-pass-input"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full pl-10 pr-4 py-2.5 bg-[#0A0A0C] border border-slate-800 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Confram Pass <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  id="signup-confram-pass-input"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter pass"
                  className="w-full pl-10 pr-4 py-2.5 bg-[#0A0A0C] border border-slate-800 rounded-lg text-sm font-mono text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
          </div>

          {/* Set Photo Field as explicitly requested: "set photo" */}
          <div className="p-4 rounded-xl bg-[#0A0A0C] border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-mono font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-cyan-400" />
                Set Photo / Avatar
              </label>
              <span className="text-[11px] font-mono text-slate-500">Pick or upload</span>
            </div>

            {/* Current Selected Photo Preview */}
            <div className="flex items-center gap-4">
              <img
                src={customPhotoUrl.trim() || selectedPhoto}
                alt="Selected Profile"
                className="w-16 h-16 rounded-full object-cover border-2 border-cyan-500 shadow-md shrink-0"
              />
              <div className="space-y-1.5 flex-1">
                <div className="text-xs font-mono font-semibold text-white">Choose from Gamer Avatars:</div>
                {/* Avatar selection chips */}
                <div className="flex flex-wrap gap-2">
                  {AVATAR_OPTIONS.slice(0, 6).map((avatar, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setSelectedPhoto(avatar);
                        setCustomPhotoUrl('');
                      }}
                      className={`relative w-8 h-8 rounded-full overflow-hidden border-2 transition-all ${
                        selectedPhoto === avatar && !customPhotoUrl
                          ? 'border-cyan-400 scale-110 ring-2 ring-cyan-400/40'
                          : 'border-slate-800 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={avatar} alt={`Avatar ${idx + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Or custom photo upload / URL */}
            <div className="pt-2 flex gap-2">
              <input
                id="signup-custom-photo-url"
                type="url"
                value={customPhotoUrl}
                onChange={(e) => setCustomPhotoUrl(e.target.value)}
                placeholder="Or paste custom image URL..."
                className="flex-1 px-3 py-1.5 bg-[#111114] border border-slate-800 rounded-lg text-xs font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
              />

              <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-mono font-bold text-slate-300 flex items-center gap-1 shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <button
            id="signup-submit-btn"
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs uppercase tracking-wider font-mono shadow-lg shadow-cyan-500/20 transition-all flex items-center justify-center gap-2"
          >
            <span>{loading ? 'Creating Account...' : 'Complete Sign Up'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Switch to Login */}
        <div className="text-center pt-2 text-xs font-mono text-slate-400">
          Already have an account?{' '}
          <button
            id="switch-to-login-btn"
            onClick={() => navigateTo('login')}
            className="font-bold text-cyan-400 hover:underline ml-1"
          >
            Log In
          </button>
        </div>
      </div>
    </div>
  );
};
