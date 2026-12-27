import type { IngredientCategory, Language, Recipe } from '../types';
import { loadLocal, saveLocal } from './storage';

const KEY_STORAGE = 'ai_config';

export interface LocalAiConfig {
  serverUrl: string;
  geminiApiKey: string;
  geminiModel: string;
  youtubeApiKey: string;
}

const DEFAULT_CONFIG: LocalAiConfig = {
  serverUrl: '',
  geminiApiKey: '',
  geminiModel: 'gemini-2.5-flash',
  youtubeApiKey: '',
};

export function getLocalAiConfig(): LocalAiConfig {
  const saved = loadLocal<Partial<LocalAiConfig>>(KEY_STORAGE, {});
  return {
    serverUrl: (saved.serverUrl || '').trim().replace(/\/$/, ''),
    geminiApiKey: (saved.geminiApiKey || '').trim(),
    geminiModel: (saved.geminiModel || DEFAULT_CONFIG.geminiModel).trim(),
    youtubeApiKey: (saved.youtubeApiKey || '').trim(),
  };
}

export function saveLocalAiConfig(cfg: Partial<LocalAiConfig>): LocalAiConfig {
  const next = { ...getLocalAiConfig(), ...cfg };
  next.serverUrl = next.serverUrl.trim().replace(/\/$/, '');
  next.geminiApiKey = next.geminiApiKey.trim();
  next.youtubeApiKey = next.youtubeApiKey.trim();
  saveLocal(KEY_STORAGE, next);
  return next;
}

export function hasPersonalGeminiKey(): boolean {
  const key = getLocalAiConfig().geminiApiKey;
  return Boolean(key && key.length > 12);
}

export function hasPersonalYoutubeKey(): boolean {
  const key = getLocalAiConfig().youtubeApiKey;
  return Boolean(key && key.length > 12);
}

function extractJson(text: string): Record<string, unknown> {
  const cleaned = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').trim();
  return JSON.parse(cleaned) as Record<string, unknown>;
}

export async function callDirectGemini(parts: unknown[], jsonMode = false): Promise<string> {
  const { geminiApiKey, geminiModel } = getLocalAiConfig();
  if (!geminiApiKey) throw new Error('NO_KEY');

  const model = geminiModel || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiApiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: 0.45,
        ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    let msg = `Gemini API error (${res.status})`;
    try {
      const parsed = JSON.parse(errText) as { error?: { message?: string } };
      if (parsed.error?.message) msg = parsed.error.message;
    } catch {
      // keep generic msg
    }
    throw new Error(msg);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Gemini returned an empty response.');
  return text;
}

export async function testGeminiConnection(apiKey: string, model = 'gemini-2.5-flash'): Promise<{ ok: boolean; message: string }> {
  if (!apiKey.trim()) return { ok: false, message: 'Please enter your Gemini API key first.' };
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: 'Reply with exactly: OK' }] }],
      }),
    });
    if (!res.ok) {
      const t = await res.text().catch(() => '');
      return { ok: false, message: `Connection failed (${res.status}): ${t.slice(0, 120)}` };
    }
    return { ok: true, message: `Connected successfully using ${model}!` };
  } catch {
    return { ok: false, message: 'Network error — check your internet connection.' };
  }
}

export async function directGeminiScan(imageDataUrl: string): Promise<{
  ingredients: Array<{ name: string; confidence?: number; category: IngredientCategory; estimatedQuantity?: string }>;
  dishSummary: string;
  notes: string;
}> {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(imageDataUrl.trim());
  if (!match) throw new Error('Invalid image format. Please choose a JPEG, PNG, or WebP photo.');
  const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  const base64 = match[2];

  const prompt = `Identify visible edible food ingredients in this photo.
Return STRICT JSON:
{
  "ingredients": [
    { "name": "string", "confidence": 0.0-1.0, "category": "Vegetables|Fruits|Dairy|Grains|Spices|Meat|Seafood|Bakery|Other", "estimatedQuantity": "string" }
  ],
  "dishSummary": "short neutral description",
  "notes": "string"
}
If no food is visible, return empty ingredients array and explain in notes.`;

  const raw = await callDirectGemini([{ text: prompt }, { inline_data: { mime_type: mimeType, data: base64 } }], true);
  const parsed = extractJson(raw);
  return {
    ingredients: Array.isArray(parsed.ingredients)
      ? (parsed.ingredients as Array<{ name: string; confidence?: number; category: IngredientCategory; estimatedQuantity?: string }>)
      : [],
    dishSummary: String(parsed.dishSummary || 'Analysis complete.'),
    notes: String(parsed.notes || ''),
  };
}

