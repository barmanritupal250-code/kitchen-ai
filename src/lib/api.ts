import type { IngredientCategory, Language, Recipe } from '../types';
import { supabase } from './supabase';
import {
  directGeminiChat,
  directGeminiRecipe,
  directGeminiScan,
  directYoutubeSearch,
  getLocalAiConfig,
  hasPersonalGeminiKey,
  hasPersonalYoutubeKey,
} from './directAi';

const ENV_API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || '').replace(/\/$/, '');

export function getActiveApiBase(): string {
  const local = getLocalAiConfig().serverUrl;
  return local || ENV_API_BASE;
}

export function isAnyLiveAiConfigured(): boolean {
  return Boolean(getActiveApiBase() || hasPersonalGeminiKey());
}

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
  if (hasPersonalGeminiKey()) {
    return {
      status: 'ok',
      aiConfigured: true,
      provider: `Gemini (Device Key · ${getLocalAiConfig().geminiModel})`,
      youtubeConfigured: false,
      supabaseAuthConfigured: Boolean(supabase),
    };
  }
  const base = getActiveApiBase();
  if (!base) return null;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3000);
    const res = await fetch(`${base}/api/health`, { signal: ctrl.signal });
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
  const base = getActiveApiBase();
  if (base) {
    try {
      const res = await fetch(`${base}/api/ai/scan`, {
        method: 'POST',
        headers: await authHeaders(),
        body: JSON.stringify({ imageDataUrl }),
      });
      const json = await res.json();
      if (res.ok) return { data: json as ScanApiResponse };
      if (!hasPersonalGeminiKey()) {
        return { error: { code: json.error || 'AI_ERROR', message: json.message || 'Vision server returned an error.' } };
      }
    } catch {
      if (!hasPersonalGeminiKey()) {
        return { error: { code: 'OFFLINE_MODE', message: 'Connect a personal Gemini API key in Settings → AI Connection to scan photos automatically.' } };
      }
    }
  }

  if (hasPersonalGeminiKey()) {
    try {
      const result = await directGeminiScan(imageDataUrl);
      return { data: { provider: 'gemini', result } };
    } catch (err) {
      return {
        error: {
          code: 'GEMINI_ERROR',
          message: err instanceof Error ? err.message : 'Gemini Vision scan failed.',
        },
      };
    }
  }

  return {
    error: {
      code: 'OFFLINE_MODE',
      message: 'To scan photos automatically with AI, add your free Gemini API key in Settings → AI Connection (or tap ingredients below manually).',
    },
  };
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
  const base = getActiveApiBase();
  if (base) {
    try {
      const res = await fetch(`${base}/api/ai/recipe`, {
        method: 'POST',
        headers: await authHeaders(),
        body: JSON.stringify(params),
      });
      const json = await res.json();
      if (res.ok) {
        const r = json.recipe;
        return {
          provider: json.provider,
          recipe: {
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
          },
        };
      }
      if (!hasPersonalGeminiKey()) {
        return { error: { code: json.error || 'AI_ERROR', message: json.message || 'AI server returned an error.' } };
      }
    } catch {
      if (!hasPersonalGeminiKey()) {
        return { error: { code: 'OFFLINE_MODE', message: 'Showing curated library matches — add a Gemini key in Settings → AI Connection for custom AI recipes.' } };
      }
    }
  }

  if (hasPersonalGeminiKey()) {
    try {
      const recipe = await directGeminiRecipe(params);
      return { recipe, provider: 'gemini' };
    } catch (err) {
      return { error: { code: 'GEMINI_ERROR', message: err instanceof Error ? err.message : 'Gemini recipe generation failed.' } };
    }
  }

  return {
    error: {
      code: 'OFFLINE_MODE',
      message: 'Showing curated library matches — add a free Gemini API key in Settings → AI Connection for custom AI recipes.',
    },
  };
}

