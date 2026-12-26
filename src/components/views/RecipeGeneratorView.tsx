import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  ChefHat,
  Clock,
  Loader2,
  Plus,
  RefreshCw,
  Share2,
  ShoppingCart,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { generateRecipeApi } from '../../lib/api';
import type { Recipe } from '../../types';
import { Badge, Button, RecipeCard } from '../ui/Shared';

const CUISINES = ['Indian', 'Assamese', 'South Indian', 'Italian', 'Mediterranean', 'Japanese', 'Any'];
const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Dessert'];
const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

export function RecipeGeneratorView() {
  const {
    t,
    kitchenItems,
    pendingScanIngredients,
    setPendingScanIngredients,
    preferences,
    language,
    recipes,
    addCustomRecipe,
    addMissingIngredientsToList,
    navigate,
    notify,
  } = useApp();

  const [selectedIngredients, setSelectedIngredients] = useState<string[]>(() =>
    pendingScanIngredients.length ? pendingScanIngredients : kitchenItems.slice(0, 4).map((i) => i.name),
  );
  const [customInput, setCustomInput] = useState('');
  const [cuisine, setCuisine] = useState('Indian');
  const [mealType, setMealType] = useState('Dinner');
  const [maxMinutes, setMaxMinutes] = useState(40);
  const [difficulty, setDifficulty] = useState('Easy');
  const [diet, setDiet] = useState<string>(
    preferences.dietPreference === 'any' ? 'Any' : preferences.dietPreference,
  );
  const [servings, setServings] = useState(preferences.householdSize || 2);

  const [loading, setLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [generated, setGenerated] = useState<Recipe | null>(null);
  const [displayServings, setDisplayServings] = useState(servings);

  useEffect(() => {
    if (pendingScanIngredients.length) {
      setSelectedIngredients(pendingScanIngredients);
      setPendingScanIngredients([]);
    }
  }, [pendingScanIngredients, setPendingScanIngredients]);

  const toggleIngredient = (name: string) => {
    setSelectedIngredients((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name],
    );
  };

  const addCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const v = customInput.trim();
    if (!v) return;
    if (!selectedIngredients.includes(v)) setSelectedIngredients((prev) => [...prev, v]);
    setCustomInput('');
  };

  const handleGenerate = async () => {
    setLoading(true);
    setAiError(null);
    const { recipe, provider, error } = await generateRecipeApi({
      ingredients: selectedIngredients,
      cuisine,
      mealType,
      maxMinutes,
      difficulty,
      diet,
      allergies: preferences.allergies,
      servings,
      language,
    });
    setLoading(false);
    if (error || !recipe) {
      if (error?.code === 'OFFLINE_MODE') {
        const picked = new Set(selectedIngredients.map((i) => i.toLowerCase()));
        const best = [...recipes]
          .filter((r) => {
            if (diet.toLowerCase() === 'vegetarian' && r.dietType === 'Non-Vegetarian') return false;
            if (diet.toLowerCase() === 'vegan' && r.dietType !== 'Vegan') return false;
            return true;
          })
          .map((r) => ({
            recipe: r,
            score: r.ingredients.filter((ing) => picked.has(ing.name.toLowerCase())).length,
          }))
          .sort((a, b) => b.score - a.score)[0]?.recipe;
        if (best) {
          setGenerated({ ...best, isAiGenerated: false });
          setDisplayServings(servings);
          notify(`Matched "${best.title}" from Curated Library (connect Gemini key for custom AI recipes).`, 'info');
        }
        setAiError(error.message);
        return;
      }
      setAiError(error?.message || 'AI Recipe Generator returned an error.');
      return;
    }
    setGenerated(recipe);
    setDisplayServings(recipe.servings);
    notify(`Generated "${recipe.title}" via ${provider?.toUpperCase() || 'AI'}!`, 'success');
  };

  // Transparent offline curated library matching
  const curatedMatches = useMemo(() => {
    const picked = new Set(selectedIngredients.map((i) => i.toLowerCase()));
    return recipes
      .map((r) => ({
        recipe: r,
        score: r.ingredients.filter((ing) => picked.has(ing.name.toLowerCase())).length,
      }))
      .filter((x) => {
        if (diet.toLowerCase() === 'vegetarian' && x.recipe.dietType === 'Non-Vegetarian') return false;
        if (diet.toLowerCase() === 'vegan' && x.recipe.dietType !== 'Vegan') return false;
        return x.score > 0;
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
  }, [recipes, selectedIngredients, diet]);

  const scale = generated ? displayServings / Math.max(1, generated.servings) : 1;

  const handleShare = async () => {
    if (!generated) return;
    const text = `${generated.title}\n${generated.description}\nIngredients:\n${generated.ingredients
      .map((i) => `- ${Math.round(i.quantity * scale * 10) / 10} ${i.unit} ${i.name}`)
      .join('\n')}`;
    if (navigator.share) {
      await navigator.share({ title: generated.title, text }).catch(() => {});
    } else {
      await navigator.clipboard?.writeText(text);
      notify('Recipe copied to clipboard!', 'success');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-display text-2xl font-bold text-forest-950 dark:text-cream-50 sm:text-3xl">
          {t.generator.title}
        </h1>
        <p className="mt-1 text-sm text-forest-700/75 dark:text-cream-200/70">
          {t.generator.subtitle}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Controls */}
        <div className="kitchen-card p-5 space-y-5 lg:col-span-2">
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-forest-600 dark:text-saffron-400">
              {t.generator.fromMyKitchen}
            </label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {kitchenItems.map((it) => {
                const active = selectedIngredients.includes(it.name);
                return (
                  <button
                    key={it.id}
                    onClick={() => toggleIngredient(it.name)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      active
                        ? 'bg-forest-700 text-cream-50'
                        : 'bg-cream-100 text-forest-800 hover:bg-cream-200 dark:bg-forest-900 dark:text-cream-100'
                    }`}
                  >
                    {it.name}
                  </button>
                );
              })}
            </div>
            <form onSubmit={addCustom} className="mt-3 flex gap-2">
              <input
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder="Add another ingredient..."
                className="min-w-0 flex-1 rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100"
              />
              <Button type="submit" size="sm">
                <Plus size={16} />
              </Button>
            </form>
            {selectedIngredients.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {selectedIngredients.map((name) => (
                  <span
                    key={name}
                    className="inline-flex items-center gap-1 rounded-full bg-saffron-400/25 px-2.5 py-0.5 text-xs font-semibold text-forest-900 dark:text-saffron-300"
                  >
                    {name}
                    <button onClick={() => toggleIngredient(name)}><X size={12} /></button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold">Cuisine</label>
              <select value={cuisine} onChange={(e) => setCuisine(e.target.value)} className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm dark:border-forest-700 dark:bg-forest-900">
                {CUISINES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold">Meal Type</label>
              <select value={mealType} onChange={(e) => setMealType(e.target.value)} className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm dark:border-forest-700 dark:bg-forest-900">
                {MEAL_TYPES.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold">Difficulty</label>
              <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm dark:border-forest-700 dark:bg-forest-900">
                {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold">Dietary Preference</label>
              <select value={diet} onChange={(e) => setDiet(e.target.value)} className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm dark:border-forest-700 dark:bg-forest-900">
                <option value="Any">Any</option>
                <option value="Vegetarian">Vegetarian</option>
                <option value="Non-Vegetarian">Non-Vegetarian</option>
                <option value="Vegan">Vegan</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 items-center">
            <div>
              <label className="text-xs font-semibold">Max Time: {maxMinutes} min</label>
              <input
                type="range"
                min={10}
                max={120}
                step={5}
                value={maxMinutes}
                onChange={(e) => setMaxMinutes(Number(e.target.value))}
                className="mt-2 w-full accent-forest-700"
              />
            </div>
            <div>
              <label className="text-xs font-semibold">Servings: {servings}</label>
              <div className="mt-1 flex items-center gap-2">
                <button type="button" onClick={() => setServings((s) => Math.max(1, s - 1))} className="h-8 w-8 rounded-lg bg-cream-200 font-bold dark:bg-forest-800">−</button>
                <span className="w-6 text-center text-sm font-bold">{servings}</span>
                <button type="button" onClick={() => setServings((s) => Math.min(12, s + 1))} className="h-8 w-8 rounded-lg bg-cream-200 font-bold dark:bg-forest-800">+</button>
              </div>
            </div>
          </div>

          <Button className="w-full" size="lg" onClick={handleGenerate} disabled={loading}>
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
            {generated ? t.generator.regenerateBtn : t.generator.generateBtn}
          </Button>
        </div>

        {/* Output */}
        <div className="lg:col-span-3 space-y-5">
          {aiError && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 dark:border-amber-700/50 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-600" />
              <div>
                <div className="font-bold">Live AI Generation Not Connected</div>
                <p className="mt-0.5 leading-relaxed">{aiError}</p>
                <p className="mt-1 font-medium">
                  Showing real ingredient-matched recipes from the curated Kitchen AI library below instead.
                </p>
              </div>
            </div>
          )}

          {generated && (
            <div className="kitchen-card overflow-hidden p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Badge tone="amber"><Sparkles size={11} /> AI Generated</Badge>
                  <h2 className="mt-2 font-display text-2xl font-bold">{generated.title}</h2>
                  <p className="mt-1 text-sm text-forest-700/80 dark:text-cream-200/75">{generated.description}</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => addCustomRecipe(generated)}>
                    <Bookmark size={14} /> Save
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleShare}>
                    <Share2 size={14} /> Share
                  </Button>
                  <Button variant="ghost" size="sm" onClick={handleGenerate}>
                    <RefreshCw size={14} />
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Badge tone="green"><Clock size={11} /> {generated.prepTimeMin}m prep · {generated.cookTimeMin}m cook</Badge>
                <Badge tone="cream">{generated.difficulty}</Badge>
                <Badge tone="slate">~{generated.nutritionEstimate.calories} kcal / serving</Badge>
                <div className="ml-auto flex items-center gap-2">
                  <span className="font-semibold">Servings:</span>
                  <button onClick={() => setDisplayServings((s) => Math.max(1, s - 1))} className="h-6 w-6 rounded bg-cream-200 dark:bg-forest-800">−</button>
                  <span className="font-bold">{displayServings}</span>
                  <button onClick={() => setDisplayServings((s) => Math.min(20, s + 1))} className="h-6 w-6 rounded bg-cream-200 dark:bg-forest-800">+</button>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="font-display text-base font-bold">Ingredients</h3>
                  <Button size="sm" variant="secondary" onClick={() => addMissingIngredientsToList(generated, scale)}>
                    <ShoppingCart size={13} /> {t.generator.addMissing}
                  </Button>
                </div>
                <ul className="grid gap-1.5 sm:grid-cols-2 text-sm">
                  {generated.ingredients.map((ing, i) => (
                    <li key={i} className="flex justify-between rounded-lg bg-cream-100 px-3 py-1.5 dark:bg-forest-900">
                      <span>{ing.name}</span>
                      <span className="font-semibold text-forest-700 dark:text-saffron-400">
                        {Math.round(ing.quantity * scale * 10) / 10} {ing.unit}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="mb-2 font-display text-base font-bold">Steps</h3>
                <ol className="space-y-2.5 text-sm">
                  {generated.steps.map((s) => (
                    <li key={s.stepNumber} className="flex gap-3 rounded-xl bg-cream-50 p-3 dark:bg-forest-900/50">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest-700 text-xs font-bold text-cream-50">
                        {s.stepNumber}
                      </span>
                      <div>
                        <p>{s.instruction}</p>
                        {s.tip && <p className="mt-1 text-xs text-forest-600 dark:text-saffron-400">Tip: {s.tip}</p>}
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="flex items-center justify-between border-t border-cream-200 pt-3 text-[11px] text-forest-600/80 dark:border-forest-800 dark:text-forest-300">
                <span>{generated.nutritionEstimate.source}</span>
                <Button size="sm" onClick={() => { addCustomRecipe(generated); navigate('cooking', { recipeId: generated.id }); }}>
                  <ChefHat size={14} /> Cook Now
                </Button>
              </div>
            </div>
          )}

          {/* Curated Ingredient Match Section */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-forest-950 dark:text-cream-50">
                Best Matches from Curated Library
              </h2>
              <Badge tone="green">{curatedMatches.length} matched</Badge>
            </div>
            {curatedMatches.length === 0 ? (
              <div className="kitchen-card p-6 text-center text-sm text-forest-700/75 dark:text-cream-200/70">
                Select more ingredients or relax dietary filters to see library matches.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {curatedMatches.map((m) => (
                  <RecipeCard key={m.recipe.id} recipe={m.recipe} matchCount={m.score} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
