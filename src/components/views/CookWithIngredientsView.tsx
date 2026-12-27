import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  Check,
  ChefHat,
  Clock,
  ExternalLink,
  Globe,
  History,
  Loader2,
  Play,
  Plus,
  Save,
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
  searchCookingVideosApi,
  type CookingVideoItem,
} from '../../lib/api';
import {
  directGeminiDishIdeas,
  hasPersonalGeminiKey,
  hasPersonalYoutubeKey,
  type DishIdeaItem,
} from '../../lib/directAi';
import { dateOffsetIso } from '../../lib/storage';
import type {
  CookingVideo,
  IngredientCategory,
  Language,
  SelectedIngredientEntry,
} from '../../types';
import { Badge, Button, DietDot, EmptyState } from '../ui/Shared';

const INGREDIENT_CATEGORIES: Array<{ id: 'All' | IngredientCategory; label: string }> = [
  { id: 'All', label: 'All' },
  { id: 'Vegetables', label: 'Vegetables' },
  { id: 'Fruits', label: 'Fruits' },
  { id: 'Grains', label: 'Rice and Grains' },
  { id: 'Pulses', label: 'Pulses' },
  { id: 'Spices', label: 'Spices' },
  { id: 'Dairy', label: 'Dairy' },
  { id: 'Eggs', label: 'Eggs' },
  { id: 'Meat', label: 'Meat' },
  { id: 'Seafood', label: 'Seafood' },
  { id: 'Bakery', label: 'Bakery' },
  { id: 'Other', label: 'Other' },
];

const CATEGORIZED_INGREDIENTS: Array<{ name: string; category: IngredientCategory }> = [
  // Vegetables
  { name: 'Potato', category: 'Vegetables' },
  { name: 'Onion', category: 'Vegetables' },
  { name: 'Tomato', category: 'Vegetables' },
  { name: 'Spinach', category: 'Vegetables' },
  { name: 'Garlic', category: 'Vegetables' },
  { name: 'Ginger', category: 'Vegetables' },
  { name: 'Green Chili', category: 'Vegetables' },
  { name: 'Bhindi (Okra)', category: 'Vegetables' },
  { name: 'Gobhi (Cauliflower)', category: 'Vegetables' },
  { name: 'Brinjal (Eggplant)', category: 'Vegetables' },
  { name: 'Cabbage', category: 'Vegetables' },
  { name: 'Carrot', category: 'Vegetables' },
  { name: 'Green Peas', category: 'Vegetables' },
  { name: 'Capsicum', category: 'Vegetables' },
  { name: 'Broccoli', category: 'Vegetables' },
  { name: 'Cucumber', category: 'Vegetables' },
  // Fruits
  { name: 'Lemon', category: 'Fruits' },
  { name: 'Banana', category: 'Fruits' },
  { name: 'Apple', category: 'Fruits' },
  { name: 'Mango', category: 'Fruits' },
  { name: 'Avocado', category: 'Fruits' },
  { name: 'Coconut', category: 'Fruits' },
  // Rice and Grains
  { name: 'Basmati Rice', category: 'Grains' },
  { name: 'Atta / Wheat Flour', category: 'Grains' },
  { name: 'Poha (Flattened Rice)', category: 'Grains' },
  { name: 'Maida (All-purpose Flour)', category: 'Grains' },
  { name: 'Sooji / Rava', category: 'Grains' },
  { name: 'Fettuccine Pasta', category: 'Grains' },
  { name: 'Maggi / Noodles', category: 'Grains' },
  { name: 'Oats', category: 'Grains' },
  { name: 'Quinoa', category: 'Grains' },
  // Pulses
  { name: 'Yellow Toor Dal', category: 'Pulses' },
  { name: 'Moong Dal', category: 'Pulses' },
  { name: 'Masoor Dal', category: 'Pulses' },
  { name: 'Chana Dal', category: 'Pulses' },
  { name: 'Chickpeas', category: 'Pulses' },
  { name: 'Rajma (Kidney Beans)', category: 'Pulses' },
  { name: 'Urad Dal', category: 'Pulses' },
  // Spices
  { name: 'Turmeric Powder', category: 'Spices' },
  { name: 'Cumin Seeds', category: 'Spices' },
  { name: 'Garam Masala', category: 'Spices' },
  { name: 'Coriander Powder', category: 'Spices' },
  { name: 'Red Chili Powder', category: 'Spices' },
  { name: 'Mustard Seeds', category: 'Spices' },
  { name: 'Black Pepper', category: 'Spices' },
  // Dairy
  { name: 'Paneer', category: 'Dairy' },
  { name: 'Milk', category: 'Dairy' },
  { name: 'Butter', category: 'Dairy' },
  { name: 'Ghee', category: 'Dairy' },
  { name: 'Greek Yogurt', category: 'Dairy' },
  { name: 'Cheese', category: 'Dairy' },
  { name: 'Fresh Cream', category: 'Dairy' },
  // Eggs
  { name: 'Egg', category: 'Eggs' },
  { name: 'Boiled Egg', category: 'Eggs' },
  { name: 'Duck Egg', category: 'Eggs' },
  // Meat
  { name: 'Chicken Breast', category: 'Meat' },
  { name: 'Chicken Thigh', category: 'Meat' },
  { name: 'Mutton', category: 'Meat' },
  { name: 'Chicken Keema', category: 'Meat' },
  // Seafood
  { name: 'Rohu Fish', category: 'Seafood' },
  { name: 'Katla Fish', category: 'Seafood' },
  { name: 'Prawns', category: 'Seafood' },
  { name: 'Hilsa Fish', category: 'Seafood' },
  // Bakery
  { name: 'Bread', category: 'Bakery' },
  { name: 'Burger Buns', category: 'Bakery' },
  { name: 'Pav', category: 'Bakery' },
  { name: 'Tortilla / Wrap', category: 'Bakery' },
  // Other
  { name: 'Mustard Oil', category: 'Other' },
  { name: 'Soy Sauce', category: 'Other' },
  { name: 'Honey', category: 'Other' },
  { name: 'Peanuts', category: 'Other' },
  { name: 'Tofu', category: 'Other' },
  { name: 'Sugar', category: 'Other' },
];

