import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { GameCard } from '../components/GameCard';
import { 
  Zap, 
  ShieldCheck, 
  Headphones, 
  ArrowRight, 
  Sparkles, 
  ChevronRight,
  TrendingUp,
  CheckCircle2
} from 'lucide-react';

export const HomePage: React.FC = () => {
  const { games, settings, navigateTo, currentUser } = useApp();
  const [sliderIndex, setSliderIndex] = useState(0);

  // Compute slider games
  const sliderGames = React.useMemo(() => {
    let list = games.filter(g => g.isSlider);
    if (list.length === 0 && settings.sliderGameIds) {
      list = games.filter(g => settings.sliderGameIds.includes(g.id));
    }
    if (list.length === 0) {
      list = games.slice(0, 5);
    }
    return list;
  }, [games, settings]);

  // Compute featured games
  const featuredGames = React.useMemo(() => {
    let list = games.filter(g => g.isFeatured);
    if (list.length === 0 && settings.featuredGameIds) {
      list = games.filter(g => settings.featuredGameIds.includes(g.id));
    }
    if (list.length === 0) {
      list = games.slice(0, 6);
    }
    return list;
  }, [games, settings]);

  // Auto rotate slider every 4 seconds
  useEffect(() => {
    if (sliderGames.length <= 1) return;
    const timer = setInterval(() => {
      setSliderIndex(prev => (prev + 1) % sliderGames.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [sliderGames.length]);

  return (
    <div className="space-y-24 py-6">
      {/* Hero Section */}
      <section className="relative pt-6 pb-12 overflow-hidden">
        {/* Background ambient lighting */}
        <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Hero Content */}
          <div className="lg:col-span-7 space-y-8">
            {/* Top Pill Badge */}
            <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-sm text-indigo-400 text-xs font-black uppercase tracking-[0.2em]">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500" />
              </span>
              Official Top-Up Partner
            </div>

            {/* Main Headline */}
            <h1 className="text-5xl sm:text-6xl md:text-8xl font-black text-white leading-[0.92] tracking-tighter">
              UNIKA <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400">
                GAMING
              </span>{' '}
              <br />
              EXPERIENCE
            </h1>

            {/* Subtitle */}
            <p className="text-lg sm:text-xl text-slate-400 max-w-xl leading-relaxed font-medium">
              Instant delivery for Free Fire Diamonds, PUBG UC, Roblox Robux, Netflix, and more. Experience the fastest and most secure gaming shop in Bangladesh.
            </p>

            {/* Primary Action Buttons */}
            <div className="flex flex-wrap gap-4 pt-2">
              <button
                id="hero-start-shopping-btn"
                onClick={() => navigateTo('store')}
                className="px-8 sm:px-10 py-4 sm:py-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-base sm:text-lg transition-all shadow-2xl shadow-indigo-500/30 flex items-center gap-3 group active:scale-95 cursor-pointer"
              >
                <span>START SHOPPING</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                id="hero-track-order-btn"
                onClick={() => navigateTo('my-orders')}
                className="px-8 sm:px-10 py-4 sm:py-5 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-2xl font-black text-base sm:text-lg transition-all backdrop-blur-sm active:scale-95 cursor-pointer"
              >
                TRACK ORDER
              </button>
            </div>

            {/* Stat Counters */}
            <div className="grid grid-cols-3 gap-6 sm:gap-8 pt-8 border-t border-white/5 max-w-lg">
              <div>
                <p className="text-2xl sm:text-3xl font-black text-white tracking-tight">1M+</p>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-0.5">Users</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-black text-white tracking-tight">50+</p>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-0.5">Games</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-black text-white tracking-tight">24/7</p>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-0.5">Support</p>
              </div>
            </div>
          </div>

          {/* Right 3D Hero Rotating Slider */}
          <div className="lg:col-span-5 relative flex flex-col items-center justify-center">
            {sliderGames.length > 0 && (
              <div className="relative w-full h-[480px] sm:h-[540px] flex items-center justify-center">
                <div className="relative w-72 sm:w-80 h-[420px] sm:h-[480px]">
                  {sliderGames.map((game, index) => {
                    const diff = (index - sliderIndex + sliderGames.length) % sliderGames.length;
                    const isCurrent = diff === 0;
                    const isNext = diff === 1;
                    const isPrev = diff === sliderGames.length - 1;

                    let transformClasses = 'z-0 opacity-0 scale-75 pointer-events-none';
                    if (isCurrent) {
                      transformClasses = 'z-30 opacity-100 scale-100 translate-x-0 rotate-0 cursor-pointer shadow-2xl';
                    } else if (isNext) {
                      transformClasses = 'z-20 opacity-50 scale-90 translate-x-20 sm:translate-x-28 rotate-6 blur-[0.5px] cursor-pointer';
                    } else if (isPrev) {
                      transformClasses = 'z-20 opacity-50 scale-90 -translate-x-20 sm:-translate-x-28 -rotate-6 blur-[0.5px] cursor-pointer';
                    }

                    return (
                      <div
                        key={game.id}
                        onClick={() => navigateTo('game-detail', game, game.id)}
                        className={`absolute inset-0 transition-all duration-1000 ease-[cubic-bezier(0.23,1,0.32,1)] transform ${transformClasses}`}
                      >
                        <div className="h-full bg-slate-900 rounded-[40px] sm:rounded-[48px] overflow-hidden border border-white/15 shadow-[0_50px_100px_-20px_rgba(0,0,0,0.7)] relative group">
                          <img 
                            src={game.image} 
                            alt={game.name} 
                            className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110" 
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent" />
                          
                          <div className="absolute bottom-0 left-0 right-0 p-8 space-y-2">
                            <span className="inline-block px-3.5 py-1 rounded-full bg-indigo-600/90 text-[9px] font-black uppercase tracking-widest text-white backdrop-blur-md">
                              {game.category}
                            </span>
                            <h3 className="text-2xl sm:text-3xl font-black text-white leading-tight">
                              {game.name}
                            </h3>
                            <div className="flex items-center gap-2 pt-1">
                              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                              <span className="text-emerald-400 font-bold text-xs">Instant Automated Delivery</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Slider Dot Indicators */}
            {sliderGames.length > 1 && (
              <div className="flex items-center gap-2 mt-4">
                {sliderGames.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSliderIndex(idx)}
                    className={`h-2 rounded-full transition-all ${
                      sliderIndex === idx 
                        ? 'w-8 bg-indigo-500' 
                        : 'w-2 bg-slate-700 hover:bg-slate-600'
                    }`}
                    aria-label={`Slide ${idx + 1}`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Featured Releases Section */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800/80 pb-6">
          <div>
            <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              FEATURED RELEASES
            </h2>
            <p className="text-slate-400 text-sm mt-1">
              Most popular gaming items requested by our community
            </p>
          </div>

          <button
            id="home-view-all-store-btn"
            onClick={() => navigateTo('store')}
            className="inline-flex items-center gap-2 text-indigo-400 hover:text-indigo-300 font-black text-xs uppercase tracking-widest transition-colors group"
          >
            <span>EXPLORE FULL STORE</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        {/* Featured Game Cards Grid (2 cols mobile, 3 tablet, 6 desktop) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-5 sm:gap-6">
          {featuredGames.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      </section>

      {/* 3 Core Value Propositions */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 pt-4">
        {/* Feature 1 */}
        <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl space-y-4 hover:border-indigo-500/40 transition-colors">
          <div className="w-14 h-14 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Zap className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-black text-white tracking-tight">
            RAPID DELIVERY
          </h3>
          <p className="text-slate-400 text-sm leading-relaxed">
            Proprietary automated infrastructure ensures credits land in your in-game account within minutes of payment confirmation.
          </p>
        </div>

        {/* Feature 2 */}
        <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl space-y-4 hover:border-indigo-500/40 transition-colors">
          <div className="w-14 h-14 rounded-2xl bg-emerald-600/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-black text-white tracking-tight">
            SECURE TRANSACTIONS
          </h3>
          <p className="text-slate-400 text-sm leading-relaxed">
            Enterprise-grade encryption protecting all payment channels including bKash, Nagad, Upay, and automated wallet balance.
          </p>
        </div>

        {/* Feature 3 */}
        <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl space-y-4 hover:border-indigo-500/40 transition-colors">
          <div className="w-14 h-14 rounded-2xl bg-purple-600/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
            <Headphones className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-black text-white tracking-tight">
            GAMER FIRST SUPPORT
          </h3>
          <p className="text-slate-400 text-sm leading-relaxed">
            Active gamers managing customer support 24 hours a day to resolve issues, verify transactions, and answer questions.
          </p>
        </div>
      </section>

      {/* CTA Banner matching Vercel site */}
      <section className="relative">
        <div className="bg-indigo-600 rounded-[40px] md:rounded-[64px] p-10 sm:p-16 md:p-20 text-center relative overflow-hidden shadow-3xl shadow-indigo-600/20">
          {/* Ambient decorative lighting */}
          <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-96 h-96 bg-black/20 rounded-full blur-3xl pointer-events-none" />

          <div className="max-w-3xl mx-auto space-y-6 relative z-10">
            <h2 className="text-3xl sm:text-5xl md:text-6xl font-black text-white tracking-tight leading-tight">
              READY TO LEVEL UP YOUR ACCOUNT?
            </h2>
            <p className="text-indigo-100 text-base sm:text-lg max-w-xl mx-auto font-medium">
              Join over a million gamers who trust Unika for their instant top-up needs. Secure, fast, and always official.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
              <button
                id="cta-visit-store-btn"
                onClick={() => navigateTo('store')}
                className="px-8 sm:px-10 py-4 sm:py-5 bg-white text-slate-950 hover:bg-slate-100 rounded-2xl font-black text-base sm:text-lg transition-all shadow-2xl active:scale-95 cursor-pointer"
              >
                VISIT STORE
              </button>

              {!currentUser && (
                <button
                  id="cta-create-account-btn"
                  onClick={() => navigateTo('signup')}
                  className="px-8 sm:px-10 py-4 sm:py-5 bg-indigo-700/80 hover:bg-indigo-800 text-white border border-white/20 rounded-2xl font-black text-base sm:text-lg transition-all backdrop-blur-sm active:scale-95 cursor-pointer"
                >
                  CREATE ACCOUNT
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
