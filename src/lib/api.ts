import type { IngredientCategory, Language, Recipe } from '../types';
import { supabase } from './supabase';

const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || '').replace(/\/$/, '');

async function authHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    if (data.session?.access_token) {
      headers.Authorization = `Bearer ${data.session.access_token}`;
    }
  }
  return headers;
}

export interface ApiError {
  code: string;
  message: string;
}

export interface HealthStatus {
  status: string;
  aiConfigured: boolean;
  provider: string | null;
  youtubeConfigured?: boolean;
  supabaseAuthConfigured: boolean;
}

export async function checkApiHealth(): Promise<HealthStatus | null> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3000);
    const res = await fetch(`${API_BASE}/api/health`, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    return (await res.json()) as HealthStatus;
  } catch {
    return null;
  }
}

export interface ScanApiResponse {
  provider: string;
  result: {
    ingredients: Array<{
      name: string;
      confidence?: number;
      category: IngredientCategory;
      estimatedQuantity?: string;
    }>;
    dishSummary: string;
    notes: string;
  };
}

export async function scanIngredientsApi(imageDataUrl: string): Promise<{ data?: ScanApiResponse; error?: ApiError }> {
  try {
    const res = await fetch(`${API_BASE}/api/ai/scan`, {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify({ imageDataUrl }),
    });
    const json = await res.json();
    if (!res.ok) {
      return {
        error: {
          code: json.error || 'AI_ERROR',
          message: json.message || 'Could not analyze image. Ensure the AI backend API is running and configured.',
        },
      };
    }
    return { data: json as ScanApiResponse };
  } catch {
    return {
      error: {
        code: 'BACKEND_UNREACHABLE',
        message: 'AI Vision backend is unreachable. Start the Kitchen AI server with GEMINI_API_KEY configured, or add ingredients manually.',
      },
    };
  }
}

export interface GenerateRecipeParams {
  ingredients: string[];
  cuisine: string;
  mealType: string;
  maxMinutes: number;
  difficulty: string;
  diet: string;
  allergies: string[];
  servings: number;
  language: Language;
}

export async function generateRecipeApi(
  params: GenerateRecipeParams,
): Promise<{ recipe?: Recipe; provider?: string; error?: ApiError }> {
  try {
    const res = await fetch(`${API_BASE}/api/ai/recipe`, {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify(params),
    });
    const json = await res.json();
    if (!res.ok) {
      return {
        error: {
          code: json.error || 'AI_ERROR',
          message: json.message || 'AI Recipe Generator backend is not configured yet.',
        },
      };
    }
    const r = json.recipe;
    const recipe: Recipe = {
      id: `ai-${Date.now()}`,
      slug: `ai-${Date.now()}`,
      title: r.title,
      description: r.description,
      imageUrl: '/images/hero-ingredients.jpg',
      cuisine: r.cuisine || params.cuisine,
      mealType: r.mealType || 'Dinner',
      dietType: r.dietType || 'Vegetarian',
      difficulty: r.difficulty || 'Easy',
      prepTimeMin: Number(r.prepTimeMin || 10),
      cookTimeMin: Number(r.cookTimeMin || 20),
      servings: Number(r.servings || params.servings),
      ingredients: Array.isArray(r.ingredients) ? r.ingredients : [],
      steps: Array.isArray(r.steps) ? r.steps : [],
      substitutions: Array.isArray(r.substitutions) ? r.substitutions : [],
      allergens: Array.isArray(r.allergens) ? r.allergens : [],
      nutritionEstimate: r.nutritionEstimate || {
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
        fiber: 0,
        source: 'AI rough estimate — not medical advice',
      },
      tags: ['ai-generated'],
      popularity: 80,
      rating: 5,
      reviewCount: 0,
      isAiGenerated: true,
      createdAt: new Date().toISOString(),
    };
    return { recipe, provider: json.provider };
  } catch {
    return {
      error: {
        code: 'BACKEND_UNREACHABLE',
        message: 'AI server is not connected. You can still match recipes from the curated offline library below.',
      },
    };
  }
}

export async function sendAssistantChatApi(params: {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  context: string;
  language: Language;
}): Promise<{ reply?: string; provider?: string; error?: ApiError }> {
  try {
    const res = await fetch(`${API_BASE}/api/ai/chat`, {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify(params),
    });
    const json = await res.json();
    if (!res.ok) {
      return {
        error: {
          code: json.error || 'AI_ERROR',
          message: json.message || 'AI Assistant backend is not configured yet.',
        },
      };
    }
    return { reply: String(json.reply || ''), provider: json.provider };
  } catch {
    return {
      error: {
        code: 'BACKEND_UNREACHABLE',
        message:
          'Unable to reach the Kitchen AI backend API. Configure GEMINI_API_KEY (or OPENAI_API_KEY) on the server to enable live AI chat.',
      },
    };
  }
}

export interface CookingVideoItem {
  id: string;
  title: string;
  channel: string;
  thumbnailUrl: string;
  publishedAt: string;
  embedUrl: string;
  watchUrl: string;
}

export function buildYouTubeSearchUrl(query: string, lang: Language = 'en'): string {
  const suffix = lang === 'hi' ? 'recipe in hindi' : lang === 'as' ? 'recipe assamese' : 'recipe';
  const cleaned = query.trim();
  const full = cleaned.toLowerCase().includes('recipe') ? cleaned : `${cleaned} ${suffix}`;
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(full)}`;
}

export async function searchCookingVideosApi(
  query: string,
  lang: Language = 'en',
): Promise<{ videos?: CookingVideoItem[]; youtubeSearchUrl: string; error?: ApiError }> {
  const youtubeSearchUrl = buildYouTubeSearchUrl(query, lang);
  try {
    const suffix = lang === 'hi' ? 'recipe in hindi' : lang === 'as' ? 'recipe assamese' : 'recipe';
    const fullQuery = query.toLowerCase().includes('recipe') ? query : `${query} ${suffix}`;
    const res = await fetch(
      `${API_BASE}/api/videos/search?q=${encodeURIComponent(fullQuery)}&lang=${encodeURIComponent(lang)}`,
    );
    const json = await res.json();
    if (!res.ok) {
      return {
        youtubeSearchUrl: json.youtubeSearchUrl || youtubeSearchUrl,
        error: {
          code: json.error || 'VIDEO_SEARCH_UNAVAILABLE',
          message: json.message || 'Embedded video search is not configured yet.',
        },
      };
    }
    return { videos: Array.isArray(json.videos) ? json.videos : [], youtubeSearchUrl };
  } catch {
    return {
      youtubeSearchUrl,
      error: {
        code: 'BACKEND_UNREACHABLE',
        message: 'Connect the Kitchen AI server with YOUTUBE_API_KEY for embedded playback, or open YouTube directly.',
      },
    };
  }
}