const UNITS = ['pcs', 'g', 'kg', 'ml', 'L', 'cups', 'tbsp', 'tsp', 'pack'];

// Hindi (Devanagari & Hinglish) / Assamese <-> English synonyms
const ALIAS_GROUPS: string[][] = [
  ['potato', 'aloo', 'alu', 'batata', 'आलू'],
  ['onion', 'pyaz', 'pyaj', 'kanda', 'piyaj', 'प्याज'],
  ['tomato', 'tamatar', 'bilahi', 'टमाटर'],
  ['egg', 'eggs', 'anda', 'ande', 'koni', 'boiled egg', 'अंडा', 'अंडे'],
  ['spinach', 'palak', 'saag', 'पालक'],
  ['chicken', 'chicken breast', 'chicken thigh', 'murgi', 'mangsho', 'चिकन', 'मुर्गी'],
  ['fish', 'rohu fish', 'katla fish', 'hilsa fish', 'machli', 'maas', 'mach', 'मछली'],
  ['rice', 'basmati rice', 'chawal', 'bhat', 'saul', 'चावल'],
  ['dal', 'yellow toor dal', 'moong dal', 'masoor dal', 'chana dal', 'lentil', 'दाल'],
  ['paneer', 'cottage cheese', 'chhena', 'पनीर'],
  ['garlic', 'lehsun', 'lahsun', 'nohoru', 'लहसुन'],
  ['ginger', 'adrak', 'ada', 'अदरक'],
  ['chili', 'green chili', 'mirch', 'mirchi', 'jolokia', 'मिर्च'],
  ['carrot', 'gajar', 'गाजर'],
  ['milk', 'doodh', 'dudh', 'दूध'],
  ['lemon', 'lime', 'nimbu', 'nemu', 'नींबू'],
  ['yogurt', 'curd', 'dahi', 'doi', 'greek yogurt', 'दही'],
  ['butter', 'makhan', 'ghee', 'मक्खन', 'घी'],
  ['bhindi', 'okra', 'bhendi', 'lady finger', 'भिंडी'],
  ['gobhi', 'cauliflower', 'fulgobhi', 'phul gobhi', 'गोभी'],
  ['maggi', 'noodles', 'pasta', 'fettuccine pasta', 'chowmein', 'चाउमीन', 'मैगी'],
  ['atta', 'wheat flour', 'roti', 'chapati', 'आटा'],
  ['poha', 'flattened rice', 'chira', 'chivda', 'पोहा'],
  ['chickpeas', 'chole', 'chana', 'kabuli', 'छोले', 'चना'],
  ['mustard oil', 'sarso', 'mitha tel', 'सरसों का तेल'],
];

const BASIC_PANTRY = new Set(['water', 'salt', 'oil', 'cooking oil', 'vegetable oil', 'pinch of salt']);

function expandAliases(term: string): string[] {
  const lower = term.toLowerCase().trim();
  const group = ALIAS_GROUPS.find((g) => g.some((w) => lower.includes(w) || w.includes(lower)));
  return group ? Array.from(new Set([lower, ...group])) : [lower];
}

