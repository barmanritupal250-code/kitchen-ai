-- ============================================================================
-- KITCHEN AI — SUPABASE POSTGRESQL SCHEMA MIGRATION (001)
-- Includes all 15 core tables + admin/moderation/AI monitoring/support tables
-- Primary Keys, Foreign Keys, Indexes, Constraints, Triggers & RLS Policies
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper: updated_at trigger
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin', 'moderator')),
  plan_tier TEXT NOT NULL DEFAULT 'free' CHECK (plan_tier IN ('free', 'pro')),
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 2. USER PREFERENCES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi', 'as')),
  diet_type TEXT NOT NULL DEFAULT 'any' CHECK (diet_type IN ('any', 'vegetarian', 'non-vegetarian', 'vegan', 'eggetarian')),
  allergies TEXT[] NOT NULL DEFAULT '{}',
  cooking_experience TEXT NOT NULL DEFAULT 'intermediate' CHECK (cooking_experience IN ('beginner', 'intermediate', 'advanced', 'professional')),
  favorite_cuisines TEXT[] NOT NULL DEFAULT '{}',
  household_size INTEGER NOT NULL DEFAULT 2 CHECK (household_size BETWEEN 1 AND 25),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 3. INGREDIENTS (MASTER CATALOG)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.ingredients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL CHECK (category IN ('Vegetables', 'Fruits', 'Grains', 'Spices', 'Dairy', 'Meat', 'Bakery', 'Other')),
  default_unit TEXT NOT NULL DEFAULT 'g',
  typical_shelf_life_days INTEGER CHECK (typical_shelf_life_days > 0),
  calories_per_100g NUMERIC(7,2),
  protein_per_100g NUMERIC(6,2),
  carbs_per_100g NUMERIC(6,2),
  fat_per_100g NUMERIC(6,2),
  fiber_per_100g NUMERIC(6,2),
  nutrition_source TEXT NOT NULL DEFAULT 'Estimated reference values (not medical advice)',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ingredients_category ON public.ingredients(category);
CREATE INDEX IF NOT EXISTS idx_ingredients_name_lower ON public.ingredients(LOWER(name));

-- ============================================================================
-- 4. KITCHEN INVENTORY
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.kitchen_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  ingredient_id UUID REFERENCES public.ingredients(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Vegetables', 'Fruits', 'Grains', 'Spices', 'Dairy', 'Meat', 'Bakery', 'Other')),
  quantity NUMERIC(10,2) NOT NULL DEFAULT 1 CHECK (quantity >= 0),
  unit TEXT NOT NULL DEFAULT 'pcs',
  purchase_date DATE,
  expiry_date DATE,
  notes TEXT,
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'scanner', 'shopping_list')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_kitchen_inventory_user ON public.kitchen_inventory(user_id);
CREATE INDEX IF NOT EXISTS idx_kitchen_inventory_expiry ON public.kitchen_inventory(user_id, expiry_date);
CREATE INDEX IF NOT EXISTS idx_kitchen_inventory_category ON public.kitchen_inventory(user_id, category);

-- ============================================================================
-- 5. RECIPES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.recipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  image_url TEXT,
  cuisine TEXT NOT NULL,
  meal_type TEXT NOT NULL CHECK (meal_type IN ('Breakfast', 'Lunch', 'Dinner', 'Snack', 'Dessert')),
  diet_type TEXT NOT NULL CHECK (diet_type IN ('Vegetarian', 'Non-Vegetarian', 'Vegan')),
  difficulty TEXT NOT NULL CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
  prep_time_min INTEGER NOT NULL DEFAULT 10 CHECK (prep_time_min >= 0),
  cook_time_min INTEGER NOT NULL DEFAULT 20 CHECK (cook_time_min >= 0),
  servings INTEGER NOT NULL DEFAULT 2 CHECK (servings BETWEEN 1 AND 50),
  calories_estimate INTEGER,
  protein_g NUMERIC(6,2),
  carbs_g NUMERIC(6,2),
  fat_g NUMERIC(6,2),
  fiber_g NUMERIC(6,2),
  nutrition_source TEXT NOT NULL DEFAULT 'Estimated per-serving values based on standard ingredient references (not medical advice)',
  allergens TEXT[] NOT NULL DEFAULT '{}',
  substitutions JSONB NOT NULL DEFAULT '[]'::jsonb,
  tags TEXT[] NOT NULL DEFAULT '{}',
  is_public BOOLEAN NOT NULL DEFAULT TRUE,
  is_ai_generated BOOLEAN NOT NULL DEFAULT FALSE,
  popularity_score INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_recipes_cuisine ON public.recipes(cuisine);
CREATE INDEX IF NOT EXISTS idx_recipes_meal_type ON public.recipes(meal_type);
CREATE INDEX IF NOT EXISTS idx_recipes_diet_type ON public.recipes(diet_type);
CREATE INDEX IF NOT EXISTS idx_recipes_public_pop ON public.recipes(is_public, popularity_score DESC);

