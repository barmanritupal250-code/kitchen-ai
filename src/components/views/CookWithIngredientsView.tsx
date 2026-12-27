import React, { useMemo, useState } from 'react';
import {
  Check,
  ChefHat,
  Clock,
  ExternalLink,
  Globe,
  Loader2,
  Play,
  Plus,
  Search,
  ShoppingCart,
  Sparkles,
  Trash2,
  UtensilsCrossed,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  buildInternetVideoLinks,
  buildYouTubeSearchUrl,
  searchCookingVideosApi,
  type CookingVideoItem,
} from '../../lib/api';
import {
  directGeminiDishIdeas,
  hasPersonalGeminiKey,
  hasPersonalYoutubeKey,
  type DishIdeaItem,
} from '../../lib/directAi';
import type { Language, Recipe } from '../../types';
import { Badge, Button, DietDot, EmptyState } from '../ui/Shared';

const HOME_STAPLES = [
  'Potato',
  'Onion',
  'Tomato',
  'Egg',
  'Paneer',
  'Chicken Breast',
  'Rohu Fish',
  'Basmati Rice',
  'Yellow Toor Dal',
  'Spinach',
  'Garlic',
  'Ginger',
  'Green Chili',
  'Bhindi (Okra)',
  'Gobhi (Cauliflower)',
  'Maggi / Noodles',
  'Atta / Wheat Flour',
  'Poha (Flattened Rice)',
  'Fettuccine Pasta',
  'Chickpeas',
  'Greek Yogurt',
  'Butter',
  'Lemon',
  'Mustard Oil',
  'Cumin Seeds',
  'Turmeric Powder',
  'Garam Masala',
  'Avocado',
  'Broccoli',
  'Cucumber',
];

// Hindi / Hinglish <-> English synonyms so searching "Aloo" matches "Potato", "Anda" matches "Egg", etc.
const ALIAS_GROUPS: string[][] = [
  ['potato', 'aloo', 'alu', 'batata'],
  ['onion', 'pyaz', 'pyaj', 'kanda', 'piyaj'],
  ['tomato', 'tamatar', 'bilahi'],
  ['egg', 'eggs', 'anda', 'ande', 'koni'],
  ['spinach', 'palak', 'saag'],
  ['chicken', 'chicken breast', 'murgi', 'mangsho'],
  ['fish', 'rohu fish', 'machli', 'maas', 'mach'],
  ['rice', 'basmati rice', 'chawal', 'bhat', 'saul'],
  ['dal', 'yellow toor dal', 'lentil', 'moong', 'masoor'],
  ['paneer', 'cottage cheese', 'chhena'],
  ['garlic', 'lehsun', 'lahsun', 'nohoru'],
  ['ginger', 'adrak', 'ada'],
  ['chili', 'green chili', 'mirch', 'mirchi', 'jolokia'],
  ['lemon', 'lime', 'nimbu', 'nemu'],
  ['yogurt', 'curd', 'dahi', 'doi', 'greek yogurt'],
  ['butter', 'makhan', 'ghee'],
  ['bhindi', 'okra', 'bhendi', 'lady finger'],
  ['gobhi', 'cauliflower', 'fulgobhi', 'phul gobhi'],
  ['maggi', 'noodles', 'pasta', 'fettuccine pasta'],
  ['atta', 'wheat flour', 'roti', 'chapati'],
  ['poha', 'flattened rice', 'chira', 'chivda'],
  ['chickpeas', 'chole', 'chana', 'kabuli'],
  ['mustard oil', 'sarso', 'mitha tel'],
];

function expandAliases(term: string): string[] {
  const lower = term.toLowerCase().trim();
  const group = ALIAS_GROUPS.find((g) => g.some((w) => lower.includes(w) || w.includes(lower)));
  return group ? Array.from(new Set([lower, ...group])) : [lower];
}