// 26 everyday Indian & Assamese combo ideas matched immediately offline
const COMBO_IDEAS: Array<{ keys: string[]; title: string; subtitle: string; timeMin: number; cuisine: string }> = [
  { keys: ['potato', 'onion'], title: 'Aloo Pyaz Sabzi & Jeera Aloo', subtitle: 'Classic everyday Indian skillet side', timeMin: 20, cuisine: 'North Indian' },
  { keys: ['potato', 'tomato'], title: 'Aloo Tamatar Rasedar Sabzi', subtitle: 'Homestyle comforting potato curry', timeMin: 25, cuisine: 'Indian' },
  { keys: ['potato', 'spinach'], title: 'Aloo Palak Curry', subtitle: 'Iron-rich garlic spinach potato', timeMin: 20, cuisine: 'North Indian' },
  { keys: ['potato', 'gobhi'], title: 'Dhaba Style Aloo Gobhi Masala', subtitle: 'Spiced golden potato & cauliflower', timeMin: 25, cuisine: 'Punjabi' },
  { keys: ['potato', 'rice'], title: 'Assamese Aloo Pitika & Rice', subtitle: 'Mustard oil mashed potato comfort meal', timeMin: 15, cuisine: 'Assamese' },
  { keys: ['potato', 'atta'], title: 'Crispy Aloo Paratha', subtitle: 'Stuffed flatbread with curd & pickle', timeMin: 25, cuisine: 'Punjabi' },
  { keys: ['potato', 'egg'], title: 'Aloo Anda Curry (Bengali / Bihari)', subtitle: 'Boiled eggs & potatoes in spicy gravy', timeMin: 25, cuisine: 'Indian' },
  { keys: ['potato'], title: 'Crispy Aloo Bhujia / Fries', subtitle: 'Quick crunchy pan-fried potato sticks', timeMin: 15, cuisine: 'Indian' },
  { keys: ['bhindi', 'onion'], title: 'Bhindi Do Pyaza / Bhindi Fry', subtitle: 'Crunchy okra tossed with onions', timeMin: 20, cuisine: 'North Indian' },
  { keys: ['paneer', 'spinach'], title: 'Velvety Palak Paneer', subtitle: 'Silky emerald spinach gravy with paneer', timeMin: 30, cuisine: 'North Indian' },
  { keys: ['paneer', 'tomato', 'onion'], title: 'Kadai Paneer / Paneer Butter Masala', subtitle: 'Rich restaurant-style tomato gravy', timeMin: 30, cuisine: 'Punjabi' },
  { keys: ['paneer', 'onion'], title: 'Quick Paneer Bhurji', subtitle: 'Scrambled spiced paneer for roti/bread', timeMin: 15, cuisine: 'Indian' },
  { keys: ['egg', 'onion', 'tomato'], title: 'Masala Egg Bhurji & Anda Curry', subtitle: 'Fast high-protein skillet meal', timeMin: 15, cuisine: 'Indian' },
  { keys: ['egg', 'rice'], title: 'Street-Style Egg Fried Rice', subtitle: 'Quick garlicky wok rice with eggs', timeMin: 15, cuisine: 'Indo-Chinese' },
  { keys: ['egg', 'maggi'], title: 'Masala Egg Maggi Noodles', subtitle: 'Ultimate 10-minute hostel/home meal', timeMin: 10, cuisine: 'Quick' },
  { keys: ['chicken', 'onion', 'tomato'], title: 'Home-Style Chicken Curry', subtitle: 'Aromatic slow-simmered Indian gravy', timeMin: 35, cuisine: 'Indian' },
  { keys: ['chicken', 'rice'], title: 'Chicken Pulao / Dum Biryani', subtitle: 'Fragrant one-pot spiced chicken rice', timeMin: 40, cuisine: 'Hyderabadi' },
  { keys: ['chicken', 'butter'], title: 'Classic Butter Chicken', subtitle: 'Creamy spiced makhani sauce', timeMin: 35, cuisine: 'Punjabi' },
  { keys: ['fish', 'tomato'], title: 'Assamese Masor Tenga', subtitle: 'Light tangy traditional fish curry', timeMin: 25, cuisine: 'Assamese' },
  { keys: ['fish', 'mustard oil'], title: 'Crispy Mach Bhaja (Fish Fry)', subtitle: 'Golden turmeric fried fish steaks', timeMin: 20, cuisine: 'Assamese' },
  { keys: ['rice', 'dal'], title: 'Dal Tadka & Jeera Rice / Khichdi', subtitle: 'Wholesome one-pot comfort meal', timeMin: 30, cuisine: 'Indian' },
  { keys: ['rice', 'onion'], title: 'Veg Pulao / Fried Rice', subtitle: 'Aromatic spiced rice bowl', timeMin: 20, cuisine: 'Indian' },
  { keys: ['poha', 'onion'], title: 'Kanda Poha Breakfast', subtitle: '15-minute turmeric flattened rice', timeMin: 15, cuisine: 'Indian' },
  { keys: ['pasta', 'garlic'], title: 'Creamy Garlic Herb Pasta', subtitle: 'Quick weeknight Italian comfort', timeMin: 20, cuisine: 'Italian' },
  { keys: ['chickpeas', 'tomato'], title: 'Punjabi Chole Masala', subtitle: 'Hearty tangy chickpea curry', timeMin: 30, cuisine: 'Punjabi' },
  { keys: ['tomato', 'garlic'], title: 'Roasted Tomato Garlic Chutney', subtitle: 'Spicy tangy side for rice & roti', timeMin: 12, cuisine: 'Indian' },
];

