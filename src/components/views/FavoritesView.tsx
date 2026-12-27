import { useMemo, useState } from 'react';
import {
  Bookmark,
  Clock,
  ExternalLink,
  Film,
  Heart,
  History,
  Play,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Button, EmptyState, RecipeCard } from '../ui/Shared';

export function FavoritesView() {
  const {
    recipes,
    favoriteIds,
    recentlyViewedIds,
    cookingHistory,
    generatedRecipes,
    savedVideos,
    toggleSaveVideo,
    recentlyWatchedVideos,
    clearRecentlyWatchedVideos,
    openVideoDetail,
    navigate,
  } = useApp();
  const [tab, setTab] = useState<'favorites' | 'videos' | 'watched' | 'recent' | 'history' | 'generated'>('favorites');
  const [search, setSearch] = useState('');

  const favRecipes = useMemo(
    () =>
      favoriteIds
        .map((id) => recipes.find((r) => r.id === id))
        .filter((r): r is NonNullable<typeof r> => Boolean(r))
        .filter((r) => r.title.toLowerCase().includes(search.toLowerCase())),
    [favoriteIds, recipes, search],
  );
  const recentRecipes = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => recipes.find((r) => r.id === id))
        .filter((r): r is NonNullable<typeof r> => Boolean(r))
        .filter((r) => r.title.toLowerCase().includes(search.toLowerCase())),
    [recentlyViewedIds, recipes, search],
  );
  const filteredSavedVideos = useMemo(
    () =>
      savedVideos.filter(
        (v) =>
          v.title.toLowerCase().includes(search.toLowerCase()) ||
          v.channel.toLowerCase().includes(search.toLowerCase()),
      ),
    [savedVideos, search],
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-display text-2xl font-bold text-forest-950 dark:text-cream-50 sm:text-3xl">
          Saved &amp; Cooking History
        </h1>
        <p className="mt-1 text-sm text-forest-700/75 dark:text-cream-200/70">
          Your favorite recipes, saved cooking videos, recently watched tutorials, AI creations, and kitchen logs.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar rounded-xl bg-white p-1 border border-cream-200 dark:bg-forest-900 dark:border-forest-800">
          {[
            { id: 'favorites', label: `Favorites (${favRecipes.length})`, icon: <Heart size={13} /> },
            { id: 'videos', label: `Saved Videos (${savedVideos.length})`, icon: <Bookmark size={13} /> },
            { id: 'watched', label: `Watched (${recentlyWatchedVideos.length})`, icon: <Play size={13} /> },
            { id: 'recent', label: `Recent (${recentRecipes.length})`, icon: <Clock size={13} /> },
            { id: 'history', label: `Cooked (${cookingHistory.length})`, icon: <History size={13} /> },
            { id: 'generated', label: `AI Saved (${generatedRecipes.length})`, icon: <Sparkles size={13} /> },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                tab === item.id
                  ? 'bg-forest-700 text-cream-50'
                  : 'text-forest-800 hover:bg-cream-100 dark:text-cream-200 dark:hover:bg-forest-800'
              }`}
            >
              {item.icon} {item.label}
            </button>
          ))}
        </div>

        {(tab === 'favorites' || tab === 'recent' || tab === 'videos') && (
          <div className="relative max-w-xs w-full">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-forest-500/70" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search saved..."
              className="w-full rounded-xl border border-cream-300 bg-white py-2 pl-9 pr-3 text-sm dark:border-forest-800 dark:bg-forest-900"
            />
          </div>
        )}
      </div>

      {tab === 'favorites' &&
        (favRecipes.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {favRecipes.map((r) => <RecipeCard key={r.id} recipe={r} />)}
          </div>
        ) : (
          <EmptyState icon={<Heart size={24} />} title="No favorites yet" subtitle="Tap the heart icon on any recipe to save it here." />
        ))}

      {tab === 'videos' &&
        (filteredSavedVideos.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredSavedVideos.map((v) => (
              <article key={`${v.source}-${v.id}`} className="kitchen-card overflow-hidden flex flex-col">
                <button
                  onClick={() => openVideoDetail(v)}
                  className="relative aspect-video w-full overflow-hidden bg-forest-950"
                >
                  {v.thumbnailUrl ? (
                    <img src={v.thumbnailUrl} alt={v.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-cream-200/60">
                      <Film size={32} />
                    </div>
                  )}
                  <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    {v.source}
                  </span>
                </button>
                <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <button onClick={() => openVideoDetail(v)} className="text-left text-sm font-bold line-clamp-2 hover:text-forest-700">
                      {v.title}
                    </button>
                    <p className="text-xs text-forest-600/80 dark:text-forest-300 truncate">{v.channel}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="sm" className="flex-1" onClick={() => openVideoDetail(v)}>
                      <Play size={13} /> Watch
                    </Button>
                    <a
                      href={v.watchUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-cream-300 dark:border-forest-700"
                      title="Open original"
                    >
                      <ExternalLink size={13} />
                    </a>
                    <button
                      onClick={() => toggleSaveVideo(v)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-800"
                      title="Remove saved video"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Bookmark size={24} />}
            title="No saved videos yet"
            subtitle="Bookmark any cooking tutorial from AI Cooking Video Finder to keep it here."
            action={<Button onClick={() => navigate('video-finder')}>Find Cooking Videos</Button>}
          />
        ))}

      {tab === 'watched' &&
        (recentlyWatchedVideos.length ? (
          <div className="space-y-3">
            <div className="flex justify-end">
              <Button variant="ghost" size="sm" onClick={clearRecentlyWatchedVideos}>
                <Trash2 size={13} /> Clear Watched History
              </Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {recentlyWatchedVideos.map((v) => (
                <button
                  key={`w-${v.source}-${v.id}`}
                  onClick={() => openVideoDetail(v)}
                  className="kitchen-card flex items-center gap-3 p-3 text-left hover:shadow-elevated"
                >
                  <div className="h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-forest-950">
                    {v.thumbnailUrl ? (
                      <img src={v.thumbnailUrl} alt={v.title} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-cream-200/60">
                        <Play size={16} />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="line-clamp-2 text-xs font-bold">{v.title}</div>
                    <div className="text-[11px] text-forest-600/80 dark:text-forest-300 truncate">{v.channel}</div>
                    {v.watchedAt && (
                      <div className="text-[10px] opacity-60">{new Date(v.watchedAt).toLocaleDateString()}</div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <EmptyState
            icon={<Play size={24} />}
            title="No watched videos yet"
            subtitle="Videos you open in Kitchen AI will appear in your history."
            action={<Button onClick={() => navigate('video-finder')}>Open Video Finder</Button>}
          />
        ))}

      {tab === 'recent' &&
        (recentRecipes.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {recentRecipes.map((r) => <RecipeCard key={r.id} recipe={r} />)}
          </div>
        ) : (
          <EmptyState icon={<Clock size={24} />} title="No recently viewed recipes" subtitle="Open any recipe to track it here." />
        ))}

      {tab === 'history' &&
        (cookingHistory.length ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {cookingHistory.map((h) => (
              <button
                key={h.id}
                onClick={() => navigate('recipe-detail', { recipeId: h.recipeId })}
                className="kitchen-card flex items-center gap-3.5 p-3 text-left"
              >
                <img src={h.imageUrl} alt={h.recipeTitle} className="h-16 w-16 rounded-xl object-cover" />
                <div>
                  <div className="font-display text-base font-bold">{h.recipeTitle}</div>
                  <div className="text-xs text-forest-600/80 dark:text-forest-300">
                    Cooked {h.servingsCooked} servings · {new Date(h.cookedAt).toLocaleDateString()}
                  </div>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <EmptyState icon={<History size={24} />} title="No cooking history yet" subtitle="Complete Smart Cooking Mode on any recipe to log it." />
        ))}

      {tab === 'generated' &&
        (generatedRecipes.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {generatedRecipes.map((r) => <RecipeCard key={r.id} recipe={r} />)}
          </div>
        ) : (
          <EmptyState icon={<Sparkles size={24} />} title="No saved AI recipes yet" subtitle="Generate a recipe with AI Chef and save it here." />
        ))}
    </div>
  );
}