export async function sendAssistantChatApi(params: {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  context: string;
  language: Language;
}): Promise<{ reply?: string; provider?: string; error?: ApiError }> {
  const base = getActiveApiBase();
  if (base) {
    try {
      const res = await fetch(`${base}/api/ai/chat`, {
        method: 'POST',
        headers: await authHeaders(),
        body: JSON.stringify(params),
      });
      const json = await res.json();
      if (res.ok) return { reply: String(json.reply || ''), provider: json.provider };
      if (!hasPersonalGeminiKey()) {
        return { error: { code: json.error || 'AI_ERROR', message: json.message || 'AI server returned an error.' } };
      }
    } catch {
      if (!hasPersonalGeminiKey()) {
        return { error: { code: 'OFFLINE_MODE', message: 'Offline mode active.' } };
      }
    }
  }

  if (hasPersonalGeminiKey()) {
    try {
      const reply = await directGeminiChat(params);
      return { reply, provider: 'gemini' };
    } catch (err) {
      return { error: { code: 'GEMINI_ERROR', message: err instanceof Error ? err.message : 'Gemini chat failed.' } };
    }
  }

  return {
    error: {
      code: 'OFFLINE_MODE',
      message: 'Offline Kitchen Helper active.',
    },
  };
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

export function buildInternetVideoLinks(query: string, lang: Language = 'en') {
  const suffix = lang === 'hi' ? 'recipe in hindi' : lang === 'as' ? 'recipe assamese' : 'recipe';
  const cleaned = query.trim();
  const full = cleaned.toLowerCase().includes('recipe') ? cleaned : `${cleaned} ${suffix}`;
  return {
    youtube: `https://www.youtube.com/results?search_query=${encodeURIComponent(full)}`,
    shorts: `https://www.youtube.com/results?search_query=${encodeURIComponent(full + ' shorts')}`,
    googleVideos: `https://www.google.com/search?tbm=vid&q=${encodeURIComponent(full)}`,
    instagram: `https://www.google.com/search?q=${encodeURIComponent(`site:instagram.com/reel ${full}`)}`,
    facebook: `https://www.google.com/search?q=${encodeURIComponent(`site:facebook.com/watch ${full}`)}`,
  };
}

export async function searchCookingVideosApi(
  query: string,
  lang: Language = 'en',
): Promise<{ videos?: CookingVideoItem[]; youtubeSearchUrl: string; error?: ApiError }> {
  const youtubeSearchUrl = buildYouTubeSearchUrl(query, lang);
  const suffix = lang === 'hi' ? 'recipe in hindi' : lang === 'as' ? 'recipe assamese' : 'recipe';
  const fullQuery = query.toLowerCase().includes('recipe') ? query : `${query} ${suffix}`;
  const base = getActiveApiBase();

  if (base) {
    try {
      const res = await fetch(
        `${base}/api/videos/search?q=${encodeURIComponent(fullQuery)}&lang=${encodeURIComponent(lang)}`,
      );
      const json = await res.json();
      if (res.ok && Array.isArray(json.videos)) {
        return { videos: json.videos, youtubeSearchUrl };
      }
      if (!hasPersonalYoutubeKey()) {
        return {
          youtubeSearchUrl: json.youtubeSearchUrl || youtubeSearchUrl,
          error: {
            code: json.error || 'OFFLINE_MODE',
            message: 'Tap any platform below (YouTube, Shorts, Google Videos, Instagram Reels, Facebook) to watch real cooking videos!',
          },
        };
      }
    } catch {
      if (!hasPersonalYoutubeKey()) {
        return {
          youtubeSearchUrl,
          error: {
            code: 'OFFLINE_MODE',
            message: 'Tap any platform below to watch real videos across the internet, or add a free YouTube API key in Settings → AI Connection for in-app playback.',
          },
        };
      }
    }
  }

  if (hasPersonalYoutubeKey()) {
    try {
      const videos = await directYoutubeSearch(fullQuery, lang, 12);
      return { videos, youtubeSearchUrl };
    } catch (err) {
      return {
        youtubeSearchUrl,
        error: {
          code: 'YOUTUBE_ERROR',
          message: err instanceof Error ? err.message : 'YouTube API request failed.',
        },
      };
    }
  }

  return {
    youtubeSearchUrl,
    error: {
      code: 'OFFLINE_MODE',
      message: 'Tap any platform below (YouTube, Shorts, Google Videos, Instagram Reels, Facebook) to search the whole internet — or add a YouTube Data API key in Settings → AI Connection for in-app video playback!',
    },
  };
}
