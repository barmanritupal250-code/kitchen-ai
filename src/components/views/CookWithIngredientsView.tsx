import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChefHat,
  Clock,
  ExternalLink,
  Loader2,
  Play,
  Plus,
  ShoppingCart,
  Sparkles,
  Trash2,
  UtensilsCrossed,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  buildYouTubeSearchUrl,
  generateRecipeApi,
  searchCookingVideosApi,
  type CookingVideoItem,
} from '../../lib/api';
import type { Language, Recipe } from '../../types';
import { Badge, Button, DietDot, EmptyState } from '../ui/Shared';

const HOME_STAPLES = [
  'Potato',
  'Onion',
  'Tomato',
  'Garlic',
  'Ginger',
  'Green Chili',
  'Spinach',
  'Paneer',
  'Egg',
  'Chicken Breast',
  'Rohu Fish',
  'Basmati Rice',
  'Yellow Toor Dal',
  'Poha (Flattened Rice)',
  'Fettuccine Pasta',
  'Quinoa',
  'Avocado',
  'Greek Yogurt',
  'Butter',
  'Lemon',
  'Cumin Seeds',
  'Turmeric Powder',
  'Garam Masala',
  'Mustard Oil',
  'Olive Oil',
  'Chickpeas',
  'Broccoli',
  'Cucumber',
];

// Practical smart dish idea hints based on popular home combinations (used purely as YouTube search queries!)
const COMBO_IDEAS: Array<{ keys: string[]; title: string; subtitle: string }> = [
  { keys: ['potato', 'onion'], title: 'Aloo Pyaz Sabzi & Jeera Aloo', subtitle: 'Classic everyday home-style side' },
  { keys: ['potato', 'spinach'], title: 'Aloo Palak Curry', subtitle: 'Iron-rich comforting spinach potato stir-fry' },
  { keys: ['paneer', 'spinach'], title: 'Palak Paneer', subtitle: 'Silky spinach gravy with golden paneer' },
  { keys: ['paneer', 'tomato', 'onion'], title: 'Kadai Paneer / Paneer Butter Masala', subtitle: 'Rich restaurant-style tomato gravy' },
  { keys: ['egg', 'onion', 'tomato'], title: 'Masala Egg Bhurji & Egg Curry', subtitle: 'Fast high-protein skillet meal' },
  { keys: ['chicken', 'onion', 'tomato'], title: 'Home-Style Chicken Curry', subtitle: 'Aromatic slow-simmered gravy' },
  { keys: ['rice', 'yellow toor dal'], title: 'Dal Tadka & Jeera Rice / Khichdi', subtitle: 'Wholesome one-pot comfort food' },
  { keys: ['potato', 'rice'], title: 'Assamese Aloo Pitika & Rice', subtitle: 'Mustard oil mashed potato with rice' },
  { keys: ['rohu fish', 'tomato'], title: 'Assamese Masor Tenga', subtitle: 'Light tangy traditional fish curry' },
  { keys: ['poha', 'onion'], title: 'Kanda Poha Breakfast', subtitle: '15-minute turmeric flattened rice' },
  { keys: ['pasta', 'garlic'], title: 'Creamy Garlic Herb Pasta', subtitle: 'Quick weeknight Italian comfort' },
  { keys: ['chickpeas', 'tomato'], title: 'Punjabi Chole Masala', subtitle: 'Spiced hearty chickpea curry' },
  { keys: ['potato', 'garlic'], title: 'Crispy Garlic Potato Stir Fry', subtitle: 'Golden crunchy skillet snack' },
];