export async function directGeminiRecipe(params: {
  ingredients: string[];
  cuisine: string;
  mealType: string;
  maxMinutes: number;
  difficulty: string;
  diet: string;
  allergies: string[];
  servings: number;
  language: Language;
}): Promise<Recipe> {
  const langLabel = params.language === 'hi' ? 'Hindi' : params.language === 'as' ? 'Assamese' : 'English';
  const prompt = `You are a professional chef. Create ONE delicious, practical recipe matching:
- Available ingredients: ${params.ingredients.join(', ') || 'chef choice'}
- Cuisine: ${params.cuisine}
- Meal type: ${params.mealType}
- Max total time: ${params.maxMinutes} minutes
- Difficulty: ${params.difficulty}
- Diet: ${params.diet}
- Avoid allergens: ${params.allergies.join(', ') || 'none'}
- Servings: ${params.servings}
- Language: ${langLabel}

Return STRICT JSON:
{
  "title": "string",
  "description": "string",
  "cuisine": "string",
  "mealType": "Breakfast|Lunch|Dinner|Snack|Dessert",
  "dietType": "Vegetarian|Non-Vegetarian|Vegan",
  "difficulty": "Easy|Medium|Hard",
  "prepTimeMin": number,
  "cookTimeMin": number,
  "servings": number,
  "ingredients": [{ "name": "string", "quantity": number, "unit": "string", "category": "Vegetables|Fruits|Dairy|Grains|Spices|Meat|Seafood|Bakery|Other" }],
  "steps": [{ "stepNumber": number, "instruction": "string", "tip": "string", "timerSeconds": number|null }],
  "substitutions": [{ "original": "string", "substitute": "string" }],
  "allergens": ["string"],
  "nutritionEstimate": { "calories": number, "protein": number, "carbs": number, "fat": number, "fiber": number, "source": "Gemini rough estimate per serving — not medical advice" }
}`;

  const raw = await callDirectGemini([{ text: prompt }], true);
  const r = extractJson(raw);
  return {
    id: `ai-${Date.now()}`,
    slug: `ai-${Date.now()}`,
    title: String(r.title || 'Custom Kitchen AI Dish'),
    description: String(r.description || ''),
    imageUrl: '/images/hero-ingredients.jpg',
    cuisine: String(r.cuisine || params.cuisine),
    mealType: (r.mealType as Recipe['mealType']) || 'Dinner',
    dietType: (r.dietType as Recipe['dietType']) || 'Vegetarian',
    difficulty: (r.difficulty as Recipe['difficulty']) || 'Easy',
    prepTimeMin: Number(r.prepTimeMin || 10),
    cookTimeMin: Number(r.cookTimeMin || 20),
    servings: Number(r.servings || params.servings),
    ingredients: Array.isArray(r.ingredients) ? (r.ingredients as Recipe['ingredients']) : [],
    steps: Array.isArray(r.steps) ? (r.steps as Recipe['steps']) : [],
    substitutions: Array.isArray(r.substitutions) ? (r.substitutions as Recipe['substitutions']) : [],
    allergens: Array.isArray(r.allergens) ? (r.allergens as string[]) : [],
    nutritionEstimate: (r.nutritionEstimate as Recipe['nutritionEstimate']) || {
      calories: 380,
      protein: 14,
      carbs: 45,
      fat: 14,
      fiber: 5,
      source: 'AI rough estimate — not medical advice',
    },
    tags: ['ai-generated'],
    popularity: 85,
    rating: 5,
    reviewCount: 0,
    isAiGenerated: true,
    createdAt: new Date().toISOString(),
  };
}

export async function directGeminiChat(params: {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  context: string;
  language: Language;
}): Promise<string> {
  const langLabel = params.language === 'hi' ? 'Hindi (or Hinglish if user writes Hinglish)' : params.language === 'as' ? 'Assamese' : 'English';
  const system = `You are Kitchen AI, a warm, helpful expert chef assistant.
Give clear, practical cooking steps, exact timings, and ingredient substitutions.
Respond in ${langLabel}. Do not give medical advice.
User kitchen context: ${params.context}`;
  const convo = params.messages
    .slice(-12)
    .map((m) => `${m.role === 'assistant' ? 'Assistant' : 'User'}: ${m.content.slice(0, 1000)}`)
    .join('\n');
  return callDirectGemini([{ text: `${system}\n\n${convo}\n\nAssistant:` }], false);
}

export interface DishIdeaItem {
  title: string;
  subtitle: string;
  cuisine: string;
  timeMin: number;
}

export async function directGeminiDishIdeas(ingredients: string[], lang: Language): Promise<DishIdeaItem[]> {
  const langLabel = lang === 'hi' ? 'Hindi or Hinglish' : lang === 'as' ? 'Assamese' : 'English';
  const prompt = `A home cook in India has these exact ingredients at home: ${ingredients.join(', ')}.
List 8 practical, real, delicious dishes they can make using these ingredients (assume basic pantry salt, oil, water, common spices).
Write short titles and 1-line descriptions in ${langLabel}.
Return STRICT JSON:
{ "dishes": [{ "title": "string", "subtitle": "string", "cuisine": "string", "timeMin": number }] }`;

  const raw = await callDirectGemini([{ text: prompt }], true);
  const parsed = extractJson(raw);
  return Array.isArray(parsed.dishes) ? (parsed.dishes as DishIdeaItem[]) : [];
}

