-- ============================================================================
-- KITCHEN AI — SEED DATA (Master Ingredients & Starter Public Recipes)
-- ============================================================================

INSERT INTO public.ingredients (name, category, default_unit, typical_shelf_life_days, calories_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fiber_per_100g)
VALUES
  ('Tomato', 'Vegetables', 'pcs', 7, 18, 0.9, 3.9, 0.2, 1.2),
  ('Onion', 'Vegetables', 'pcs', 21, 40, 1.1, 9.3, 0.1, 1.7),
  ('Potato', 'Vegetables', 'g', 30, 77, 2.0, 17.0, 0.1, 2.2),
  ('Spinach', 'Vegetables', 'g', 5, 23, 2.9, 3.6, 0.4, 2.2),
  ('Garlic', 'Vegetables', 'cloves', 45, 149, 6.4, 33.1, 0.5, 2.1),
  ('Ginger', 'Vegetables', 'g', 21, 80, 1.8, 17.8, 0.8, 2.0),
  ('Green Chili', 'Vegetables', 'pcs', 10, 40, 2.0, 9.0, 0.2, 1.5),
  ('Lemon', 'Fruits', 'pcs', 14, 29, 1.1, 9.3, 0.3, 2.8),
  ('Avocado', 'Fruits', 'pcs', 5, 160, 2.0, 8.5, 14.7, 6.7),
  ('Basmati Rice', 'Grains', 'g', 365, 356, 7.1, 78.0, 0.7, 1.3),
  ('Poha (Flattened Rice)', 'Grains', 'g', 180, 346, 6.6, 77.3, 1.2, 2.0),
  ('Quinoa', 'Grains', 'g', 365, 368, 14.1, 64.2, 6.1, 7.0),
  ('Yellow Toor Dal', 'Grains', 'g', 365, 335, 22.0, 62.0, 1.5, 15.0),
  ('Paneer', 'Dairy', 'g', 7, 265, 18.3, 1.2, 20.8, 0.0),
  ('Greek Yogurt', 'Dairy', 'g', 10, 59, 10.0, 3.6, 0.4, 0.0),
  ('Butter', 'Dairy', 'g', 45, 717, 0.9, 0.1, 81.1, 0.0),
  ('Chicken Breast', 'Meat', 'g', 3, 165, 31.0, 0.0, 3.6, 0.0),
  ('Rohu Fish', 'Meat', 'g', 2, 97, 16.6, 0.0, 1.4, 0.0),
  ('Turmeric Powder', 'Spices', 'tsp', 365, 312, 9.7, 67.1, 3.2, 22.7),
  ('Cumin Seeds', 'Spices', 'tsp', 365, 375, 17.8, 44.2, 22.3, 10.5),
  ('Garam Masala', 'Spices', 'tsp', 365, 379, 15.0, 45.0, 15.0, 20.0),
  ('Mustard Oil', 'Other', 'tbsp', 365, 884, 0.0, 0.0, 100.0, 0.0),
  ('Olive Oil', 'Other', 'tbsp', 365, 884, 0.0, 0.0, 100.0, 0.0),
  ('Garlic Naan', 'Bakery', 'pcs', 4, 290, 9.0, 49.0, 6.0, 2.5)
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.recipes (slug, title, description, image_url, cuisine, meal_type, diet_type, difficulty, prep_time_min, cook_time_min, servings, calories_estimate, protein_g, carbs_g, fat_g, fiber_g, allergens, tags, popularity_score)
VALUES
  ('butter-chicken', 'Classic Butter Chicken', 'Velvety tomato-cashew makhani sauce simmered with spiced roasted chicken and finished with butter and fenugreek leaves.', '/images/butter-chicken.jpg', 'Indian', 'Dinner', 'Non-Vegetarian', 'Medium', 20, 30, 4, 490, 34, 18, 31, 3, ARRAY['Dairy','Tree Nuts'], ARRAY['popular','indian','comfort','dinner'], 98),
  ('assamese-masor-tenga', 'Assamese Masor Tenga', 'Light, fragrant, tangy Assamese fish curry brightened with tomatoes, elephant apple or lemon juice, and fresh coriander.', '/images/masor-tenga.jpg', 'Assamese', 'Lunch', 'Non-Vegetarian', 'Easy', 12, 20, 3, 285, 24, 12, 15, 2, ARRAY['Fish'], ARRAY['assamese','indian','healthy','lunch'], 95),
  ('paneer-tikka-masala', 'Paneer Tikka Masala', 'Charred cottage cheese cubes tossed in a smoky, richly spiced onion-tomato cream gravy.', '/images/paneer-tikka.jpg', 'Indian', 'Dinner', 'Vegetarian', 'Medium', 15, 25, 4, 430, 21, 19, 30, 4, ARRAY['Dairy'], ARRAY['popular','indian','vegetarian','dinner'], 94),
  ('masala-dosa', 'Crispy Masala Dosa', 'Golden fermented rice-lentil crepe stuffed with spiced potato bhaji, served with coconut chutney and warm sambar.', '/images/masala-dosa.jpg', 'South Indian', 'Breakfast', 'Vegan', 'Medium', 15, 15, 2, 340, 8, 56, 9, 6, ARRAY[]::TEXT[], ARRAY['popular','indian','breakfast','vegan'], 93),
  ('hyderabadi-biryani', 'Hyderabadi Dum Biryani', 'Aromatic saffron-kissed basmati rice layered with caramelized onions, mint, and slow-cooked spiced chicken.', '/images/biryani.jpg', 'Indian', 'Dinner', 'Non-Vegetarian', 'Hard', 30, 45, 4, 540, 29, 64, 18, 3, ARRAY['Dairy','Tree Nuts'], ARRAY['popular','indian','feast'], 97),
  ('creamy-garlic-pasta', 'Creamy Garlic Herb Pasta', 'Silky fettuccine tossed with golden roasted garlic, parmesan cheese, cracked black pepper, and fresh sweet basil.', '/images/garlic-pasta.jpg', 'Italian', 'Lunch', 'Vegetarian', 'Easy', 8, 15, 2, 510, 18, 61, 22, 3, ARRAY['Gluten','Dairy'], ARRAY['quick','comfort','vegetarian'], 91),
  ('mediterranean-quinoa-bowl', 'Mediterranean Quinoa Bowl', 'Protein-rich quinoa topped with avocado, crisp cucumber, cherry tomatoes, Kalamata olives, roasted chickpeas, and feta.', '/images/quinoa-bowl.jpg', 'Mediterranean', 'Lunch', 'Vegetarian', 'Easy', 12, 15, 2, 420, 16, 44, 21, 9, ARRAY['Dairy'], ARRAY['healthy','quick','lunch'], 89),
  ('spiced-poha-breakfast', 'Kanda Poha Breakfast Bowl', 'Fluffy flattened rice sautéed with mustard seeds, curry leaves, turmeric, onions, roasted peanuts, and fresh lime.', '/images/poha.jpg', 'Indian', 'Breakfast', 'Vegan', 'Easy', 8, 10, 2, 295, 7, 46, 9, 4, ARRAY['Peanuts'], ARRAY['quick','breakfast','indian','vegan'], 90),
  ('dal-tadka-thali', 'Smoky Dal Tadka & Jeera Rice', 'Comforting yellow lentils tempered with sizzling ghee, cumin, dried red chilies, and toasted garlic slices.', '/images/dal-tadka.jpg', 'Indian', 'Lunch', 'Vegetarian', 'Easy', 10, 25, 3, 390, 16, 58, 10, 10, ARRAY['Dairy'], ARRAY['popular','indian','budget','comfort'], 92),
  ('palak-paneer', 'Velvety Palak Paneer', 'Blanched baby spinach pureed with ginger and green chili, folded with golden pan-seared paneer cubes.', '/images/palak-paneer.jpg', 'Indian', 'Dinner', 'Vegetarian', 'Easy', 12, 20, 3, 370, 20, 14, 26, 5, ARRAY['Dairy'], ARRAY['indian','healthy','vegetarian'], 91),
  ('chicken-teriyaki-bowl', 'Honey Soy Chicken Teriyaki', 'Tender seared chicken glazed in glossy ginger-garlic teriyaki sauce over jasmine rice with steamed broccoli and edamame.', '/images/teriyaki-bowl.jpg', 'Japanese', 'Dinner', 'Non-Vegetarian', 'Easy', 10, 18, 2, 460, 36, 52, 11, 5, ARRAY['Soy','Gluten','Sesame'], ARRAY['quick','high-protein','dinner'], 88)
ON CONFLICT (slug) DO NOTHING;
