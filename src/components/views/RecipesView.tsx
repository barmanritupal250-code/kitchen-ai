import { useMemo, useState } from 'react';
import { BookOpen, Clock, Search, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { EmptyState, RecipeCard } from '../ui/Shared';

const DISCOVER_PILLS = [
  'All',
  'Trending',
  'Popular',
  'New',
  'Indian',
  'Assamese',
  'South Indian',
  'Italian',
  'Chinese',
  'Vegetarian',
  'Non-Vegetarian',
  'Vegan',
  'Quick Meals',
];

export function RecipesView() {
  const { recipes, globalSearch, setGlobalSearch, kitchenItems, searchHistory, addSearchHistory, clearSearchHistory } =
    useApp();
  const [activePill, setActivePill] = useState('All');
  const [mealType, setMealType] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [maxTime, setMaxTime] = useState(120);
  const [sortBy, setSortBy] = useState<'popular' | 'time' | 'rating'>('popular');
  const [showFilters, setShowFilters] = useState(false);

  const pantryNames = useMemo(
    () => new Set(kitchenItems.map((i) => i.name.toLowerCase())),
    [kitchenItems],
  );

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return recipes
      .filter((r) => {
        if (activePill === 'All') return true;
        if (activePill === 'Trending') return r.popularity >= 92;
        if (activePill === 'Popular') return r.rating >= 4.8;
        if (activePill === 'New') return Boolean(r.isAiGenerated || r.tags.includes('new') || r.popularity <= 90);
        if (activePill === 'Quick Meals') return r.prepTimeMin + r.cookTimeMin <= 30;
        if (['Vegetarian', 'Non-Vegetarian', 'Vegan'].includes(activePill)) return r.dietType === activePill;
        return r.cuisine.toLowerCase().includes(activePill.toLowerCase()) || r.tags.includes(activePill.toLowerCase());
      })
      .filter((r) => (mealType === 'All' ? true : r.mealType === mealType))
      .filter((r) => (difficulty === 'All' ? true : r.difficulty === difficulty))
      .filter((r) => r.prepTimeMin + r.cookTimeMin <= maxTime)
      .filter((r) => {
        if (!q) return true;
        return (
          r.title.toLowerCase().includes(q) ||
          r.cuisine.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.tags.some((tag) => tag.toLowerCase().includes(q)) ||
          r.ingredients.some((i) => i.name.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (sortBy === 'time') return a.prepTimeMin + a.cookTimeMin - (b.prepTimeMin + b.cookTimeMin);
        if (sortBy === 'rating') return b.rating - a.rating;
        return b.popularity - a.popularity;
      });
  }, [recipes, activePill, mealType, difficulty, maxTime, sortBy, globalSearch]);

  const resetFilters = () => {
    setActivePill('All');
    setMealType('All');
    setDifficulty('All');
    setMaxTime(120);
    setGlobalSearch('');
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-forest-950 dark:text-cream-50 sm:text-3xl">
            Discover Recipes
          </h1>
          <p className="mt-1 text-sm text-forest-700/75 dark:text-cream-200/70">
            Explore {filtered.length} recipes across Trending, Indian, Assamese, South Indian, Italian, and Quick Meals.
          </p>
        </div>
        <button
          onClick={() => setShowFilters((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl border border-cream-300 bg-white px-3.5 py-2 text-xs font-semibold text-forest-800 dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100"
        >
          <SlidersHorizontal size={14} /> Filters
        </button>
      </div>

      {/* Global Search Input + History */}
      <div className="space-y-2.5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addSearchHistory(globalSearch);
          }}
          className="relative"
        >
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-forest-500/70" />
          <input
            type="search"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder="Search recipes, ingredients, cuisines, or cooking methods..."
            className="w-full rounded-xl border border-cream-300 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-forest-500 focus:outline-none dark:border-forest-800 dark:bg-forest-900/70 dark:text-cream-100"
          />
        </form>

        {searchHistory.length > 0 && !globalSearch && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-forest-600/80 dark:text-forest-300">
              <Clock size={12} /> Recent:
            </span>
            {searchHistory.slice(0, 6).map((term) => (
              <button
                key={term}
                onClick={() => setGlobalSearch(term)}
                className="rounded-full bg-white px-2.5 py-1 text-[11px] font-medium border border-cream-200 hover:border-forest-400 dark:bg-forest-900 dark:border-forest-800"
              >
                {term}
              </button>
            ))}
            <button onClick={clearSearchHistory} className="ml-1 inline-flex items-center gap-1 text-[11px] text-rose-500 hover:underline">
              <Trash2 size={11} /> Clear
            </button>
          </div>
        )}
      </div>

      {/* Category & Cuisine Discovery Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap sm:overflow-visible">
        {DISCOVER_PILLS.map((pill) => (
          <button
            key={pill}
            onClick={() => setActivePill(pill)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              activePill === pill
                ? 'bg-forest-700 text-cream-50 shadow-sm'
                : 'bg-white border border-cream-200 text-forest-800 hover:bg-cream-50 dark:bg-forest-900 dark:border-forest-800 dark:text-cream-100'
            }`}
          >
            {pill}
          </button>
        ))}
      </div>

      {/* Expanded Filters */}
      {showFilters && (
        <div className="kitchen-card grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4 animate-slide-up">
          <div>
            <label className="text-[11px] font-bold uppercase text-forest-600 dark:text-forest-300">Meal Type</label>
            <select value={mealType} onChange={(e) => setMealType(e.target.value)} className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-xs dark:border-forest-700 dark:bg-forest-900">
              {['All', 'Breakfast', 'Lunch', 'Dinner', 'Snack', 'Dessert'].map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase text-forest-600 dark:text-forest-300">Difficulty</label>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-xs dark:border-forest-700 dark:bg-forest-900">
              <option value="All">All</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase text-forest-600 dark:text-forest-300">
              Max Time: {maxTime} min
            </label>
            <input type="range" min={15} max={120} step={5} value={maxTime} onChange={(e) => setMaxTime(Number(e.target.value))} className="mt-2.5 w-full accent-forest-700" />
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase text-forest-600 dark:text-forest-300">Sort By</label>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value as 'popular' | 'time' | 'rating')} className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-xs dark:border-forest-700 dark:bg-forest-900">
              <option value="popular">Popularity</option>
              <option value="rating">Highest Rated</option>
              <option value="time">Quickest First</option>
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
            <button onClick={resetFilters} className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline">
              <X size={13} /> Clear all filters
            </button>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen size={24} />}
          title="No matching recipes"
          subtitle="Try clearing one of your filters or search for a different ingredient."
          action={<button onClick={resetFilters} className="text-sm font-semibold text-forest-700 underline">Reset Filters</button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((r) => (
            <RecipeCard
              key={r.id}
              recipe={r}
              matchCount={r.ingredients.filter((i) => pantryNames.has(i.name.toLowerCase())).length}
            />
          ))}
        </div>
      )}
    </div>
  );
}
