import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { GameCard } from '../components/GameCard';
import { Search, Filter, Sparkles, X } from 'lucide-react';

export const StorePage: React.FC = () => {
  const { games } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Extract unique categories dynamically from games
  const categories = useMemo(() => {
    const set = new Set<string>();
    games.forEach(g => {
      if (g.category) {
        set.add(g.category.toUpperCase().trim());
      }
    });
    return ['ALL', ...Array.from(set)];
  }, [games]);

  const filteredGames = useMemo(() => {
    return games.filter(g => {
      const matchCat = selectedCategory === 'ALL' || (g.category && g.category.toUpperCase().trim() === selectedCategory);
      const matchSearch = !searchQuery.trim() || 
        g.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        (g.category && g.category.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (g.packages && g.packages.some(p => p.label.toLowerCase().includes(searchQuery.toLowerCase())));
      return matchCat && matchSearch;
    });
  }, [games, selectedCategory, searchQuery]);

  return (
    <div className="space-y-6 sm:space-y-10 py-2 sm:py-6">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3 sm:space-y-4">
        <span className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1 sm:py-1.5 rounded-full bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 text-[10px] sm:text-xs font-black uppercase tracking-widest">
          <Sparkles className="w-3.5 h-3.5" />
          Full Digital Inventory
        </span>
        <h1 className="text-3xl sm:text-5xl md:text-6xl font-black text-white tracking-tight">
          EXPLORE THE STORE
        </h1>
        <p className="text-slate-400 text-xs sm:text-base md:text-lg leading-relaxed max-w-2xl mx-auto">
          Select from our vast catalog of direct top-ups, game points, subscriptions, and instant digital gift cards.
        </p>
      </div>

      {/* Search Bar & Category Controls */}
      <div className="bg-slate-900 border border-slate-800 p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl space-y-3 sm:space-y-4 shadow-xl">
        <div className="relative">
          <Search className="absolute left-3.5 sm:left-4 top-1/2 -translate-y-1/2 w-4 sm:w-5 h-4 sm:h-5 text-slate-500" />
          <input
            id="store-search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search games, passes, points, subscriptions..."
            className="w-full pl-10 sm:pl-12 pr-10 py-3 sm:py-4 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-xl sm:rounded-2xl text-white placeholder:text-slate-500 text-xs sm:text-sm font-medium focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 sm:right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1.5 scrollbar-none -mx-1 px-1">
          <div className="flex items-center gap-1.5 sm:gap-2">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  id={`cat-btn-${cat.toLowerCase().replace(/\s+/g, '-')}`}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 sm:px-5 py-1.5 sm:py-2.5 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-wider transition-all shrink-0 cursor-pointer active:scale-95 ${
                    active
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                      : 'bg-slate-950/80 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Games Grid Result Count */}
      <div className="flex items-center justify-between text-[10px] sm:text-xs text-slate-500 font-bold uppercase tracking-widest px-1">
        <span>Displaying {filteredGames.length} of {games.length} titles</span>
        {selectedCategory !== 'ALL' && (
          <span>Filter: <strong className="text-indigo-400">{selectedCategory}</strong></span>
        )}
      </div>

      {/* Grid of Games */}
      {filteredGames.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-6">
          {filteredGames.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-slate-900/50 border border-dashed border-slate-800 rounded-3xl p-8 space-y-4">
          <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mx-auto text-slate-500">
            <Search className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold text-white">No games found</h3>
          <p className="text-slate-500 text-sm max-w-sm mx-auto">
            We couldn't find any products matching "{searchQuery}". Try selecting "ALL" or adjusting your search keyword.
          </p>
          <button
            onClick={() => { setSelectedCategory('ALL'); setSearchQuery(''); }}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition-all uppercase tracking-wider"
          >
            Clear Filters
          </button>
        </div>
      )}
    </div>
  );
};