// 25+ everyday Indian & Assamese combo ideas matched immediately offline
const COMBO_IDEAS: Array<{ keys: string[]; title: string; subtitle: string; timeMin: number }> = [
  { keys: ['potato', 'onion'], title: 'Aloo Pyaz Sabzi & Jeera Aloo', subtitle: 'Classic everyday Indian skillet side', timeMin: 20 },
  { keys: ['potato', 'tomato'], title: 'Aloo Tamatar Rasedar Sabzi', subtitle: 'Homestyle comforting potato curry', timeMin: 25 },
  { keys: ['potato', 'spinach'], title: 'Aloo Palak Curry', subtitle: 'Iron-rich garlic spinach potato', timeMin: 20 },
  { keys: ['potato', 'gobhi'], title: 'Dhaba Style Aloo Gobhi Masala', subtitle: 'Spiced golden potato & cauliflower', timeMin: 25 },
  { keys: ['potato', 'rice'], title: 'Assamese Aloo Pitika & Rice', subtitle: 'Mustard oil mashed potato comfort meal', timeMin: 15 },
  { keys: ['potato', 'atta'], title: 'Crispy Aloo Paratha', subtitle: 'Stuffed flatbread with curd & pickle', timeMin: 25 },
  { keys: ['potato', 'egg'], title: 'Aloo Anda Curry (Bengali / Bihari)', subtitle: 'Boiled eggs & potatoes in spicy gravy', timeMin: 25 },
  { keys: ['potato'], title: 'Crispy Aloo Bhujia / Fries', subtitle: 'Quick crunchy pan-fried potato sticks', timeMin: 15 },
  { keys: ['bhindi', 'onion'], title: 'Bhindi Do Pyaza / Bhindi Fry', subtitle: 'Crunchy okra tossed with onions', timeMin: 20 },
  { keys: ['paneer', 'spinach'], title: 'Velvety Palak Paneer', subtitle: 'Silky emerald spinach gravy with paneer', timeMin: 30 },
  { keys: ['paneer', 'tomato', 'onion'], title: 'Kadai Paneer / Paneer Butter Masala', subtitle: 'Rich restaurant-style tomato gravy', timeMin: 30 },
  { keys: ['paneer', 'onion'], title: 'Quick Paneer Bhurji', subtitle: 'Scrambled spiced paneer for roti/bread', timeMin: 15 },
  { keys: ['egg', 'onion', 'tomato'], title: 'Masala Egg Bhurji & Anda Curry', subtitle: 'Fast high-protein skillet meal', timeMin: 15 },
  { keys: ['egg', 'rice'], title: 'Street-Style Egg Fried Rice', subtitle: 'Quick garlicky wok rice with eggs', timeMin: 15 },
  { keys: ['egg', 'maggi'], title: 'Masala Egg Maggi Noodles', subtitle: 'Ultimate 10-minute hostel/home meal', timeMin: 10 },
  { keys: ['chicken', 'onion', 'tomato'], title: 'Home-Style Chicken Curry', subtitle: 'Aromatic slow-simmered Indian gravy', timeMin: 35 },
  { keys: ['chicken', 'rice'], title: 'Chicken Pulao / Dum Biryani', subtitle: 'Fragrant one-pot spiced chicken rice', timeMin: 40 },
  { keys: ['chicken', 'butter'], title: 'Classic Butter Chicken', subtitle: 'Creamy spiced makhani sauce', timeMin: 35 },
  { keys: ['fish', 'tomato'], title: 'Assamese Masor Tenga', subtitle: 'Light tangy traditional fish curry', timeMin: 25 },
  { keys: ['fish', 'mustard oil'], title: 'Crispy Mach Bhaja (Fish Fry)', subtitle: 'Golden turmeric fried fish steaks', timeMin: 20 },
  { keys: ['rice', 'dal'], title: 'Dal Tadka & Jeera Rice / Khichdi', subtitle: 'Wholesome one-pot comfort meal', timeMin: 30 },
  { keys: ['rice', 'onion'], title: 'Veg Pulao / Fried Rice', subtitle: 'Aromatic spiced rice bowl', timeMin: 20 },
  { keys: ['poha', 'onion'], title: 'Kanda Poha Breakfast', subtitle: '15-minute turmeric flattened rice', timeMin: 15 },
  { keys: ['pasta', 'garlic'], title: 'Creamy Garlic Herb Pasta', subtitle: 'Quick weeknight Italian comfort', timeMin: 20 },
  { keys: ['chickpeas', 'tomato'], title: 'Punjabi Chole Masala', subtitle: 'Hearty tangy chickpea curry', timeMin: 30 },
  { keys: ['tomato', 'garlic'], title: 'Roasted Tomato Garlic Chutney', subtitle: 'Spicy tangy side for rice & roti', timeMin: 12 },
];

