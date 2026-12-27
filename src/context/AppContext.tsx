import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AppNotification,
  AppRoute,
  ChatMessage,
  CookingHistoryEntry,
  CookingVideo,
  IngredientSelectionPreset,
  KitchenItem,
  Language,
  MealPlanEntry,
  Recipe,
  RecipeReview,
  ScanRecord,
  SelectedIngredientEntry,
  ShoppingList,
  ShoppingListItem,
  SupportTicket,
  ToastMessage,
  UserPreferences,
  UserProfile,
  UserSettings,
  VideoLanguageFilter,
  VideoPreferences,
  VideoSearchHistoryItem,
  VideoSourceFilter,
} from '../types';
import { CURATED_RECIPES } from '../data/recipes';
import {
  DEFAULT_PREFERENCES,
  DEFAULT_SETTINGS,
  INITIAL_KITCHEN_ITEMS,
  INITIAL_MEAL_PLAN,
  INITIAL_NOTIFICATIONS,
  INITIAL_REVIEWS,
  INITIAL_SHOPPING_ITEMS,
  INITIAL_SHOPPING_LISTS,
} from '../data/initialState';
import { clearAllLocal, daysUntil, loadLocal, saveLocal } from '../lib/storage';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { translations, type TranslationStrings } from '../i18n/translations';
import { checkApiHealth, type HealthStatus } from '../lib/api';

interface AppContextValue {
  // Navigation
  route: AppRoute;
  navigate: (route: AppRoute, options?: { recipeId?: string }) => void;
  selectedRecipeId: string | null;
  selectedRecipe: Recipe | null;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;

  // Auth & User
  user: UserProfile | null;
  setUser: (u: UserProfile | null) => void;
  logout: () => Promise<void>;
  deleteLocalAccount: () => Promise<void>;
  enterLocalMode: (name?: string) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  authLoading: boolean;
  apiHealth: HealthStatus | null;
  refreshApiHealth: () => Promise<void>;

  // Preferences & Settings
  preferences: UserPreferences;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  settings: UserSettings;
  updateSettings: (patch: Partial<UserSettings>) => void;
  t: TranslationStrings;
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleTheme: () => void;

  // Recipes & Favorites
  recipes: Recipe[];
  addCustomRecipe: (recipe: Recipe) => void;
  deleteRecipe: (id: string) => void;
  favoriteIds: string[];
  toggleFavorite: (recipeId: string) => void;
  recentlyViewedIds: string[];
  recordRecipeView: (recipeId: string) => void;
  generatedRecipes: Recipe[];
  cookingHistory: CookingHistoryEntry[];
  recordCooked: (recipe: Recipe, servings: number) => void;

  // Reviews
  reviews: RecipeReview[];
  addReview: (recipeId: string, rating: number, comment: string) => void;

  // Kitchen Inventory
  kitchenItems: KitchenItem[];
  addKitchenItem: (item: Omit<KitchenItem, 'id'>) => void;
  updateKitchenItem: (id: string, patch: Partial<KitchenItem>) => void;
  removeKitchenItem: (id: string) => void;
  expiringItems: KitchenItem[];

  // Scanner History
  scanHistory: ScanRecord[];
  addScanRecord: (rec: Omit<ScanRecord, 'id' | 'createdAt'>) => void;
  pendingScanIngredients: string[];
  setPendingScanIngredients: (items: string[]) => void;

  // Meal Planner
  mealPlan: MealPlanEntry[];
  upsertMealPlan: (entry: Omit<MealPlanEntry, 'id'>) => void;
  removeMealPlan: (id: string) => void;
  autoFillMealPlan: () => void;

  // Shopping Lists
  shoppingLists: ShoppingList[];
  shoppingItems: ShoppingListItem[];
  activeListId: string;
  setActiveListId: (id: string) => void;
  createShoppingList: (name: string) => void;
  deleteShoppingList: (id: string) => void;
  addShoppingItem: (item: Omit<ShoppingListItem, 'id'>) => void;
  toggleShoppingItem: (id: string) => void;
  updateShoppingItem: (id: string, patch: Partial<ShoppingListItem>) => void;
  removeShoppingItem: (id: string) => void;
  addMissingIngredientsToList: (recipe: Recipe, servingsScale?: number) => number;
  shoppingHistory: import('../types').ShoppingHistoryEntry[];
  completeShoppingTrip: () => void;

  // Search History
  searchHistory: string[];
  addSearchHistory: (q: string) => void;
  clearSearchHistory: () => void;

