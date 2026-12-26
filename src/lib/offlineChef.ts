import type { KitchenItem, Language, Recipe } from '../types';

const SUBSTITUTIONS: Array<{ keys: string[]; answer: string }> = [
  {
    keys: ['cream', 'heavy cream', 'malai', 'fresh cream'],
    answer:
      '**Best substitutes for Heavy Cream / Malai:**\n• Full-fat milk + 1 tbsp melted butter (simmer gently)\n• Soaked cashews blended smooth with warm water (great for Butter Chicken & Paneer gravies)\n• Thick full-fat coconut milk (slightly sweet, dairy-free)\n• Whisked hung curd / Greek yogurt (add off high heat so it doesn’t split)',
  },
  {
    keys: ['paneer', 'cottage cheese'],
    answer:
      '**Substitutes for Paneer:**\n• Extra-firm pressed tofu (pan-sear until golden)\n• Halloumi cheese (slightly saltier — reduce salt in gravy)\n• Roasted chickpeas or baby potatoes for hearty veg curries',
  },
  {
    keys: ['butter', 'ghee'],
    answer:
      '**Substitutes for Butter / Ghee:**\n• Cold-pressed mustard oil (authentic smoky aroma for Indian & Assamese curries)\n• Olive oil or avocado oil for pasta/salads\n• Coconut oil for vegan dal tadka',
  },
  {
    keys: ['egg', 'eggs', 'anda'],
    answer:
      '**Substitutes for Eggs:**\n• Baking: 1 tbsp flaxseed meal + 3 tbsp warm water (rest 5 min)\n• Binding: 2 tbsp besan (chickpea flour) or cornstarch slurry\n• Savory scramble: crumbled tofu or paneer with turmeric & kala namak',
  },
  {
    keys: ['lemon', 'lime', 'nimbu', 'tenga'],
    answer:
      '**Substitutes for Lemon / Tanginess:**\n• Elephant apple (ou tenga) or raw green mango slices (classic Assamese tang)\n• Tamarind water or kokum\n• White vinegar or apple cider vinegar (use half the quantity)',
  },
  {
    keys: ['soy sauce'],
    answer:
      '**Substitutes for Soy Sauce:**\n• Gluten-free Tamari\n• Coconut aminos (slightly sweeter, lower sodium)\n• A dash of Worcestershire sauce + pinch of salt',
  },
  {
    keys: ['tomato', 'tamatar'],
    answer:
      '**Substitutes for Tomatoes:**\n• Whisked curd/yogurt (add slowly on low heat)\n• Tamarind pulp diluted in warm water for sourness\n• Roasted red bell pepper puree for rich color and sweetness',
  },
];

const TECHNIQUES: Array<{ keys: string[]; answer: string }> = [
  {
    keys: ['tadka', 'temper', 'tempering', 'baghar', 'chhonk'],
    answer:
      '**How to Master Tadka (Tempering):**\n1. Heat ghee or oil on medium heat until shimmering (not smoking, except mustard oil).\n2. Add whole spices first — cumin or mustard seeds — and wait until they crackle and pop.\n3. Lower heat, add sliced garlic, ginger, curry leaves, or dried red chilies until lightly golden.\n4. Pour immediately over cooked dal or curry and cover for 2 minutes to lock in the aroma.',
  },
  {
    keys: ['dosa', 'crispy'],
    answer:
      '**Secret to Crispy Restaurant-Style Masala Dosa:**\n• Heat a cast-iron tawa until hot, sprinkle water and wipe dry with a clean cloth to drop surface heat slightly.\n• Pour fermented batter in the center and swirl outward smoothly.\n• Drizzle a few drops of oil or ghee around the edges and cook on medium-low until deep golden before rolling.',
  },
  {
    keys: ['biryani', 'dum'],
    answer:
      '**Perfect Hyderabadi Dum Biryani Tips:**\n• Soak aged basmati rice 25 minutes and parboil to only 70–75% cooked.\n• Layer rice over marinated meat, scatter caramelized onions, fresh mint, and saffron milk.\n• Seal the pot tightly with a damp cloth or dough ring and cook on the lowest flame (use a flat tawa underneath) for 20 minutes, then rest 10 minutes off heat.',
  },
  {
    keys: ['mustard oil', 'sarso', 'mitha tel'],
    answer:
      '**Cooking with Mustard Oil (Assamese / East Indian style):**\nAlways heat mustard oil until a light wisp of smoke appears, then turn heat off for 20 seconds to cool slightly before adding spices. This removes raw pungency and unlocks its nutty, aromatic depth.',
  },
  {
    keys: ['blanch', 'spinach', 'palak'],
    answer:
      '**Keeping Palak Paneer Bright Emerald Green:**\nBoil washed spinach leaves for exactly 2 minutes, then immediately plunge into ice-cold water before blending. Avoid overcooking the puree after adding it back to the pan.',
  },
];

