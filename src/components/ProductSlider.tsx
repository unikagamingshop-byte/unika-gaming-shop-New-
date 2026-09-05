import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { ChevronLeft, ChevronRight, Zap, ShieldCheck, Sparkles, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const ProductSlider: React.FC = () => {
  const { games, navigateTo } = useApp();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Pick top featured games for the slider
  const sliderGames = games.filter((g) => g.isFeatured && g.active).slice(0, 5);

  useEffect(() => {
    if (sliderGames.length <= 1 || isPaused) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % sliderGames.length);
    }, 5000);

    return () => clearInterval(timer);
  }, [sliderGames.length, isPaused]);

  if (sliderGames.length === 0) return null;

  const currentGame = sliderGames[currentIndex];

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? sliderGames.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % sliderGames.length);
  };

  return (
    <div 
      id="hero-product-slider" 
      className="relative w-full overflow-hidden rounded-2xl border border-cyan-500/30 bg-gradient-to-r from-cyan-950/90 via-slate-900 to-[#0A0A0C] shadow-2xl"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={currentGame.id}
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.4 }}
          className="relative min-h-[360px] sm:min-h-[420px] md:min-h-[460px] flex flex-col justify-center p-6 sm:p-10 md:p-14 overflow-hidden"
        >
          {/* Background Image with Dark Vignette Gradient */}
          <div className="absolute inset-0 z-0">
            <img
              src={currentGame.bannerUrl}
              alt={currentGame.title}
              className="w-full h-full object-cover object-center filter brightness-[0.35] saturate-125 transition-transform duration-700 hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-[#0A0A0C]/70 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0C] via-[#0A0A0C]/80 to-transparent" />
          </div>

          {/* Geometric Balance Elements */}
          <div className="absolute right-0 top-0 w-1/2 h-full bg-slate-800 opacity-20 transform -skew-x-12 translate-x-12 pointer-events-none" />
          <div className="absolute right-8 sm:right-16 top-1/2 -translate-y-1/2 text-7xl sm:text-9xl font-black opacity-10 italic text-white pointer-events-none select-none tracking-tighter">
            UNIKA
          </div>

          {/* Foreground Content */}
          <div className="relative z-10 max-w-2xl space-y-4">
            {/* Badges */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-sm">
                <Sparkles className="w-3.5 h-3.5" />
                Featured Currency
              </span>
              <span className="px-3 py-1 rounded-full bg-slate-900/90 border border-slate-800 text-slate-300 text-xs font-medium flex items-center gap-1 font-mono">
                <Zap className="w-3.5 h-3.5 text-cyan-400" />
                {currentGame.deliverySpeed} Delivery
              </span>
              <span className="hidden sm:inline-flex px-3 py-1 rounded-full bg-slate-900/90 border border-slate-800 text-slate-400 text-xs font-medium items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                Official Direct Recharge
              </span>
            </div>

            {/* Game Title & Currency headline in Geometric Balance style */}
            <div>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight font-['Outfit'] uppercase italic leading-none drop-shadow-md">
                {currentGame.title}
              </h1>
              <p className="text-cyan-400 font-mono text-base sm:text-lg mt-2 flex items-center gap-2">
                Instant Delivery • Direct {currentGame.currencyName} Top-Up
              </p>
            </div>

            <p className="text-sm sm:text-base text-slate-300 line-clamp-2 sm:line-clamp-3 leading-relaxed max-w-xl">
              {currentGame.description}
            </p>

            {/* Quick Packages Preview & Action */}
            <div className="pt-2 flex flex-wrap items-center gap-3 sm:gap-4">
              <button
                id={`slider-topup-btn-${currentGame.id}`}
                onClick={() => navigateTo('game-detail', currentGame)}
                className="bg-white hover:bg-cyan-400 hover:text-slate-950 text-black px-6 py-2.5 rounded-full font-bold text-xs sm:text-sm uppercase tracking-wider transition-all shadow-lg flex items-center gap-2"
              >
                <span>Shop Now ({currentGame.currencyName})</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {currentGame.packages[0] && (
                <div className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900/90 border border-slate-800 text-xs font-mono">
                  <span className="text-slate-400">Starting from:</span>
                  <span className="text-sm font-extrabold text-cyan-400">
                    ৳{currentGame.packages[0].price}
                  </span>
                  {currentGame.packages[0].bonus && (
                    <span className="text-[10px] text-cyan-300 font-bold bg-cyan-950/80 px-2 py-0.5 rounded-full border border-cyan-800/60">
                      {currentGame.packages[0].bonus}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Navigation Arrows */}
      <button
        id="slider-prev-btn"
        onClick={handlePrev}
        className="absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#111114]/80 border border-slate-800 text-white flex items-center justify-center hover:bg-cyan-600 hover:text-white hover:border-cyan-400 transition-all shadow-lg backdrop-blur-sm"
        aria-label="Previous Slide"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      <button
        id="slider-next-btn"
        onClick={handleNext}
        className="absolute right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#111114]/80 border border-slate-800 text-white flex items-center justify-center hover:bg-cyan-600 hover:text-white hover:border-cyan-400 transition-all shadow-lg backdrop-blur-sm"
        aria-label="Next Slide"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      {/* Slide Indicators */}
      <div className="absolute bottom-4 right-6 z-20 flex items-center gap-2">
        {sliderGames.map((game, idx) => (
          <button
            key={game.id}
            onClick={() => setCurrentIndex(idx)}
            className={`h-2 rounded-full transition-all ${
              idx === currentIndex
                ? 'w-8 bg-cyan-500'
                : 'w-2 bg-slate-700 hover:bg-slate-500'
            }`}
            aria-label={`Go to slide ${idx + 1}`}
          />
        ))}
      </div>
    </div>
  );
};
