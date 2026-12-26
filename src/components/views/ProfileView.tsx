import { useState } from 'react';
import { Award, Check, Edit3, Mail, Settings } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Badge, Button } from '../ui/Shared';
import { LANGUAGE_LABELS } from '../../i18n/translations';
import type { Language, UserPreferences } from '../../types';

const ALLERGIES = ['Dairy', 'Peanuts', 'Tree Nuts', 'Gluten', 'Soy', 'Fish', 'Eggs', 'Sesame'];

export function ProfileView() {
  const {
    user,
    updateProfile,
    preferences,
    updatePreferences,
    setLanguage,
    favoriteIds,
    kitchenItems,
    cookingHistory,
    navigate,
    notify,
  } = useApp();

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.fullName || '');

  const saveProfile = () => {
    updateProfile({ fullName: name.trim() || 'Home Chef' });
    setEditing(false);
    notify('Profile updated!', 'success');
  };

  const toggleAllergy = (a: string) => {
    const next = preferences.allergies.includes(a)
      ? preferences.allergies.filter((x) => x !== a)
      : [...preferences.allergies, a];
    updatePreferences({ allergies: next });
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      {/* Header Card */}
      <div className="kitchen-card p-6 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-forest-600 to-forest-800 font-display text-3xl font-bold text-cream-50 shadow-soft">
            {(user?.fullName || 'C').charAt(0).toUpperCase()}
          </div>
          <div>
            {editing ? (
              <div className="flex gap-2">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="rounded-xl border border-cream-300 bg-cream-50 px-3 py-1.5 text-sm dark:border-forest-700 dark:bg-forest-900"
                />
                <Button size="sm" onClick={saveProfile}><Check size={14} /> Save</Button>
              </div>
            ) : (
              <h1 className="font-display text-2xl font-bold text-forest-950 dark:text-cream-50">
                {user?.fullName || 'Home Chef'}
              </h1>
            )}
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-forest-600/80 dark:text-forest-300">
              <Mail size={13} /> {user?.email || 'local@device.offline'}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge tone="green">
                <Award size={11} /> {preferences.cookingExperience}
              </Badge>
              <Badge tone={user?.isLocalSession ? 'amber' : 'cream'}>
                {user?.isLocalSession ? 'Local Device Mode' : 'Cloud Account'}
              </Badge>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => setEditing((v) => !v)}>
            <Edit3 size={14} /> Edit Profile
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate('settings')}>
            <Settings size={14} /> Settings
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="kitchen-card p-4 text-center">
          <div className="font-display text-2xl font-bold">{favoriteIds.length}</div>
          <div className="text-xs text-forest-600 dark:text-forest-300">Saved Recipes</div>
        </div>
        <div className="kitchen-card p-4 text-center">
          <div className="font-display text-2xl font-bold">{kitchenItems.length}</div>
          <div className="text-xs text-forest-600 dark:text-forest-300">Pantry Items</div>
        </div>
        <div className="kitchen-card p-4 text-center">
          <div className="font-display text-2xl font-bold">{cookingHistory.length}</div>
          <div className="text-xs text-forest-600 dark:text-forest-300">Meals Cooked</div>
        </div>
      </div>

      {/* Preferences Editor */}
      <div className="kitchen-card p-6 space-y-5">
        <h2 className="font-display text-xl font-bold">Food & Language Preferences</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold">Language</label>
            <select
              value={preferences.preferredLanguage}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-900"
            >
              {(['en', 'hi', 'as'] as Language[]).map((l) => (
                <option key={l} value={l}>{LANGUAGE_LABELS[l]}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold">Dietary Preference</label>
            <select
              value={preferences.dietPreference}
              onChange={(e) => updatePreferences({ dietPreference: e.target.value as UserPreferences['dietPreference'] })}
              className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-900"
            >
              <option value="any">No Restriction</option>
              <option value="vegetarian">Vegetarian</option>
              <option value="non-vegetarian">Non-Vegetarian</option>
              <option value="vegan">Vegan</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold">Cooking Experience</label>
            <select
              value={preferences.cookingExperience}
              onChange={(e) => updatePreferences({ cookingExperience: e.target.value as UserPreferences['cookingExperience'] })}
              className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-900"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
              <option value="professional">Professional</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold">Household Size</label>
            <input
              type="number"
              min={1}
              max={20}
              value={preferences.householdSize}
              onChange={(e) => updatePreferences({ householdSize: Math.max(1, Number(e.target.value)) })}
              className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-900"
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs font-semibold">Allergies</label>
          <div className="flex flex-wrap gap-2">
            {ALLERGIES.map((a) => {
              const active = preferences.allergies.includes(a);
              return (
                <button
                  key={a}
                  onClick={() => toggleAllergy(a)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-rose-600 text-white'
                      : 'bg-cream-200 text-forest-800 dark:bg-forest-800 dark:text-cream-100'
                  }`}
                >
                  {a}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
