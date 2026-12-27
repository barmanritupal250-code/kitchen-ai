/**
 * Kitchen AI — Secure Server-Side API Proxy
 *
 * Run with: node --experimental-strip-types server/index.ts
 * Never expose GEMINI_API_KEY, OPENAI_API_KEY, or SUPABASE_SERVICE_ROLE_KEY in frontend code.
 *
 * Endpoints:
 *   GET  /api/health        -> service & AI provider configuration status
 *   GET  /api/videos/search -> real cooking video search via YouTube Data API v3
 *   POST /api/ai/scan       -> ingredient recognition via Vision API (Gemini / OpenAI)
 *   POST /api/ai/recipe     -> structured AI recipe generation
 *   POST /api/ai/chat       -> conversational AI cooking assistant
 *   POST /api/ai/meal-plan  -> weekly AI meal plan generator
 */

import http from 'node:http';
import crypto from 'node:crypto';

const PORT = Number(process.env.PORT || 8787);
const AI_PROVIDER = (process.env.AI_PROVIDER || 'gemini').toLowerCase();
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';
const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY || '';
const BRAVE_SEARCH_API_KEY = process.env.BRAVE_SEARCH_API_KEY || '';
const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || '';
const CORS_ORIGINS = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost,capacitor://localhost')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const RATE_WINDOW_MS = Number(process.env.RATE_LIMIT_WINDOW_MS || 60_000);
const RATE_MAX = Number(process.env.RATE_LIMIT_MAX_REQUESTS || 30);
const VIDEO_CACHE_TTL_MS = Number(process.env.VIDEO_CACHE_TTL_MS || 10 * 60_000);
const MAX_BODY_BYTES = 8 * 1024 * 1024; // 8 MB for base64 food images

const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const videoCache = new Map<string, { payload: unknown; expiresAt: number }>();