export function CookWithIngredientsView() {
  const {
    kitchenItems,
    recipes,
    language,
    preferences,
    navigate,
    addMissingIngredientsToList,
    addCustomRecipe,
    notify,
    pendingScanIngredients,
    setPendingScanIngredients,
  } = useApp();

  const [selected, setSelected] = useState<string[]>(() =>
    pendingScanIngredients.length ? pendingScanIngredients : kitchenItems.slice(0, 5).map((i) => i.name),
  );
  const [customInput, setCustomInput] = useState('');
  const [dietFilter, setDietFilter] = useState<'All' | 'Vegetarian' | 'Non-Vegetarian' | 'Vegan' | 'Quick'>('All');
  const [videoLang, setVideoLang] = useState<Language>(language);

  React.useEffect(() => {
    if (pendingScanIngredients.length) {
      setSelected((prev) => Array.from(new Set([...pendingScanIngredients, ...prev])));
      setPendingScanIngredients([]);
    }
  }, [pendingScanIngredients, setPendingScanIngredients]);

  // Embedded YouTube video search state
  const [videoLoading, setVideoLoading] = useState(false);
  const [activeVideoQuery, setActiveVideoQuery] = useState<string | null>(null);
  const [videos, setVideos] = useState<CookingVideoItem[]>([]);
  const [videoNotice, setVideoNotice] = useState<string | null>(null);
  const [videoFallbackUrl, setVideoFallbackUrl] = useState<string | null>(null);
  const [playingEmbed, setPlayingEmbed] = useState<CookingVideoItem | null>(null);

  // Live AI recipe discovery state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiRecipe, setAiRecipe] = useState<Recipe | null>(null);

  const toggleItem = (name: string) => {
    setSelected((prev) =>
      prev.some((x) => x.toLowerCase() === name.toLowerCase())
        ? prev.filter((x) => x.toLowerCase() !== name.toLowerCase())
        : [...prev, name],
    );
  };

  const isSelected = (name: string) =>
    selected.some((x) => x.toLowerCase() === name.toLowerCase());

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customInput.trim();
    if (!cleaned) return;
    if (!isSelected(cleaned)) setSelected((prev) => [...prev, cleaned]);
    setCustomInput('');
  };

  const selectAllPantry = () => {
    const names = Array.from(new Set(kitchenItems.map((i) => i.name)));
    setSelected(names);
    notify(`Selected ${names.length} items from My Kitchen`, 'success');
  };

  const clearAll = () => {
    setSelected([]);
    setVideos([]);
    setActiveVideoQuery(null);
    setVideoNotice(null);
    setPlayingEmbed(null);
  };

  // Match curated recipes accurately against selected ingredients
  const matchedResults = useMemo(() => {
    if (!selected.length) return [];
    const selLower = selected.map((s) => s.toLowerCase());

    const matchesToken = (ingName: string) => {
      const target = ingName.toLowerCase();
      return selLower.some((s) => target.includes(s) || s.includes(target));
    };

    return recipes
      .filter((r) => {
        if (dietFilter === 'Vegetarian') return r.dietType !== 'Non-Vegetarian';
        if (dietFilter === 'Non-Vegetarian') return r.dietType === 'Non-Vegetarian';
        if (dietFilter === 'Vegan') return r.dietType === 'Vegan';
        if (dietFilter === 'Quick') return r.prepTimeMin + r.cookTimeMin <= 30;
        return true;
      })
      .map((recipe) => {
        const matchedIngs = recipe.ingredients.filter((ing) => matchesToken(ing.name));
        const missingIngs = recipe.ingredients.filter((ing) => !matchesToken(ing.name));
        const ratio = recipe.ingredients.length ? matchedIngs.length / recipe.ingredients.length : 0;
        return { recipe, matchedIngs, missingIngs, ratio };
      })
      .filter((x) => x.matchedIngs.length > 0)
      .sort((a, b) => b.ratio - a.ratio || b.matchedIngs.length - a.matchedIngs.length);
  }, [recipes, selected, dietFilter]);

  const readyToCook = matchedResults.filter((x) => x.ratio >= 0.55);
  const almostThere = matchedResults.filter((x) => x.ratio < 0.55);

  // Smart combo YouTube ideas matching selected ingredients
  const matchingCombos = useMemo(() => {
    if (!selected.length) return [];
    const selLower = selected.map((s) => s.toLowerCase());
    return COMBO_IDEAS.filter((idea) =>
      idea.keys.every((k) => selLower.some((s) => s.includes(k) || k.includes(s))),
    );
  }, [selected]);

  // Extra staples not already in My Kitchen
  const extraStaples = useMemo(() => {
    const pantryLower = new Set(kitchenItems.map((i) => i.name.toLowerCase()));
    return HOME_STAPLES.filter((s) => !pantryLower.has(s.toLowerCase()));
  }, [kitchenItems]);

  const searchVideos = async (query: string) => {
    setActiveVideoQuery(query);
    setVideoLoading(true);
    setVideoNotice(null);
    setVideos([]);
    setPlayingEmbed(null);

    const { videos: found, youtubeSearchUrl, error } = await searchCookingVideosApi(query, videoLang);
    setVideoLoading(false);
    setVideoFallbackUrl(youtubeSearchUrl);

    if (error || !found) {
      setVideoNotice(
        error?.message ||
          'Embedded YouTube player needs YOUTUBE_API_KEY on the server. Tap any button below to watch real cooking videos on YouTube.',
      );
      return;
    }
    setVideos(found);
    if (found.length === 0) {
      setVideoNotice('No embedded videos returned for that query. Open YouTube search directly below.');
    }
  };

  const askAiForDishes = async () => {
    if (!selected.length) return;
    setAiLoading(true);
    setAiError(null);
    const { recipe, provider, error } = await generateRecipeApi({
      ingredients: selected,
      cuisine: 'Indian',
      mealType: 'Dinner',
      maxMinutes: 45,
      difficulty: 'Easy',
      diet: preferences.dietPreference === 'any' ? 'Any' : preferences.dietPreference,
      allergies: preferences.allergies,
      servings: preferences.householdSize || 2,
      language: videoLang,
    });
    setAiLoading(false);
    if (error || !recipe) {
      setAiError(error?.message || 'Live AI server is not configured yet.');
      return;
    }
    setAiRecipe(recipe);
    notify(`Found new dish "${recipe.title}" via ${provider?.toUpperCase() || 'AI'}!`, 'success');
  };

  const combinedQuery = selected.slice(0, 5).join(' ');

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-forest-800 via-forest-700 to-forest-950 p-6 text-cream-50 shadow-elevated sm:p-8">
        <div className="absolute right-0 top-0 h-full w-1/3 bg-[radial-gradient(circle_at_80%_30%,rgba(233,196,106,0.22),transparent_65%)]" />
        <div className="relative max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-saffron-400 backdrop-blur-sm">
            <UtensilsCrossed size={12} /> Ghar Ki Cheezon Se Khana + Videos
          </div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">
            What Can I Cook With What’s at Home?
          </h1>
          <p className="text-sm leading-relaxed text-forest-100/90">
            Select the ingredients you have at home right now. Kitchen AI shows every dish you can
            make, lists missing items, and searches real step-by-step cooking videos in Hindi,
            English, or Assamese.
          </p>
        </div>
      </div>

      {/* Step 1: Select Home Ingredients */}
      <div className="kitchen-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-forest-950 dark:text-cream-50">
              1. Select Ingredients Available at Home ({selected.length})
            </h2>
            <p className="text-xs text-forest-600/80 dark:text-forest-300">
              Tap items from your pantry or quick-pick staples below.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={selectAllPantry}>
              <Check size={14} /> Select My Kitchen ({kitchenItems.length})
            </Button>
            {selected.length > 0 && (
              <Button variant="ghost" size="sm" onClick={clearAll}>
                <Trash2 size={14} /> Clear
              </Button>
            )}
          </div>
        </div>

        {/* Add Custom Ingredient */}
        <form onSubmit={handleAddCustom} className="flex gap-2">
          <input
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="Type any ingredient at home (e.g. Aloo, Anda, Maggi, Fish, Dal, Atta)..."
            className="min-w-0 flex-1 rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm focus:border-forest-500 focus:outline-none dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100"
          />
          <Button type="submit">
            <Plus size={16} /> Add
          </Button>
        </form>

        {/* Active Selected Chips */}
        {selected.length > 0 && (
          <div className="rounded-2xl bg-forest-50 p-3 dark:bg-forest-900/60">
            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-forest-700 dark:text-saffron-400">
              Selected ({selected.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {selected.map((name) => (
                <span
                  key={name}
                  className="inline-flex items-center gap-1 rounded-full bg-forest-700 px-3 py-1 text-xs font-semibold text-cream-50"
                >
                  {name}
                  <button onClick={() => toggleItem(name)} aria-label={`Remove ${name}`} className="hover:text-saffron-400">
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* My Kitchen Pantry Items */}
        {kitchenItems.length > 0 && (
          <div>
            <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-forest-600 dark:text-forest-300">
              From My Kitchen
            </div>
            <div className="flex flex-wrap gap-2">
              {kitchenItems.map((it) => {
                const active = isSelected(it.name);
                return (
                  <button
                    key={it.id}
                    onClick={() => toggleItem(it.name)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'border-forest-700 bg-forest-700 text-cream-50'
                        : 'border-cream-300 bg-white text-forest-800 hover:border-forest-500 dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100'
                    }`}
                  >
                    {active && <Check size={12} />}
                    <span>{it.name}</span>
                    <span className="opacity-65 text-[10px]">{it.quantity}{it.unit}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Quick Home Staples */}
        <div>
          <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-forest-600 dark:text-forest-300">
            Common Home Ingredients
          </div>
          <div className="flex flex-wrap gap-1.5">
            {extraStaples.map((name) => {
              const active = isSelected(name);
              return (
                <button
                  key={name}
                  onClick={() => toggleItem(name)}
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? 'border-forest-700 bg-forest-700 text-cream-50'
                      : 'border-cream-200 bg-cream-50 text-forest-800 hover:border-forest-400 dark:border-forest-800 dark:bg-forest-950 dark:text-cream-200'
                  }`}
                >
                  {active ? '✓ ' : '+ '}
                  {name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Action Row: Video Language + Video Search + AI Discovery */}
        {selected.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-cream-200 pt-4 dark:border-forest-800">
            <div className="flex items-center gap-2 text-xs">
              <Video size={15} className="text-rose-600" />
              <span className="font-semibold">Video Language:</span>
              {(['hi', 'en', 'as'] as Language[]).map((lang) => (
                <button
                  key={lang}
                  onClick={() => setVideoLang(lang)}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                    videoLang === lang
                      ? 'bg-forest-700 text-cream-50'
                      : 'bg-cream-200 text-forest-800 dark:bg-forest-800 dark:text-cream-100'
                  }`}
                >
                  {lang === 'hi' ? 'Hindi' : lang === 'as' ? 'Assamese' : 'English'}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="saffron" onClick={() => searchVideos(combinedQuery)} disabled={videoLoading}>
                {videoLoading ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />}
                Search All Videos
              </Button>
              <Button variant="secondary" onClick={askAiForDishes} disabled={aiLoading}>
                {aiLoading ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
                Ask AI for More Dishes
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Empty State */}
      {selected.length === 0 ? (
        <EmptyState
          icon={<UtensilsCrossed size={26} />}
          title="Select ingredients from your home"
          subtitle="Choose 2 or more items above to instantly see what meals you can make and watch step-by-step cooking videos."
          action={<Button onClick={selectAllPantry}>Use My Kitchen Items</Button>}
        />
      ) : (
        <>
          {/* Live Video Search Results / Always-Visible Cooking Videos Section */}
          {selected.length > 0 && (
            <section className="kitchen-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-bold flex items-center gap-2 text-forest-950 dark:text-cream-50">
                    <Play size={18} className="fill-rose-600 text-rose-600" />
                    Cooking Videos {activeVideoQuery ? `for "${activeVideoQuery}"` : `for ${selected.slice(0, 3).join(', ')}`}
                  </h2>
                  <p className="text-xs text-forest-600/80 dark:text-forest-300">
                    Tap any card to watch real step-by-step recipe videos in{' '}
                    <strong>{videoLang === 'hi' ? 'Hindi' : videoLang === 'as' ? 'Assamese' : 'English'}</strong> on YouTube!
                  </p>
                </div>
                <a
                  href={videoFallbackUrl || buildYouTubeSearchUrl(combinedQuery, videoLang)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-rose-700"
                >
                  <ExternalLink size={14} /> Open All on YouTube
                </a>
              </div>

              {/* Embedded Video Player (when YouTube API key is configured) */}
              {playingEmbed && (
                <div className="overflow-hidden rounded-2xl bg-black aspect-video shadow-elevated">
                  <iframe
                    src={`${playingEmbed.embedUrl}?autoplay=1`}
                    title={playingEmbed.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full"
                  />
                </div>
              )}

              {videoLoading && (
                <div className="flex items-center justify-center gap-2 py-8 text-sm text-forest-700 dark:text-cream-200">
                  <Loader2 size={18} className="animate-spin" /> Searching cooking videos...
                </div>
              )}

              {videoNotice && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-300/70 bg-amber-50 p-3 text-xs text-amber-950 dark:border-amber-700/50 dark:bg-amber-950/40 dark:text-amber-200">
                  <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-600" />
                  <span>{videoNotice}</span>
                </div>
              )}

              {/* Real Embedded Videos Grid (if YOUTUBE_API_KEY returned results) */}
              {videos.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {videos.map((v) => (
                    <div key={v.id} className="overflow-hidden rounded-2xl border border-cream-200 bg-cream-50 dark:border-forest-800 dark:bg-forest-900">
                      <button
                        onClick={() => setPlayingEmbed(v)}
                        className="group relative block aspect-video w-full overflow-hidden bg-black"
                      >
                        <img src={v.thumbnailUrl} alt={v.title} className="h-full w-full object-cover group-hover:scale-105 transition" />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/45">
                          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-600 text-white shadow-lg">
                            <Play size={18} className="fill-white ml-0.5" />
                          </span>
                        </div>
                      </button>
                      <div className="p-3 space-y-1">
                        <div className="line-clamp-2 text-xs font-bold">{v.title}</div>
                        <div className="flex items-center justify-between text-[11px] text-forest-600/80 dark:text-forest-300">
                          <span className="truncate">{v.channel}</span>
                          <a href={v.watchUrl} target="_blank" rel="noopener noreferrer" className="shrink-0 text-rose-600 hover:underline">
                            YouTube ↗
                          </a>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Smart Combo Video Search Cards (always ready!) */}
              {matchingCombos.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-forest-600 dark:text-saffron-400">
                    Popular Dish Ideas From Your Combination
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {matchingCombos.map((combo) => (
                      <div
                        key={combo.title}
                        className="flex items-center justify-between gap-3 rounded-xl border border-cream-200 bg-cream-50/90 p-3 dark:border-forest-800 dark:bg-forest-900/70"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold">{combo.title}</div>
                          <div className="truncate text-[11px] text-forest-600/80 dark:text-forest-300">{combo.subtitle}</div>
                        </div>
                        <a
                          href={buildYouTubeSearchUrl(combo.title, videoLang)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-rose-700"
                        >
                          <Play size={11} className="fill-white" /> Video
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Live AI Generated Dish Result / Error */}
          {aiError && (
            <div className="flex items-start gap-2 rounded-2xl border border-amber-300/80 bg-amber-50 p-3.5 text-xs text-amber-950 dark:border-amber-700/50 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-600" />
              <span>{aiError}</span>
            </div>
          )}

          {aiRecipe && (
            <div className="kitchen-card p-5 space-y-3 border-l-4 border-l-saffron-400">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <Badge tone="amber"><Sparkles size={11} /> AI Suggested Dish</Badge>
                  <h3 className="mt-1 font-display text-xl font-bold">{aiRecipe.title}</h3>
                  <p className="text-xs text-forest-700/80 dark:text-cream-200/75">{aiRecipe.description}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" onClick={() => addCustomRecipe(aiRecipe)}>Save Recipe</Button>
                  <a
                    href={buildYouTubeSearchUrl(aiRecipe.title, videoLang)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Play size={12} className="fill-white" /> Watch Video
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Diet / Quick Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold text-forest-950 dark:text-cream-50">
              2. Dishes You Can Make ({matchedResults.length})
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {(['All', 'Vegetarian', 'Non-Vegetarian', 'Vegan', 'Quick'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setDietFilter(f)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    dietFilter === f
                      ? 'bg-forest-700 text-cream-50'
                      : 'border border-cream-300 bg-white text-forest-800 dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100'
                  }`}
                >
                  {f === 'Quick' ? 'Quick <30m' : f}
                </button>
              ))}
            </div>
          </div>

          {matchedResults.length === 0 ? (
            <EmptyState
              icon={<ChefHat size={24} />}
              title="No curated recipe matches yet"
              subtitle="Try selecting more common ingredients or tap 'Search All Videos' above to see real YouTube recipes for your exact items!"
              action={
                <a
                  href={buildYouTubeSearchUrl(combinedQuery, videoLang)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
                >
                  <Play size={15} className="fill-white" /> Search Videos on YouTube
                </a>
              }
            />
          ) : (
            <div className="space-y-6">
              {readyToCook.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Badge tone="green">Ready to Cook ({readyToCook.length})</Badge>
                    <span className="text-xs text-forest-600/80 dark:text-forest-300">Most ingredients already selected!</span>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {readyToCook.map((m) => (
                      <MatchedDishCard
                        key={m.recipe.id}
                        match={m}
                        videoLang={videoLang}
                        onWatch={() => searchVideos(m.recipe.title)}
                        onView={() => navigate('recipe-detail', { recipeId: m.recipe.id })}
                        onCook={() => navigate('cooking', { recipeId: m.recipe.id })}
                        onAddMissing={() => addMissingIngredientsToList(m.recipe)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {almostThere.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Badge tone="amber">More Ideas — Need Few Extra Items ({almostThere.length})</Badge>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {almostThere.map((m) => (
                      <MatchedDishCard
                        key={m.recipe.id}
                        match={m}
                        videoLang={videoLang}
                        onWatch={() => searchVideos(m.recipe.title)}
                        onView={() => navigate('recipe-detail', { recipeId: m.recipe.id })}
                        onCook={() => navigate('cooking', { recipeId: m.recipe.id })}
                        onAddMissing={() => addMissingIngredientsToList(m.recipe)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function MatchedDishCard({
  match,
  videoLang,
  onWatch,
  onView,
  onCook,
  onAddMissing,
}: {
  match: {
    recipe: Recipe;
    matchedIngs: Recipe['ingredients'];
    missingIngs: Recipe['ingredients'];
    ratio: number;
  };
  videoLang: Language;
  onWatch: () => void;
  onView: () => void;
  onCook: () => void;
  onAddMissing: () => void;
}) {
  const { recipe, matchedIngs, missingIngs, ratio } = match;
  const pct = Math.round(ratio * 100);
  const totalMin = recipe.prepTimeMin + recipe.cookTimeMin;

  return (
    <article className="kitchen-card flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-elevated">
      <div className="relative h-44 overflow-hidden cursor-pointer" onClick={onView}>
        <img src={recipe.imageUrl} alt={recipe.title} loading="lazy" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/15" />
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <DietDot diet={recipe.dietType} />
          <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-forest-900">
            <Clock size={11} /> {totalMin}m
          </span>
        </div>
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-sm ${
              pct >= 55 ? 'bg-emerald-700/95' : 'bg-amber-600/95'
            }`}
          >
            {matchedIngs.length}/{recipe.ingredients.length} at home ({pct}%)
          </span>
          <a
            href={buildYouTubeSearchUrl(recipe.title, videoLang)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-1 text-[10px] font-bold text-white shadow hover:bg-rose-700"
          >
            <Play size={10} className="fill-white" /> Video
          </a>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-forest-500 dark:text-saffron-400">
            {recipe.cuisine} · {recipe.mealType}
          </span>
          <h3 onClick={onView} className="mt-0.5 cursor-pointer font-display text-lg font-bold hover:underline">
            {recipe.title}
          </h3>
          {missingIngs.length > 0 && (
            <p className="mt-1.5 text-[11px] text-amber-800 dark:text-amber-300">
              <strong>Missing:</strong>{' '}
              {missingIngs.slice(0, 4).map((i) => i.name).join(', ')}
              {missingIngs.length > 4 ? ` +${missingIngs.length - 4} more` : ''}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          <Button size="sm" onClick={onCook} className="flex-1">
            <ChefHat size={13} /> Cook
          </Button>
          <Button size="sm" variant="secondary" onClick={onWatch}>
            <Video size={13} /> Videos
          </Button>
          {missingIngs.length > 0 && (
            <Button size="sm" variant="outline" onClick={onAddMissing} aria-label="Add missing to shopping list">
              <ShoppingCart size={13} />
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
