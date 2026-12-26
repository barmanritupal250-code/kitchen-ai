-- ============================================================================
-- KITCHEN AI — MIGRATION 002 (Enhancements)
-- Adds Seafood category, mobile_number on profiles, recipe_categories table,
-- and shopping_history table with strict RLS.
-- ============================================================================

-- 1. Add optional mobile_number on profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS mobile_number TEXT;

-- 2. Extend ingredient/inventory/shopping category CHECK constraints to include Seafood
ALTER TABLE public.ingredients DROP CONSTRAINT IF EXISTS ingredients_category_check;
ALTER TABLE public.ingredients
  ADD CONSTRAINT ingredients_category_check
  CHECK (category IN ('Vegetables', 'Fruits', 'Grains', 'Spices', 'Dairy', 'Meat', 'Seafood', 'Bakery', 'Other'));

ALTER TABLE public.kitchen_inventory DROP CONSTRAINT IF EXISTS kitchen_inventory_category_check;
ALTER TABLE public.kitchen_inventory
  ADD CONSTRAINT kitchen_inventory_category_check
  CHECK (category IN ('Vegetables', 'Fruits', 'Grains', 'Spices', 'Dairy', 'Meat', 'Seafood', 'Bakery', 'Other'));

ALTER TABLE public.shopping_list_items DROP CONSTRAINT IF EXISTS shopping_list_items_category_check;
ALTER TABLE public.shopping_list_items
  ADD CONSTRAINT shopping_list_items_category_check
  CHECK (category IN ('Vegetables', 'Fruits', 'Grains', 'Spices', 'Dairy', 'Meat', 'Seafood', 'Bakery', 'Other'));

-- 3. Recipe Categories (for Admin Category Management)
CREATE TABLE IF NOT EXISTS public.recipe_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.recipe_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "recipe_categories_public_read" ON public.recipe_categories FOR SELECT USING (true);
CREATE POLICY "recipe_categories_admin_write" ON public.recipe_categories FOR ALL
  USING (public.is_admin()) WITH CHECK (public.is_admin());

INSERT INTO public.recipe_categories (name, slug, description, sort_order) VALUES
  ('Trending', 'trending', 'Most loved dishes this week', 1),
  ('Popular', 'popular', 'Community favorites', 2),
  ('Indian', 'indian', 'Regional & classic Indian cooking', 3),
  ('Assamese', 'assamese', 'Authentic Assamese heritage dishes', 4),
  ('South Indian', 'south-indian', 'Crispy dosas, sambar & coastal classics', 5),
  ('Italian', 'italian', 'Pasta, herbs & Mediterranean comfort', 6),
  ('Chinese', 'chinese', 'Quick stir-fries & savory bowls', 7),
  ('Quick Meals', 'quick-meals', 'Ready in under 30 minutes', 8)
ON CONFLICT (slug) DO NOTHING;

-- 4. Shopping History (completed grocery trips)
CREATE TABLE IF NOT EXISTS public.shopping_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  list_name TEXT NOT NULL,
  total_items INTEGER NOT NULL DEFAULT 0,
  purchased_items INTEGER NOT NULL DEFAULT 0,
  items_snapshot JSONB NOT NULL DEFAULT '[]'::jsonb,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shopping_history_user ON public.shopping_history(user_id, completed_at DESC);
ALTER TABLE public.shopping_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "shopping_history_owner_all" ON public.shopping_history FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