  // Cooking Video Finder & History
  selectedVideo: CookingVideo | null;
  pendingVideoQuery: string;
  setPendingVideoQuery: (q: string) => void;
  openVideoSearch: (query: string) => void;
  openVideoDetail: (video: CookingVideo) => void;
  videoSearchHistory: VideoSearchHistoryItem[];
  addVideoSearchHistory: (query: string, language: VideoLanguageFilter, sourceFilter: VideoSourceFilter, resultCount: number) => void;
  clearVideoSearchHistory: () => void;
  savedVideos: CookingVideo[];
  toggleSaveVideo: (video: CookingVideo) => void;
  isVideoSaved: (videoId: string, source?: string) => boolean;
  recentlyWatchedVideos: CookingVideo[];
  clearRecentlyWatchedVideos: () => void;
  videoPreferences: VideoPreferences;
  updateVideoPreferences: (patch: Partial<VideoPreferences>) => void;

  // Ingredient Selections & Recently Searched Ingredients
  recentIngredientSearches: string[][];
  addRecentIngredientSearch: (items: string[]) => void;
  clearRecentIngredientSearches: () => void;
  savedIngredientSelections: IngredientSelectionPreset[];
  saveIngredientSelection: (label: string, items: SelectedIngredientEntry[]) => void;
  deleteIngredientSelection: (id: string) => void;

  // Chat Assistant
  chatMessages: ChatMessage[];
  addChatMessage: (msg: Omit<ChatMessage, 'id' | 'createdAt'>) => void;
  clearChat: () => void;

  // Notifications
  notifications: AppNotification[];
  unreadCount: number;
  markNotificationRead: (id: string) => void;
  deleteNotification: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;

  // Support Tickets (for Settings + Admin)
  supportTickets: SupportTicket[];
  submitSupportTicket: (subject: string, message: string, email?: string) => void;
  updateTicketStatus: (id: string, status: SupportTicket['status']) => void;

  // Toasts & Export
  toasts: ToastMessage[];
  notify: (message: string, type?: ToastMessage['type']) => void;
  exportUserDataJson: () => string;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<AppRoute>('home');
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(CURATED_RECIPES[0].id);
  const [globalSearch, setGlobalSearch] = useState('');

  const [user, setUserState] = useState<UserProfile | null>(() => loadLocal<UserProfile | null>('user', null));
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [apiHealth, setApiHealth] = useState<HealthStatus | null>(null);

  const [preferences, setPreferences] = useState<UserPreferences>(() =>
    loadLocal('preferences', DEFAULT_PREFERENCES),
  );
  const [settings, setSettings] = useState<UserSettings>(() => loadLocal('settings', DEFAULT_SETTINGS));