-- ============================================================================
-- 6. RECIPE INGREDIENTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.recipe_ingredients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id UUID NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  ingredient_id UUID REFERENCES public.ingredients(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  quantity NUMERIC(10,2) NOT NULL DEFAULT 1,
  unit TEXT NOT NULL DEFAULT 'pcs',
  notes TEXT,
  is_optional BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_recipe ON public.recipe_ingredients(recipe_id, sort_order);

-- ============================================================================
-- 7. RECIPE STEPS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.recipe_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id UUID NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  step_number INTEGER NOT NULL CHECK (step_number >= 1),
  instruction TEXT NOT NULL,
  tip TEXT,
  timer_seconds INTEGER CHECK (timer_seconds IS NULL OR timer_seconds > 0),
  UNIQUE (recipe_id, step_number)
);

CREATE INDEX IF NOT EXISTS idx_recipe_steps_recipe ON public.recipe_steps(recipe_id, step_number);

-- ============================================================================
-- 8. FAVORITE RECIPES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.favorite_recipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipe_id UUID NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  category_label TEXT NOT NULL DEFAULT 'Saved',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, recipe_id)
);

CREATE INDEX IF NOT EXISTS idx_favorites_user ON public.favorite_recipes(user_id);

-- ============================================================================
-- 9. RECIPE REVIEWS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.recipe_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id UUID NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (recipe_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_recipe ON public.recipe_reviews(recipe_id);

-- ============================================================================
-- 10. MEAL PLANS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.meal_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_date DATE NOT NULL,
  meal_slot TEXT NOT NULL CHECK (meal_slot IN ('Breakfast', 'Lunch', 'Dinner')),
  recipe_id UUID REFERENCES public.recipes(id) ON DELETE SET NULL,
  custom_title TEXT,
  servings INTEGER NOT NULL DEFAULT 2 CHECK (servings BETWEEN 1 AND 50),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, plan_date, meal_slot)
);

CREATE INDEX IF NOT EXISTS idx_meal_plans_user_date ON public.meal_plans(user_id, plan_date);

-- ============================================================================
-- 11. SHOPPING LISTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.shopping_lists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shopping_lists_user ON public.shopping_lists(user_id);