export interface DirectYoutubeVideoResult {
  id: string;
  title: string;
  channel: string;
  thumbnailUrl: string;
  publishedAt: string;
  duration: string;
  durationSeconds: number;
  language: string;
  source: 'YouTube';
  description: string;
  isEmbeddable: boolean;
  embedUrl: string;
  watchUrl: string;
}

function parseIsoDuration(iso?: string): { text: string; seconds: number } {
  if (!iso) return { text: '', seconds: 0 };
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i.exec(iso);
  if (!m) return { text: '', seconds: 0 };
  const h = Number(m[1] || 0);
  const min = Number(m[2] || 0);
  const sec = Number(m[3] || 0);
  const seconds = h * 3600 + min * 60 + sec;
  const text =
    h > 0
      ? `${h}:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
      : `${min}:${String(sec).padStart(2, '0')}`;
  return { text, seconds };
}

export async function directYoutubeSearch(
  query: string,
  lang: string = 'en',
  maxResults = 12,
  options?: { duration?: 'any' | 'short' | 'medium' | 'long'; pageToken?: string },
): Promise<{ videos: DirectYoutubeVideoResult[]; nextPageToken?: string }> {
  const { youtubeApiKey } = getLocalAiConfig();
  if (!youtubeApiKey) throw new Error('NO_YT_KEY');
  const ytUrl = new URL('https://www.googleapis.com/youtube/v3/search');
  ytUrl.searchParams.set('part', 'snippet');
  ytUrl.searchParams.set('type', 'video');
  ytUrl.searchParams.set('maxResults', String(Math.min(25, Math.max(1, maxResults))));
  ytUrl.searchParams.set('safeSearch', 'strict');
  ytUrl.searchParams.set('q', query);
  if (options?.duration && options.duration !== 'any') {
    ytUrl.searchParams.set('videoDuration', options.duration);
  }
  if (options?.pageToken) {
    ytUrl.searchParams.set('pageToken', options.pageToken);
  }
  if (['en', 'hi', 'as'].includes(lang)) {
    ytUrl.searchParams.set('relevanceLanguage', lang);
  }
  ytUrl.searchParams.set('key', youtubeApiKey);
  const res = await fetch(ytUrl.toString());
  if (!res.ok) throw new Error(`YouTube API error (${res.status})`);
  const json = (await res.json()) as {
    nextPageToken?: string;
    items?: Array<{
      id?: { videoId?: string };
      snippet?: {
        title?: string;
        description?: string;
        channelTitle?: string;
        thumbnails?: { high?: { url?: string }; medium?: { url?: string } };
        publishedAt?: string;
      };
    }>;
  };
  const baseItems = (json.items || []).filter((it) => it.id?.videoId);
  const ids = baseItems.map((it) => it.id!.videoId!).join(',');

  // Fetch exact durations & embeddability flags
  const detailsMap = new Map<string, { duration: string; durationSeconds: number; isEmbeddable: boolean }>();
  if (ids) {
    try {
      const detailUrl = new URL('https://www.googleapis.com/youtube/v3/videos');
      detailUrl.searchParams.set('part', 'contentDetails,status');
      detailUrl.searchParams.set('id', ids);
      detailUrl.searchParams.set('key', youtubeApiKey);
      const dRes = await fetch(detailUrl.toString());
      if (dRes.ok) {
        const dJson = (await dRes.json()) as {
          items?: Array<{
            id?: string;
            contentDetails?: { duration?: string };
            status?: { embeddable?: boolean };
          }>;
        };
        for (const d of dJson.items || []) {
          if (!d.id) continue;
          const parsed = parseIsoDuration(d.contentDetails?.duration);
          detailsMap.set(d.id, {
            duration: parsed.text,
            durationSeconds: parsed.seconds,
            isEmbeddable: d.status?.embeddable !== false,
          });
        }
      }
    } catch {
      // Keep snippet results even if details lookup fails
    }
  }

  const videos: DirectYoutubeVideoResult[] = baseItems.map((it) => {
    const id = it.id!.videoId!;
    const detail = detailsMap.get(id);
    return {
      id,
      title: it.snippet?.title || 'Cooking Video',
      channel: it.snippet?.channelTitle || 'YouTube',
      thumbnailUrl: it.snippet?.thumbnails?.high?.url || it.snippet?.thumbnails?.medium?.url || '',
      publishedAt: it.snippet?.publishedAt || '',
      duration: detail?.duration || '',
      durationSeconds: detail?.durationSeconds || 0,
      language: lang === 'all' ? 'en' : lang,
      source: 'YouTube',
      description: it.snippet?.description || '',
      isEmbeddable: detail ? detail.isEmbeddable : true,
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
      watchUrl: `https://www.youtube.com/watch?v=${id}`,
    };
  });

  return { videos, nextPageToken: json.nextPageToken };
}
