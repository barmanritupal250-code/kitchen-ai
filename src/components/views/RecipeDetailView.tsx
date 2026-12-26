import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarPlus,
  Check,
  ChefHat,
  Clock,
  Heart,
  Info,
  Share2,
  ShoppingCart,
  Star,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Badge, Button, DietDot, RatingStars, RecipeCard } from '../ui/Shared';

export function RecipeDetailView() {
  const {
    selectedRecipe,
    recipes,
    navigate,
    favoriteIds,
    toggleFavorite,
    kitchenItems,
    addMissingIngredientsToList,
    reviews,
    addReview,
    upsertMealPlan,
    notify,
  } = useApp();

  const [servings, setServings] = useState(selectedRecipe?.servings || 2);
  const [checkedIngs, setCheckedIngs] = useState<string[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [tab, setTab] = useState<'ingredients' | 'steps'>('ingredients');

  if (!selectedRecipe) return null;

  const isFav = favoriteIds.includes(selectedRecipe.id);
  const scale = servings / Math.max(1, selectedRecipe.servings);
  const pantrySet = useMemo(
    () => new Set(kitchenItems.map((i) => i.name.toLowerCase())),
    [kitchenItems],
  );
  const recipeReviews = reviews.filter((r) => r.recipeId === selectedRecipe.id);
  const related = recipes
    .filter((r) => r.id !== selectedRecipe.id && (r.cuisine === selectedRecipe.cuisine || r.mealType === selectedRecipe.mealType))
    .slice(0, 3);

  const toggleIng = (name: string) =>
    setCheckedIngs((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]));

  const handleShare = async () => {
    const text = `${selectedRecipe.title} — ${selectedRecipe.description}`;
    if (navigator.share) await navigator.share({ title: selectedRecipe.title, text }).catch(() => {});
    else {
      await navigator.clipboard?.writeText(text);
      notify('Recipe link & details copied!', 'success');
    }
  };

  const submitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewText.trim()) return;
    addReview(selectedRecipe.id, reviewRating, reviewText);
    setReviewText('');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Back Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('recipes')}
          className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-semibold text-forest-800 hover:bg-cream-200 dark:text-cream-100 dark:hover:bg-forest-800"
        >
          <ArrowLeft size={16} /> Back to Recipes
        </button>
        <div className="flex gap-2">
          <button
            onClick={() => toggleFavorite(selectedRecipe.id)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-cream-300 bg-white dark:border-forest-700 dark:bg-forest-900"
            aria-label="Favorite"
          >
            <Heart size={16} className={isFav ? 'fill-rose-500 text-rose-500' : ''} />
          </button>
          <button
            onClick={handleShare}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-cream-300 bg-white dark:border-forest-700 dark:bg-forest-900"
            aria-label="Share"
          >
            <Share2 size={16} />
          </button>
        </div>
      </div>

      {/* Hero Split */}
      <div className="kitchen-card overflow-hidden grid lg:grid-cols-2">
        <div className="relative h-64 sm:h-80 lg:h-auto overflow-hidden">
          <img src={selectedRecipe.imageUrl} alt={selectedRecipe.title} className="h-full w-full object-cover" />
          <div className="absolute left-4 top-4 flex items-center gap-2">
            <DietDot diet={selectedRecipe.dietType} />
            <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-forest-900">
              {selectedRecipe.cuisine}
            </span>
          </div>
        </div>
        <div className="p-6 sm:p-8 flex flex-col justify-between space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge tone="green">{selectedRecipe.mealType}</Badge>
              <Badge tone="cream">{selectedRecipe.difficulty}</Badge>
              <span className="inline-flex items-center gap-1 font-semibold">
                <Star size={13} className="fill-saffron-500 text-saffron-500" />
                {selectedRecipe.rating.toFixed(1)} ({selectedRecipe.reviewCount + recipeReviews.length})
              </span>
            </div>
            <h1 className="mt-2 font-display text-3xl font-bold text-forest-950 dark:text-cream-50">
              {selectedRecipe.title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-forest-700/80 dark:text-cream-200/75">
              {selectedRecipe.description}
            </p>

            {/* Quick metrics */}
            <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl bg-cream-100 p-3 dark:bg-forest-900/70">
                <Clock size={16} className="mx-auto text-forest-600 dark:text-saffron-400" />
                <div className="mt-1 text-xs font-bold">{selectedRecipe.prepTimeMin}m prep</div>
              </div>
              <div className="rounded-xl bg-cream-100 p-3 dark:bg-forest-900/70">
                <ChefHat size={16} className="mx-auto text-forest-600 dark:text-saffron-400" />
                <div className="mt-1 text-xs font-bold">{selectedRecipe.cookTimeMin}m cook</div>
              </div>
              <div className="rounded-xl bg-cream-100 p-3 dark:bg-forest-900/70">
                <div className="flex items-center justify-center gap-2">
                  <button onClick={() => setServings((s) => Math.max(1, s - 1))} className="h-5 w-5 rounded bg-white text-xs font-bold dark:bg-forest-800">−</button>
                  <span className="text-xs font-bold">{servings}</span>
                  <button onClick={() => setServings((s) => Math.min(20, s + 1))} className="h-5 w-5 rounded bg-white text-xs font-bold dark:bg-forest-800">+</button>
                </div>
                <div className="mt-1 text-[11px] text-forest-600/80 dark:text-forest-300">Servings</div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Button size="lg" className="flex-1" onClick={() => navigate('cooking', { recipeId: selectedRecipe.id })}>
              <ChefHat size={18} /> Start Smart Cooking
            </Button>
            <a
              href={`https://www.youtube.com/results?search_query=${encodeURIComponent(selectedRecipe.title + ' recipe')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white shadow-soft transition hover:bg-rose-700"
            >
              Watch Video
            </a>
            <Button
              variant="secondary"
              onClick={() =>
                upsertMealPlan({
                  day: 'Sat',
                  slot: selectedRecipe.mealType === 'Breakfast' ? 'Breakfast' : selectedRecipe.mealType === 'Lunch' ? 'Lunch' : 'Dinner',
                  recipeId: selectedRecipe.id,
                  servings,
                })
              }
            >
              <CalendarPlus size={16} /> Plan
            </Button>
          </div>
        </div>
      </div>

      {/* Nutrition Estimate & Allergens */}
      <div className="kitchen-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold">Estimated Nutrition (per serving)</h2>
          <span className="inline-flex items-center gap-1 text-[11px] text-forest-600/80 dark:text-forest-300">
            <Info size={12} /> Estimate only — not medical advice
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {[
            { label: 'Calories', val: `~${selectedRecipe.nutritionEstimate.calories}`, unit: 'kcal' },
            { label: 'Protein', val: `${selectedRecipe.nutritionEstimate.protein}g`, unit: '' },
            { label: 'Carbs', val: `${selectedRecipe.nutritionEstimate.carbs}g`, unit: '' },
            { label: 'Fat', val: `${selectedRecipe.nutritionEstimate.fat}g`, unit: '' },
            { label: 'Fiber', val: `${selectedRecipe.nutritionEstimate.fiber}g`, unit: '' },
          ].map((m) => (
            <div key={m.label} className="rounded-xl bg-cream-100 px-3 py-2.5 text-center dark:bg-forest-900/70">
              <div className="font-display text-lg font-bold text-forest-950 dark:text-cream-50">{m.val}</div>
              <div className="text-[11px] text-forest-600/80 dark:text-forest-300">{m.label} {m.unit}</div>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-forest-600/75 dark:text-forest-300/75">
          Source: {selectedRecipe.nutritionEstimate.source}
        </p>
        {selectedRecipe.allergens.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 dark:text-amber-300">
              <AlertTriangle size={13} /> Contains Allergens:
            </span>
            {selectedRecipe.allergens.map((a) => (
              <Badge key={a} tone="amber">{a}</Badge>
            ))}
          </div>
        )}
      </div>

      {/* Ingredients / Steps Tabs */}
      <div className="kitchen-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1.5 rounded-xl bg-cream-100 p-1 dark:bg-forest-900">
            <button
              onClick={() => setTab('ingredients')}
              className={`rounded-lg px-4 py-2 text-xs font-semibold ${tab === 'ingredients' ? 'bg-forest-700 text-cream-50' : 'text-forest-800 dark:text-cream-100'}`}
            >
              Ingredients ({selectedRecipe.ingredients.length})
            </button>
            <button
              onClick={() => setTab('steps')}
              className={`rounded-lg px-4 py-2 text-xs font-semibold ${tab === 'steps' ? 'bg-forest-700 text-cream-50' : 'text-forest-800 dark:text-cream-100'}`}
            >
              Directions ({selectedRecipe.steps.length})
            </button>
          </div>
          {tab === 'ingredients' && (
            <Button size="sm" variant="secondary" onClick={() => addMissingIngredientsToList(selectedRecipe, scale)}>
              <ShoppingCart size={14} /> Add Missing to Shopping List
            </Button>
          )}
        </div>

        {tab === 'ingredients' ? (
          <div className="space-y-4">
            <ul className="grid gap-2 sm:grid-cols-2">
              {selectedRecipe.ingredients.map((ing) => {
                const inPantry = pantrySet.has(ing.name.toLowerCase());
                const checked = checkedIngs.includes(ing.name);
                return (
                  <li
                    key={ing.name}
                    onClick={() => toggleIng(ing.name)}
                    className={`flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 transition ${
                      checked
                        ? 'border-forest-300 bg-forest-50 line-through opacity-65 dark:bg-forest-900/40'
                        : 'border-cream-200 bg-cream-50/70 hover:bg-cream-100 dark:border-forest-800 dark:bg-forest-900/70'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className={`flex h-5 w-5 items-center justify-center rounded-md border ${checked ? 'border-forest-700 bg-forest-700 text-white' : 'border-forest-300'}`}>
                        {checked && <Check size={12} />}
                      </span>
                      <span className="text-sm font-medium">{ing.name}</span>
                      {inPantry && <Badge tone="green">In Kitchen</Badge>}
                    </div>
                    <span className="text-xs font-bold text-forest-700 dark:text-saffron-400">
                      {Math.round(ing.quantity * scale * 10) / 10} {ing.unit}
                    </span>
                  </li>
                );
              })}
            </ul>

            {selectedRecipe.substitutions.length > 0 && (
              <div className="rounded-xl bg-forest-50/80 p-4 dark:bg-forest-900/50">
                <h3 className="text-xs font-bold uppercase tracking-wider text-forest-700 dark:text-saffron-400 mb-2">
                  Smart Substitutions
                </h3>
                <ul className="space-y-1.5 text-xs text-forest-800 dark:text-cream-100">
                  {selectedRecipe.substitutions.map((sub, i) => (
                    <li key={i}>
                      <strong>{sub.original}</strong> → {sub.substitute}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <ol className="space-y-3">
            {selectedRecipe.steps.map((s) => (
              <li key={s.stepNumber} className="flex gap-3.5 rounded-xl bg-cream-50 p-4 dark:bg-forest-900/60">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-forest-700 text-xs font-bold text-cream-50">
                  {s.stepNumber}
                </span>
                <div className="space-y-1">
                  <p className="text-sm leading-relaxed">{s.instruction}</p>
                  {s.tip && <p className="text-xs text-forest-600 dark:text-saffron-400">Chef tip: {s.tip}</p>}
                  {s.timerSeconds && (
                    <Badge tone="cream"><Clock size={11} /> Timer: {Math.round(s.timerSeconds / 60)} min</Badge>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>

      {/* Reviews */}
      <div className="kitchen-card p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-lg font-bold">Reviews & Notes ({recipeReviews.length})</h2>
        <form onSubmit={submitReview} className="space-y-2.5 rounded-xl bg-cream-100 p-4 dark:bg-forest-900/60">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold">Your Rating:</span>
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" onClick={() => setReviewRating(n)}>
                <Star size={18} className={n <= reviewRating ? 'fill-saffron-500 text-saffron-500' : 'text-cream-400'} />
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="Share a tip or how it turned out..."
              className="flex-1 rounded-xl border border-cream-300 bg-white px-3 py-2 text-sm dark:border-forest-700 dark:bg-forest-950"
            />
            <Button type="submit" size="sm">Post</Button>
          </div>
        </form>
        <div className="space-y-2.5">
          {recipeReviews.map((rv) => (
            <div key={rv.id} className="rounded-xl border border-cream-200 p-3.5 dark:border-forest-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold">{rv.authorName}</span>
                <RatingStars rating={rv.rating} size={12} />
              </div>
              <p className="mt-1 text-sm text-forest-800/85 dark:text-cream-200/80">{rv.comment}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Related */}
      {related.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-xl font-bold">You Might Also Like</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => <RecipeCard key={r.id} recipe={r} />)}
          </div>
        </section>
      )}
    </div>
  );
}
