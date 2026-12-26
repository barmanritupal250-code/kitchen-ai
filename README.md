# Kitchen AI — Your Smart AI Kitchen Assistant

A production-quality, responsive AI cooking and kitchen management platform built with **React, TypeScript, Tailwind CSS, Lucide Icons, Supabase PostgreSQL (RLS), Capacitor Android**, and a **secure server-side AI Vision & Recipe API**.

---

## Features

- **Splash Screen & Luxury Brand Identity** — Forest-green (`#1B4332`), warm cream (`#FAF7F0`), Playfair Display + Plus Jakarta Sans, light & dark modes, and multilingual UI (**English, Hindi, Assamese**).
- **Authentication & Onboarding** — Welcome, Sign Up, Login, Email Verification, Forgot Password, Reset Password, Logout, and optional onboarding preferences (diet, allergies, cuisines, household size). Never fakes auth; offers an explicitly labeled **Local Kitchen Mode** when Supabase is not configured.
- **Home Dashboard** — Personalized greeting, expiry & shopping alerts, featured Today's Dish, mood quick filters, weekly meal strip, Popular Indian Recipes, Assamese & Regional spotlight, Quick Meals, pantry snapshot, recently viewed & favorites.
- **AI Food Scanner** — Camera viewfinder with permission handling, gallery upload, honest `/api/ai/scan` AI Vision integration, manual correction & fallback entry when AI backend is unconfigured, add to My Kitchen, generate recipes, and scan history.
- **My Kitchen Inventory** — Complete CRUD across 8 categories (Vegetables, Fruits, Grains, Spices, Dairy, Meat, Bakery, Other), measurement units, purchase & expiry dates, expiry status indicators, and quick-add staples.
- **AI Recipe Generator** — Generate recipes server-side (`/api/ai/recipe`) or match instantly from the curated offline library, adjust servings, save, share, and add missing ingredients to the shopping list.
- **Recipe Discovery & Detail** — 11 studio-photographed curated recipes with filters (cuisine, meal type, diet, difficulty, max time, sort), nutrition estimates labeled with data source disclaimer, allergen warnings, smart substitutions, ratings & reviews, and related dishes.
- **Smart Cooking Mode** — Distraction-free step-by-step instructions, multi-timer bar with audio chime, ingredient checklist drawer, serving scaler, Web Speech voice read-aloud (TTS), and Screen Wake Lock toggle.
- **AI Cooking Assistant** — Conversational chef assistant (`/api/ai/chat`) aware of your pantry & dietary preferences, suggested prompts, chat history, copy & clear actions.
- **Weekly Meal Planner** — 7-day Breakfast/Lunch/Dinner calendar with smart auto-fill and one-tap missing-ingredient export to shopping lists.
- **Smart Shopping List** — Multiple lists, category grouping, purchased progress bar, CRUD, and share/export.
- **Notifications, Profile, Settings & Admin** — Dynamic expiry reminders, profile & preference editing, camera permission check, password change, JSON data export, account deletion, support requests, legal modals, premium roadmap (no fake payments), and RLS-protected Admin Dashboard.

---

## Folder Structure

```text
kitchen-ai/
├── public/
│   ├── images/                    # Studio food photography + app icon (offline-ready)
│   └── manifest.json              # PWA manifest
├── server/
│   └── index.ts                   # Secure Node 22 API proxy (Gemini / OpenAI)
├── supabase/
│   ├── migrations/
│   │   └── 001_kitchen_ai_schema.sql  # 15 core tables + admin/support/AI logs + RLS
│   └── seed.sql                   # Master ingredients & starter recipes
├── src/
│   ├── components/
│   │   ├── layout/                # SplashScreen, AppShell (responsive nav)
│   │   ├── ui/                    # Logo, Button, Badge, RecipeCard, Modal, Toast
│   │   └── views/                 # All 15 platform screens
│   ├── context/AppContext.tsx     # State management + offline persistence + Supabase sync
│   ├── data/                      # Curated recipes & initial sample pantry
│   ├── i18n/translations.ts       # English, Hindi, Assamese
│   ├── lib/                       # supabase.ts, api.ts, storage.ts
│   └── types/index.ts             # TypeScript domain models
├── .github/workflows/
│   └── build-android-apk.yml      # Automated GitHub Actions Android APK builder
├── capacitor.config.ts            # Capacitor Android configuration
└── .env.example                   # Environment template
```

---

## Local Setup

```bash
npm install
cp .env.example .env
```

### 1. Run Frontend
```bash
npm run dev
```

### 2. Run Secure Backend AI Proxy
Set `GEMINI_API_KEY` (or `AI_PROVIDER=openai` and `OPENAI_API_KEY`) in your environment, then:
```bash
npm run server
```
Health check: `GET http://localhost:8787/api/health`

