-- =====================================================================
-- KITCHEN AI — MIGRATION 003: AI COOKING VIDEO FINDER & INGREDIENT MATCH
-- Adds:
--   1. video_search_history
--   2. saved_videos
--   3. ingredient_selections
--   4. recipe_video_matches
--   5. video_preferences
-- Also extends category CHECK constraints to include 'Pulses' and 'Eggs'.
-- =====================================================================

-- Extend category CHECK constraints safely for Pulses and Eggs
DO $$
BEGIN
  ALTER TABLE public.ingredients DROP CONSTRAINT IF EXISTS ingredients_category_check;
  ALTER TABLE public.ingredients ADD CONSTRAINT ingredients_category_check
    CHECK (category IN ('Vegetables','Fruits','Grains','Pulses','Spices','Dairy','Eggs','Meat','Seafood','Bakery','Other'));
EXCEPTION WHEN undefined_table THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.kitchen_inventory DROP CONSTRAINT IF EXISTS kitchen_inventory_category_check;
  ALTER TABLE public.kitchen_inventory ADD CONSTRAINT kitchen_inventory_category_check
    CHECK (category IN ('Vegetables','Fruits','Grains','Pulses','Spices','Dairy','Eggs','Meat','Seafood','Bakery','Other'));
EXCEPTION WHEN undefined_table THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.recipe_ingredients DROP CONSTRAINT IF EXISTS recipe_ingredients_category_check;
  ALTER TABLE public.recipe_ingredients ADD CONSTRAINT recipe_ingredients_category_check
    CHECK (category IN ('Vegetables','Fruits','Grains','Pulses','Spices','Dairy','Eggs','Meat','Seafood','Bakery','Other'));
EXCEPTION WHEN undefined_table THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.shopping_list_items DROP CONSTRAINT IF EXISTS shopping_list_items_category_check;
  ALTER TABLE public.shopping_list_items ADD CONSTRAINT shopping_list_items_category_check
    CHECK (category IN ('Vegetables','Fruits','Grains','Pulses','Spices','Dairy','Eggs','Meat','Seafood','Bakery','Other'));
EXCEPTION WHEN undefined_table THEN NULL;
END $$;

-- 1. VIDEO SEARCH HISTORY
CREATE TABLE IF NOT EXISTS public.video_search_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  query TEXT NOT NULL CHECK (char_length(query) BETWEEN 1 AND 200),
  language TEXT NOT NULL DEFAULT 'all' CHECK (language IN ('all','en','hi','as','other')),
  source_filter TEXT NOT NULL DEFAULT 'all' CHECK (source_filter IN ('all','youtube','web')),
  result_count INTEGER NOT NULL DEFAULT 0 CHECK (result_count >= 0),
  searched_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_video_search_history_user_time
  ON public.video_search_history (user_id, searched_at DESC);

ALTER TABLE public.video_search_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own video search history" ON public.video_search_history;
CREATE POLICY "Users manage own video search history"
  ON public.video_search_history
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 2. SAVED & WATCHED VIDEOS
CREATE TABLE IF NOT EXISTS public.saved_videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  external_video_id TEXT NOT NULL CHECK (char_length(external_video_id) BETWEEN 1 AND 255),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 300),
  channel_name TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'YouTube' CHECK (source IN ('YouTube','Web','Other')),
  language TEXT NOT NULL DEFAULT 'en',
  duration_text TEXT,
  thumbnail_url TEXT,
  watch_url TEXT NOT NULL,
  embed_url TEXT,
  is_embeddable BOOLEAN NOT NULL DEFAULT TRUE,
  is_favorite BOOLEAN NOT NULL DEFAULT TRUE,
  last_watched_at TIMESTAMPTZ,
  related_recipe_id UUID REFERENCES public.recipes(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, source, external_video_id)
);

CREATE INDEX IF NOT EXISTS idx_saved_videos_user_fav
  ON public.saved_videos (user_id, is_favorite, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_saved_videos_user_watched
  ON public.saved_videos (user_id, last_watched_at DESC);

ALTER TABLE public.saved_videos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own saved videos" ON public.saved_videos;
CREATE POLICY "Users manage own saved videos"
  ON public.saved_videos
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 3. INGREDIENT SELECTIONS (saved baskets / recent multi-ingredient searches)
CREATE TABLE IF NOT EXISTS public.ingredient_selections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT 'My Selection' CHECK (char_length(label) BETWEEN 1 AND 120),
  ingredients JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_saved_preset BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ingredient_selections_user_time
  ON public.ingredient_selections (user_id, is_saved_preset, updated_at DESC);

ALTER TABLE public.ingredient_selections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own ingredient selections" ON public.ingredient_selections;
CREATE POLICY "Users manage own ingredient selections"
  ON public.ingredient_selections
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 4. RECIPE VIDEO MATCHES (cached links between recipes and verified videos)
CREATE TABLE IF NOT EXISTS public.recipe_video_matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  recipe_id UUID REFERENCES public.recipes(id) ON DELETE CASCADE,
  recipe_title TEXT NOT NULL,
  external_video_id TEXT NOT NULL,
  video_title TEXT NOT NULL,
  channel_name TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'YouTube' CHECK (source IN ('YouTube','Web','Other')),
  language TEXT NOT NULL DEFAULT 'en',
  duration_text TEXT,
  thumbnail_url TEXT,
  watch_url TEXT NOT NULL,
  embed_url TEXT,
  is_embeddable BOOLEAN NOT NULL DEFAULT TRUE,
  match_score NUMERIC(4,3) CHECK (match_score IS NULL OR (match_score >= 0 AND match_score <= 1)),
  matched_ingredients JSONB NOT NULL DEFAULT '[]'::jsonb,
  missing_ingredients JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_recipe_video_matches_recipe
  ON public.recipe_video_matches (recipe_id, match_score DESC);
CREATE INDEX IF NOT EXISTS idx_recipe_video_matches_user
  ON public.recipe_video_matches (user_id, created_at DESC);

ALTER TABLE public.recipe_video_matches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view public or own recipe video matches" ON public.recipe_video_matches;
CREATE POLICY "Users view public or own recipe video matches"
  ON public.recipe_video_matches
  FOR SELECT
  USING (user_id IS NULL OR auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own recipe video matches" ON public.recipe_video_matches;
CREATE POLICY "Users insert own recipe video matches"
  ON public.recipe_video_matches
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users delete own recipe video matches" ON public.recipe_video_matches;
CREATE POLICY "Users delete own recipe video matches"
  ON public.recipe_video_matches
  FOR DELETE
  USING (auth.uid() = user_id);

-- 5. VIDEO PREFERENCES
CREATE TABLE IF NOT EXISTS public.video_preferences (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  preferred_language TEXT NOT NULL DEFAULT 'all' CHECK (preferred_language IN ('all','en','hi','as','other')),
  preferred_duration TEXT NOT NULL DEFAULT 'any' CHECK (preferred_duration IN ('any','short','medium','long')),
  beginner_friendly_only BOOLEAN NOT NULL DEFAULT FALSE,
  quick_cooking_only BOOLEAN NOT NULL DEFAULT FALSE,
  preferred_sources JSONB NOT NULL DEFAULT '["youtube","web"]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.video_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own video preferences" ON public.video_preferences;
CREATE POLICY "Users manage own video preferences"
  ON public.video_preferences
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
