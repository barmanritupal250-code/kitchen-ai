import React, { useState } from 'react';
import { CalendarDays, Plus, ShoppingCart, Sparkles, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DAYS_OF_WEEK } from '../../data/initialState';
import { Button, Modal } from '../ui/Shared';

const SLOTS: Array<'Breakfast' | 'Lunch' | 'Dinner'> = ['Breakfast', 'Lunch', 'Dinner'];

export function MealPlannerView() {
  const {
    mealPlan,
    recipes,
    upsertMealPlan,
    removeMealPlan,
    autoFillMealPlan,
    addMissingIngredientsToList,
    navigate,
    notify,
    preferences,
  } = useApp();

  const [activeCell, setActiveCell] = useState<{ day: string; slot: 'Breakfast' | 'Lunch' | 'Dinner' } | null>(null);
  const [selectedRecipeId, setSelectedRecipeId] = useState(recipes[0]?.id || '');
  const [customTitle, setCustomTitle] = useState('');
  const [servings, setServings] = useState(preferences.householdSize || 2);

  const openEditor = (day: string, slot: 'Breakfast' | 'Lunch' | 'Dinner') => {
    const existing = mealPlan.find((m) => m.day === day && m.slot === slot);
    setSelectedRecipeId(existing?.recipeId || recipes[0]?.id || '');
    setCustomTitle(existing?.customTitle || '');
    setServings(existing?.servings || preferences.householdSize || 2);
    setActiveCell({ day, slot });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCell) return;
    upsertMealPlan({
      day: activeCell.day,
      slot: activeCell.slot,
      recipeId: customTitle.trim() ? undefined : selectedRecipeId,
      customTitle: customTitle.trim() || undefined,
      servings,
    });
    setActiveCell(null);
  };

  const exportAllMissing = () => {
    let added = 0;
    const seen = new Set<string>();
    mealPlan.forEach((entry) => {
      if (!entry.recipeId || seen.has(entry.recipeId)) return;
      seen.add(entry.recipeId);
      const r = recipes.find((x) => x.id === entry.recipeId);
      if (r) added += addMissingIngredientsToList(r, entry.servings / Math.max(1, r.servings));
    });
    if (!added) notify('All planned recipe ingredients are already covered!', 'info');
    else navigate('shopping');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-forest-950 dark:text-cream-50 sm:text-3xl flex items-center gap-2">
            <CalendarDays size={24} className="text-forest-600 dark:text-saffron-400" /> Weekly Meal Planner
          </h1>
          <p className="mt-1 text-sm text-forest-700/75 dark:text-cream-200/70">
            Organize Breakfast, Lunch, and Dinner for the whole week and sync groceries in one tap.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={autoFillMealPlan}>
            <Sparkles size={15} /> Smart Fill Week
          </Button>
          <Button onClick={exportAllMissing}>
            <ShoppingCart size={15} /> Sync Missing to List
          </Button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="space-y-4">
        {DAYS_OF_WEEK.map((day) => (
          <div key={day} className="kitchen-card p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-forest-900 dark:text-cream-50">
                {day}
              </h2>
              <span className="text-xs text-forest-600/75 dark:text-forest-300">
                {mealPlan.filter((m) => m.day === day).length} / 3 planned
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {SLOTS.map((slot) => {
                const entry = mealPlan.find((m) => m.day === day && m.slot === slot);
                const recipe = entry?.recipeId ? recipes.find((r) => r.id === entry.recipeId) : null;
                return (
                  <div
                    key={slot}
                    className={`rounded-xl border p-3 transition ${
                      entry
                        ? 'border-forest-200 bg-forest-50/60 dark:border-forest-800 dark:bg-forest-900/60'
                        : 'border-dashed border-cream-300 bg-cream-50/60 dark:border-forest-800 dark:bg-forest-950/30'
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-forest-600 dark:text-saffron-400">
                        {slot}
                      </span>
                      {entry && (
                        <button
                          onClick={() => removeMealPlan(entry.id)}
                          className="text-rose-500 hover:text-rose-700"
                          aria-label="Remove meal"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                    {entry ? (
                      <div className="flex items-center gap-2.5">
                        {recipe && (
                          <img
                            src={recipe.imageUrl}
                            alt={recipe.title}
                            onClick={() => navigate('recipe-detail', { recipeId: recipe.id })}
                            className="h-12 w-12 shrink-0 cursor-pointer rounded-lg object-cover"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <button
                            onClick={() =>
                              recipe ? navigate('recipe-detail', { recipeId: recipe.id }) : openEditor(day, slot)
                            }
                            className="block truncate text-left text-xs font-bold hover:underline"
                          >
                            {recipe?.title || entry.customTitle}
                          </button>
                          <button
                            onClick={() => openEditor(day, slot)}
                            className="text-[11px] text-forest-600/80 hover:underline dark:text-forest-300"
                          >
                            {entry.servings} servings · Edit
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => openEditor(day, slot)}
                        className="flex w-full items-center justify-center gap-1 py-2 text-xs font-semibold text-forest-600 hover:text-forest-900 dark:text-forest-300"
                      >
                        <Plus size={14} /> Add {slot}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Add/Edit Modal */}
      <Modal
        open={Boolean(activeCell)}
        onClose={() => setActiveCell(null)}
        title={activeCell ? `${activeCell.day} — ${activeCell.slot}` : 'Plan Meal'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="text-xs font-semibold">Choose a Recipe</label>
            <select
              value={selectedRecipeId}
              onChange={(e) => {
                setSelectedRecipeId(e.target.value);
                setCustomTitle('');
              }}
              className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-900"
            >
              {recipes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} ({r.mealType} · {r.prepTimeMin + r.cookTimeMin}m)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold">Or Custom Meal Note (optional)</label>
            <input
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="e.g. Leftovers or Family Dinner Out"
              className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-900"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Servings: {servings}</label>
            <input
              type="number"
              min={1}
              max={20}
              value={servings}
              onChange={(e) => setServings(Number(e.target.value))}
              className="mt-1 w-28 rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm dark:border-forest-700 dark:bg-forest-900"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setActiveCell(null)}>Cancel</Button>
            <Button type="submit">Save Meal</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