### 3. Supabase Database Setup
1. Create a new Supabase project.
2. Open the **SQL Editor** and run `supabase/migrations/001_kitchen_ai_schema.sql`.
3. Optionally run `supabase/seed.sql` to populate master ingredients and recipes.
4. Copy your project URL and **anon public key** into `.env` as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
5. Keep `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, and `OPENAI_API_KEY` strictly on the server — never in `VITE_*` variables.
6. To grant Admin Dashboard access to your account:
   ```sql
   UPDATE public.profiles SET role = 'admin' WHERE email = 'your-email@example.com';
   ```

### 4. Enable Google, Facebook & Mobile OTP Login
Real OAuth and SMS OTP never run without provider credentials:
- **Google Login**: Supabase Dashboard → *Authentication → Providers → Google* → add Google Cloud OAuth Client ID & Secret, set redirect URL `com.kitchenai.app://auth/callback`, and set `VITE_ENABLE_GOOGLE_AUTH=true`.
- **Facebook Login**: Supabase Dashboard → *Authentication → Providers → Facebook* → add Meta App ID & Secret, and set `VITE_ENABLE_FACEBOOK_AUTH=true`.
- **Mobile OTP (+91 SMS)**: Supabase Dashboard → *Authentication → Providers → Phone* → connect Twilio / MessageBird / Vonage SMS credentials, and set `VITE_ENABLE_PHONE_AUTH=true`.
- Add the same `VITE_*` variables in **GitHub Repository → Settings → Secrets and variables → Actions** so future APK releases compile with live social & OTP login enabled.

---

## Build Android APK

```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```
The compiled APK will be at `android/app/build/outputs/apk/debug/app-debug.apk`.

GitHub Actions automatically builds and uploads the APK on every push to `main`, and publishes a downloadable APK on GitHub Releases for any `v*` tag.

---

## Testing Checklist

- Verify `npx tsc -b && npm run build` passes with zero errors.
- Test Splash → Auth (Local Kitchen Mode & unconfigured Supabase notice) → Onboarding.
- Verify English, Hindi, and Assamese language switches across navigation and screens.
- Verify Light and Dark mode contrast on mobile and desktop viewports.
- Test My Kitchen CRUD, expiry status badges, and search/category filtering.
- Test Recipe Discovery filters, detail serving scaler, reviews, and Smart Cooking Mode timers/TTS.
- Test Meal Planner auto-fill and missing-ingredient export to Shopping List.
- Verify AI endpoints fail honestly with setup guidance when backend keys are absent.
- Verify Admin Dashboard blocks non-admin accounts.

---

## Testing Report (v1.1.0 Live Browser QA)

- **Build**: `tsc -b && vite build` passed with zero errors (1,676 modules).
- **Splash → Welcome → Auth**: Verified logo, hero image, honest Supabase config banner, Login (Show/Hide, Remember Me, Forgot Password), Sign Up (Mobile, Terms checkbox), and accessible `htmlFor`/`id` bindings.
- **Home & Navigation**: Verified personalized greeting, expiry & shopping alerts, featured dish, mood filters, weekly strip, desktop sidebar, and 5-tab mobile bottom nav (Home · Discover · AI Kitchen · My Kitchen · Profile).
- **Discover & Recipe Detail**: Verified Trending/Popular/Indian/Assamese/Vegan/Quick Meals pills (`sm:flex-wrap` prevents clipping), search history & filtering, serving scaler (`600 g` → `750 g`), estimated nutrition, and allergens.
- **Smart Cooking Mode**: Verified step-by-step view, multi-timers, Voice TTS & Wake Lock toggles, Ingredients drawer, and footer spacing.
- **My Kitchen, Shopping & Nutrition**: Verified `Seafood` category (`Rohu Fish`), singular/plural expiry badges (`1 day left`), Shopping History trip archiving, and Nutrition Center weekly macro chart.
- **Settings, Language & Theme**: Verified all 19 split-pane settings sub-pages, Dark Mode switch, and Hindi/Assamese/English switching.
- **Security & Admin**: Verified Admin Dashboard blocks unauthenticated/non-admin users and explains `profiles.role = 'admin'` setup. Zero uncaught JS exceptions.

---

## Deployment

- **Frontend (Web + PWA)**: Deploy `dist/` to Vercel, Netlify, Cloudflare Pages, or Firebase Hosting. Includes `public/sw.js` Service Worker and `public/offline.html` fallback.
- **Backend (`server/index.ts`)**: Deploy as a Node 22 service on Cloud Run, Railway, Render, or Fly.io with `GEMINI_API_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `CORS_ORIGINS` configured.
- **Android APK**: Download the latest release APK from GitHub Releases or run `npm run android:build`.

