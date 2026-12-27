import {
  Activity,
  ArrowRight,
  CalendarDays,
  Camera,
  MessageSquareText,
  ShoppingCart,
  Sparkles,
  UtensilsCrossed,
  Video,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Badge } from '../ui/Shared';

export function AiKitchenHubView() {
  const { navigate, apiHealth, kitchenItems, expiringItems } = useApp();

  const tools = [
    {
      id: 'video-finder' as const,
      title: 'AI Cooking Video Finder',
      desc: 'Search any dish like Biryani, Momos, Chicken Curry, or Cake to discover real cooking tutorials with filters & embeds.',
      icon: <Video size={24} />,
      color: 'from-rose-600 to-rose-800 text-white',
      badge: 'New · Video Search',
    },
    {
      id: 'cook-with-ingredients' as const,
      title: "What's In My Kitchen?",
      desc: 'Select ingredients across 11 categories to rank matching recipes, spot missing items, and watch cooking videos.',
      icon: <UtensilsCrossed size={24} />,
      color: 'from-forest-800 to-forest-950 text-cream-50',
      badge: 'Ingredient Match',
    },
    {
      id: 'scanner' as const,
      title: 'AI Food Scanner',
      desc: 'Open your camera or upload a photo to identify ingredients and add them to My Kitchen.',
      icon: <Camera size={24} />,
      color: 'from-forest-700 to-forest-900 text-cream-50',
      badge: apiHealth?.aiConfigured ? 'AI Ready' : 'Manual Fallback',
    },
    {
      id: 'generator' as const,
      title: 'AI Recipe Generator',
      desc: 'Generate personalized dishes tailored to your pantry, cuisine, diet, allergies, and time limit.',
      icon: <Sparkles size={24} />,
      color: 'from-amber-100 to-saffron-400/40 text-forest-950 dark:from-[#1b3d2d] dark:to-[#122b20] dark:text-cream-50',
      badge: `${kitchenItems.length} pantry items`,
    },
    {
      id: 'assistant' as const,
      title: 'AI Cooking Assistant',
      desc: 'Chat with your smart chef for substitutions, cooking techniques, timing tips, and meal ideas.',
      icon: <MessageSquareText size={24} />,
      color: 'from-emerald-100 to-forest-100 text-forest-950 dark:from-[#163427] dark:to-[#0f241b] dark:text-cream-50',
      badge: 'Chat History',
    },
    {
      id: 'nutrition' as const,
      title: 'Nutrition Center',
      desc: 'Inspect estimated calories, protein, carbs, fat, and fiber across your meal plan and recipes.',
      icon: <Activity size={24} />,
      color: 'from-cream-50 to-cream-200 text-forest-950 dark:from-[#193025] dark:to-[#102219] dark:text-cream-50',
      badge: 'Estimated Data',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Badge tone={apiHealth?.aiConfigured ? 'green' : 'amber'}>
            <Sparkles size={11} /> {apiHealth?.aiConfigured ? `AI Online (${apiHealth.provider})` : 'Server AI Key Needed for Live Generation'}
          </Badge>
          <h1 className="mt-2 font-display text-3xl font-bold text-forest-950 dark:text-cream-50">
            AI Kitchen Hub
          </h1>
          <p className="mt-1 text-sm text-forest-700/75 dark:text-cream-200/70">
            Everything smart in one place — scan ingredients, generate recipes, chat, and track nutrition.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {tools.map((tool) => (
          <button
            key={tool.id}
            onClick={() => navigate(tool.id)}
            className={`group flex flex-col justify-between rounded-3xl bg-gradient-to-br p-6 text-left shadow-soft transition hover:-translate-y-0.5 hover:shadow-elevated ${tool.color}`}
          >
            <div className="flex items-start justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
                {tool.icon}
              </div>
              <span className="rounded-full bg-black/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm">
                {tool.badge}
              </span>
            </div>
            <div className="mt-6">
              <h2 className="font-display text-xl font-bold">{tool.title}</h2>
              <p className="mt-1.5 text-xs leading-relaxed opacity-85">{tool.desc}</p>
              <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold">
                Open tool <ArrowRight size={14} className="transition group-hover:translate-x-1" />
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Quick Links */}
      <div className="grid gap-3 sm:grid-cols-2">
        <button
          onClick={() => navigate('planner')}
          className="kitchen-card flex items-center justify-between p-4 text-left hover:shadow-elevated"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-100 text-forest-700 dark:bg-forest-800 dark:text-saffron-400">
              <CalendarDays size={18} />
            </div>
            <div>
              <div className="text-sm font-bold">Weekly Meal Planner</div>
              <div className="text-xs text-forest-600/80 dark:text-forest-300">Auto-fill 7 days from your preferences</div>
            </div>
          </div>
          <ArrowRight size={16} />
        </button>

        <button
          onClick={() => navigate('shopping')}
          className="kitchen-card flex items-center justify-between p-4 text-left hover:shadow-elevated"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
              <ShoppingCart size={18} />
            </div>
            <div>
              <div className="text-sm font-bold">Smart Shopping List</div>
              <div className="text-xs text-forest-600/80 dark:text-forest-300">
                {expiringItems.length > 0 ? `${expiringItems.length} pantry item(s) expiring soon` : 'Sync missing recipe groceries'}
              </div>
            </div>
          </div>
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
