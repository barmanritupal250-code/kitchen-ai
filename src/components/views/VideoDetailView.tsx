import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  ChefHat,
  Clock,
  ExternalLink,
  Loader2,
  Search,
  Share2,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { generateRecipeApi, isAnyLiveAiConfigured } from '../../lib/api';
import type { Recipe } from '../../types';
import { Badge, Button, EmptyState } from '../ui/Shared';

export function VideoDetailView() {
  const {
    selectedVideo,
    recipes,
    language,
    preferences,
    navigate,
    toggleSaveVideo,
    isVideoSaved,
    openVideoSearch,
    addCustomRecipe,
    notify,
  } = useApp();

  const [aiCompanion, setAiCompanion] = useState<Recipe | null>(null);
  const [genLoading, setGenLoading] = useState(false);

  const relatedRecipe = useMemo(() => {
    if (!selectedVideo) return null;
    if (selectedVideo.relatedRecipeId) {
      const exact = recipes.find((r) => r.id === selectedVideo.relatedRecipeId);
      if (exact) return exact;
    }
    const titleLower = selectedVideo.title.toLowerCase();
    return (
      recipes.find((r) => {
        const words = r.title.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
        const hits = words.filter((w) => titleLower.includes(w));
        return hits.length >= 2 || (words.length > 0 && titleLower.includes(r.title.toLowerCase()));
      }) || null
    );
  }, [selectedVideo, recipes]);

  if (!selectedVideo) {
    return (
      <EmptyState
        icon={<Sparkles size={24} />}
        title="No video selected"
        subtitle="Pick any cooking video from the Video Finder to watch it here."
        action={<Button onClick={() => navigate('video-finder')}>Open Video Finder</Button>}
      />
    );
  }

  const saved = isVideoSaved(selectedVideo.id, selectedVideo.source);
  const canEmbed = selectedVideo.isEmbeddable !== false && Boolean(selectedVideo.embedUrl);

  const handleShare = async () => {
    const text = `${selectedVideo.title} — ${selectedVideo.channel}`;
    if (navigator.share) {
      await navigator.share({ title: selectedVideo.title, text, url: selectedVideo.watchUrl }).catch(() => {});
    } else {
      await navigator.clipboard?.writeText(`${text}\n${selectedVideo.watchUrl}`);
      notify('Video link copied to clipboard!', 'success');
    }
  };

  const similarQuery = selectedVideo.title
    .replace(/[|#•()\[\]-].*$/, '')
    .trim()
    .split(/\s+/)
    .slice(0, 4)
    .join(' ');

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          onClick={() => navigate('video-finder')}
          className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-semibold text-forest-800 hover:bg-cream-200 dark:text-cream-100 dark:hover:bg-forest-800"
        >
          <ArrowLeft size={16} /> Back to Videos
        </button>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={saved ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => toggleSaveVideo(selectedVideo)}
          >
            {saved ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}
            {saved ? 'Saved' : 'Save Video'}
          </Button>
          <Button variant="secondary" size="sm" onClick={handleShare}>
            <Share2 size={14} /> Share
          </Button>
          <a
            href={selectedVideo.watchUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Open Original <ExternalLink size={13} />
          </a>
        </div>
      </div>

      {/* Player / Non-embeddable Notice */}
      <div className="kitchen-card overflow-hidden">
        {canEmbed ? (
          <div className="aspect-video w-full bg-black">
            <iframe
              src={selectedVideo.embedUrl}
              title={selectedVideo.title}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="relative flex aspect-video w-full flex-col items-center justify-center gap-3 overflow-hidden bg-forest-950 p-6 text-center text-cream-50">
            {selectedVideo.thumbnailUrl && (
              <img
                src={selectedVideo.thumbnailUrl}
                alt={selectedVideo.title}
                className="absolute inset-0 h-full w-full object-cover opacity-30 blur-[1px]"
              />
            )}
            <div className="relative space-y-3 max-w-md">
              <Badge tone="amber">External Playback</Badge>
              <h2 className="font-display text-lg font-bold">
                Embedding is not permitted by this source
              </h2>
              <p className="text-xs text-cream-100/90">
                Open the video directly on {selectedVideo.source} to watch it safely with full creator credit.
              </p>
              <a
                href={selectedVideo.watchUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-elevated hover:bg-rose-700"
              >
                Watch on {selectedVideo.source} <ExternalLink size={15} />
              </a>
            </div>
          </div>
        )}

        {/* Metadata */}
        <div className="p-5 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={selectedVideo.source === 'YouTube' ? 'red' : 'green'}>
              {selectedVideo.source}
            </Badge>
            {selectedVideo.language && <Badge tone="slate">{selectedVideo.language.toUpperCase()}</Badge>}
            {selectedVideo.duration && (
              <Badge tone="cream">
                <Clock size={11} /> {selectedVideo.duration}
              </Badge>
            )}
          </div>
          <h1 className="font-display text-xl font-bold text-forest-950 dark:text-cream-50 sm:text-2xl">
            {selectedVideo.title}
          </h1>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-forest-700 dark:text-forest-200">
            <span className="font-semibold">{selectedVideo.channel}</span>
            {selectedVideo.publishedAt && (
              <span className="text-xs opacity-75">{selectedVideo.publishedAt.slice(0, 10)}</span>
            )}
          </div>
          {selectedVideo.description && (
            <p className="whitespace-pre-line text-xs leading-relaxed text-forest-700/85 dark:text-cream-200/80 border-t border-cream-200 pt-3 dark:border-forest-800">
              {selectedVideo.description}
            </p>
          )}
          <div className="flex flex-wrap gap-2 pt-2">
            <Button variant="secondary" size="sm" onClick={() => openVideoSearch(similarQuery)}>
              <Search size={14} /> Find Similar Videos
            </Button>
            <Button variant="ghost" size="sm" onClick={() => navigate('cook-with-ingredients')}>
              <ChefHat size={14} /> Match With My Ingredients
            </Button>
          </div>
        </div>
      </div>

      {/* Related Recipe From Kitchen AI Library (or Optional AI Companion) */}
      {(relatedRecipe || aiCompanion) ? (
        (() => {
          const rec = relatedRecipe || aiCompanion!;
          return (
            <section className="kitchen-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <Badge tone="green">{relatedRecipe ? 'Related Recipe' : 'AI Generated Recipe Guide'}</Badge>
                  <h2 className="mt-1 font-display text-xl font-bold text-forest-950 dark:text-cream-50">
                    {rec.title}
                  </h2>
                  <p className="text-xs text-forest-600/80 dark:text-forest-300">
                    {rec.cuisine} · {rec.prepTimeMin + rec.cookTimeMin} min · {rec.difficulty}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => navigate('cooking', { recipeId: rec.id })}>
                    <ChefHat size={14} /> Smart Cooking
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => navigate('recipe-detail', { recipeId: rec.id })}>
                    Full Recipe
                  </Button>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-forest-700 dark:text-saffron-400">
                    Ingredients ({rec.ingredients.length})
                  </h3>
                  <ul className="space-y-1 text-xs text-forest-800 dark:text-cream-200">
                    {rec.ingredients.map((ing) => (
                      <li key={ing.name} className="flex justify-between border-b border-cream-200/70 py-1 dark:border-forest-800">
                        <span>{ing.name}</span>
                        <span className="font-semibold">{ing.quantity} {ing.unit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-forest-700 dark:text-saffron-400">
                    Cooking Steps
                  </h3>
                  <ol className="space-y-2 text-xs text-forest-800 dark:text-cream-200">
                    {rec.steps.map((st) => (
                      <li key={st.stepNumber} className="flex gap-2">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-forest-700 text-[10px] font-bold text-cream-50">
                          {st.stepNumber}
                        </span>
                        <span>{st.instruction}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </section>
          );
        })()
      ) : (
        <section className="kitchen-card p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-forest-950 dark:text-cream-50">
              Want Ingredients &amp; Step-by-Step Instructions Under This Video?
            </h3>
            <p className="text-xs text-forest-600/80 dark:text-forest-300">
              {isAnyLiveAiConfigured()
                ? 'Generate a structured recipe guide matching this video using your connected AI.'
                : 'Connect a Gemini API key or backend server in Settings → AI Connection to generate live recipe guides.'}
            </p>
          </div>
          {isAnyLiveAiConfigured() ? (
            <Button
              size="sm"
              disabled={genLoading}
              onClick={async () => {
                setGenLoading(true);
                const res = await generateRecipeApi({
                  ingredients: [similarQuery],
                  cuisine: 'Indian',
                  mealType: 'Dinner',
                  maxMinutes: 45,
                  difficulty: 'Easy',
                  diet: preferences.dietPreference,
                  allergies: preferences.allergies,
                  servings: preferences.householdSize || 2,
                  language,
                });
                setGenLoading(false);
                if (res.recipe) {
                  addCustomRecipe(res.recipe);
                  setAiCompanion(res.recipe);
                  notify('Recipe guide ready below video!', 'success');
                } else {
                  notify(res.error?.message || 'Could not generate recipe guide.', 'error');
                }
              }}
            >
              {genLoading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
              Generate Recipe Guide
            </Button>
          ) : (
            <Button size="sm" variant="secondary" onClick={() => navigate('settings')}>
              Configure AI Key
            </Button>
          )}
        </section>
      )}
    </div>
  );
}
