import { useMemo, useState } from 'react';
import { Activity, AlertTriangle, Flame, Info, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DAYS_OF_WEEK } from '../../data/initialState';
import { Badge } from '../ui/Shared';

export function NutritionView() {
  const { recipes, mealPlan, navigate } = useApp();
  const [search, setSearch] = useState('');

  const weeklySummary = useMemo(() => {
    const perDay = DAYS_OF_WEEK.map((day) => {
      const meals = mealPlan.filter((m) => m.day === day);
      let calories = 0;
      let protein = 0;
      let carbs = 0;
      let fat = 0;
      let fiber = 0;
      meals.forEach((m) => {
        const r = recipes.find((x) => x.id === m.recipeId);
        if (r) {
          calories += r.nutritionEstimate.calories;
          protein += r.nutritionEstimate.protein;
          carbs += r.nutritionEstimate.carbs;
          fat += r.nutritionEstimate.fat;
          fiber += r.nutritionEstimate.fiber;
        }
      });
      return { day, calories, protein, carbs, fat, fiber, count: meals.length };
    });
    const activeDays = perDay.filter((d) => d.count > 0);
    const avgCalories = activeDays.length
      ? Math.round(activeDays.reduce((s, d) => s + d.calories, 0) / activeDays.length)
      : 0;
    const avgProtein = activeDays.length
      ? Math.round(activeDays.reduce((s, d) => s + d.protein, 0) / activeDays.length)
      : 0;
    const avgCarbs = activeDays.length
      ? Math.round(activeDays.reduce((s, d) => s + d.carbs, 0) / activeDays.length)
      : 0;
    const avgFat = activeDays.length
      ? Math.round(activeDays.reduce((s, d) => s + d.fat, 0) / activeDays.length)
      : 0;
    const maxCal = Math.max(1200, ...perDay.map((d) => d.calories));
    return { perDay, avgCalories, avgProtein, avgCarbs, avgFat, maxCal };
  }, [mealPlan, recipes]);

  const filteredRecipes = useMemo(
    () =>
      recipes.filter(
        (r) =>
          r.title.toLowerCase().includes(search.toLowerCase()) ||
          r.cuisine.toLowerCase().includes(search.toLowerCase()),
      ),
    [recipes, search],
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-display text-2xl font-bold text-forest-950 dark:text-cream-50 sm:text-3xl flex items-center gap-2">
          <Activity size={24} className="text-forest-600 dark:text-saffron-400" /> Nutrition Center
        </h1>
        <p className="mt-1 text-sm text-forest-700/75 dark:text-cream-200/70">
          Estimated macros, fiber, and calorie breakdown for your weekly plan and recipe library.
        </p>
      </div>

      {/* Honest Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300/80 bg-amber-50 p-4 text-xs text-amber-950 dark:border-amber-700/50 dark:bg-amber-950/40 dark:text-amber-200">
        <Info size={16} className="mt-0.5 shrink-0 text-amber-600" />
        <div>
          <strong>Estimation Notice & Data Source:</strong> All values below are general estimates per serving
          derived from standard reference ingredient databases (e.g. USDA/IFCT typical averages). Actual nutrition
          varies by brand, oil quantity, and portion size. This information is not medical advice, diagnosis, or
          personalized clinical diet treatment.
        </div>
      </div>

      {/* Weekly Average Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Avg Planned Calories', val: `~${weeklySummary.avgCalories}`, unit: 'kcal / active day' },
          { label: 'Avg Protein', val: `~${weeklySummary.avgProtein}g`, unit: 'per active day' },
          { label: 'Avg Carbohydrates', val: `~${weeklySummary.avgCarbs}g`, unit: 'per active day' },
          { label: 'Avg Fat', val: `~${weeklySummary.avgFat}g`, unit: 'per active day' },
        ].map((card) => (
          <div key={card.label} className="kitchen-card p-4">
            <div className="text-xs font-medium text-forest-600 dark:text-forest-300">{card.label}</div>
            <div className="mt-1 font-display text-2xl font-bold text-forest-950 dark:text-cream-50">{card.val}</div>
            <div className="text-[11px] text-forest-600/70 dark:text-forest-300/70">{card.unit}</div>
          </div>
        ))}
      </div>

      {/* Weekly Calorie Bar Chart */}
      <div className="kitchen-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold flex items-center gap-2">
            <Flame size={18} className="text-saffron-600 dark:text-saffron-400" /> Weekly Planned Calories (Estimated)
          </h2>
          <Badge tone="cream">1 serving per meal</Badge>
        </div>
        <div className="grid grid-cols-7 gap-2 items-end h-44 pt-4">
          {weeklySummary.perDay.map((d) => {
            const pct = Math.max(4, Math.round((d.calories / weeklySummary.maxCal) * 100));
            return (
              <div key={d.day} className="flex flex-col items-center gap-1.5 h-full justify-end">
                <span className="text-[10px] font-semibold text-forest-700 dark:text-cream-200">
                  {d.calories > 0 ? d.calories : '—'}
                </span>
                <div
                  className="w-full max-w-[44px] rounded-t-xl bg-gradient-to-t from-forest-700 to-forest-400 transition-all duration-500 dark:from-forest-600 dark:to-saffron-400"
                  style={{ height: `${d.calories > 0 ? pct : 6}%`, opacity: d.calories > 0 ? 1 : 0.25 }}
                />
                <span className="text-[11px] font-bold text-forest-800 dark:text-cream-100">{d.day}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Searchable Recipe Nutrition Table */}
      <div className="kitchen-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-200 p-4 dark:border-forest-800">
          <h2 className="font-display text-lg font-bold">Recipe Nutrition Reference</h2>
          <div className="relative w-full max-w-xs">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-forest-500/70" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter recipes..."
              className="w-full rounded-xl border border-cream-300 bg-cream-50 py-1.5 pl-9 pr-3 text-xs dark:border-forest-700 dark:bg-forest-900"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-cream-50 text-[11px] uppercase tracking-wider text-forest-600 dark:bg-forest-900/60 dark:text-forest-300">
              <tr>
                <th className="p-3">Recipe</th>
                <th className="p-3">Calories</th>
                <th className="p-3">Protein</th>
                <th className="p-3">Carbs</th>
                <th className="p-3">Fat</th>
                <th className="p-3">Fiber</th>
                <th className="p-3">Allergens</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200 dark:divide-forest-800">
              {filteredRecipes.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => navigate('recipe-detail', { recipeId: r.id })}
                  className="cursor-pointer hover:bg-cream-50/80 dark:hover:bg-forest-900/40"
                >
                  <td className="p-3 font-semibold">{r.title}</td>
                  <td className="p-3">~{r.nutritionEstimate.calories} kcal</td>
                  <td className="p-3">{r.nutritionEstimate.protein}g</td>
                  <td className="p-3">{r.nutritionEstimate.carbs}g</td>
                  <td className="p-3">{r.nutritionEstimate.fat}g</td>
                  <td className="p-3">{r.nutritionEstimate.fiber}g</td>
                  <td className="p-3">
                    {r.allergens.length > 0 ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-amber-800 dark:text-amber-300">
                        <AlertTriangle size={12} /> {r.allergens.join(', ')}
                      </span>
                    ) : (
                      <span className="text-[11px] opacity-60">None listed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
