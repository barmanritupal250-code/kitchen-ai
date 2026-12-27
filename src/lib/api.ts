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
  duration?: string;
  durationSeconds?: number;
  language?: string;
  source?: 'YouTube' | 'Web' | 'Other';
  description?: string;
  isEmbeddable?: boolean;
  embedUrl?: string;
  watchUrl: string;
}

export interface VideoSearchOptions {
  duration?: 'any' | 'short' | 'medium' | 'long';
  source?: 'all' | 'youtube' | 'web';
  pageToken?: string;
  maxResults?: number;
  style?: 'any' | 'beginner' | 'quick';
}

export interface VideoSearchResponse {
  videos?: CookingVideoItem[];
  nextPageToken?: string;
  youtubeSearchUrl: string;
  youtubeConfigured?: boolean;
  webVideoConfigured?: boolean;
  cached?: boolean;
  error?: ApiError;
}

const clientVideoCache = new Map<string, { res: VideoSearchResponse; expiresAt: number }>();

export function isAnyVideoApiConfigured(): boolean {
  return Boolean(getActiveApiBase() || hasPersonalYoutubeKey());
}

export function buildYouTubeSearchUrl(query: string, lang: string = 'en'): string {
  const suffix =
    lang === 'hi' ? 'recipe in hindi' : lang === 'as' ? 'recipe assamese' : lang === 'all' ? 'recipe' : 'recipe';
  const cleaned = query.trim();
  const full = cleaned.toLowerCase().includes('recipe') ? cleaned : `${cleaned} ${suffix}`;
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(full)}`;
}

export function buildInternetVideoLinks(query: string, lang: string = 'en') {
  const suffix =
    lang === 'hi' ? 'recipe in hindi' : lang === 'as' ? 'recipe assamese' : 'recipe';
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
  lang: string = 'en',
  options?: VideoSearchOptions,
): Promise<VideoSearchResponse> {
  const youtubeSearchUrl = buildYouTubeSearchUrl(query, lang);
  const langSuffix =
    lang === 'hi' ? 'recipe in hindi' : lang === 'as' ? 'recipe assamese' : lang === 'other' ? 'cooking recipe' : 'recipe';
  const styleSuffix =
    options?.style === 'beginner'
      ? ' easy for beginners'
      : options?.style === 'quick'
        ? ' quick 15 minute'
        : '';
  const cleaned = query.trim();
  const fullQuery = `${cleaned.toLowerCase().includes('recipe') ? cleaned : `${cleaned} ${langSuffix}`}${styleSuffix}`.trim();

  const duration = options?.duration || 'any';
  const source = options?.source || 'all';
  const pageToken = options?.pageToken || '';
  const maxResults = options?.maxResults || 12;

  const cacheKey = `${fullQuery.toLowerCase()}|${lang}|${duration}|${source}|${pageToken}|${maxResults}`;
  const cached = clientVideoCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return { ...cached.res, cached: true };
  }

  const base = getActiveApiBase();
  if (base) {
    try {
      const url = new URL(`${base}/api/videos/search`);
      url.searchParams.set('q', fullQuery);
      url.searchParams.set('lang', lang);
      url.searchParams.set('duration', duration);
      url.searchParams.set('source', source);
      url.searchParams.set('maxResults', String(maxResults));
      if (pageToken) url.searchParams.set('pageToken', pageToken);

      const res = await fetch(url.toString());
      const json = await res.json();
      if (res.ok && Array.isArray(json.videos)) {
        const result: VideoSearchResponse = {
          videos: json.videos as CookingVideoItem[],
          nextPageToken: json.nextPageToken,
          youtubeSearchUrl,
          youtubeConfigured: json.youtubeConfigured,
          webVideoConfigured: json.webVideoConfigured,
          cached: json.cached,
        };
        if (result.videos && result.videos.length > 0) {
          clientVideoCache.set(cacheKey, { res: result, expiresAt: Date.now() + 5 * 60_000 });
        }
        return result;
      }
      if (!hasPersonalYoutubeKey()) {
        return {
          youtubeSearchUrl: json.youtubeSearchUrl || youtubeSearchUrl,
          youtubeConfigured: json.youtubeConfigured ?? false,
          webVideoConfigured: json.webVideoConfigured ?? false,
          error: {
            code: json.error || 'VIDEO_API_UNAVAILABLE',
            message:
              json.message ||
              'Connect YouTube Data API v3 on the server (or in Settings → AI Connection) for live in-app video results.',
          },
        };
      }
    } catch {
      if (!hasPersonalYoutubeKey()) {
        return {
          youtubeSearchUrl,
          youtubeConfigured: false,
          webVideoConfigured: false,
          error: {
            code: 'OFFLINE_MODE',
            message:
              'Backend video API is unreachable right now. Add a YouTube Data API v3 key in Settings → AI Connection or open direct search links below.',
          },
        };
      }
    }
  }

  if (hasPersonalYoutubeKey() && (source === 'all' || source === 'youtube')) {
    try {
      const { videos, nextPageToken } = await directYoutubeSearch(fullQuery, lang, maxResults, {
        duration,
        pageToken: pageToken || undefined,
      });
      const result: VideoSearchResponse = {
        videos,
        nextPageToken,
        youtubeSearchUrl,
        youtubeConfigured: true,
        webVideoConfigured: false,
      };
      if (videos.length > 0) {
        clientVideoCache.set(cacheKey, { res: result, expiresAt: Date.now() + 5 * 60_000 });
      }
      return result;
    } catch (err) {
      return {
        youtubeSearchUrl,
        youtubeConfigured: true,
        webVideoConfigured: false,
        error: {
          code: 'YOUTUBE_ERROR',
          message: err instanceof Error ? err.message : 'YouTube API request failed.',
        },
      };
    }
  }

  return {
    youtubeSearchUrl,
    youtubeConfigured: hasPersonalYoutubeKey(),
    webVideoConfigured: false,
    error: {
      code: 'VIDEO_API_NOT_CONFIGURED',
      message:
        'Live in-app video search requires a YouTube Data API v3 key (server .env or Settings → AI Connection). Until configured, use the real external search links below — no fake videos are shown.',
    },
  };
}