export function CookWithIngredientsView() {
  const {
    kitchenItems,
    addKitchenItem,
    recipes,
    preferences,
    language,
    navigate,
    addMissingIngredientsToList,
    notify,
    pendingScanIngredients,
    setPendingScanIngredients,
    openVideoDetail,
    openVideoSearch,
    recentIngredientSearches,
    addRecentIngredientSearch,
    savedIngredientSelections,
    saveIngredientSelection,
    deleteIngredientSelection,
  } = useApp();

  const [selected, setSelected] = useState<SelectedIngredientEntry[]>(() => {
    const initialNames = pendingScanIngredients.length
      ? pendingScanIngredients
      : kitchenItems.slice(0, 5).map((i) => i.name);
    return initialNames.map((name) => {
      const existing = kitchenItems.find((k) => k.name.toLowerCase() === name.toLowerCase());
      return {
        name,
        quantity: existing ? String(existing.quantity) : '1',
        unit: existing ? existing.unit : 'pcs',
        category: existing?.category || 'Other',
      };
    });
  });

  const [categoryFilter, setCategoryFilter] = useState<'All' | IngredientCategory>('All');
  const [ingSearch, setIngSearch] = useState('');
  const [customName, setCustomName] = useState('');
  const [customQty, setCustomQty] = useState('1');
  const [customUnit, setCustomUnit] = useState('pcs');
  const [presetLabel, setPresetLabel] = useState('');

  // Smart recommendation filters
  const [dietFilter, setDietFilter] = useState<'All' | 'Vegetarian' | 'Non-Vegetarian' | 'Vegan'>('All');
  const [cuisineFilter, setCuisineFilter] = useState('All');
  const [mealFilter, setMealFilter] = useState('All');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [maxTimeMin, setMaxTimeMin] = useState(120);
  const [avoidAllergies, setAvoidAllergies] = useState(preferences.allergies.length > 0);
  const [videoLang, setVideoLang] = useState<Language>(language);

  // Results state
  const [hasAnalyzed, setHasAnalyzed] = useState(false);
  const [searching, setSearching] = useState(false);
  const [activeVideoQuery, setActiveVideoQuery] = useState<string | null>(null);
  const [videos, setVideos] = useState<CookingVideo[]>([]);
  const [videoMessage, setVideoMessage] = useState<string | null>(null);
  const [aiDishIdeas, setAiDishIdeas] = useState<DishIdeaItem[]>([]);

  React.useEffect(() => {
    if (pendingScanIngredients.length) {
      setSelected((prev) => {
        const existingLower = new Set(prev.map((x) => x.name.toLowerCase()));
        const additions = pendingScanIngredients
          .filter((name) => !existingLower.has(name.toLowerCase()))
          .map((name) => ({ name, quantity: '1', unit: 'pcs', category: 'Other' as IngredientCategory }));
        return [...additions, ...prev];
      });
      setPendingScanIngredients([]);
    }
  }, [pendingScanIngredients, setPendingScanIngredients]);

  const isSelected = (name: string) =>
    selected.some((x) => x.name.toLowerCase() === name.toLowerCase());

  const toggleItem = (name: string, category: IngredientCategory = 'Other', qty = '1', unit = 'pcs') => {
    setSelected((prev) =>
      prev.some((x) => x.name.toLowerCase() === name.toLowerCase())
        ? prev.filter((x) => x.name.toLowerCase() !== name.toLowerCase())
        : [...prev, { name, quantity: qty, unit, category }],
    );
  };

  const updateSelectedQty = (name: string, quantity: string) => {
    setSelected((prev) => prev.map((x) => (x.name === name ? { ...x, quantity } : x)));
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customName.trim();
    if (!cleaned) return;
    if (!isSelected(cleaned)) {
      const cat: IngredientCategory = categoryFilter === 'All' ? 'Other' : categoryFilter;
      setSelected((prev) => [...prev, { name: cleaned, quantity: customQty || '1', unit: customUnit, category: cat }]);
    }
    setCustomName('');
    setCustomQty('1');
  };

  const selectAllPantry = () => {
    const mapped: SelectedIngredientEntry[] = kitchenItems.map((i) => ({
      name: i.name,
      quantity: String(i.quantity),
      unit: i.unit,
      category: i.category,
    }));
    setSelected(mapped);
    notify(`Selected ${mapped.length} items from My Kitchen`, 'success');
  };

  const saveSelectedToInventory = () => {
    if (!selected.length) return;
    const existing = new Set(kitchenItems.map((k) => k.name.toLowerCase()));
    let added = 0;
    selected.forEach((entry) => {
      if (!existing.has(entry.name.toLowerCase())) {
        addKitchenItem({
          name: entry.name,
          category: entry.category || 'Other',
          quantity: Math.max(0.1, Number(entry.quantity) || 1),
          unit: entry.unit || 'pcs',
          purchaseDate: dateOffsetIso(0),
          expiryDate: dateOffsetIso(7),
          source: 'manual',
        });
        added += 1;
      }
    });
    notify(
      added > 0
        ? `Saved ${added} new ingredient(s) to My Kitchen!`
        : 'All selected ingredients are already in My Kitchen.',
      added > 0 ? 'success' : 'info',
    );
  };

  const clearAll = () => {
    setSelected([]);
    setVideos([]);
    setAiDishIdeas([]);
    setActiveVideoQuery(null);
    setVideoMessage(null);
    setHasAnalyzed(false);
  };

  const expandedSelected = useMemo(
    () => selected.flatMap((s) => expandAliases(s.name)),
    [selected],
  );

  const ingredientMatchesSelection = (targetName: string) => {
    const t = targetName.toLowerCase();
    return expandedSelected.some((alias) => t.includes(alias) || alias.includes(t));
  };

  const availableCuisines = useMemo(
    () => ['All', ...Array.from(new Set(recipes.map((r) => r.cuisine)))],
    [recipes],
  );

  const matchedResults = useMemo(() => {
    if (!selected.length) return [];
    const allergiesLower = preferences.allergies.map((a) => a.toLowerCase());
    return recipes
      .filter((r) => {
        if (dietFilter === 'Vegetarian' && r.dietType === 'Non-Vegetarian') return false;
        if (dietFilter === 'Non-Vegetarian' && r.dietType !== 'Non-Vegetarian') return false;
        if (dietFilter === 'Vegan' && r.dietType !== 'Vegan') return false;
        if (cuisineFilter !== 'All' && r.cuisine !== cuisineFilter) return false;
        if (mealFilter !== 'All' && r.mealType !== mealFilter) return false;
        if (difficultyFilter !== 'All' && r.difficulty !== difficultyFilter) return false;
        if (r.prepTimeMin + r.cookTimeMin > maxTimeMin) return false;
        if (avoidAllergies && allergiesLower.length > 0) {
          const hit = r.allergens.some((al) => allergiesLower.some((u) => al.toLowerCase().includes(u)));
          if (hit) return false;
        }
        return true;
      })
      .map((recipe) => {
        const essentialIngs = recipe.ingredients.filter(
          (i) => !i.isOptional && !BASIC_PANTRY.has(i.name.toLowerCase()),
        );
        const matchedIngs = essentialIngs.filter((ing) => ingredientMatchesSelection(ing.name));
        const missingIngs = essentialIngs.filter((ing) => !ingredientMatchesSelection(ing.name));
        const ratio = essentialIngs.length ? matchedIngs.length / essentialIngs.length : 0;
        const canMakeNow = missingIngs.length === 0 && essentialIngs.length > 0;
        return { recipe, matchedIngs, missingIngs, essentialCount: essentialIngs.length, ratio, canMakeNow };
      })
      .filter((x) => x.matchedIngs.length > 0)
      .sort((a, b) => Number(b.canMakeNow) - Number(a.canMakeNow) || b.ratio - a.ratio || b.matchedIngs.length - a.matchedIngs.length);
  }, [recipes, selected, dietFilter, cuisineFilter, mealFilter, difficultyFilter, maxTimeMin, avoidAllergies, preferences.allergies, expandedSelected]);

  const matchingCombos = useMemo(() => {
    if (!selected.length) return [];
    return COMBO_IDEAS.filter((idea) =>
      idea.keys.every((k) => expandedSelected.some((a) => a.includes(k) || k.includes(a))),
    );
  }, [selected, expandedSelected]);

  const filteredCatalog = useMemo(() => {
    const q = ingSearch.trim().toLowerCase();
    return CATEGORIZED_INGREDIENTS.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (!q) return true;
      const aliases = expandAliases(item.name);
      return item.name.toLowerCase().includes(q) || aliases.some((a) => a.includes(q));
    });
  }, [categoryFilter, ingSearch]);

  const combinedQuery = selected.slice(0, 6).map((s) => s.name).join(' ');
  const hubLinks = useMemo(
    () => buildInternetVideoLinks(activeVideoQuery || combinedQuery || 'easy Indian recipe', videoLang),
    [activeVideoQuery, combinedQuery, videoLang],
  );

  const mapVideo = (v: CookingVideoItem): CookingVideo => ({
    id: v.id,
    title: v.title,
    channel: v.channel,
    thumbnailUrl: v.thumbnailUrl,
    publishedAt: v.publishedAt,
    duration: v.duration,
    durationSeconds: v.durationSeconds,
    language: v.language || videoLang,
    source: v.source || 'YouTube',
    description: v.description,
    isEmbeddable: v.isEmbeddable ?? true,
    embedUrl: v.embedUrl,
    watchUrl: v.watchUrl,
  });

  const handleFindRecipesAndVideos = async (customQuery?: string) => {
    if (!selected.length && !customQuery) {
      notify('Select at least 1 ingredient first.', 'warning');
      return;
    }
    const q = (customQuery || combinedQuery).trim();
    setHasAnalyzed(true);
    setSearching(true);
    setActiveVideoQuery(q);
    setVideoMessage(null);
    setVideos([]);
    if (!customQuery) {
      addRecentIngredientSearch(selected.map((s) => s.name));
    }

    const [ytRes, geminiIdeas] = await Promise.all([
      searchCookingVideosApi(q, videoLang, { maxResults: 9 }),
      !customQuery && hasPersonalGeminiKey()
        ? directGeminiDishIdeas(selected.map((s) => s.name), videoLang).catch(() => [])
        : Promise.resolve([]),
    ]);

    setSearching(false);
    if (geminiIdeas.length > 0) setAiDishIdeas(geminiIdeas);
    if (ytRes.videos && ytRes.videos.length > 0) {
      setVideos(ytRes.videos.map(mapVideo));
      notify(`Found ${matchedResults.length} recipe matches & ${ytRes.videos.length} cooking videos!`, 'success');
    } else {
      if (ytRes.error?.message) setVideoMessage(ytRes.error.message);
      notify(`Ranked ${matchedResults.length} recipe match(es) & ${matchingCombos.length} dish idea(s)!`, 'success');
    }

    document.getElementById('ingredient-results-anchor')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-forest-800 via-forest-700 to-forest-950 p-6 text-cream-50 shadow-elevated sm:p-8">
        <div className="absolute right-0 top-0 h-full w-1/3 bg-[radial-gradient(circle_at_80%_30%,rgba(233,196,106,0.22),transparent_65%)]" />
        <div className="relative max-w-3xl space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-saffron-400 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-forest-950">
            <UtensilsCrossed size={12} /> What&apos;s In My Kitchen? + Cooking Videos
          </div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">
            Select Ingredients You Have — Discover Exact Recipes &amp; Videos
          </h1>
          <p className="text-sm leading-relaxed text-forest-100/90">
            Choose from 11 categories (English, Hindi &amp; Assamese names supported like <em>Aloo, Anda, Pyaz, Palak, Dal, Machli</em>). We honestly show matching vs missing essential ingredients and find real cooking videos.
          </p>
        </div>
      </div>

      {/* Step 1: Ingredient Selector */}
      <section className="kitchen-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-forest-950 dark:text-cream-50">
              1. Pick Your Ingredients ({selected.length} selected)
            </h2>
            <p className="text-xs text-forest-600/80 dark:text-forest-300">
              Select from My Kitchen, browse 11 categories, or add custom items with quantities.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={selectAllPantry}>
              <Check size={14} /> Use My Kitchen ({kitchenItems.length})
            </Button>
            {selected.length > 0 && (
              <>
                <Button variant="secondary" size="sm" onClick={saveSelectedToInventory}>
                  <Save size={14} /> Save to Inventory
                </Button>
                <Button variant="ghost" size="sm" onClick={clearAll}>
                  <Trash2 size={14} /> Clear
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Custom Ingredient With Quantity */}
        <form onSubmit={handleAddCustom} className="grid gap-2 sm:grid-cols-[1fr_90px_95px_auto]">
          <input
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Add custom ingredient (Aloo, Anda, Bhindi, Maggi, Dal, Fish)..."
            className="min-w-0 rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm focus:border-forest-500 focus:outline-none dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100"
          />
          <input
            type="number"
            min="0.01"
            step="any"
            value={customQty}
            onChange={(e) => setCustomQty(e.target.value)}
            placeholder="Qty"
            aria-label="Quantity"
            className="rounded-xl border border-cream-300 bg-cream-50 px-3 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100"
          />
          <select
            value={customUnit}
            onChange={(e) => setCustomUnit(e.target.value)}
            aria-label="Unit"
            className="rounded-xl border border-cream-300 bg-cream-50 px-2.5 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100"
          >
            {UNITS.map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>
          <Button type="submit">
            <Plus size={16} /> Add
          </Button>
        </form>

        {/* Selected Basket With Editable Quantities */}
        {selected.length > 0 && (
          <div className="rounded-2xl bg-forest-50 p-3.5 space-y-2.5 dark:bg-forest-900/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-forest-700 dark:text-saffron-400">
                Selected Ingredients ({selected.length})
              </span>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveIngredientSelection(presetLabel, selected);
                  setPresetLabel('');
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  value={presetLabel}
                  onChange={(e) => setPresetLabel(e.target.value)}
                  placeholder="Save basket name..."
                  className="w-36 rounded-lg border border-cream-300 bg-white px-2.5 py-1 text-[11px] dark:border-forest-700 dark:bg-forest-950"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-forest-700 px-2.5 py-1 text-[11px] font-semibold text-cream-50 hover:bg-forest-600"
                >
                  <Bookmark size={11} /> Save
                </button>
              </form>
            </div>
            <div className="flex flex-wrap gap-2">
              {selected.map((entry) => (
                <div
                  key={entry.name}
                  className="inline-flex items-center gap-1.5 rounded-full bg-forest-700 pl-3 pr-2 py-1 text-xs font-semibold text-cream-50"
                >
                  <span>{entry.name}</span>
                  <input
                    type="text"
                    value={entry.quantity || ''}
                    onChange={(e) => updateSelectedQty(entry.name, e.target.value)}
                    aria-label={`${entry.name} quantity`}
                    className="w-10 rounded bg-white/15 px-1 py-0.5 text-center text-[10px] text-white focus:bg-white focus:text-forest-950 focus:outline-none"
                  />
                  <span className="text-[10px] opacity-80">{entry.unit || 'pcs'}</span>
                  <button
                    onClick={() => toggleItem(entry.name)}
                    aria-label={`Remove ${entry.name}`}
                    className="rounded-full p-0.5 hover:bg-white/20"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Saved Presets & Recent Ingredient Searches */}
        {(savedIngredientSelections.length > 0 || recentIngredientSearches.length > 0) && (
          <div className="flex flex-wrap gap-2 text-xs">
            {savedIngredientSelections.slice(0, 4).map((preset) => (
              <span
                key={preset.id}
                className="inline-flex items-center gap-1 rounded-full border border-saffron-400/60 bg-amber-50 px-2.5 py-1 font-semibold text-amber-950 dark:bg-amber-950/30 dark:text-amber-200"
              >
                <button
                  onClick={() => setSelected(preset.items)}
                  className="inline-flex items-center gap-1 hover:underline"
                >
                  <Bookmark size={11} /> {preset.label} ({preset.items.length})
                </button>
                <button
                  onClick={() => deleteIngredientSelection(preset.id)}
                  aria-label="Delete saved basket"
                  className="opacity-60 hover:opacity-100"
                >
                  <X size={11} />
                </button>
              </span>
            ))}
            {recentIngredientSearches.slice(0, 3).map((arr, idx) => (
              <button
                key={idx}
                onClick={() =>
                  setSelected(arr.map((name) => ({ name, quantity: '1', unit: 'pcs', category: 'Other' })))
                }
                className="inline-flex items-center gap-1 rounded-full bg-cream-200 px-2.5 py-1 font-medium text-forest-800 hover:bg-cream-300 dark:bg-forest-800 dark:text-cream-100"
              >
                <History size={11} /> {arr.slice(0, 3).join(', ')}{arr.length > 3 ? ` +${arr.length - 3}` : ''}
              </button>
            ))}
          </div>
        )}

        {/* My Kitchen Quick Picks */}
        {kitchenItems.length > 0 && (
          <div>
            <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-forest-600 dark:text-forest-300">
              From My Kitchen Inventory
            </div>
            <div className="flex flex-wrap gap-1.5">
              {kitchenItems.map((it) => {
                const active = isSelected(it.name);
                return (
                  <button
                    key={it.id}
                    onClick={() => toggleItem(it.name, it.category, String(it.quantity), it.unit)}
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

        {/* Search + 11 Category Tabs */}
        <div className="space-y-3 border-t border-cream-200 pt-4 dark:border-forest-800">
          <div className="relative">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-forest-500/70" />
            <input
              type="search"
              value={ingSearch}
              onChange={(e) => setIngSearch(e.target.value)}
              placeholder="Search ingredients (supports Aloo, Pyaz, Anda, Palak, Dal, Machli...)"
              className="w-full rounded-xl border border-cream-300 bg-white py-2 pl-9 pr-4 text-sm dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100"
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap">
            {INGREDIENT_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setCategoryFilter(cat.id)}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                  categoryFilter === cat.id
                    ? 'bg-forest-700 text-cream-50'
                    : 'bg-cream-200 text-forest-800 hover:bg-cream-300 dark:bg-forest-800 dark:text-cream-100'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {filteredCatalog.map((item) => {
              const active = isSelected(item.name);
              return (
                <button
                  key={item.name}
                  onClick={() => toggleItem(item.name, item.category)}
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? 'border-forest-700 bg-forest-700 text-cream-50'
                      : 'border-cream-200 bg-cream-50 text-forest-800 hover:border-forest-400 dark:border-forest-800 dark:bg-forest-950 dark:text-cream-200'
                  }`}
                >
                  {active ? '✓ ' : '+ '}
                  {item.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Smart AI Recommendation Filters */}
        <div className="grid gap-2.5 border-t border-cream-200 pt-4 sm:grid-cols-2 lg:grid-cols-5 dark:border-forest-800">
          <select
            value={dietFilter}
            onChange={(e) => setDietFilter(e.target.value as typeof dietFilter)}
            aria-label="Food preference"
            className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs font-semibold dark:border-forest-700 dark:bg-forest-900"
          >
            <option value="All">All Diets</option>
            <option value="Vegetarian">Vegetarian</option>
            <option value="Non-Vegetarian">Non-Vegetarian</option>
            <option value="Vegan">Vegan</option>
          </select>
          <select
            value={cuisineFilter}
            onChange={(e) => setCuisineFilter(e.target.value)}
            aria-label="Cuisine"
            className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs font-semibold dark:border-forest-700 dark:bg-forest-900"
          >
            {availableCuisines.map((c) => (
              <option key={c} value={c}>{c === 'All' ? 'All Cuisines' : c}</option>
            ))}
          </select>
          <select
            value={mealFilter}
            onChange={(e) => setMealFilter(e.target.value)}
            aria-label="Meal type"
            className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs font-semibold dark:border-forest-700 dark:bg-forest-900"
          >
            <option value="All">All Meals</option>
            <option value="Breakfast">Breakfast</option>
            <option value="Lunch">Lunch</option>
            <option value="Dinner">Dinner</option>
            <option value="Snack">Snack</option>
          </select>
          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            aria-label="Difficulty"
            className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs font-semibold dark:border-forest-700 dark:bg-forest-900"
          >
            <option value="All">Any Difficulty</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
          <select
            value={maxTimeMin}
            onChange={(e) => setMaxTimeMin(Number(e.target.value))}
            aria-label="Max cooking time"
            className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs font-semibold dark:border-forest-700 dark:bg-forest-900"
          >
            <option value={120}>Any Cooking Time</option>
            <option value={20}>Under 20 min</option>
            <option value={30}>Under 30 min</option>
            <option value={45}>Under 45 min</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <Video size={14} className="text-rose-600" />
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
            {preferences.allergies.length > 0 && (
              <label className="inline-flex items-center gap-1.5 font-medium">
                <input
                  type="checkbox"
                  checked={avoidAllergies}
                  onChange={(e) => setAvoidAllergies(e.target.checked)}
                />
                Avoid my allergies ({preferences.allergies.join(', ')})
              </label>
            )}
          </div>

          <Button
            variant="saffron"
            size="lg"
            disabled={searching || selected.length === 0}
            onClick={() => handleFindRecipesAndVideos()}
            className="w-full sm:w-auto shadow-elevated font-bold tracking-wide"
          >
            {searching ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
            FIND RECIPES &amp; COOKING VIDEOS
          </Button>
        </div>
      </section>

      <div id="ingredient-results-anchor" />

      {!selected.length ? (
        <EmptyState
          icon={<UtensilsCrossed size={24} />}
          title="Pick ingredients to begin"
          subtitle="Select at least 1 ingredient above to see matching recipes, missing items, and cooking videos."
        />
      ) : (
        <div className="space-y-7">
          {/* Matched Recipes Ranked by Availability */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-forest-950 dark:text-cream-50">
                Matched Recipes ({matchedResults.length})
              </h2>
              <Badge tone="green">Ranked by Essential Ingredient Match</Badge>
            </div>
            {matchedResults.length === 0 ? (
              <div className="kitchen-card p-5 text-sm text-forest-700/80 dark:text-cream-200/75">
                No curated recipes matched these exact filters yet — check the everyday combo ideas &amp; real video search below, or loosen a filter.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {matchedResults.map(({ recipe, matchedIngs, missingIngs, essentialCount, ratio, canMakeNow }) => {
                  const pct = Math.round(ratio * 100);
                  return (
                    <article key={recipe.id} className="kitchen-card overflow-hidden flex flex-col">
                      <div className="flex gap-3 p-4 pb-3">
                        <button
                          onClick={() => navigate('recipe-detail', { recipeId: recipe.id })}
                          className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl"
                        >
                          <img src={recipe.imageUrl} alt={recipe.title} className="h-full w-full object-cover" />
                        </button>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold">
                              <DietDot diet={recipe.dietType} /> {recipe.cuisine}
                            </span>
                            <Badge tone={canMakeNow ? 'green' : missingIngs.length <= 2 ? 'amber' : 'slate'}>
                              {pct}% Match
                            </Badge>
                          </div>
                          <button
                            onClick={() => navigate('recipe-detail', { recipeId: recipe.id })}
                            className="block text-left font-display text-base font-bold text-forest-950 hover:text-forest-700 dark:text-cream-50"
                          >
                            {recipe.title}
                          </button>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-forest-600/80 dark:text-forest-300">
                            <span><Clock size={11} className="inline mr-0.5" />Prep {recipe.prepTimeMin}m · Cook {recipe.cookTimeMin}m</span>
                            <span>{recipe.difficulty}</span>
                          </div>
                          {/* Match progress bar */}
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-cream-200 dark:bg-forest-800">
                            <div
                              className={`h-full rounded-full ${canMakeNow ? 'bg-emerald-600' : pct >= 50 ? 'bg-amber-500' : 'bg-forest-500'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="px-4 pb-3 space-y-2 text-xs">
                        {!canMakeNow ? (
                          <div className="flex items-start gap-1.5 rounded-xl bg-amber-50 px-2.5 py-1.5 text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                            <AlertCircle size={13} className="mt-0.5 shrink-0" />
                            <span>
                              <strong>Missing {missingIngs.length} essential:</strong>{' '}
                              {missingIngs.slice(0, 5).map((m) => m.name).join(', ')}
                              {missingIngs.length > 5 ? ` +${missingIngs.length - 5} more` : ''}
                            </span>
                          </div>
                        ) : (
                          <div className="rounded-xl bg-emerald-50 px-2.5 py-1.5 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200 font-semibold">
                            ✓ All {essentialCount} essential ingredients selected!
                          </div>
                        )}
                        <div className="text-emerald-700 dark:text-emerald-300">
                          <strong>Have ({matchedIngs.length}/{essentialCount}):</strong>{' '}
                          {matchedIngs.map((m) => m.name).join(', ')}
                        </div>
                        {recipe.substitutions.length > 0 && missingIngs.length > 0 && (
                          <div className="text-[11px] text-forest-600/90 dark:text-forest-300">
                            <strong>Substitute idea:</strong> {recipe.substitutions[0].original} → {recipe.substitutions[0].substitute}
                          </div>
                        )}
                        {recipe.steps[0] && (
                          <p className="line-clamp-2 text-[11px] text-forest-700/80 dark:text-cream-200/70">
                            <strong>Step 1:</strong> {recipe.steps[0].instruction}
                          </p>
                        )}
                      </div>

                      <div className="mt-auto flex flex-wrap gap-2 border-t border-cream-200/80 bg-cream-50/70 p-3 dark:border-forest-800 dark:bg-forest-950/40">
                        <Button size="sm" onClick={() => navigate('cooking', { recipeId: recipe.id })}>
                          <ChefHat size={13} /> Cook
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => openVideoSearch(recipe.title)}
                        >
                          <Video size={13} /> Cooking Videos
                        </Button>
                        {missingIngs.length > 0 && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => addMissingIngredientsToList(recipe)}
                          >
                            <ShoppingCart size={13} /> Add Missing
                          </Button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Everyday Indian & Assamese Dish Combos */}
          {matchingCombos.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-lg font-bold text-forest-950 dark:text-cream-50">
                Everyday Home Dishes From Your Selection ({matchingCombos.length})
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {matchingCombos.map((idea) => (
                  <div key={idea.title} className="kitchen-card flex flex-col justify-between p-4 space-y-2.5">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-forest-600 dark:text-saffron-400">
                        <span>{idea.cuisine}</span>
                        <span>~{idea.timeMin} min</span>
                      </div>
                      <h3 className="mt-1 font-display text-sm font-bold text-forest-950 dark:text-cream-50">
                        {idea.title}
                      </h3>
                      <p className="text-xs text-forest-700/80 dark:text-cream-200/75">{idea.subtitle}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => openVideoSearch(idea.title)}
                    >
                      <Play size={12} /> Find Cooking Videos
                    </Button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Optional Gemini AI Extra Dish Ideas */}
          {aiDishIdeas.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-forest-700 dark:text-saffron-400" />
                <h2 className="font-display text-lg font-bold text-forest-950 dark:text-cream-50">
                  Smart AI Dish Suggestions ({aiDishIdeas.length})
                </h2>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {aiDishIdeas.map((idea) => (
                  <div key={idea.title} className="kitchen-card p-3.5 space-y-2 flex flex-col justify-between">
                    <div>
                      <div className="text-[10px] font-bold uppercase text-forest-600 dark:text-saffron-400">
                        {idea.cuisine} · ~{idea.timeMin}m
                      </div>
                      <h3 className="text-sm font-bold">{idea.title}</h3>
                      <p className="text-[11px] text-forest-700/80 dark:text-cream-200/75">{idea.subtitle}</p>
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => openVideoSearch(idea.title)}>
                      <Video size={12} /> Videos
                    </Button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Cooking Video Results & Whole-Internet Search Hub */}
          <section className="kitchen-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-forest-950 dark:text-cream-50 flex items-center gap-2">
                  <Globe size={18} className="text-rose-600" /> Cooking Videos for Your Ingredients
                </h2>
                <p className="text-xs text-forest-600/80 dark:text-forest-300">
                  Query: <strong>{activeVideoQuery || combinedQuery}</strong> ({videoLang === 'hi' ? 'Hindi' : videoLang === 'as' ? 'Assamese' : 'English'})
                </p>
              </div>
              <Button size="sm" variant="secondary" onClick={() => openVideoSearch(activeVideoQuery || combinedQuery)}>
                Open Full Video Finder
              </Button>
            </div>

            {searching && (
              <div className="flex items-center gap-2 text-sm text-forest-700 dark:text-cream-200">
                <Loader2 size={16} className="animate-spin" /> Fetching live cooking videos...
              </div>
            )}

            {videos.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {videos.map((v) => (
                  <button
                    key={`${v.source}-${v.id}`}
                    onClick={() => openVideoDetail(v)}
                    className="overflow-hidden rounded-2xl border border-cream-200 bg-white text-left transition hover:shadow-elevated dark:border-forest-800 dark:bg-forest-950"
                  >
                    <div className="relative aspect-video bg-forest-950">
                      {v.thumbnailUrl && (
                        <img src={v.thumbnailUrl} alt={v.title} className="h-full w-full object-cover" />
                      )}
                      <span className="absolute inset-0 flex items-center justify-center bg-black/20">
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-600 text-white">
                          <Play size={16} fill="currentColor" className="ml-0.5" />
                        </span>
                      </span>
                      {v.duration && (
                        <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          {v.duration}
                        </span>
                      )}
                    </div>
                    <div className="p-3">
                      <div className="line-clamp-2 text-xs font-bold">{v.title}</div>
                      <div className="mt-0.5 text-[11px] text-forest-600/80 dark:text-forest-300 truncate">{v.channel}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {videoMessage && videos.length === 0 && (
              <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                {videoMessage}
              </p>
            )}

            {!hasPersonalYoutubeKey() && !hasAnalyzed && videos.length === 0 && (
              <p className="text-xs text-forest-600/85 dark:text-forest-300">
                Tap <strong>FIND RECIPES &amp; COOKING VIDEOS</strong> above to run full analysis, or open live platform searches right now:
              </p>
            )}

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              {[
                { label: 'YouTube', href: hubLinks.youtube, cls: 'bg-rose-600 hover:bg-rose-700 text-white' },
                { label: 'YT Shorts', href: hubLinks.shorts, cls: 'bg-red-700 hover:bg-red-800 text-white' },
                { label: 'Google Videos', href: hubLinks.googleVideos, cls: 'bg-sky-700 hover:bg-sky-800 text-white' },
                { label: 'Instagram Reels', href: hubLinks.instagram, cls: 'bg-fuchsia-700 hover:bg-fuchsia-800 text-white' },
                { label: 'Facebook Videos', href: hubLinks.facebook, cls: 'bg-indigo-700 hover:bg-indigo-800 text-white' },
              ].map((p) => (
                <a
                  key={p.label}
                  href={p.href}
                  target="_blank"
                  rel="noreferrer"
                  className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${p.cls}`}
                >
                  <span>{p.label}</span>
                  <ExternalLink size={13} />
                </a>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
