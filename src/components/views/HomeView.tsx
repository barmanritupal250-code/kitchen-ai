import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Camera,
  ChevronRight,
  Clock,
  Flame,
  Heart,
  MessageSquareText,
  Package,
  Search,
  ShoppingCart,
  Sparkles,
  Wallet,
  Zap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { RecipeCard, Button, Badge, DietDot } from '../ui/Shared';
import { daysUntil } from '../../lib/storage';
import { DAYS_OF_WEEK } from '../../data/initialState';

export function HomeView() {
  const {
    t,
    user,
    navigate,
    recipes,
    favoriteIds,
    recentlyViewedIds,
    expiringItems,
    kitchenItems,
    shoppingItems,
    mealPlan,
    globalSearch,
    setGlobalSearch,
    setPendingScanIngredients,
    openVideoSearch,
  } = useApp();

  const [mealFilter, setMealFilter] = useState<'All' | 'Breakfast' | 'Lunch' | 'Dinner'>('All');
  const [dishQuery, setDishQuery] = useState('');

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return t.greeting.morning;
    if (h < 17) return t.greeting.afternoon;
    return t.greeting.evening;
  }, [t]);

  const pantryNames = useMemo(
    () => new Set(kitchenItems.map((i) => i.name.toLowerCase())),
    [kitchenItems],
  );

  const countMatches = (recipeId: string) => {
    const r = recipes.find((x) => x.id === recipeId);
    if (!r) return 0;
    return r.ingredients.filter((i) => pantryNames.has(i.name.toLowerCase())).length;
  };

  const featuredRecipe = recipes[0];
  const unpurchasedCount = shoppingItems.filter((s) => !s.isPurchased).length;

  const recommended = useMemo(() => {
    const base = mealFilter === 'All' ? recipes : recipes.filter((r) => r.mealType === mealFilter);
    return [...base].sort((a, b) => countMatches(b.id) - countMatches(a.id) || b.popularity - a.popularity);
  }, [recipes, mealFilter, pantryNames]);

  const popularIndian = useMemo(
    () => recipes.filter((r) => r.cuisine.includes('Indian')).sort((a, b) => b.popularity - a.popularity),
    [recipes],
  );
  const assameseSpecials = useMemo(
    () => recipes.filter((r) => r.cuisine === 'Assamese' || r.tags.includes('assamese')),
    [recipes],
  );
  const quickMeals = useMemo(
    () => recipes.filter((r) => r.prepTimeMin + r.cookTimeMin <= 30),
    [recipes],
  );
  const recentRecipes = useMemo(
    () => recentlyViewedIds.map((id) => recipes.find((r) => r.id === id)).filter(Boolean) as typeof recipes,
    [recentlyViewedIds, recipes],
  );
  const favoriteRecipes = useMemo(
    () => favoriteIds.map((id) => recipes.find((r) => r.id === id)).filter(Boolean) as typeof recipes,
    [favoriteIds, recipes],
  );

  const moods = [
    { label: 'Hungry Now', tag: 'quick', icon: <Zap size={18} />, cls: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300' },
    { label: 'Comfort Food', tag: 'comfort', icon: <Heart size={18} />, cls: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300' },
    { label: 'Healthy Today', tag: 'healthy', icon: <Sparkles size={18} />, cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300' },
    { label: 'Impress Guests', tag: 'impress-guests', icon: <Flame size={18} />, cls: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300' },
    { label: 'Budget Friendly', tag: 'budget', icon: <Wallet size={18} />, cls: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300' },
  ];

  return (
    <div className="space-y-7 animate-fade-in">
      {/* Greeting & Mobile Search */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-forest-600 dark:text-forest-300">
              {greeting}, <span className="font-semibold text-forest-900 dark:text-cream-50">{user?.fullName || 'Chef'}</span>
            </p>
            <h1 className="mt-0.5 font-display text-2xl font-bold tracking-tight text-forest-950 dark:text-cream-50 sm:text-3xl">
              {t.greeting.question}
            </h1>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs text-forest-700/75 dark:text-forest-300">
            <Badge tone="green">{kitchenItems.length} pantry items</Badge>
            <Badge tone="amber">{unpurchasedCount} to buy</Badge>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate('recipes');
          }}
          className="relative sm:hidden"
        >
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-forest-500/70" />
          <input
            type="search"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder={t.home.searchPlaceholder}
            className="w-full rounded-xl border border-cream-300 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-forest-500 focus:outline-none dark:border-forest-800 dark:bg-forest-900/70 dark:text-cream-100"
          />
        </form>
      </div>

      {/* TWO PREMIUM FEATURE CARDS: A. What Do You Want To Cook?  |  B. What Ingredients Do You Have? */}
      <section className="grid gap-4 md:grid-cols-2">
        {/* Card A: What Do You Want To Cook? */}
        <div className="group relative overflow-hidden rounded-3xl bg-forest-950 text-cream-50 shadow-elevated ring-1 ring-forest-700/60">
          <img
            src="/images/biryani.jpg"
            alt="What do you want to cook"
            className="absolute inset-0 h-full w-full object-cover opacity-35 transition duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-forest-950 via-forest-950/80 to-forest-900/50" />
          <div className="relative flex h-full flex-col justify-between p-5 sm:p-6 space-y-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                <Search size={11} /> AI Cooking Video Finder
              </div>
              <h2 className="font-display text-xl font-bold leading-snug sm:text-2xl">
                What Do You Want To Cook?
              </h2>
              <p className="text-xs leading-relaxed text-cream-100/90">
                Search any dish like Biryani, Momos, Chicken Curry, Paneer Masala, Chowmein, or Cake — find real cooking videos in Hindi, English &amp; Assamese.
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {['Biryani', 'Momos', 'Paneer Masala', 'Chicken Curry', 'Chowmein', 'Cake'].map((dish) => (
                  <button
                    key={dish}
                    onClick={() => openVideoSearch(dish)}
                    className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-cream-50 backdrop-blur-sm transition hover:bg-rose-500"
                  >
                    {dish}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (dishQuery.trim()) openVideoSearch(dishQuery.trim());
                  else navigate('video-finder');
                }}
                className="flex flex-col gap-2 sm:flex-row"
              >
                <div className="relative flex-1">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-forest-600" />
                  <input
                    type="search"
                    value={dishQuery}
                    onChange={(e) => setDishQuery(e.target.value)}
                    placeholder="Search Biryani, Momos, Paneer..."
                    aria-label="Search dish for cooking videos"
                    className="w-full rounded-xl border-0 bg-white py-2.5 pl-9 pr-3 text-xs font-medium text-forest-950 placeholder:text-forest-500/70 focus:outline-none focus:ring-2 focus:ring-saffron-400"
                  />
                </div>
                <Button type="submit" variant="saffron" className="shrink-0 shadow-soft">
                  Search Videos <ArrowRight size={15} />
                </Button>
              </form>
            </div>
          </div>
        </div>

        {/* Card B: What Ingredients Do You Have? */}
        <div className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-forest-800 via-forest-700 to-forest-950 text-cream-50 shadow-elevated ring-1 ring-saffron-400/40">
          <img
            src="/images/hero-ingredients.jpg"
            alt="What ingredients do you have"
            className="absolute inset-0 h-full w-full object-cover opacity-30 transition duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-forest-950 via-forest-900/80 to-forest-800/55" />
          <div className="relative flex h-full flex-col justify-between p-5 sm:p-6 space-y-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-saffron-400 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-forest-950">
                <Package size={11} /> What&apos;s In My Kitchen?
              </div>
              <h2 className="font-display text-xl font-bold leading-snug sm:text-2xl">
                What Ingredients Do You Have?
              </h2>
              <p className="text-xs leading-relaxed text-cream-100/90">
                Pick ingredients from home across 11 categories — Kitchen AI ranks matching recipes, shows missing items &amp; finds real cooking videos.
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {['Potato', 'Onion', 'Tomato', 'Egg', 'Paneer', 'Chicken Breast', 'Rohu Fish', 'Basmati Rice'].map((chip) => (
                  <button
                    key={chip}
                    onClick={() => {
                      setPendingScanIngredients([chip]);
                      navigate('cook-with-ingredients');
                    }}
                    className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-cream-50 backdrop-blur-sm transition hover:bg-saffron-400 hover:text-forest-950"
                  >
                    + {chip}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Button
                className="w-full sm:w-auto bg-white text-forest-900 hover:bg-cream-100 shadow-soft"
                onClick={() => navigate('cook-with-ingredients')}
              >
                Select Ingredients &amp; Cook <ArrowRight size={16} />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Alert Banners (Expiry & Shopping) */}
      <div className="grid gap-3 sm:grid-cols-2">
        <button
          onClick={() => navigate('kitchen')}
          className="flex items-center justify-between rounded-2xl border border-amber-200/80 bg-amber-50/90 px-4 py-3 text-left transition hover:bg-amber-100/80 dark:border-amber-800/40 dark:bg-amber-950/30"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300">
              <AlertTriangle size={18} />
            </div>
            <div>
              <div className="text-sm font-semibold text-amber-950 dark:text-amber-100">
                {expiringItems.length > 0
                  ? `${expiringItems.length} item${expiringItems.length > 1 ? 's' : ''} expiring soon`
                  : 'All pantry items fresh'}
              </div>
              <div className="text-xs text-amber-800/80 dark:text-amber-200/70">
                {expiringItems.length > 0
                  ? expiringItems
                      .slice(0, 2)
                      .map((i) => `${i.name} (${Math.max(0, daysUntil(i.expiryDate))}d)`)
                      .join(' · ')
                  : 'Tap to manage your kitchen inventory'}
              </div>
            </div>
          </div>
          <ChevronRight size={18} className="text-amber-700 dark:text-amber-300 shrink-0" />
        </button>

        <button
          onClick={() => navigate('shopping')}
          className="flex items-center justify-between rounded-2xl border border-forest-200/80 bg-forest-50/90 px-4 py-3 text-left transition hover:bg-forest-100/80 dark:border-forest-800 dark:bg-forest-900/40"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-100 text-forest-700 dark:bg-forest-800 dark:text-forest-200">
              <ShoppingCart size={18} />
            </div>
            <div>
              <div className="text-sm font-semibold text-forest-950 dark:text-cream-50">
                {t.home.restockPantry}
              </div>
              <div className="text-xs text-forest-700/80 dark:text-forest-200/75">
                {unpurchasedCount} item{unpurchasedCount !== 1 ? 's' : ''} remaining on your active list
              </div>
            </div>
          </div>
          <ChevronRight size={18} className="text-forest-700 dark:text-forest-200 shrink-0" />
        </button>
      </div>

      {/* Hero Featured Dish + Quick AI Actions */}
      <div className="grid gap-4 lg:grid-cols-3">
        {featuredRecipe && (
          <div className="kitchen-card overflow-hidden lg:col-span-2 grid sm:grid-cols-5">
            <div className="relative h-52 sm:h-auto sm:col-span-2 overflow-hidden">
              <img
                src={featuredRecipe.imageUrl}
                alt={featuredRecipe.title}
                className="h-full w-full object-cover"
              />
              <div className="absolute left-3 top-3 flex items-center gap-1.5">
                <DietDot diet={featuredRecipe.dietType} />
                <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-forest-900">
                  <Clock size={11} className="mr-1 inline" />
                  {featuredRecipe.prepTimeMin + featuredRecipe.cookTimeMin}m
                </span>
              </div>
            </div>
            <div className="flex flex-col justify-between p-5 sm:col-span-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-forest-600 dark:text-saffron-400">
                  <Sparkles size={13} /> {t.home.todaysDish}
                </div>
                <h2 className="mt-1.5 font-display text-2xl font-bold text-forest-950 dark:text-cream-50">
                  {featuredRecipe.title}
                </h2>
                <p className="mt-2 line-clamp-2 text-sm text-forest-700/80 dark:text-cream-200/75">
                  {featuredRecipe.description}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-forest-700 dark:text-forest-200">
                  <Badge tone="cream">~{featuredRecipe.nutritionEstimate.calories} kcal</Badge>
                  <Badge tone="green">{countMatches(featuredRecipe.id)} / {featuredRecipe.ingredients.length} in kitchen</Badge>
                  <Badge tone="slate">{featuredRecipe.difficulty}</Badge>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <Button onClick={() => navigate('cooking', { recipeId: featuredRecipe.id })}>
                  {t.home.startCooking} <ArrowRight size={15} />
                </Button>
                <Button variant="secondary" onClick={() => navigate('recipe-detail', { recipeId: featuredRecipe.id })}>
                  View Recipe
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Stacked AI Quick Actions */}
        <div className="grid grid-cols-1 gap-3">
          <button
            onClick={() => navigate('cook-with-ingredients')}
            className="group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-forest-700 via-forest-800 to-forest-950 p-4 text-left text-cream-50 shadow-soft ring-1 ring-saffron-400/40 transition hover:-translate-y-0.5 hover:shadow-elevated"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-saffron-400/20 text-saffron-400">
                <Sparkles size={20} />
              </div>
              <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                + Videos
              </span>
            </div>
            <div className="mt-3">
              <div className="font-display text-base font-bold">What’s at Home? Find Dishes</div>
              <div className="text-xs text-forest-200">Select items → see dishes & cooking videos</div>
            </div>
          </button>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => navigate('scanner')}
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-white p-3.5 text-left text-forest-950 shadow-soft border border-cream-200 transition hover:-translate-y-0.5 dark:bg-[#10261C] dark:border-forest-800 dark:text-cream-50"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-100 text-forest-700 dark:bg-forest-800 dark:text-saffron-400">
                <Camera size={18} />
              </div>
              <div className="mt-2.5">
                <div className="font-display text-sm font-bold">{t.home.scanIngredients}</div>
                <div className="text-[11px] text-forest-600/75 dark:text-forest-300">Camera AI</div>
              </div>
            </button>

            <button
              onClick={() => navigate('generator')}
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-saffron-400/40 bg-gradient-to-br from-cream-50 to-amber-50 p-3.5 text-left text-forest-950 shadow-soft transition hover:-translate-y-0.5 dark:from-[#163426] dark:to-[#10261C] dark:text-cream-50"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-saffron-400/25 text-saffron-600 dark:text-saffron-400">
                <Sparkles size={18} />
              </div>
              <div className="mt-2.5">
                <div className="font-display text-sm font-bold">AI Chef</div>
                <div className="text-[11px] text-forest-600/75 dark:text-forest-300">Custom recipes</div>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Assistant CTA Bar */}
      <button
        onClick={() => navigate('assistant')}
        className="flex w-full items-center justify-between rounded-2xl bg-forest-950 px-5 py-4 text-left text-cream-50 shadow-soft transition hover:bg-forest-900 dark:bg-forest-800/80"
      >
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-saffron-400 text-forest-950">
            <MessageSquareText size={20} />
          </div>
          <div>
            <div className="font-display text-base font-semibold">Talk to Kitchen AI Assistant</div>
            <div className="text-xs text-forest-200">
              “What can I make with spinach, paneer, and garlic tonight?”
            </div>
          </div>
        </div>
        <ArrowRight size={18} className="text-saffron-400 shrink-0" />
      </button>

      {/* Mood Quick Filters */}
      <section>
        <h2 className="mb-3 font-display text-xl font-bold text-forest-950 dark:text-cream-50">
          {t.home.moodTitle}
        </h2>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {moods.map((m) => (
            <button
              key={m.tag}
              onClick={() => {
                setGlobalSearch(m.tag === 'impress-guests' ? 'biryani' : m.tag === 'budget' ? 'dal' : m.tag === 'quick' ? 'quick' : m.tag);
                navigate('recipes');
              }}
              className="kitchen-card flex items-center gap-3 p-3.5 text-left transition hover:-translate-y-0.5 hover:shadow-elevated"
            >
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${m.cls}`}>
                {m.icon}
              </div>
              <span className="text-xs font-semibold text-forest-900 dark:text-cream-100">{m.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Weekly Meal Plan Strip */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-forest-950 dark:text-cream-50 flex items-center gap-2">
            <CalendarDays size={18} className="text-forest-600 dark:text-saffron-400" />
            {t.nav.planner}
          </h2>
          <button
            onClick={() => navigate('planner')}
            className="text-xs font-semibold text-forest-600 hover:underline dark:text-saffron-400"
          >
            {t.home.viewAll} →
          </button>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
          {DAYS_OF_WEEK.map((day) => {
            const entries = mealPlan.filter((m) => m.day === day);
            const firstRecipe = entries.length ? recipes.find((r) => r.id === entries[0].recipeId) : null;
            return (
              <button
                key={day}
                onClick={() => navigate('planner')}
                className="kitchen-card min-w-[132px] shrink-0 p-2.5 text-left transition hover:-translate-y-0.5"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-forest-700 dark:text-saffron-400">
                    {day}
                  </span>
                  <span className="text-[10px] text-forest-500">{entries.length} meals</span>
                </div>
                {firstRecipe ? (
                  <>
                    <img
                      src={firstRecipe.imageUrl}
                      alt={firstRecipe.title}
                      className="h-20 w-full rounded-xl object-cover"
                    />
                    <div className="mt-2 truncate text-[11px] font-semibold text-forest-950 dark:text-cream-100">
                      {firstRecipe.title}
                    </div>
                  </>
                ) : (
                  <div className="flex h-20 items-center justify-center rounded-xl border border-dashed border-cream-300 text-[11px] text-forest-500 dark:border-forest-700">
                    + Plan meal
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Today's Recommended Recipes with Meal Filter Tabs */}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-forest-950 dark:text-cream-50">
            {t.home.recommended}
          </h2>
          <div className="flex gap-1.5 rounded-xl bg-white p-1 border border-cream-200 dark:bg-forest-900 dark:border-forest-800">
            {(['All', 'Breakfast', 'Lunch', 'Dinner'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setMealFilter(tab)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  mealFilter === tab
                    ? 'bg-forest-700 text-cream-50'
                    : 'text-forest-700 hover:bg-cream-100 dark:text-cream-200 dark:hover:bg-forest-800'
                }`}
              >
                {tab === 'All' ? t.home.all : tab === 'Breakfast' ? t.home.breakfast : tab === 'Lunch' ? t.home.lunch : t.home.dinner}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {recommended.slice(0, 4).map((r) => (
            <RecipeCard key={r.id} recipe={r} matchCount={countMatches(r.id)} />
          ))}
        </div>
      </section>

      {/* Popular Indian Recipes */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-forest-950 dark:text-cream-50">
            {t.home.popularIndian}
          </h2>
          <button onClick={() => navigate('recipes')} className="text-xs font-semibold text-forest-600 hover:underline dark:text-saffron-400">
            {t.home.viewAll} →
          </button>
        </div>
        <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar">
          {popularIndian.map((r) => (
            <RecipeCard key={r.id} recipe={r} compact matchCount={countMatches(r.id)} />
          ))}
        </div>
      </section>

      {/* Quick Meals & Assamese Spotlight */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-forest-950 dark:text-cream-50">
              {t.home.quickMeals}
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {quickMeals.slice(0, 2).map((r) => (
              <RecipeCard key={r.id} recipe={r} matchCount={countMatches(r.id)} />
            ))}
          </div>
        </div>
        <div>
          <h2 className="mb-3 font-display text-xl font-bold text-forest-950 dark:text-cream-50">
            {t.home.assameseSpecials}
          </h2>
          {assameseSpecials[0] && <RecipeCard recipe={assameseSpecials[0]} matchCount={countMatches(assameseSpecials[0].id)} />}
        </div>
      </div>

      {/* What's in My Kitchen preview */}
      <section className="kitchen-card p-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package size={18} className="text-forest-600 dark:text-saffron-400" />
            <h2 className="font-display text-lg font-bold text-forest-950 dark:text-cream-50">
              {t.home.whatsInKitchen}
            </h2>
          </div>
          <button onClick={() => navigate('kitchen')} className="text-xs font-semibold text-forest-600 hover:underline dark:text-saffron-400">
            Manage pantry →
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {kitchenItems.slice(0, 10).map((it) => {
            const d = daysUntil(it.expiryDate);
            return (
              <button
                key={it.id}
                onClick={() => navigate('kitchen')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border ${
                  d <= 2
                    ? 'border-amber-300 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-700'
                    : 'border-cream-300 bg-cream-50 text-forest-800 dark:bg-forest-900 dark:text-cream-100 dark:border-forest-700'
                }`}
              >
                <span>{it.name}</span>
                <span className="opacity-65">
                  {it.quantity} {it.unit}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recently Viewed & Favorites */}
      {(recentRecipes.length > 0 || favoriteRecipes.length > 0) && (
        <section className="space-y-4">
          {recentRecipes.length > 0 && (
            <div>
              <h2 className="mb-3 font-display text-xl font-bold text-forest-950 dark:text-cream-50">
                {t.home.recentlyViewed}
              </h2>
              <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar">
                {recentRecipes.slice(0, 5).map((r) => (
                  <RecipeCard key={r.id} recipe={r} compact />
                ))}
              </div>
            </div>
          )}
          {favoriteRecipes.length > 0 && (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-forest-950 dark:text-cream-50">
                  {t.home.favorites}
                </h2>
                <button onClick={() => navigate('favorites')} className="text-xs font-semibold text-forest-600 hover:underline dark:text-saffron-400">
                  {t.home.viewAll} →
                </button>
              </div>
              <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar">
                {favoriteRecipes.slice(0, 5).map((r) => (
                  <RecipeCard key={r.id} recipe={r} compact />
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