export function generateOfflineChefReply(params: {
  query: string;
  kitchenItems: KitchenItem[];
  recipes: Recipe[];
  language: Language;
}): string {
  const q = params.query.toLowerCase();
  const pantryNames = new Set(params.kitchenItems.map((i) => i.name.toLowerCase()));

  // Check substitutions first
  if (q.includes('replace') || q.includes('substitute') || q.includes('instead') || q.includes('alternative') || q.includes('badle')) {
    const match = SUBSTITUTIONS.find((s) => s.keys.some((k) => q.includes(k)));
    if (match) return `${match.answer}\n\n_(Offline Kitchen Helper — add a personal Gemini key in Settings → AI Connection for live AI replies.)_`;
  }

  // Check techniques
  const tech = TECHNIQUES.find((t) => t.keys.some((k) => q.includes(k)));
  if (tech) return `${tech.answer}\n\n_(Offline Kitchen Helper)_`;

  // Check potato / common ingredient questions
  if (q.includes('potato') || q.includes('aloo') || q.includes('batata')) {
    return [
      '**Easy Dishes You Can Make With Potatoes (Aloo):**',
      '1. **Jeera Aloo:** Boiled diced potatoes tossed with cumin, turmeric, green chili, and coriander (15 min).',
      '2. **Assamese Aloo Pitika:** Warm mashed potato with golden mustard oil, raw red onion, green chili & salt (10 min).',
      '3. **Aloo Pyaz Sabzi:** Crispy skillet-fried potatoes and caramelized onions with garam masala (20 min).',
      '4. **Crispy Masala Dosa Filling:** Spiced potato bhaji wrapped in a golden dosa crepe.',
      '5. **Aloo Palak:** Potatoes simmered gently with fresh garlic spinach.',
      '',
      'Open **"What Can I Cook?"** from the menu to select your exact ingredients and watch step-by-step videos in Hindi, English, or Assamese!',
    ].join('\n');
  }

  // High protein / quick dinner / today's meal
  if (q.includes('protein') || q.includes('healthy') || q.includes('gym')) {
    return [
      '**High-Protein Quick Dinner Ideas (~30 min):**',
      '• **Honey Soy Chicken Teriyaki Bowl** — ~36g protein, ready in 28 min',
      '• **Classic Butter Chicken (light cream)** — ~34g protein',
      '• **Assamese Masor Tenga** — ~24g protein, light & tangy, 32 min',
      '• **Velvety Palak Paneer** — ~20g protein (vegetarian), 32 min',
      '• **Smoky Dal Tadka & Jeera Rice** — ~16g protein + high fiber',
      '',
      '_(Estimated values from reference database, not medical advice.)_',
    ].join('\n');
  }

  // What can I cook today / match against pantry!
  const matched = params.recipes
    .map((r) => {
      const hits = r.ingredients.filter((ing) => pantryNames.has(ing.name.toLowerCase()));
      const queryBonus =
        r.title.toLowerCase().includes(q) ||
        r.cuisine.toLowerCase().includes(q) ||
        r.ingredients.some((i) => q.includes(i.name.toLowerCase()))
          ? 3
          : 0;
      return { r, hits: hits.length, score: hits.length + queryBonus };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  if (matched.length > 0) {
    const lines = matched.map(
      (m) =>
        `• **${m.r.title}** (${m.r.cuisine}, ${m.r.prepTimeMin + m.r.cookTimeMin}m) — ${m.hits}/${m.r.ingredients.length} ingredients in My Kitchen`,
    );
    const intro =
      params.language === 'hi'
        ? `Aapki rasoi (${params.kitchenItems.length} items) ke hisaab se aap yeh bana sakte hain:`
        : params.language === 'as'
          ? `আপোনাৰ পাকঘৰত থকা (${params.kitchenItems.length} টা) উপকৰণেৰে এইবোৰ ৰান্ধিব পাৰে:`
          : `Based on your My Kitchen pantry (${params.kitchenItems.length} items), here are the best dishes you can cook right now:`;
    return [
      intro,
      '',
      ...lines,
      '',
      'Tip: Open **What Can I Cook?** to pick exact items and watch cooking videos!',
      '_(Offline Kitchen Helper — add your Gemini API key in Settings → AI Connection for unlimited live AI chat.)_',
    ].join('\n');
  }

  return [
    `I can help with your kitchen! Right now **Offline Kitchen Helper** is active because no live Gemini API key or server URL is set.`,
    '',
    'Try asking:',
    '• "What can I cook today?"',
    '• "What can I make with potatoes?"',
    '• "How do I replace heavy cream?"',
    '• "Explain tadka / crispy dosa / dum biryani"',
    '',
    'Want full live AI responses in English, Hindi, or Assamese? Go to **Settings → AI Connection** and add your Gemini API key (or deploy `server/index.ts`).',
  ].join('\n');
}
