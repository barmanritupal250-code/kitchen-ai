import type {
  AppNotification,
  KitchenItem,
  MealPlanEntry,
  RecipeReview,
  ShoppingList,
  ShoppingListItem,
  UserPreferences,
  UserSettings,
} from '../types';
import { dateOffsetIso } from '../lib/storage';

export const DEFAULT_PREFERENCES: UserPreferences = {
  preferredLanguage: 'en',
  dietPreference: 'any',
  allergies: [],
  cookingExperience: 'intermediate',
  favoriteCuisines: ['Indian', 'Assamese', 'Italian'],
  householdSize: 3,
};

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'light',
  language: 'en',
  notifyExpiry: true,
  notifyMealPrep: true,
  notifyShopping: true,
  notifyWeeklyPlan: true,
  notifyAccount: true,
  shareAnalytics: false,
  saveChatHistory: true,
  voiceInstructions: false,
  keepScreenAwake: true,
};

export const INITIAL_KITCHEN_ITEMS: KitchenItem[] = [
  {
    id: 'inv-1',
    name: 'Spinach',
    category: 'Vegetables',
    quantity: 350,
    unit: 'g',
    purchaseDate: dateOffsetIso(-2),
    expiryDate: dateOffsetIso(2),
    source: 'manual',
  },
  {
    id: 'inv-2',
    name: 'Paneer',
    category: 'Dairy',
    quantity: 250,
    unit: 'g',
    purchaseDate: dateOffsetIso(-4),
    expiryDate: dateOffsetIso(1),
    source: 'manual',
  },
  {
    id: 'inv-3',
    name: 'Tomato',
    category: 'Vegetables',
    quantity: 6,
    unit: 'pcs',
    purchaseDate: dateOffsetIso(-1),
    expiryDate: dateOffsetIso(5),
    source: 'manual',
  },
  {
    id: 'inv-4',
    name: 'Onion',
    category: 'Vegetables',
    quantity: 5,
    unit: 'pcs',
    purchaseDate: dateOffsetIso(-3),
    expiryDate: dateOffsetIso(18),
    source: 'manual',
  },
  {
    id: 'inv-5',
    name: 'Basmati Rice',
    category: 'Grains',
    quantity: 1000,
    unit: 'g',
    purchaseDate: dateOffsetIso(-10),
    expiryDate: dateOffsetIso(240),
    source: 'manual',
  },
  {
    id: 'inv-6',
    name: 'Garlic',
    category: 'Vegetables',
    quantity: 10,
    unit: 'cloves',
    purchaseDate: dateOffsetIso(-5),
    expiryDate: dateOffsetIso(32),
    source: 'manual',
  },
  {
    id: 'inv-7',
    name: 'Lemon',
    category: 'Fruits',
    quantity: 3,
    unit: 'pcs',
    purchaseDate: dateOffsetIso(-2),
    expiryDate: dateOffsetIso(10),
    source: 'manual',
  },
  {
    id: 'inv-8',
    name: 'Turmeric Powder',
    category: 'Spices',
    quantity: 120,
    unit: 'g',
    purchaseDate: dateOffsetIso(-20),
    expiryDate: dateOffsetIso(290),
    source: 'manual',
  },
];

export const INITIAL_SHOPPING_LISTS: ShoppingList[] = [
  { id: 'list-weekly', name: 'Weekly Groceries', createdAt: new Date().toISOString() },
  { id: 'list-spices', name: 'Spices & Pantry', createdAt: new Date().toISOString() },
];

export const INITIAL_SHOPPING_ITEMS: ShoppingListItem[] = [
  { id: 'si-1', listId: 'list-weekly', name: 'Rohu Fish', category: 'Seafood', quantity: 500, unit: 'g', isPurchased: false, sourceRecipeTitle: 'Assamese Masor Tenga' },
  { id: 'si-2', listId: 'list-weekly', name: 'Fresh Coriander', category: 'Vegetables', quantity: 1, unit: 'bunch', isPurchased: false },
  { id: 'si-3', listId: 'list-weekly', name: 'Greek Yogurt', category: 'Dairy', quantity: 200, unit: 'g', isPurchased: true },
  { id: 'si-4', listId: 'list-weekly', name: 'Avocado', category: 'Fruits', quantity: 2, unit: 'pcs', isPurchased: false },
  { id: 'si-5', listId: 'list-spices', name: 'Kasuri Methi', category: 'Spices', quantity: 50, unit: 'g', isPurchased: false },
  { id: 'si-6', listId: 'list-spices', name: 'Mustard Oil', category: 'Other', quantity: 500, unit: 'ml', isPurchased: true },
];

export const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export const INITIAL_MEAL_PLAN: MealPlanEntry[] = [
  { id: 'mp-1', day: 'Mon', slot: 'Breakfast', recipeId: 'rec-poha', servings: 2 },
  { id: 'mp-2', day: 'Mon', slot: 'Lunch', recipeId: 'rec-dal-tadka', servings: 3 },
  { id: 'mp-3', day: 'Mon', slot: 'Dinner', recipeId: 'rec-palak-paneer', servings: 3 },
  { id: 'mp-4', day: 'Tue', slot: 'Breakfast', recipeId: 'rec-masala-dosa', servings: 2 },
  { id: 'mp-5', day: 'Tue', slot: 'Lunch', recipeId: 'rec-masor-tenga', servings: 3 },
  { id: 'mp-6', day: 'Wed', slot: 'Lunch', recipeId: 'rec-quinoa-bowl', servings: 2 },
  { id: 'mp-7', day: 'Wed', slot: 'Dinner', recipeId: 'rec-butter-chicken', servings: 4 },
  { id: 'mp-8', day: 'Thu', slot: 'Lunch', recipeId: 'rec-garlic-pasta', servings: 2 },
  { id: 'mp-9', day: 'Fri', slot: 'Dinner', recipeId: 'rec-biryani', servings: 4 },
];

export const INITIAL_REVIEWS: RecipeReview[] = [
  {
    id: 'rv-1',
    recipeId: 'rec-butter-chicken',
    authorName: 'Ananya Sharma',
    rating: 5,
    comment: 'Straining the makhani gravy made it restaurant-silky. Family loved it with garlic naan!',
    createdAt: dateOffsetIso(-4),
  },
  {
    id: 'rv-2',
    recipeId: 'rec-masor-tenga',
    authorName: 'Pranab Das',
    rating: 5,
    comment: 'Authentic tangy balance! Smoking the mustard oil first really elevates the aroma.',
    createdAt: dateOffsetIso(-2),
  },
  {
    id: 'rv-3',
    recipeId: 'rec-poha',
    authorName: 'Riya Patel',
    rating: 5,
    comment: 'Ready in 15 minutes before work. Adding pomegranate seeds gives a fresh crunch.',
    createdAt: dateOffsetIso(-1),
  },
];

export const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'n-1',
    type: 'weekly_plan',
    title: 'Weekly Meal Plan Ready',
    message: 'You have 9 meals planned this week. Review missing groceries anytime.',
    isRead: false,
    actionRoute: 'planner',
    createdAt: new Date(Date.now() - 3600_000 * 3).toISOString(),
  },
  {
    id: 'n-2',
    type: 'account',
    title: 'Welcome to Kitchen AI',
    message: 'Explore recipes, track expiry dates, and configure Supabase + AI keys in .env for cloud sync.',
    isRead: false,
    actionRoute: 'settings',
    createdAt: new Date(Date.now() - 3600_000 * 12).toISOString(),
  },
];