function formatIsoDuration(iso?: string): { text: string; seconds: number } {
  if (!iso) return { text: '', seconds: 0 };
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i.exec(iso);
  if (!m) return { text: '', seconds: 0 };
  const h = Number(m[1] || 0);
  const min = Number(m[2] || 0);
  const sec = Number(m[3] || 0);
  const total = h * 3600 + min * 60 + sec;
  const text =
    h > 0
      ? `${h}:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
      : `${min}:${String(sec).padStart(2, '0')}`;
  return { text, seconds: total };
}

function isKeySet(key: string): boolean {
  return Boolean(key && !key.startsWith('YOUR_') && key.length > 10);
}

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_MAX) return false;
  entry.count += 1;
  return true;
}

function getCorsHeaders(origin?: string): Record<string, string> {
  const allowed = origin && CORS_ORIGINS.includes(origin) ? origin : CORS_ORIGINS[0] || '*';
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  };
}

function sendJson(res: http.ServerResponse, status: number, payload: unknown, origin?: string) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    ...getCorsHeaders(origin),
  });
  res.end(body);
}

function isAiConfigured(): boolean {
  if (AI_PROVIDER === 'openai') return Boolean(OPENAI_API_KEY && !OPENAI_API_KEY.startsWith('YOUR_'));
  return Boolean(GEMINI_API_KEY && !GEMINI_API_KEY.startsWith('YOUR_'));
}

async function readJsonBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

async function verifySupabaseJwt(authHeader?: string): Promise<{ id: string; email?: string } | null> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !authHeader?.startsWith('Bearer ')) return null;
  try {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: authHeader,
      },
    });
    if (!r.ok) return null;
    const data = (await r.json()) as { id?: string; email?: string };
    return data.id ? { id: data.id, email: data.email } : null;
  } catch {
    return null;
  }
}

async function callGemini(parts: unknown[], jsonMode = false): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
  const body: Record<string, unknown> = {
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature: 0.4,
      ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
    },
  };
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    const errText = await r.text();
    throw new Error(`GEMINI_HTTP_${r.status}: ${errText.slice(0, 240)}`);
  }
  const data = (await r.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('GEMINI_EMPTY_RESPONSE');
  return text;
}

async function callOpenAI(messages: unknown[], jsonMode = false): Promise<string> {
  const r = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      messages,
      temperature: 0.4,
      ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
    }),
  });
  if (!r.ok) {
    const errText = await r.text();
    throw new Error(`OPENAI_HTTP_${r.status}: ${errText.slice(0, 240)}`);
  }
  const data = (await r.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error('OPENAI_EMPTY_RESPONSE');
  return text;
}

function sanitizeImageDataUrl(dataUrl: unknown): { mimeType: string; base64: string } | null {
  if (typeof dataUrl !== 'string') return null;
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!match) return null;
  return { mimeType: match[1] === 'image/jpg' ? 'image/jpeg' : match[1], base64: match[2] };
}

function extractJson(text: string): unknown {
  const cleaned = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').trim();
  return JSON.parse(cleaned);
}

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin;
  const urlPath = (req.url || '/').split('?')[0];

  if (req.method === 'OPTIONS') {
    res.writeHead(204, getCorsHeaders(origin));
    res.end();
    return;
  }

  if (req.method === 'GET' && urlPath === '/api/health') {
    sendJson(res, 200, {
      status: 'ok',
      service: 'kitchen-ai-api',
      aiConfigured: isAiConfigured(),
      provider: isAiConfigured() ? AI_PROVIDER : null,
      youtubeConfigured: isKeySet(YOUTUBE_API_KEY),
      webVideoConfigured: isKeySet(BRAVE_SEARCH_API_KEY),
      supabaseAuthConfigured: Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && !SUPABASE_URL.includes('YOUR_')),
      timestamp: new Date().toISOString(),
    }, origin);
    return;
  }

  // Real Cooking Video Search (YouTube Data API v3 + optional Brave Web Video Search)
  if (req.method === 'GET' && urlPath === '/api/videos/search') {
    const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
    if (!checkRateLimit(`video:${ip}`)) {
      sendJson(res, 429, { error: 'RATE_LIMITED', message: 'Too many video searches. Please wait a minute and try again.' }, origin);
      return;
    }

    const parsedUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
    const query = (parsedUrl.searchParams.get('q') || '').trim().slice(0, 140);
    const lang = (parsedUrl.searchParams.get('lang') || 'all').slice(0, 8);
    const duration = (parsedUrl.searchParams.get('duration') || 'any').slice(0, 10);
    const sourceFilter = (parsedUrl.searchParams.get('source') || 'all').slice(0, 10);
    const pageToken = (parsedUrl.searchParams.get('pageToken') || '').trim().slice(0, 100);
    const maxResults = Math.min(20, Math.max(1, Number(parsedUrl.searchParams.get('maxResults') || 12)));

    if (!query) {
      sendJson(res, 400, { error: 'MISSING_QUERY', message: 'Provide a recipe, cuisine, or ingredient query (?q=...).' }, origin);
      return;
    }

    const hasYt = isKeySet(YOUTUBE_API_KEY);
    const hasWeb = isKeySet(BRAVE_SEARCH_API_KEY);

    if (!hasYt && !hasWeb) {
      sendJson(res, 503, {
        error: 'VIDEO_PROVIDERS_NOT_CONFIGURED',
        message: 'Set YOUTUBE_API_KEY (and optionally BRAVE_SEARCH_API_KEY) on the server to enable live in-app cooking video search.',
        youtubeConfigured: false,
        webVideoConfigured: false,
        youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
      }, origin);
      return;
    }

    const cacheKey = `${query.toLowerCase()}|${lang}|${duration}|${sourceFilter}|${pageToken}|${maxResults}`;
    const cached = videoCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      sendJson(res, 200, { ...(cached.payload as Record<string, unknown>), cached: true }, origin);
      return;
    }

    const videos: Array<Record<string, unknown>> = [];
    let nextPageToken: string | undefined;
    const errors: string[] = [];

    if (hasYt && (sourceFilter === 'all' || sourceFilter === 'youtube')) {
      try {
        const ytUrl = new URL('https://www.googleapis.com/youtube/v3/search');
        ytUrl.searchParams.set('part', 'snippet');
        ytUrl.searchParams.set('type', 'video');
        ytUrl.searchParams.set('maxResults', String(maxResults));
        ytUrl.searchParams.set('safeSearch', 'strict');
        ytUrl.searchParams.set('q', query);
        if (['short', 'medium', 'long'].includes(duration)) ytUrl.searchParams.set('videoDuration', duration);
        if (pageToken) ytUrl.searchParams.set('pageToken', pageToken);
        if (['en', 'hi', 'as'].includes(lang)) ytUrl.searchParams.set('relevanceLanguage', lang);
        ytUrl.searchParams.set('key', YOUTUBE_API_KEY);

        const ytRes = await fetch(ytUrl.toString());
        if (!ytRes.ok) throw new Error(`YOUTUBE_HTTP_${ytRes.status}`);
        const ytJson = (await ytRes.json()) as {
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
        nextPageToken = ytJson.nextPageToken;
        const baseItems = (ytJson.items || []).filter((it) => it.id?.videoId);
        const ids = baseItems.map((it) => it.id!.videoId!).join(',');

        const detailsMap = new Map<string, { duration: string; durationSeconds: number; isEmbeddable: boolean }>();
        if (ids) {
          const detailUrl = new URL('https://www.googleapis.com/youtube/v3/videos');
          detailUrl.searchParams.set('part', 'contentDetails,status');
          detailUrl.searchParams.set('id', ids);
          detailUrl.searchParams.set('key', YOUTUBE_API_KEY);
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
              const dur = formatIsoDuration(d.contentDetails?.duration);
              detailsMap.set(d.id, {
                duration: dur.text,
                durationSeconds: dur.seconds,
                isEmbeddable: d.status?.embeddable !== false,
              });
            }
          }
        }

        for (const it of baseItems) {
          const id = it.id!.videoId!;
          const d = detailsMap.get(id);
          videos.push({
            id,
            title: it.snippet?.title || 'Cooking Video',
            channel: it.snippet?.channelTitle || 'YouTube',
            thumbnailUrl: it.snippet?.thumbnails?.high?.url || it.snippet?.thumbnails?.medium?.url || '',
            publishedAt: it.snippet?.publishedAt || '',
            duration: d?.duration || '',
            durationSeconds: d?.durationSeconds || 0,
            language: lang === 'all' ? 'en' : lang,
            source: 'YouTube',
            description: it.snippet?.description || '',
            isEmbeddable: d ? d.isEmbeddable : true,
            embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
            watchUrl: `https://www.youtube.com/watch?v=${id}`,
          });
        }
      } catch (err) {
        console.error('YouTube search error:', err instanceof Error ? err.message : err);
        errors.push('YouTube search failed.');
      }
    }

    if (hasWeb && !pageToken && (sourceFilter === 'all' || sourceFilter === 'web')) {
      try {
        const braveUrl = new URL('https://api.search.brave.com/res/v1/videos/search');
        braveUrl.searchParams.set('q', query);
        braveUrl.searchParams.set('count', '8');
        braveUrl.searchParams.set('safesearch', 'strict');
        const bRes = await fetch(braveUrl.toString(), {
          headers: { 'X-Subscription-Token': BRAVE_SEARCH_API_KEY, Accept: 'application/json' },
        });
        if (!bRes.ok) throw new Error(`BRAVE_HTTP_${bRes.status}`);
        const bJson = (await bRes.json()) as {
          results?: Array<{
            url?: string;
            title?: string;
            description?: string;
            age?: string;
            meta_url?: { hostname?: string };
            thumbnail?: { src?: string };
            video?: { duration?: string; creator?: string; publisher?: string };
          }>;
        };
        for (const r of bJson.results || []) {
          if (!r.url) continue;
          const isYt = /youtube\.com|youtu\.be/i.test(r.url);
          if (sourceFilter === 'web' && isYt) continue;
          videos.push({
            id: `web-${crypto.createHash('sha1').update(r.url).digest('hex').slice(0, 12)}`,
            title: r.title || 'Cooking Video',
            channel: r.video?.creator || r.video?.publisher || r.meta_url?.hostname || 'Web',
            thumbnailUrl: r.thumbnail?.src || '',
            publishedAt: r.age || '',
            duration: r.video?.duration || '',
            durationSeconds: 0,
            language: lang === 'all' ? 'en' : lang,
            source: isYt ? 'YouTube' : 'Web',
            description: r.description || '',
            isEmbeddable: false,
            watchUrl: r.url,
          });
        }
      } catch (err) {
        console.error('Brave video search error:', err instanceof Error ? err.message : err);
        errors.push('Web video search failed.');
      }
    }

    const payload = {
      query,
      videos,
      nextPageToken,
      youtubeConfigured: hasYt,
      webVideoConfigured: hasWeb,
      partialErrors: errors.length ? errors : undefined,
      youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
    };

    if (videos.length > 0) {
      videoCache.set(cacheKey, { payload, expiresAt: Date.now() + VIDEO_CACHE_TTL_MS });
      if (videoCache.size > 150) {
        const firstKey = videoCache.keys().next().value;
        if (firstKey) videoCache.delete(firstKey);
      }
    }

    sendJson(res, videos.length === 0 && errors.length ? 502 : 200, payload, origin);
    return;
  }

  // Rate limit AI endpoints
  const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
  if (!checkRateLimit(ip)) {
    sendJson(res, 429, { error: 'RATE_LIMITED', message: 'Too many requests. Please wait a minute and try again.' }, origin);
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 404, { error: 'NOT_FOUND', message: 'Endpoint not found.' }, origin);
    return;
  }

  if (!isAiConfigured()) {
    sendJson(res, 503, {
      error: 'AI_NOT_CONFIGURED',
      message: `No AI API key is configured on the server. Set GEMINI_API_KEY (or OPENAI_API_KEY with AI_PROVIDER=openai) in server environment variables.`,
    }, origin);
    return;
  }

  // Optional Supabase user verification when backend is attached to Supabase
  const authUser = await verifySupabaseJwt(req.headers.authorization);
  const requestId = crypto.randomUUID();

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch (e) {
    const code = e instanceof Error ? e.message : 'BAD_REQUEST';
    sendJson(res, code === 'PAYLOAD_TOO_LARGE' ? 413 : 400, { error: code, message: 'Invalid request body.' }, origin);
    return;
  }

  try {
    if (urlPath === '/api/ai/scan') {
      const image = sanitizeImageDataUrl(body.imageDataUrl);
      if (!image) {
        sendJson(res, 400, { error: 'INVALID_IMAGE', message: 'Provide a valid JPEG, PNG, or WebP base64 image.' }, origin);
        return;
      }

      const prompt = `Analyze this food photo and identify visible edible ingredients.
Return STRICT JSON with schema:
{
  "ingredients": [
    { "name": "string", "confidence": 0.0-1.0, "category": "Vegetables|Fruits|Grains|Spices|Dairy|Meat|Bakery|Other", "estimatedQuantity": "string" }
  ],
  "dishSummary": "string (short neutral observation)",
  "notes": "string"
}
If no food ingredients are visible, return an empty ingredients array and explain in notes. Never guess non-visible ingredients.`;

      const raw =
        AI_PROVIDER === 'openai'
          ? await callOpenAI(
              [
                {
                  role: 'user',
                  content: [
                    { type: 'text', text: prompt },
                    { type: 'image_url', image_url: { url: `data:${image.mimeType};base64,${image.base64}` } },
                  ],
                },
              ],
              true,
            )
          : await callGemini(
              [
                { text: prompt },
                { inline_data: { mime_type: image.mimeType, data: image.base64 } },
              ],
              true,
            );

      sendJson(res, 200, { requestId, userId: authUser?.id ?? null, provider: AI_PROVIDER, result: extractJson(raw) }, origin);
      return;
    }

    if (urlPath === '/api/ai/recipe') {
      const ingredients = Array.isArray(body.ingredients)
        ? body.ingredients.map((i) => String(i).trim().slice(0, 60)).filter(Boolean).slice(0, 25)
        : [];
      const cuisine = String(body.cuisine || 'Indian').slice(0, 40);
      const mealType = String(body.mealType || 'Dinner').slice(0, 30);
      const maxMinutes = Math.min(240, Math.max(5, Number(body.maxMinutes || 40)));
      const difficulty = String(body.difficulty || 'Easy').slice(0, 20);
      const diet = String(body.diet || 'Any').slice(0, 30);
      const allergies = Array.isArray(body.allergies) ? body.allergies.map((a) => String(a).slice(0, 40)).slice(0, 15) : [];
      const servings = Math.min(20, Math.max(1, Number(body.servings || 2)));
      const language = String(body.language || 'en').slice(0, 5);

      const prompt = `You are a professional chef. Create ONE realistic, delicious recipe matching:
- Available ingredients: ${ingredients.join(', ') || 'chef choice'}
- Cuisine: ${cuisine}
- Meal type: ${mealType}
- Max total time: ${maxMinutes} minutes
- Difficulty: ${difficulty}
- Dietary preference: ${diet}
- Avoid allergens: ${allergies.join(', ') || 'none specified'}
- Servings: ${servings}
- Language code: ${language} (write title/description/instructions in English if en, Hindi if hi, Assamese if as).

Return STRICT JSON matching:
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
  "ingredients": [{ "name": "string", "quantity": number, "unit": "string", "category": "Vegetables|Fruits|Grains|Spices|Dairy|Meat|Bakery|Other" }],
  "steps": [{ "stepNumber": number, "instruction": "string", "tip": "string", "timerSeconds": number|null }],
  "substitutions": [{ "original": "string", "substitute": "string" }],
  "allergens": ["string"],
  "nutritionEstimate": { "calories": number, "protein": number, "carbs": number, "fat": number, "fiber": number, "source": "AI rough estimate per serving — not medical or dietary advice" }
}`;

      const raw =
        AI_PROVIDER === 'openai'
          ? await callOpenAI([{ role: 'user', content: prompt }], true)
          : await callGemini([{ text: prompt }], true);

      sendJson(res, 200, { requestId, provider: AI_PROVIDER, recipe: extractJson(raw) }, origin);
      return;
    }

    if (urlPath === '/api/ai/chat') {
      const messages = Array.isArray(body.messages) ? body.messages.slice(-16) : [];
      const userContext = String(body.context || '').slice(0, 1200);
      const language = String(body.language || 'en').slice(0, 5);
      const system = `You are Kitchen AI, a warm, knowledgeable professional cooking assistant.
Respond concisely with practical culinary guidance, exact temperatures/times when helpful, and ingredient substitutions.
Never provide medical advice, guaranteed health cures, or fake nutritional certainties.
Preferred language code: ${language}.
User kitchen context: ${userContext}`;

      const lastText = messages
        .map((m) => `${(m as { role?: string }).role === 'assistant' ? 'Assistant' : 'User'}: ${String((m as { content?: string }).content || '').slice(0, 1000)}`)
        .join('\n');

      const reply =
        AI_PROVIDER === 'openai'
          ? await callOpenAI([
              { role: 'system', content: system },
              ...messages.map((m) => ({
                role: (m as { role?: string }).role === 'assistant' ? 'assistant' : 'user',
                content: String((m as { content?: string }).content || '').slice(0, 1000),
              })),
            ])
          : await callGemini([{ text: `${system}\n\nConversation:\n${lastText}\n\nAssistant:` }]);

      sendJson(res, 200, { requestId, provider: AI_PROVIDER, reply }, origin);
      return;
    }

    if (urlPath === '/api/ai/meal-plan') {
      const diet = String(body.diet || 'Any').slice(0, 30);
      const cuisine = String(body.cuisine || 'Indian & Global').slice(0, 50);
      const allergies = Array.isArray(body.allergies) ? body.allergies.slice(0, 10).join(', ') : 'None';
      const prompt = `Create a balanced 7-day meal plan (Mon-Sun, Breakfast/Lunch/Dinner) for diet="${diet}", cuisine="${cuisine}", avoiding allergens="${allergies}".
Return STRICT JSON:
{ "days": [{ "day": "Monday", "breakfast": "string", "lunch": "string", "dinner": "string" }] }`;

      const raw =
        AI_PROVIDER === 'openai'
          ? await callOpenAI([{ role: 'user', content: prompt }], true)
          : await callGemini([{ text: prompt }], true);

      sendJson(res, 200, { requestId, provider: AI_PROVIDER, plan: extractJson(raw) }, origin);
      return;
    }

    sendJson(res, 404, { error: 'NOT_FOUND', message: 'Endpoint not found.' }, origin);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'UNKNOWN_ERROR';
    console.error(`[${requestId}] Error on ${urlPath}:`, msg);
    sendJson(res, 502, {
      error: 'AI_UPSTREAM_ERROR',
      requestId,
      message: 'The AI service returned an error. Please try again later.',
    }, origin);
  }
});

server.listen(PORT, () => {
  console.log(`Kitchen AI API listening on http://localhost:${PORT} (AI configured: ${isAiConfigured()}, provider: ${AI_PROVIDER})`);
});
