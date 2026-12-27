export type Language = 'en' | 'hi' | 'as';
export type ThemeMode = 'light' | 'dark';
export type DietType = 'Vegetarian' | 'Non-Vegetarian' | 'Vegan';
export type MealType = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack' | 'Dessert';
export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type IngredientCategory =
  | 'Vegetables'
  | 'Fruits'
  | 'Grains'
  | 'Pulses'
  | 'Spices'
  | 'Dairy'
  | 'Eggs'
  | 'Meat'
  | 'Seafood'
  | 'Bakery'
  | 'Other';

export type AppRoute =
  | 'home'
  | 'video-finder'
  | 'video-detail'
  | 'cook-with-ingredients'
  | 'ai-hub'
  | 'scanner'
  | 'kitchen'
  | 'generator'
  | 'recipes'
  | 'recipe-detail'
  | 'cooking'
  | 'assistant'
  | 'planner'
  | 'shopping'
  | 'nutrition'
  | 'favorites'
  | 'notifications'
  | 'help'
  | 'profile'
  | 'settings'
  | 'admin';

export type AuthScreen =
  | 'welcome'
  | 'login'
  | 'signup'
  | 'phone-login'
  | 'verify-email'
  | 'forgot-password'
  | 'reset-password';

export interface UserProfile {
  id: string;
  email: string;
  mobileNumber?: string;
  fullName: string;
  avatarUrl?: string;
  role: 'user' | 'admin' | 'moderator';
  planTier: 'free' | 'pro';
  isLocalSession: boolean;
  onboardingCompleted: boolean;
  createdAt: string;
}

export interface UserPreferences {
  preferredLanguage: Language;
  dietPreference: 'any' | 'vegetarian' | 'non-vegetarian' | 'vegan';
  allergies: string[];
  cookingExperience: 'beginner' | 'intermediate' | 'advanced' | 'professional';
  favoriteCuisines: string[];
  householdSize: number;
}

export interface UserSettings {
  theme: ThemeMode;
  language: Language;
  notifyExpiry: boolean;
  notifyMealPrep: boolean;
  notifyShopping: boolean;
  notifyWeeklyPlan: boolean;
  notifyAccount: boolean;
  shareAnalytics: boolean;
  saveChatHistory: boolean;
  voiceInstructions: boolean;
  keepScreenAwake: boolean;
}

export interface KitchenItem {
  id: string;
  name: string;
  category: IngredientCategory;
  quantity: number;
  unit: string;
  purchaseDate: string;
  expiryDate: string;
  notes?: string;
  source: 'manual' | 'scanner' | 'shopping_list';
}

export interface RecipeIngredient {
  name: string;
  quantity: number;
  unit: string;
  category: IngredientCategory;
  notes?: string;
  isOptional?: boolean;
}

export interface RecipeStep {
  stepNumber: number;
  instruction: string;
  tip?: string;
  timerSeconds?: number | null;
}

export interface RecipeSubstitution {
  original: string;
  substitute: string;
}

export interface NutritionEstimate {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  source: string;
}

export interface Recipe {
  id: string;
  slug: string;
  title: string;
  description: string;
  imageUrl: string;
  cuisine: string;
  mealType: MealType;
  dietType: DietType;
  difficulty: Difficulty;
  prepTimeMin: number;
  cookTimeMin: number;
  servings: number;
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
  substitutions: RecipeSubstitution[];
  allergens: string[];
  nutritionEstimate: NutritionEstimate;
  tags: string[];
  popularity: number;
  rating: number;
  reviewCount: number;
  isAiGenerated?: boolean;
  createdAt?: string;
}

export interface RecipeReview {
  id: string;
  recipeId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface MealPlanEntry {
  id: string;
  day: string; // 'Mon' | 'Tue' | ... | 'Sun'
  slot: 'Breakfast' | 'Lunch' | 'Dinner';
  recipeId?: string;
  customTitle?: string;
  servings: number;
  notes?: string;
}

export interface ShoppingListItem {
  id: string;
  listId: string;
  name: string;
  category: IngredientCategory;
  quantity: number;
  unit: string;
  isPurchased: boolean;
  sourceRecipeTitle?: string;
}

export interface ShoppingList {
  id: string;
  name: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  isError?: boolean;
}

export interface AppNotification {
  id: string;
  type: 'expiry' | 'meal_prep' | 'shopping' | 'weekly_plan' | 'account';
  title: string;
  message: string;
  isRead: boolean;
  actionRoute?: AppRoute;
  createdAt: string;
}

export interface ScanRecord {
  id: string;
  imageDataUrl: string;
  detectedItems: Array<{
    name: string;
    confidence?: number;
    category: IngredientCategory;
    estimatedQuantity?: string;
  }>;
  summary: string;
  source: 'ai_vision' | 'manual';
  createdAt: string;
}

export interface CookingHistoryEntry {
  id: string;
  recipeId: string;
  recipeTitle: string;
  imageUrl: string;
  cookedAt: string;
  servingsCooked: number;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

export interface SupportTicket {
  id: string;
  email: string;
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'closed';
  createdAt: string;
}

export interface ShoppingHistoryEntry {
  id: string;
  listName: string;
  totalItems: number;
  purchasedItems: number;
  completedAt: string;
  items: string[];
}

export type VideoLanguageFilter = 'all' | 'hi' | 'en' | 'as' | 'other';
export type VideoDurationFilter = 'any' | 'short' | 'medium' | 'long';
export type VideoSourceFilter = 'all' | 'youtube' | 'web';

export interface CookingVideo {
  id: string;
  title: string;
  channel: string;
  thumbnailUrl: string;
  publishedAt: string;
  duration?: string;
  durationSeconds?: number;
  language?: string;
  source: 'YouTube' | 'Web' | 'Other';
  description?: string;
  isEmbeddable?: boolean;
  embedUrl?: string;
  watchUrl: string;
  relatedRecipeId?: string;
  watchedAt?: string;
}

export interface VideoSearchHistoryItem {
  id: string;
  query: string;
  language: VideoLanguageFilter;
  sourceFilter: VideoSourceFilter;
  resultCount: number;
  searchedAt: string;
}

export interface SelectedIngredientEntry {
  name: string;
  quantity?: string;
  unit?: string;
  category?: IngredientCategory;
}

export interface IngredientSelectionPreset {
  id: string;
  label: string;
  items: SelectedIngredientEntry[];
  createdAt: string;
}

export interface VideoPreferences {
  preferredLanguage: VideoLanguageFilter;
  preferredDuration: VideoDurationFilter;
  beginnerFriendlyOnly: boolean;
  quickCookingOnly: boolean;
}