  const [customRecipes, setCustomRecipes] = useState<Recipe[]>(() => loadLocal('custom_recipes', []));
  const [hiddenRecipeIds, setHiddenRecipeIds] = useState<string[]>(() => loadLocal('hidden_recipes', []));
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    loadLocal('favorites', ['rec-butter-chicken', 'rec-masor-tenga', 'rec-paneer-tikka']),
  );
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() =>
    loadLocal('recent', ['rec-butter-chicken', 'rec-garlic-pasta', 'rec-poha']),
  );
  const [cookingHistory, setCookingHistory] = useState<CookingHistoryEntry[]>(() =>
    loadLocal('cooking_history', []),
  );
  const [reviews, setReviews] = useState<RecipeReview[]>(() => loadLocal('reviews', INITIAL_REVIEWS));
  const [kitchenItems, setKitchenItems] = useState<KitchenItem[]>(() =>
    loadLocal('kitchen', INITIAL_KITCHEN_ITEMS),
  );
  const [scanHistory, setScanHistory] = useState<ScanRecord[]>(() => loadLocal('scans', []));
  const [pendingScanIngredients, setPendingScanIngredients] = useState<string[]>([]);
  const [mealPlan, setMealPlan] = useState<MealPlanEntry[]>(() => loadLocal('meal_plan', INITIAL_MEAL_PLAN));
  const [shoppingLists, setShoppingLists] = useState<ShoppingList[]>(() =>
    loadLocal('shopping_lists', INITIAL_SHOPPING_LISTS),
  );
  const [shoppingItems, setShoppingItems] = useState<ShoppingListItem[]>(() =>
    loadLocal('shopping_items', INITIAL_SHOPPING_ITEMS),
  );
  const [activeListId, setActiveListId] = useState<string>(() => INITIAL_SHOPPING_LISTS[0].id);
  const [shoppingHistory, setShoppingHistory] = useState<import('../types').ShoppingHistoryEntry[]>(() =>
    loadLocal('shopping_history', []),
  );
  const [searchHistory, setSearchHistory] = useState<string[]>(() =>
    loadLocal('search_history', ['Butter Chicken', 'Masor Tenga', 'Paneer', 'Quick Dinner']),
  );
  const [selectedVideo, setSelectedVideo] = useState<CookingVideo | null>(() => loadLocal('selected_video', null));
  const [pendingVideoQuery, setPendingVideoQuery] = useState('');
  const [videoSearchHistory, setVideoSearchHistory] = useState<VideoSearchHistoryItem[]>(() =>
    loadLocal('video_search_history', []),
  );
  const [savedVideos, setSavedVideos] = useState<CookingVideo[]>(() => loadLocal('saved_videos', []));
  const [recentlyWatchedVideos, setRecentlyWatchedVideos] = useState<CookingVideo[]>(() =>
    loadLocal('recently_watched_videos', []),
  );
  const [videoPreferences, setVideoPreferences] = useState<VideoPreferences>(() =>
    loadLocal('video_preferences', {
      preferredLanguage: 'all',
      preferredDuration: 'any',
      beginnerFriendlyOnly: false,
      quickCookingOnly: false,
    }),
  );
  const [recentIngredientSearches, setRecentIngredientSearches] = useState<string[][]>(() =>
    loadLocal('recent_ingredient_searches', []),
  );
  const [savedIngredientSelections, setSavedIngredientSelections] = useState<IngredientSelectionPreset[]>(() =>
    loadLocal('saved_ingredient_selections', []),
  );
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => loadLocal('chat', []));
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    loadLocal('notifications', INITIAL_NOTIFICATIONS),
  );
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>(() => loadLocal('tickets', []));
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((message: string, type: ToastMessage['type'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  // Persist to localStorage for offline support
  useEffect(() => saveLocal('user', user), [user]);
  useEffect(() => saveLocal('preferences', preferences), [preferences]);
  useEffect(() => saveLocal('settings', settings), [settings]);
  useEffect(() => saveLocal('custom_recipes', customRecipes), [customRecipes]);
  useEffect(() => saveLocal('hidden_recipes', hiddenRecipeIds), [hiddenRecipeIds]);
  useEffect(() => saveLocal('favorites', favoriteIds), [favoriteIds]);
  useEffect(() => saveLocal('recent', recentlyViewedIds), [recentlyViewedIds]);
  useEffect(() => saveLocal('cooking_history', cookingHistory), [cookingHistory]);
  useEffect(() => saveLocal('reviews', reviews), [reviews]);
  useEffect(() => saveLocal('kitchen', kitchenItems), [kitchenItems]);
  useEffect(() => saveLocal('scans', scanHistory), [scanHistory]);
  useEffect(() => saveLocal('meal_plan', mealPlan), [mealPlan]);
  useEffect(() => saveLocal('shopping_lists', shoppingLists), [shoppingLists]);
  useEffect(() => saveLocal('shopping_items', shoppingItems), [shoppingItems]);
  useEffect(() => saveLocal('shopping_history', shoppingHistory), [shoppingHistory]);
  useEffect(() => saveLocal('search_history', searchHistory), [searchHistory]);
  useEffect(() => saveLocal('selected_video', selectedVideo), [selectedVideo]);
  useEffect(() => saveLocal('video_search_history', videoSearchHistory), [videoSearchHistory]);
  useEffect(() => saveLocal('saved_videos', savedVideos), [savedVideos]);
  useEffect(() => saveLocal('recently_watched_videos', recentlyWatchedVideos), [recentlyWatchedVideos]);
  useEffect(() => saveLocal('video_preferences', videoPreferences), [videoPreferences]);
  useEffect(() => saveLocal('recent_ingredient_searches', recentIngredientSearches), [recentIngredientSearches]);
  useEffect(() => saveLocal('saved_ingredient_selections', savedIngredientSelections), [savedIngredientSelections]);
  useEffect(() => {
    if (settings.saveChatHistory) saveLocal('chat', chatMessages);
  }, [chatMessages, settings.saveChatHistory]);
  useEffect(() => saveLocal('notifications', notifications), [notifications]);
  useEffect(() => saveLocal('tickets', supportTickets), [supportTickets]);

  // Apply theme class to document root
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  const refreshApiHealth = useCallback(async () => {
    const status = await checkApiHealth();
    setApiHealth(status);
  }, []);

  // Check API health on mount
  useEffect(() => {
    refreshApiHealth();
  }, [refreshApiHealth]);

  // Smooth Android/browser back button navigation
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const target = (e.state as { route?: AppRoute } | null)?.route;
      if (target) setRoute(target);
      else setRoute('home');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Sync Supabase Auth session if configured
  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        const u = data.session.user;
        setUserState({
          id: u.id,
          email: u.email || '',
          fullName: (u.user_metadata?.full_name as string) || u.email?.split('@')[0] || 'Chef',
          role: 'user',
          planTier: 'free',
          isLocalSession: false,
          onboardingCompleted: true,
          createdAt: u.created_at,
        });
      }
      setAuthLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        const u = session.user;
        setUserState({
          id: u.id,
          email: u.email || '',
          fullName: (u.user_metadata?.full_name as string) || u.email?.split('@')[0] || 'Chef',
          role: 'user',
          planTier: 'free',
          isLocalSession: false,
          onboardingCompleted: true,
          createdAt: u.created_at,
        });
      }
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const recipes = useMemo(() => {
    const combined = [...customRecipes, ...CURATED_RECIPES];
    return combined.filter((r) => !hiddenRecipeIds.includes(r.id));
  }, [customRecipes, hiddenRecipeIds]);

  const generatedRecipes = useMemo(
    () => customRecipes.filter((r) => r.isAiGenerated),
    [customRecipes],
  );

  const selectedRecipe = useMemo(
    () => recipes.find((r) => r.id === selectedRecipeId) || recipes[0] || null,
    [recipes, selectedRecipeId],
  );

  const expiringItems = useMemo(
    () =>
      kitchenItems
        .filter((item) => daysUntil(item.expiryDate) <= 3)
        .sort((a, b) => daysUntil(a.expiryDate) - daysUntil(b.expiryDate)),
    [kitchenItems],
  );

  // Synthesize expiry alert notifications dynamically
  const allNotifications = useMemo(() => {
    const expiryAlerts: AppNotification[] = settings.notifyExpiry
      ? expiringItems.map((item) => {
          const d = daysUntil(item.expiryDate);
          return {
            id: `exp-${item.id}`,
            type: 'expiry' as const,
            title: d < 0 ? `${item.name} has expired` : `${item.name} expiring soon`,
            message:
              d < 0
                ? `Expired ${Math.abs(d)} day(s) ago. Consider removing from My Kitchen.`
                : d === 0
                  ? 'Expires today! Tap to find a recipe using this ingredient.'
                  : `${d} day(s) left before expiry (${item.quantity} ${item.unit}).`,
            isRead: false,
            actionRoute: 'kitchen' as AppRoute,
            createdAt: new Date().toISOString(),
          };
        })
      : [];
    return [...expiryAlerts, ...notifications];
  }, [expiringItems, notifications, settings.notifyExpiry]);

  const unreadCount = useMemo(
    () => allNotifications.filter((n) => !n.isRead).length,
    [allNotifications],
  );

  const navigate = useCallback((nextRoute: AppRoute, options?: { recipeId?: string }) => {
    if (options?.recipeId) {
      setSelectedRecipeId(options.recipeId);
      setRecentlyViewedIds((prev) => [options.recipeId!, ...prev.filter((id) => id !== options.recipeId)].slice(0, 12));
    }
    setRoute(nextRoute);
    try {
      if (window.history.state?.route !== nextRoute) {
        window.history.pushState({ route: nextRoute }, '');
      }
    } catch {
      // ignore in restricted webviews
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const recordRecipeView = useCallback((recipeId: string) => {
    setRecentlyViewedIds((prev) => [recipeId, ...prev.filter((id) => id !== recipeId)].slice(0, 12));
  }, []);

  const enterLocalMode = useCallback((name = 'Chef') => {
    setUserState({
      id: 'local-device-user',
      email: 'local@device.offline',
      fullName: name.trim() || 'Chef',
      role: 'user',
      planTier: 'free',
      isLocalSession: true,
      onboardingCompleted: false,
      createdAt: new Date().toISOString(),
    });
    notify('Entered Local Kitchen Mode. Data is stored on this device.', 'info');
  }, [notify]);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setUserState((prev) => (prev ? { ...prev, ...patch } : prev));
  }, []);

  const logout = useCallback(async () => {
    if (supabase) await supabase.auth.signOut();
    setUserState(null);
    setRoute('home');
    notify('Signed out safely.', 'success');
  }, [notify]);

  const deleteLocalAccount = useCallback(async () => {
    if (supabase) await supabase.auth.signOut();
    clearAllLocal();
    setUserState(null);
    setKitchenItems([]);
    setFavoriteIds([]);
    setChatMessages([]);
    setRoute('home');
    notify('Local account and cached data cleared.', 'success');
  }, [notify]);

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setPreferences((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setSettings((prev) => ({ ...prev, language: lang }));
    setPreferences((prev) => ({ ...prev, preferredLanguage: lang }));
  }, []);

  const toggleTheme = useCallback(() => {
    setSettings((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  }, []);

  const addCustomRecipe = useCallback((recipe: Recipe) => {
    setCustomRecipes((prev) => [recipe, ...prev]);
    notify(`Saved "${recipe.title}" to your library`, 'success');
  }, [notify]);

  const deleteRecipe = useCallback((id: string) => {
    setCustomRecipes((prev) => prev.filter((r) => r.id !== id));
    setHiddenRecipeIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    notify('Recipe removed.', 'info');
  }, [notify]);

  const toggleFavorite = useCallback((recipeId: string) => {
    setFavoriteIds((prev) => {
      const exists = prev.includes(recipeId);
      notify(exists ? 'Removed from favorites' : 'Added to favorites', 'success');
      return exists ? prev.filter((id) => id !== recipeId) : [recipeId, ...prev];
    });
  }, [notify]);

  const recordCooked = useCallback((recipe: Recipe, servings: number) => {
    const entry: CookingHistoryEntry = {
      id: `cook-${Date.now()}`,
      recipeId: recipe.id,
      recipeTitle: recipe.title,
      imageUrl: recipe.imageUrl,
      cookedAt: new Date().toISOString(),
      servingsCooked: servings,
    };
    setCookingHistory((prev) => [entry, ...prev].slice(0, 30));
    notify(`Logged "${recipe.title}" in Cooking History!`, 'success');
  }, [notify]);

  const addReview = useCallback((recipeId: string, rating: number, comment: string) => {
    const r: RecipeReview = {
      id: `rv-${Date.now()}`,
      recipeId,
      authorName: user?.fullName || 'Home Cook',
      rating,
      comment: comment.trim(),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setReviews((prev) => [r, ...prev]);
    notify('Thank you for your review!', 'success');
  }, [user, notify]);

  const addKitchenItem = useCallback((item: Omit<KitchenItem, 'id'>) => {
    const entry: KitchenItem = { ...item, id: `inv-${Date.now()}-${Math.random().toString(36).slice(2, 5)}` };
    setKitchenItems((prev) => [entry, ...prev]);
    notify(`Added ${item.name} to My Kitchen`, 'success');
  }, [notify]);

  const updateKitchenItem = useCallback((id: string, patch: Partial<KitchenItem>) => {
    setKitchenItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }, []);

  const removeKitchenItem = useCallback((id: string) => {
    setKitchenItems((prev) => prev.filter((it) => it.id !== id));
    notify('Removed from My Kitchen', 'info');
  }, [notify]);

  const addScanRecord = useCallback((rec: Omit<ScanRecord, 'id' | 'createdAt'>) => {
    setScanHistory((prev) => [{ ...rec, id: `scan-${Date.now()}`, createdAt: new Date().toISOString() }, ...prev].slice(0, 15));
  }, []);

  const upsertMealPlan = useCallback((entry: Omit<MealPlanEntry, 'id'>) => {
    setMealPlan((prev) => {
      const existing = prev.find((m) => m.day === entry.day && m.slot === entry.slot);
      if (existing) {
        return prev.map((m) => (m.id === existing.id ? { ...existing, ...entry } : m));
      }
      return [...prev, { ...entry, id: `mp-${Date.now()}` }];
    });
    notify('Meal plan updated', 'success');
  }, [notify]);

  const removeMealPlan = useCallback((id: string) => {
    setMealPlan((prev) => prev.filter((m) => m.id !== id));
    notify('Meal removed from plan', 'info');
  }, [notify]);

  const autoFillMealPlan = useCallback(() => {
    const dietMatch = (r: Recipe) => {
      if (preferences.dietPreference === 'vegetarian') return r.dietType !== 'Non-Vegetarian';
      if (preferences.dietPreference === 'vegan') return r.dietType === 'Vegan';
      return true;
    };
    const pool = recipes.filter(dietMatch);
    const breakfasts = pool.filter((r) => r.mealType === 'Breakfast');
    const lunches = pool.filter((r) => r.mealType === 'Lunch');
    const dinners = pool.filter((r) => r.mealType === 'Dinner');
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const generated: MealPlanEntry[] = [];
    days.forEach((day, idx) => {
      if (breakfasts.length) {
        generated.push({ id: `mp-b-${day}`, day, slot: 'Breakfast', recipeId: breakfasts[idx % breakfasts.length].id, servings: preferences.householdSize });
      }
      if (lunches.length) {
        generated.push({ id: `mp-l-${day}`, day, slot: 'Lunch', recipeId: lunches[idx % lunches.length].id, servings: preferences.householdSize });
      }
      if (dinners.length) {
        generated.push({ id: `mp-d-${day}`, day, slot: 'Dinner', recipeId: dinners[idx % dinners.length].id, servings: preferences.householdSize });
      }
    });
    setMealPlan(generated);
    notify('Generated weekly meal plan based on your preferences!', 'success');
  }, [recipes, preferences, notify]);

  const createShoppingList = useCallback((name: string) => {
    const id = `list-${Date.now()}`;
    setShoppingLists((prev) => [...prev, { id, name: name.trim(), createdAt: new Date().toISOString() }]);
    setActiveListId(id);
    notify(`Created list "${name.trim()}"`, 'success');
  }, [notify]);

  const deleteShoppingList = useCallback((id: string) => {
    setShoppingLists((prev) => {
      const next = prev.filter((l) => l.id !== id);
      if (activeListId === id && next.length) setActiveListId(next[0].id);
      return next;
    });
    setShoppingItems((prev) => prev.filter((it) => it.listId !== id));
    notify('Shopping list deleted', 'info');
  }, [activeListId, notify]);

  const addShoppingItem = useCallback((item: Omit<ShoppingListItem, 'id'>) => {
    setShoppingItems((prev) => [
      { ...item, id: `si-${Date.now()}-${Math.random().toString(36).slice(2, 5)}` },
      ...prev,
    ]);
  }, []);

  const toggleShoppingItem = useCallback((id: string) => {
    setShoppingItems((prev) => prev.map((it) => (it.id === id ? { ...it, isPurchased: !it.isPurchased } : it)));
  }, []);

  const updateShoppingItem = useCallback((id: string, patch: Partial<ShoppingListItem>) => {
    setShoppingItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }, []);

  const removeShoppingItem = useCallback((id: string) => {
    setShoppingItems((prev) => prev.filter((it) => it.id !== id));
  }, []);

  const addMissingIngredientsToList = useCallback(
    (recipe: Recipe, servingsScale = 1): number => {
      const pantryNames = new Set(kitchenItems.map((k) => k.name.toLowerCase()));
      const existingNames = new Set(
        shoppingItems.filter((s) => s.listId === activeListId && !s.isPurchased).map((s) => s.name.toLowerCase()),
      );
      const missing = recipe.ingredients.filter(
        (ing) => !pantryNames.has(ing.name.toLowerCase()) && !existingNames.has(ing.name.toLowerCase()),
      );
      missing.forEach((ing) => {
        addShoppingItem({
          listId: activeListId,
          name: ing.name,
          category: ing.category,
          quantity: Math.round(ing.quantity * servingsScale * 10) / 10,
          unit: ing.unit,
          isPurchased: false,
          sourceRecipeTitle: recipe.title,
        });
      });
      notify(
        missing.length
          ? `Added ${missing.length} missing ingredient(s) to Shopping List`
          : 'You already have all ingredients in My Kitchen!',
        missing.length ? 'success' : 'info',
      );
      return missing.length;
    },
    [kitchenItems, shoppingItems, activeListId, addShoppingItem, notify],
  );

  const completeShoppingTrip = useCallback(() => {
    const activeItems = shoppingItems.filter((i) => i.listId === activeListId);
    if (!activeItems.length) return;
    const listName = shoppingLists.find((l) => l.id === activeListId)?.name || 'Groceries';
    const purchased = activeItems.filter((i) => i.isPurchased);
    setShoppingHistory((prev) => [
      {
        id: `sh-${Date.now()}`,
        listName,
        totalItems: activeItems.length,
        purchasedItems: purchased.length,
        completedAt: new Date().toISOString(),
        items: activeItems.map((i) => `${i.name} (${i.quantity} ${i.unit})`),
      },
      ...prev,
    ].slice(0, 20));
    setShoppingItems((prev) => prev.filter((i) => !(i.listId === activeListId && i.isPurchased)));
    notify(`Archived "${listName}" trip (${purchased.length}/${activeItems.length} bought).`, 'success');
  }, [shoppingItems, shoppingLists, activeListId, notify]);

  const addSearchHistory = useCallback((q: string) => {
    const cleaned = q.trim();
    if (!cleaned) return;
    setSearchHistory((prev) => [cleaned, ...prev.filter((x) => x.toLowerCase() !== cleaned.toLowerCase())].slice(0, 10));
  }, []);

  const clearSearchHistory = useCallback(() => {
    setSearchHistory([]);
    notify('Search history cleared', 'info');
  }, [notify]);

  const openVideoSearch = useCallback((query: string) => {
    setPendingVideoQuery(query.trim());
    setRoute('video-finder');
    window.history.pushState({ route: 'video-finder' }, '', '#video-finder');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openVideoDetail = useCallback((video: CookingVideo) => {
    const stamped = { ...video, watchedAt: new Date().toISOString() };
    setSelectedVideo(stamped);
    setRecentlyWatchedVideos((prev) =>
      [stamped, ...prev.filter((v) => !(v.id === video.id && v.source === video.source))].slice(0, 24),
    );
    setRoute('video-detail');
    window.history.pushState({ route: 'video-detail' }, '', '#video-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const addVideoSearchHistory = useCallback(
    (query: string, language: VideoLanguageFilter, sourceFilter: VideoSourceFilter, resultCount: number) => {
      const cleaned = query.trim();
      if (!cleaned) return;
      const entry: VideoSearchHistoryItem = {
        id: `vsh-${Date.now()}`,
        query: cleaned,
        language,
        sourceFilter,
        resultCount,
        searchedAt: new Date().toISOString(),
      };
      setVideoSearchHistory((prev) =>
        [entry, ...prev.filter((x) => x.query.toLowerCase() !== cleaned.toLowerCase())].slice(0, 16),
      );
    },
    [],
  );

  const clearVideoSearchHistory = useCallback(() => {
    setVideoSearchHistory([]);
    notify('Video search history cleared', 'info');
  }, [notify]);

  const isVideoSaved = useCallback(
    (videoId: string, source = 'YouTube') =>
      savedVideos.some((v) => v.id === videoId && (v.source || 'YouTube') === source),
    [savedVideos],
  );

  const toggleSaveVideo = useCallback(
    (video: CookingVideo) => {
      const src = video.source || 'YouTube';
      setSavedVideos((prev) => {
        const exists = prev.some((v) => v.id === video.id && (v.source || 'YouTube') === src);
        if (exists) {
          notify('Removed from Saved Videos', 'info');
          return prev.filter((v) => !(v.id === video.id && (v.source || 'YouTube') === src));
        }
        notify('Saved to Video Favorites!', 'success');
        return [{ ...video, source: src }, ...prev].slice(0, 50);
      });
    },
    [notify],
  );

  const clearRecentlyWatchedVideos = useCallback(() => {
    setRecentlyWatchedVideos([]);
    notify('Watched video history cleared', 'info');
  }, [notify]);

  const updateVideoPreferences = useCallback((patch: Partial<VideoPreferences>) => {
    setVideoPreferences((prev) => ({ ...prev, ...patch }));
  }, []);

  const addRecentIngredientSearch = useCallback((items: string[]) => {
    const cleaned = items.map((s) => s.trim()).filter(Boolean).slice(0, 10);
    if (!cleaned.length) return;
    const key = cleaned.map((s) => s.toLowerCase()).sort().join('|');
    setRecentIngredientSearches((prev) =>
      [cleaned, ...prev.filter((arr) => arr.map((s) => s.toLowerCase()).sort().join('|') !== key)].slice(0, 8),
    );
  }, []);

  const clearRecentIngredientSearches = useCallback(() => {
    setRecentIngredientSearches([]);
    notify('Recent ingredient searches cleared', 'info');
  }, [notify]);

  const saveIngredientSelection = useCallback(
    (label: string, items: SelectedIngredientEntry[]) => {
      if (!items.length) return;
      const preset: IngredientSelectionPreset = {
        id: `sel-${Date.now()}`,
        label: label.trim() || `Basket (${items.length} items)`,
        items,
        createdAt: new Date().toISOString(),
      };
      setSavedIngredientSelections((prev) => [preset, ...prev].slice(0, 12));
      notify(`Saved "${preset.label}"`, 'success');
    },
    [notify],
  );

  const deleteIngredientSelection = useCallback((id: string) => {
    setSavedIngredientSelections((prev) => prev.filter((p) => p.id !== id));
    notify('Saved selection removed', 'info');
  }, [notify]);

  const addChatMessage = useCallback((msg: Omit<ChatMessage, 'id' | 'createdAt'>) => {
    setChatMessages((prev) => [
      ...prev,
      { ...msg, id: `cm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, createdAt: new Date().toISOString() },
    ]);
  }, []);

  const clearChat = useCallback(() => {
    setChatMessages([]);
    notify('Conversation cleared', 'info');
  }, [notify]);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  }, []);

  const deleteNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    notify('Notification deleted', 'info');
  }, [notify]);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    notify('All notifications marked read', 'success');
  }, [notify]);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const submitSupportTicket = useCallback(
    (subject: string, message: string, email?: string) => {
      const ticket: SupportTicket = {
        id: `tkt-${Date.now()}`,
        email: email || user?.email || 'anonymous',
        subject: subject.trim(),
        message: message.trim(),
        status: 'open',
        createdAt: new Date().toISOString(),
      };
      setSupportTickets((prev) => [ticket, ...prev]);
      notify('Support request saved locally. Connect Supabase to deliver tickets to admins.', 'success');
    },
    [user, notify],
  );

  const updateTicketStatus = useCallback((id: string, status: SupportTicket['status']) => {
    setSupportTickets((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
  }, []);

  const exportUserDataJson = useCallback(() => {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        user,
        preferences,
        settings,
        kitchenItems,
        favoriteIds,
        savedVideos,
        recentlyWatchedVideos,
        videoSearchHistory,
        savedIngredientSelections,
        mealPlan,
        shoppingLists,
        shoppingItems,
        cookingHistory,
        customRecipes,
      },
      null,
      2,
    );
  }, [
    user,
    preferences,
    settings,
    kitchenItems,
    favoriteIds,
    savedVideos,
    recentlyWatchedVideos,
    videoSearchHistory,
    savedIngredientSelections,
    mealPlan,
    shoppingLists,
    shoppingItems,
    cookingHistory,
    customRecipes,
  ]);

  const t = translations[settings.language] || translations.en;

  const value: AppContextValue = {
    route,
    navigate,
    selectedRecipeId,
    selectedRecipe,
    globalSearch,
    setGlobalSearch,
    user,
    setUser: setUserState,
    logout,
    deleteLocalAccount,
    enterLocalMode,
    updateProfile,
    authLoading,
    apiHealth,
    refreshApiHealth,
    preferences,
    updatePreferences,
    settings,
    updateSettings,
    t,
    language: settings.language,
    setLanguage,
    toggleTheme,
    recipes,
    addCustomRecipe,
    deleteRecipe,
    favoriteIds,
    toggleFavorite,
    recentlyViewedIds,
    recordRecipeView,
    generatedRecipes,
    cookingHistory,
    recordCooked,
    reviews,
    addReview,
    kitchenItems,
    addKitchenItem,
    updateKitchenItem,
    removeKitchenItem,
    expiringItems,
    scanHistory,
    addScanRecord,
    pendingScanIngredients,
    setPendingScanIngredients,
    mealPlan,
    upsertMealPlan,
    removeMealPlan,
    autoFillMealPlan,
    shoppingLists,
    shoppingItems,
    activeListId,
    setActiveListId,
    createShoppingList,
    deleteShoppingList,
    addShoppingItem,
    toggleShoppingItem,
    updateShoppingItem,
    removeShoppingItem,
    addMissingIngredientsToList,
    shoppingHistory,
    completeShoppingTrip,
    searchHistory,
    addSearchHistory,
    clearSearchHistory,
    selectedVideo,
    pendingVideoQuery,
    setPendingVideoQuery,
    openVideoSearch,
    openVideoDetail,
    videoSearchHistory,
    addVideoSearchHistory,
    clearVideoSearchHistory,
    savedVideos,
    toggleSaveVideo,
    isVideoSaved,
    recentlyWatchedVideos,
    clearRecentlyWatchedVideos,
    videoPreferences,
    updateVideoPreferences,
    recentIngredientSearches,
    addRecentIngredientSearch,
    clearRecentIngredientSearches,
    savedIngredientSelections,
    saveIngredientSelection,
    deleteIngredientSelection,
    chatMessages,
    addChatMessage,
    clearChat,
    notifications: allNotifications,
    unreadCount,
    markNotificationRead,
    deleteNotification,
    markAllNotificationsRead,
    clearNotifications,
    supportTickets,
    submitSupportTicket,
    updateTicketStatus,
    toasts,
    notify,
    exportUserDataJson,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