-- ============================================================================
-- 12. SHOPPING LIST ITEMS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.shopping_list_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  list_id UUID NOT NULL REFERENCES public.shopping_lists(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Other' CHECK (category IN ('Vegetables', 'Fruits', 'Grains', 'Spices', 'Dairy', 'Meat', 'Bakery', 'Other')),
  quantity NUMERIC(10,2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit TEXT NOT NULL DEFAULT 'pcs',
  is_purchased BOOLEAN NOT NULL DEFAULT FALSE,
  source_recipe_id UUID REFERENCES public.recipes(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shopping_items_list ON public.shopping_list_items(list_id);

-- ============================================================================
-- 13. CHAT HISTORY (AI COOKING ASSISTANT)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.chat_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_history_user_time ON public.chat_history(user_id, created_at DESC);

-- ============================================================================
-- 14. NOTIFICATIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('expiry', 'meal_prep', 'shopping', 'weekly_plan', 'account')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  action_route TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications(user_id, is_read, created_at DESC);

-- ============================================================================
-- 15. USER SETTINGS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_settings (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  theme TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark', 'system')),
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'hi', 'as')),
  notify_expiry BOOLEAN NOT NULL DEFAULT TRUE,
  notify_meal_prep BOOLEAN NOT NULL DEFAULT TRUE,
  notify_shopping BOOLEAN NOT NULL DEFAULT TRUE,
  notify_weekly_plan BOOLEAN NOT NULL DEFAULT TRUE,
  notify_account BOOLEAN NOT NULL DEFAULT TRUE,
  share_usage_analytics BOOLEAN NOT NULL DEFAULT FALSE,
  save_chat_history BOOLEAN NOT NULL DEFAULT TRUE,
  voice_instructions BOOLEAN NOT NULL DEFAULT FALSE,
  keep_screen_awake BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- SUPPLEMENTAL PLATFORM & ADMIN TABLES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.reported_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('recipe', 'review', 'user')),
  target_id UUID NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewing', 'resolved', 'dismissed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ai_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  endpoint TEXT NOT NULL CHECK (endpoint IN ('scan', 'recipe', 'chat', 'meal_plan')),
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  tokens_used INTEGER,
  status TEXT NOT NULL CHECK (status IN ('ok', 'error', 'rate_limited')),
  latency_ms INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.support_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- UPDATED_AT TRIGGERS
-- ============================================================================
CREATE OR REPLACE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE OR REPLACE TRIGGER trg_prefs_updated BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE OR REPLACE TRIGGER trg_inventory_updated BEFORE UPDATE ON public.kitchen_inventory
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE OR REPLACE TRIGGER trg_recipes_updated BEFORE UPDATE ON public.recipes
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE OR REPLACE TRIGGER trg_reviews_updated BEFORE UPDATE ON public.recipe_reviews
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE OR REPLACE TRIGGER trg_meal_plans_updated BEFORE UPDATE ON public.meal_plans
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE OR REPLACE TRIGGER trg_shopping_lists_updated BEFORE UPDATE ON public.shopping_lists
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE OR REPLACE TRIGGER trg_settings_updated BEFORE UPDATE ON public.user_settings
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Auto-create profile, preferences & settings when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', ''));
  INSERT INTO public.user_preferences (user_id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
  INSERT INTO public.user_settings (user_id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Admin role helper
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kitchen_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorite_recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shopping_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shopping_list_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reported_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_requests ENABLE ROW LEVEL SECURITY;

-- Profiles: users read/update own profile; admins can read all
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE
  USING (auth.uid() = id) WITH CHECK (auth.uid() = id AND role = (SELECT role FROM public.profiles WHERE id = auth.uid()));

-- User preferences & settings: strictly owner
CREATE POLICY "prefs_owner_all" ON public.user_preferences FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "settings_owner_all" ON public.user_settings FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Master ingredients: public read, admin write
CREATE POLICY "ingredients_public_read" ON public.ingredients FOR SELECT USING (true);
CREATE POLICY "ingredients_admin_write" ON public.ingredients FOR ALL
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Kitchen inventory: strictly owner
CREATE POLICY "inventory_owner_all" ON public.kitchen_inventory FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Recipes: public or owner or admin read; owner/admin write
CREATE POLICY "recipes_read" ON public.recipes FOR SELECT
  USING (is_public = true OR auth.uid() = author_id OR public.is_admin());
CREATE POLICY "recipes_insert" ON public.recipes FOR INSERT
  WITH CHECK (auth.uid() = author_id OR public.is_admin());
CREATE POLICY "recipes_update" ON public.recipes FOR UPDATE
  USING (auth.uid() = author_id OR public.is_admin());
CREATE POLICY "recipes_delete" ON public.recipes FOR DELETE
  USING (auth.uid() = author_id OR public.is_admin());

CREATE POLICY "recipe_ingredients_read" ON public.recipe_ingredients FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.recipes r WHERE r.id = recipe_id AND (r.is_public OR r.author_id = auth.uid() OR public.is_admin())));
CREATE POLICY "recipe_ingredients_write" ON public.recipe_ingredients FOR ALL
  USING (EXISTS (SELECT 1 FROM public.recipes r WHERE r.id = recipe_id AND (r.author_id = auth.uid() OR public.is_admin())));

CREATE POLICY "recipe_steps_read" ON public.recipe_steps FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.recipes r WHERE r.id = recipe_id AND (r.is_public OR r.author_id = auth.uid() OR public.is_admin())));
CREATE POLICY "recipe_steps_write" ON public.recipe_steps FOR ALL
  USING (EXISTS (SELECT 1 FROM public.recipes r WHERE r.id = recipe_id AND (r.author_id = auth.uid() OR public.is_admin())));

-- Favorites, Meal Plans, Shopping Lists & Items, Chat, Notifications: strictly owner
CREATE POLICY "favorites_owner_all" ON public.favorite_recipes FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "meal_plans_owner_all" ON public.meal_plans FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "shopping_lists_owner_all" ON public.shopping_lists FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "shopping_items_owner_all" ON public.shopping_list_items FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "chat_owner_all" ON public.chat_history FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "notifications_owner_all" ON public.notifications FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Reviews: public read, owner write/delete
CREATE POLICY "reviews_public_read" ON public.recipe_reviews FOR SELECT USING (true);
CREATE POLICY "reviews_owner_write" ON public.recipe_reviews FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "reviews_owner_update" ON public.recipe_reviews FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "reviews_owner_delete" ON public.recipe_reviews FOR DELETE USING (auth.uid() = user_id OR public.is_admin());

-- Reports & Support: users can create; admins manage
CREATE POLICY "reports_create" ON public.reported_content FOR INSERT WITH CHECK (auth.uid() = reporter_id);
CREATE POLICY "reports_admin_all" ON public.reported_content FOR ALL USING (public.is_admin());
CREATE POLICY "ai_logs_admin_read" ON public.ai_usage_logs FOR SELECT USING (public.is_admin());
CREATE POLICY "support_create" ON public.support_requests FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);
CREATE POLICY "support_admin_all" ON public.support_requests FOR ALL USING (public.is_admin());

-- ============================================================================
-- STORAGE BUCKET (for ingredient scans & user avatars)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('kitchen-uploads', 'kitchen-uploads', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "uploads_owner_select" ON storage.objects FOR SELECT
  USING (bucket_id = 'kitchen-uploads' AND (auth.uid())::text = (storage.foldername(name))[1]);
CREATE POLICY "uploads_owner_insert" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'kitchen-uploads' AND (auth.uid())::text = (storage.foldername(name))[1]);
CREATE POLICY "uploads_owner_delete" ON storage.objects FOR DELETE
  USING (bucket_id = 'kitchen-uploads' AND (auth.uid())::text = (storage.foldername(name))[1]);
