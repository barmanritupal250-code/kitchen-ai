import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Button } from '../ui/Shared';
import { KitchenLogo } from '../ui/Logo';
import type { Language, UserPreferences } from '../../types';
import { LANGUAGE_LABELS } from '../../i18n/translations';

const ALLERGY_OPTIONS = ['Dairy', 'Peanuts', 'Tree Nuts', 'Gluten', 'Soy', 'Fish', 'Shellfish', 'Eggs', 'Sesame'];
const CUISINE_OPTIONS = ['Indian', 'Assamese', 'South Indian', 'Italian', 'Mediterranean', 'Japanese', 'Chinese', 'Mexican'];

export function OnboardingView({ onComplete }: { onComplete: () => void }) {
  const { user, updateProfile, preferences, updatePreferences, setLanguage } = useApp();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(user?.fullName || '');

  const finish = () => {
    if (name.trim()) updateProfile({ fullName: name.trim(), onboardingCompleted: true });
    else updateProfile({ onboardingCompleted: true });
    onComplete();
  };

  const toggleAllergy = (a: string) => {
    const next = preferences.allergies.includes(a)
      ? preferences.allergies.filter((x) => x !== a)
      : [...preferences.allergies, a];
    updatePreferences({ allergies: next });
  };

  const toggleCuisine = (c: string) => {
    const next = preferences.favoriteCuisines.includes(c)
      ? preferences.favoriteCuisines.filter((x) => x !== c)
      : [...preferences.favoriteCuisines, c];
    updatePreferences({ favoriteCuisines: next });
  };

  return (
    <div className="min-h-screen bg-cream-100 dark:bg-forest-950 flex flex-col items-center justify-center p-5">
      <div className="w-full max-w-xl">
        <div className="mb-6 flex items-center justify-between">
          <KitchenLogo size={36} showText />
          <button
            onClick={finish}
            className="text-xs font-semibold text-forest-600 hover:underline dark:text-forest-300"
          >
            Skip for now
          </button>
        </div>

        {/* Progress dots */}
        <div className="mb-6 flex gap-2">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                i <= step ? 'bg-forest-700 dark:bg-saffron-400' : 'bg-cream-300 dark:bg-forest-800'
              }`}
            />
          ))}
        </div>

        <div className="kitchen-card p-6 sm:p-8 space-y-6 animate-fade-in">
          {step === 0 && (
            <>
              <div>
                <h2 className="font-display text-2xl font-bold text-forest-950 dark:text-cream-50">
                  Personalize your kitchen
                </h2>
                <p className="mt-1 text-sm text-forest-700/75 dark:text-cream-200/70">
                  Optional — you can change these preferences anytime in Settings.
                </p>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-forest-600 dark:text-forest-300">
                  Your Name
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="How should we greet you?"
                  className="w-full rounded-xl border border-cream-300 bg-cream-50 px-4 py-3 text-sm focus:border-forest-500 focus:outline-none dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-forest-600 dark:text-forest-300">
                  Preferred Language
                </label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(['en', 'hi', 'as'] as Language[]).map((lang) => (
                    <button
                      key={lang}
                      onClick={() => setLanguage(lang)}
                      className={`rounded-xl border px-3 py-3 text-sm font-semibold transition ${
                        preferences.preferredLanguage === lang
                          ? 'border-forest-700 bg-forest-700 text-cream-50'
                          : 'border-cream-300 bg-white text-forest-800 hover:bg-cream-50 dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100'
                      }`}
                    >
                      {LANGUAGE_LABELS[lang]}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div>
                <h2 className="font-display text-2xl font-bold text-forest-950 dark:text-cream-50">
                  Diet & Allergies
                </h2>
                <p className="mt-1 text-sm text-forest-700/75 dark:text-cream-200/70">
                  Helps tailor recipe recommendations and meal plans.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'any', label: 'No Restriction' },
                    { id: 'vegetarian', label: 'Vegetarian' },
                    { id: 'non-vegetarian', label: 'Non-Vegetarian' },
                    { id: 'vegan', label: 'Vegan' },
                  ] as Array<{ id: UserPreferences['dietPreference']; label: string }>
                ).map((d) => (
                  <button
                    key={d.id}
                    onClick={() => updatePreferences({ dietPreference: d.id })}
                    className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                      preferences.dietPreference === d.id
                        ? 'border-forest-700 bg-forest-700 text-cream-50'
                        : 'border-cream-300 bg-white text-forest-800 dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-forest-600 dark:text-forest-300">
                  Allergies to flag
                </label>
                <div className="flex flex-wrap gap-2">
                  {ALLERGY_OPTIONS.map((a) => {
                    const active = preferences.allergies.includes(a);
                    return (
                      <button
                        key={a}
                        onClick={() => toggleAllergy(a)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'bg-rose-600 text-white'
                            : 'bg-cream-200 text-forest-800 hover:bg-cream-300 dark:bg-forest-800 dark:text-cream-100'
                        }`}
                      >
                        {a}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div>
                <h2 className="font-display text-2xl font-bold text-forest-950 dark:text-cream-50">
                  Cooking Style & Cuisines
                </h2>
                <p className="mt-1 text-sm text-forest-700/75 dark:text-cream-200/70">
                  Select your favorite flavors and typical household size.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(['beginner', 'intermediate', 'advanced', 'professional'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => updatePreferences({ cookingExperience: lvl })}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-semibold capitalize ${
                      preferences.cookingExperience === lvl
                        ? 'border-forest-700 bg-forest-700 text-cream-50'
                        : 'border-cream-300 bg-white text-forest-800 dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-forest-600 dark:text-forest-300">
                  Favorite Cuisines
                </label>
                <div className="flex flex-wrap gap-2">
                  {CUISINE_OPTIONS.map((c) => {
                    const active = preferences.favoriteCuisines.includes(c);
                    return (
                      <button
                        key={c}
                        onClick={() => toggleCuisine(c)}
                        className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'bg-forest-700 text-cream-50'
                            : 'bg-cream-200 text-forest-800 dark:bg-forest-800 dark:text-cream-100'
                        }`}
                      >
                        {active && <Check size={12} />} {c}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-cream-100 px-4 py-3 dark:bg-forest-900">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <Users size={16} className="text-forest-600" /> Household Size
                </span>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => updatePreferences({ householdSize: Math.max(1, preferences.householdSize - 1) })}
                    className="h-8 w-8 rounded-lg bg-white font-bold shadow-sm dark:bg-forest-800"
                  >
                    −
                  </button>
                  <span className="w-6 text-center text-sm font-bold">{preferences.householdSize}</span>
                  <button
                    onClick={() => updatePreferences({ householdSize: Math.min(16, preferences.householdSize + 1) })}
                    className="h-8 w-8 rounded-lg bg-white font-bold shadow-sm dark:bg-forest-800"
                  >
                    +
                  </button>
                </div>
              </div>
            </>
          )}

          <div className="flex items-center justify-between pt-2">
            {step > 0 ? (
              <Button variant="ghost" onClick={() => setStep((s) => s - 1)}>
                <ArrowLeft size={16} /> Back
              </Button>
            ) : (
              <span />
            )}
            {step < 2 ? (
              <Button onClick={() => setStep((s) => s + 1)}>
                Continue <ArrowRight size={16} />
              </Button>
            ) : (
              <Button onClick={finish}>
                Launch Kitchen AI <Check size={16} />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
