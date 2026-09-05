import React from 'react';
import { Game } from '../types';
import { useApp } from '../context/AppContext';

interface GameCardProps {
  game: Game;
}

export const GameCard: React.FC<GameCardProps> = ({ game }) => {
  const { navigateTo } = useApp();

  const isSubscription = game.category?.toLowerCase().includes('subscription');
  const isGiftCard = game.category?.toLowerCase().includes('gift card');

  const borderColor = isSubscription 
    ? 'border-red-500/30 group-hover:border-red-500' 
    : isGiftCard 
    ? 'border-cyan-500/30 group-hover:border-cyan-500' 
    : 'border-indigo-500/30 group-hover:border-indigo-500';

  const pulseBg = isSubscription ? 'bg-red-500' : isGiftCard ? 'bg-cyan-500' : 'bg-indigo-500';
  const catBadge = isSubscription ? 'bg-red-600/90' : isGiftCard ? 'bg-cyan-600/90' : 'bg-indigo-600/90';
  const catTextColor = isSubscription ? 'text-red-600' : isGiftCard ? 'text-cyan-600' : 'text-indigo-600';

  return (
    <div 
      id={`game-card-${game.id}`}
      onClick={() => navigateTo('game-detail', game, game.id)}
      className="group block cursor-pointer select-none focus:outline-none h-full active:scale-[0.98] transition-transform"
    >
      <div className={`relative rounded-2xl sm:rounded-[28px] overflow-hidden border-2 ${borderColor} transition-all duration-300 sm:duration-500 hover:-translate-y-1 sm:hover:-translate-y-2 hover:shadow-[0_20px_40px_-15px_rgba(99,102,241,0.25)] bg-slate-900 flex flex-col h-full shadow-lg`}>
        {/* Game Image (3:4 aspect) */}
        <div className="relative aspect-[3/4] overflow-hidden bg-slate-800">
          <img 
            src={game.image} 
            alt={game.name} 
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 sm:duration-700 group-hover:scale-105 sm:group-hover:scale-110" 
            onError={(e) => {
              // Fallback image if broken
              (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600&auto=format&fit=crop&q=80';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
          
          {/* Category Pill with pulsing indicator */}
          <div className="absolute top-2 sm:top-3 left-2 sm:left-3 right-2 sm:right-3 flex items-center justify-between pointer-events-none">
            <span className={`px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full ${catBadge} text-white font-black text-[8px] sm:text-[9px] uppercase tracking-wider shadow-lg flex items-center gap-1 sm:gap-1.5 backdrop-blur-sm truncate max-w-[70%]`}>
              <span className={`w-1.5 h-1.5 rounded-full ${pulseBg} animate-ping shrink-0`} />
              <span className="truncate">{game.category}</span>
            </span>
            {game.packages && game.packages.length > 0 && (
              <span className="bg-black/70 backdrop-blur-md px-1.5 sm:px-2 py-0.5 rounded-full text-[8px] sm:text-[9px] font-mono text-slate-300 border border-white/10 shrink-0">
                {game.packages.length}
              </span>
            )}
          </div>
        </div>

        {/* White bottom panel */}
        <div className="bg-white p-3 sm:p-4 text-center flex flex-col items-center justify-center min-h-[64px] sm:min-h-[80px]">
          <h3 className="text-slate-950 font-black text-xs sm:text-base tracking-tight leading-tight line-clamp-1 group-hover:text-indigo-600 transition-colors">
            {game.name}
          </h3>
          <p className={`text-[9px] sm:text-[10px] font-black uppercase tracking-widest mt-0.5 sm:mt-1 opacity-80 ${catTextColor} line-clamp-1`}>
            {game.category}
          </p>
        </div>
      </div>
    </div>
  );
};