export function CookWithIngredientsView() {
  const {
    kitchenItems,
    recipes,
    language,
    navigate,
    addMissingIngredientsToList,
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

  // Live internet search states
  const [searching, setSearching] = useState(false);
  const [activeVideoQuery, setActiveVideoQuery] = useState<string | null>(null);
  const [videos, setVideos] = useState<CookingVideoItem[]>([]);
  const [videoMessage, setVideoMessage] = useState<string | null>(null);
  const [playingEmbed, setPlayingEmbed] = useState<CookingVideoItem | null>(null);
  const [aiDishIdeas, setAiDishIdeas] = useState<DishIdeaItem[]>([]);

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
    setAiDishIdeas([]);
    setActiveVideoQuery(null);
    setVideoMessage(null);
    setPlayingEmbed(null);
  };

  // Normalized expanded aliases of every selected ingredient
  const expandedSelected = useMemo(
    () => selected.flatMap((s) => expandAliases(s)),
    [selected],
  );

  const ingredientMatchesSelection = (targetName: string) => {
    const t = targetName.toLowerCase();
    return expandedSelected.some((alias) => t.includes(alias) || alias.includes(t));
  };

  // Match curated recipes accurately (with Hindi/Hinglish synonyms!)
  const matchedResults = useMemo(() => {
    if (!selected.length) return [];
    return recipes
      .filter((r) => {
        if (dietFilter === 'Vegetarian') return r.dietType !== 'Non-Vegetarian';
        if (dietFilter === 'Non-Vegetarian') return r.dietType === 'Non-Vegetarian';
        if (dietFilter === 'Vegan') return r.dietType === 'Vegan';
        if (dietFilter === 'Quick') return r.prepTimeMin + r.cookTimeMin <= 30;
        return true;
      })
      .map((recipe) => {
        const matchedIngs = recipe.ingredients.filter((ing) => ingredientMatchesSelection(ing.name));
        const missingIngs = recipe.ingredients.filter((ing) => !ingredientMatchesSelection(ing.name));
        const ratio = recipe.ingredients.length ? matchedIngs.length / recipe.ingredients.length : 0;
        return { recipe, matchedIngs, missingIngs, ratio };
      })
      .filter((x) => x.matchedIngs.length > 0)
      .sort((a, b) => b.ratio - a.ratio || b.matchedIngs.length - a.matchedIngs.length);
  }, [recipes, selected, dietFilter, expandedSelected]);

  const readyToCook = matchedResults.filter((x) => x.ratio >= 0.5);
  const almostThere = matchedResults.filter((x) => x.ratio < 0.5);

  // Match 25+ everyday Indian & Assamese combo dish ideas
  const matchingCombos = useMemo(() => {
    if (!selected.length) return [];
    return COMBO_IDEAS.filter((idea) =>
      idea.keys.every((k) => expandedSelected.some((a) => a.includes(k) || k.includes(a))),
    );
  }, [selected, expandedSelected]);

  const extraStaples = useMemo(() => {
    const pantryLower = new Set(kitchenItems.map((i) => i.name.toLowerCase()));
    return HOME_STAPLES.filter((s) => !pantryLower.has(s.toLowerCase()));
  }, [kitchenItems]);

  const combinedQuery = selected.slice(0, 6).join(' ');
  const hubLinks = useMemo(
    () => buildInternetVideoLinks(activeVideoQuery || combinedQuery || 'easy Indian recipe', videoLang),
    [activeVideoQuery, combinedQuery, videoLang],
  );

  // Full Internet Search: fetches live YouTube videos AND asks Gemini for 8 dish ideas when keys are configured
  const searchWholeInternet = async (customQuery?: string) => {
    const q = (customQuery || combinedQuery).trim();
    if (!q) return;
    setSearching(true);
    setActiveVideoQuery(q);
    setVideoMessage(null);
    setVideos([]);
    setPlayingEmbed(null);

    const [ytRes, geminiIdeas] = await Promise.all([
      searchCookingVideosApi(q, videoLang),
      !customQuery && hasPersonalGeminiKey()
        ? directGeminiDishIdeas(selected, videoLang).catch(() => [])
        : Promise.resolve([]),
    ]);

    setSearching(false);
    if (geminiIdeas.length > 0) setAiDishIdeas(geminiIdeas);
    if (ytRes.videos && ytRes.videos.length > 0) {
      setVideos(ytRes.videos);
      notify(`Found ${ytRes.videos.length} playable cooking videos!`, 'success');
    } else if (ytRes.error?.message) {
      setVideoMessage(ytRes.error.message);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-forest-800 via-forest-700 to-forest-950 p-6 text-cream-50 shadow-elevated sm:p-8">
        <div className="absolute right-0 top-0 h-full w-1/3 bg-[radial-gradient(circle_at_80%_30%,rgba(233,196,106,0.22),transparent_65%)]" />
        <div className="relative max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
            <Globe size={12} /> Whole-Internet Dish &amp; Video Finder
          </div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">
            Ghar Ki Cheezon Se Kya Banega? (+ All Videos)
          </h1>
          <p className="text-sm leading-relaxed text-forest-100/90">
            Select whatever ingredients you have at home (in English or Hindi like <em>Aloo, Anda, Pyaz, Palak, Bhindi, Maggi</em>).
            Kitchen AI finds every dish and searches videos across <strong>YouTube, Shorts, Google Videos, Instagram Reels &amp; Facebook</strong>!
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
              Works with English &amp; Hindi names — e.g. Aloo, Potato, Anda, Egg, Palak, Fish, Dal.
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

        <form onSubmit={handleAddCustom} className="flex gap-2">
          <input
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="Type any ingredient (Aloo, Anda, Bhindi, Maggi, Dal, Atta, Fish)..."
            className="min-w-0 flex-1 rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm focus:border-forest-500 focus:outline-none dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100"
          />
          <Button type="submit">
            <Plus size={16} /> Add
          </Button>
        </form>

        {selected.length > 0 && (
          <div className="rounded-2xl bg-forest-50 p-3 dark:bg-forest-900/60">
            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-forest-700 dark:text-saffron-400">
              Selected at Home ({selected.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {selected.map((name) => (
                <span key={name} className="inline-flex items-center gap-1 rounded-full bg-forest-700 px-3 py-1 text-xs font-semibold text-cream-50">
                  {name}
                  <button onClick={() => toggleItem(name)} aria-label={`Remove ${name}`} className="hover:text-saffron-400">
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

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

        {/* Video Language & Search Internet CTA */}
        {selected.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-cream-200 pt-4 dark:border-forest-800">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Video size={15} className="text-rose-600" />
              <span className="font-semibold">Language:</span>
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
              <Button variant="saffron" size="lg" onClick={() => searchWholeInternet()} disabled={searching}>
                {searching ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
                Search Internet Videos
              </Button>
            </div>
          </div>
        )}
      </div>

      {selected.length === 0 ? (
        <EmptyState
          icon={<UtensilsCrossed size={26} />}
          title="Select ingredients from your home"
          subtitle="Tap 2 or more items above (like Potato, Onion, Egg, Paneer, Rice) to find every dish and cooking video across the internet."
          action={<Button onClick={selectAllPantry}>Use My Kitchen Items</Button>}
        />
      ) : (
        <>
          {/* WHOLE-INTERNET VIDEO SEARCH HUB */}
          <section className="kitchen-card p-5 space-y-4 border-l-4 border-l-rose-600">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold flex items-center gap-2 text-forest-950 dark:text-cream-50">
                  <Play size={18} className="fill-rose-600 text-rose-600" />
                  Internet Cooking Videos for: <span className="text-forest-700 dark:text-saffron-400">{activeVideoQuery || selected.slice(0, 4).join(', ')}</span>
                </h2>
                <p className="text-xs text-forest-600/80 dark:text-forest-300">
                  Search real cooking videos across the whole internet in{' '}
                  <strong>{videoLang === 'hi' ? 'Hindi' : videoLang === 'as' ? 'Assamese' : 'English'}</strong> — tap any platform below!
                </p>
              </div>
              {!hasPersonalYoutubeKey() && (
                <button
                  onClick={() => navigate('settings')}
                  className="text-[11px] font-semibold text-forest-700 underline hover:text-forest-900 dark:text-saffron-400"
                >
                  Want in-app video playback? Add YouTube API Key →
                </button>
              )}
            </div>

            {/* 5 Whole-Internet Video Platform Cards */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
              <a
                href={hubLinks.youtube}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 rounded-2xl bg-rose-600 px-3.5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700"
              >
                <span className="flex items-center gap-2"><Play size={14} className="fill-white" /> YouTube</span>
                <ExternalLink size={13} />
              </a>
              <a
                href={hubLinks.shorts}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 rounded-2xl bg-red-700 px-3.5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-red-800"
              >
                <span className="flex items-center gap-2"><Video size={14} /> YT Shorts</span>
                <ExternalLink size={13} />
              </a>
              <a
                href={hubLinks.googleVideos}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 rounded-2xl bg-forest-700 px-3.5 py-3 text-xs font-bold text-cream-50 shadow-sm transition hover:bg-forest-600"
              >
                <span className="flex items-center gap-2"><Globe size={14} /> Google Videos</span>
                <ExternalLink size={13} />
              </a>
              <a
                href={hubLinks.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 rounded-2xl bg-gradient-to-r from-pink-600 to-amber-500 px-3.5 py-3 text-xs font-bold text-white shadow-sm transition hover:opacity-95"
              >
                <span className="flex items-center gap-2"><Video size={14} /> IG Reels</span>
                <ExternalLink size={13} />
              </a>
              <a
                href={hubLinks.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 rounded-2xl bg-[#1877F2] px-3.5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#166FE5]"
              >
                <span className="flex items-center gap-2"><Play size={14} className="fill-white" /> FB Videos</span>
                <ExternalLink size={13} />
              </a>
            </div>

            {/* Embedded In-App Player (when YouTube API key returned live playable videos) */}
            {playingEmbed && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="truncate">{playingEmbed.title}</span>
                  <button onClick={() => setPlayingEmbed(null)} className="text-rose-600 hover:underline">Close Player</button>
                </div>
                <div className="overflow-hidden rounded-2xl bg-black aspect-video shadow-elevated">
                  <iframe
                    src={`${playingEmbed.embedUrl}?autoplay=1`}
                    title={playingEmbed.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full"
                  />
                </div>
              </div>
            )}

            {searching && (
              <div className="flex items-center justify-center gap-2 py-6 text-sm text-forest-700 dark:text-cream-200">
                <Loader2 size={18} className="animate-spin" /> Searching internet videos &amp; dish ideas...
              </div>
            )}

            {videoMessage && !videos.length && (
              <p className="rounded-xl bg-forest-50 px-3.5 py-2.5 text-xs text-forest-800 dark:bg-forest-900/60 dark:text-cream-200">
                {videoMessage}
              </p>
            )}

            {/* Live Playable YouTube Videos Grid */}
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

            {/* Gemini AI-Generated Dish Ideas (when user has Gemini key connected!) */}
            {aiDishIdeas.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-cream-200 dark:border-forest-800">
                <div className="text-[11px] font-bold uppercase tracking-wider text-forest-700 dark:text-saffron-400 flex items-center gap-1.5">
                  <Sparkles size={13} /> AI Found {aiDishIdeas.length} More Dishes From Your Ingredients
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {aiDishIdeas.map((d) => (
                    <div key={d.title} className="flex items-center justify-between gap-3 rounded-xl border border-saffron-400/40 bg-amber-50/70 p-3 dark:bg-forest-900/80">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold">{d.title}</div>
                        <div className="truncate text-[11px] opacity-75">{d.subtitle} · ~{d.timeMin}m</div>
                      </div>
                      <a
                        href={buildYouTubeSearchUrl(d.title, videoLang)}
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

            {/* Smart Combo Ideas (Always works offline — 25+ Indian & Assamese combos!) */}
            {matchingCombos.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-cream-200 dark:border-forest-800">
                <div className="text-[11px] font-bold uppercase tracking-wider text-forest-600 dark:text-saffron-400">
                  Dishes You Can Make From Your Selection ({matchingCombos.length})
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {matchingCombos.map((combo) => (
                    <div
                      key={combo.title}
                      className="flex items-center justify-between gap-3 rounded-xl border border-cream-200 bg-cream-50/90 p-3 dark:border-forest-800 dark:bg-forest-900/70"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold">{combo.title}</div>
                        <div className="truncate text-[11px] text-forest-600/80 dark:text-forest-300">
                          {combo.subtitle} · ~{combo.timeMin}m
                        </div>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        {hasPersonalYoutubeKey() && (
                          <button
                            onClick={() => searchWholeInternet(combo.title)}
                            className="inline-flex items-center gap-1 rounded-lg bg-forest-700 px-2 py-1.5 text-[11px] font-semibold text-cream-50"
                            title="Play inside app"
                          >
                            <Video size={11} />
                          </button>
                        )}
                        <a
                          href={buildYouTubeSearchUrl(combo.title, videoLang)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-rose-700"
                        >
                          <Play size={11} className="fill-white" /> Video
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Diet Filter Bar + Full Curated Recipe Matches */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold text-forest-950 dark:text-cream-50">
              2. Full Step-by-Step Recipes ({matchedResults.length})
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
              title="Use the Internet Video Hub above!"
              subtitle="Your exact combination didn't match our built-in recipes yet — tap YouTube, YT Shorts, or Google Videos above to watch thousands of real recipes!"
              action={
                <a
                  href={hubLinks.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
                >
                  <Play size={15} className="fill-white" /> Watch All on YouTube
                </a>
              }
            />
          ) : (
            <div className="space-y-6">
              {readyToCook.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Badge tone="green">Ready to Cook ({readyToCook.length})</Badge>
                    <span className="text-xs text-forest-600/80 dark:text-forest-300">Most ingredients already at home!</span>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {readyToCook.map((m) => (
                      <MatchedDishCard
                        key={m.recipe.id}
                        match={m}
                        videoLang={videoLang}
                        onWatch={() => searchWholeInternet(m.recipe.title)}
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
                        onWatch={() => searchWholeInternet(m.recipe.title)}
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
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-sm ${pct >= 50 ? 'bg-emerald-700/95' : 'bg-amber-600/95'}`}>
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
              <strong>Missing:</strong> {missingIngs.slice(0, 4).map((i) => i.name).join(', ')}
              {missingIngs.length > 4 ? ` +${missingIngs.length - 4} more` : ''}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          <Button size="sm" onClick={onCook} className="flex-1">
            <ChefHat size={13} /> Cook
          </Button>
          <Button size="sm" variant="secondary" onClick={onWatch}>
            <Video size={13} /> Search Videos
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
