import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  ChefHat,
  Clock,
  ExternalLink,
  Film,
  Globe,
  History,
  KeyRound,
  Loader2,
  Play,
  Search,
  Share2,
  ShoppingCart,
  Sparkles,
  Trash2,
  Tv,
  Video,
  X,
  Youtube,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  buildInternetVideoLinks,
  searchCookingVideosApi,
  type CookingVideoItem,
} from '../../lib/api';
import type {
  CookingVideo,
  VideoDurationFilter,
  VideoLanguageFilter,
  VideoSourceFilter,
} from '../../types';
import { Badge, Button, EmptyState } from '../ui/Shared';

const POPULAR_DISHES = [
  'Biryani',
  'Momos',
  'Chicken Curry',
  'Paneer Masala',
  'Chowmein',
  'Chocolate Cake',
  'Masor Tenga',
  'Masala Dosa',
  'Dal Tadka',
  'Butter Chicken',
  'Egg Fried Rice',
  'Aloo Paratha',
];

const LANG_OPTIONS: Array<{ id: VideoLanguageFilter; label: string }> = [
  { id: 'all', label: 'All Languages' },
  { id: 'hi', label: 'Hindi' },
  { id: 'en', label: 'English' },
  { id: 'as', label: 'Assamese' },
  { id: 'other', label: 'Other' },
];

const HINDI_DISH_ALIASES: Record<string, string> = {
  'बिरयानी': 'biryani',
  'चिकन': 'chicken',
  'चिकन करी': 'chicken',
  'पनीर': 'paneer',
  'पनीर मसाला': 'paneer',
  'दाल': 'dal',
  'डोसा': 'dosa',
  'पोहा': 'poha',
  'पास्ता': 'pasta',
  'पालक': 'palak',
  'मछली': 'masor tenga',
  'चाउमीन': 'noodles',
  'मोमोज': 'momos',
  'केक': 'cake',
};

export function VideoFinderView() {
  const {
    recipes,
    addMissingIngredientsToList,
    language,
    navigate,
    pendingVideoQuery,
    setPendingVideoQuery,
    openVideoDetail,
    savedVideos,
    toggleSaveVideo,
    isVideoSaved,
    recentlyWatchedVideos,
    videoSearchHistory,
    addVideoSearchHistory,
    clearVideoSearchHistory,
    videoPreferences,
    updateVideoPreferences,
    notify,
  } = useApp();

  const [queryInput, setQueryInput] = useState(pendingVideoQuery || '');
  const [activeQuery, setActiveQuery] = useState(pendingVideoQuery || '');
  const [sourceTab, setSourceTab] = useState<VideoSourceFilter>('all');
  const [langFilter, setLangFilter] = useState<VideoLanguageFilter>(
    videoPreferences.preferredLanguage || (['hi', 'en', 'as'].includes(language) ? language : 'all'),
  );
  const [durationFilter, setDurationFilter] = useState<VideoDurationFilter>(videoPreferences.preferredDuration);
  const [beginnerOnly, setBeginnerOnly] = useState(videoPreferences.beginnerFriendlyOnly);
  const [quickOnly, setQuickOnly] = useState(videoPreferences.quickCookingOnly);

  const [videos, setVideos] = useState<CookingVideo[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [providerStatus, setProviderStatus] = useState<{ yt?: boolean; web?: boolean; cached?: boolean }>({});
  const [hasSearched, setHasSearched] = useState(false);

  const toCookingVideo = (item: CookingVideoItem): CookingVideo => ({
    id: item.id,
    title: item.title,
    channel: item.channel,
    thumbnailUrl: item.thumbnailUrl,
    publishedAt: item.publishedAt,
    duration: item.duration,
    durationSeconds: item.durationSeconds,
    language: item.language || (langFilter === 'all' ? 'en' : langFilter),
    source: item.source || 'YouTube',
    description: item.description,
    isEmbeddable: item.isEmbeddable ?? true,
    embedUrl: item.embedUrl,
    watchUrl: item.watchUrl,
  });

  const runSearch = useCallback(
    async (
      rawQuery: string,
      opts?: {
        pageToken?: string;
        append?: boolean;
        lang?: VideoLanguageFilter;
        source?: VideoSourceFilter;
        duration?: VideoDurationFilter;
        beginner?: boolean;
        quick?: boolean;
      },
    ) => {
      const q = rawQuery.trim();
      if (!q) return;

      const useLang = opts?.lang ?? langFilter;
      const useSource = opts?.source ?? sourceTab;
      const useDuration = opts?.duration ?? durationFilter;
      const useBeginner = opts?.beginner ?? beginnerOnly;
      const useQuick = opts?.quick ?? quickOnly;

      if (opts?.append) setLoadingMore(true);
      else {
        setLoading(true);
        setVideos([]);
        setNextPageToken(undefined);
        setErrorMessage(null);
      }

      setActiveQuery(q);
      setHasSearched(true);

      const style = useBeginner ? 'beginner' : useQuick ? 'quick' : 'any';
      const res = await searchCookingVideosApi(q, useLang, {
        duration: useDuration,
        source: useSource,
        pageToken: opts?.pageToken,
        maxResults: 12,
        style,
      });

      const mapped = (res.videos || []).map(toCookingVideo);

      if (opts?.append) {
        setVideos((prev) => {
          const seen = new Set(prev.map((v) => `${v.source}:${v.id}`));
          return [...prev, ...mapped.filter((v) => !seen.has(`${v.source}:${v.id}`))];
        });
        setLoadingMore(false);
      } else {
        setVideos(mapped);
        setLoading(false);
        addVideoSearchHistory(q, useLang, useSource, mapped.length);
      }

      setNextPageToken(res.nextPageToken);
      setProviderStatus({
        yt: res.youtubeConfigured,
        web: res.webVideoConfigured,
        cached: res.cached,
      });

      if (res.error?.message) {
        setErrorMessage(res.error.message);
      } else if (mapped.length === 0 && !opts?.append) {
        setErrorMessage('No matching cooking videos returned for this filter. Try another language or keyword.');
      }
    },
    [langFilter, sourceTab, durationFilter, beginnerOnly, quickOnly, addVideoSearchHistory],
  );

  // Trigger initial search if navigated from Home card / Video Detail "Find Similar"
  useEffect(() => {
    if (pendingVideoQuery) {
      setQueryInput(pendingVideoQuery);
      runSearch(pendingVideoQuery);
      setPendingVideoQuery('');
    }
  }, [pendingVideoQuery, setPendingVideoQuery, runSearch]);

  // Persist user video preferences
  useEffect(() => {
    updateVideoPreferences({
      preferredLanguage: langFilter,
      preferredDuration: durationFilter,
      beginnerFriendlyOnly: beginnerOnly,
      quickCookingOnly: quickOnly,
    });
  }, [langFilter, durationFilter, beginnerOnly, quickOnly, updateVideoPreferences]);

  const filteredVideos = useMemo(() => {
    return videos.filter((v) => {
      if (sourceTab === 'youtube' && v.source !== 'YouTube') return false;
      if (sourceTab === 'web' && v.source === 'YouTube') return false;
      if (quickOnly && v.durationSeconds && v.durationSeconds > 15 * 60) return false;
      return true;
    });
  }, [videos, sourceTab, quickOnly]);

  const externalLinks = useMemo(
    () => buildInternetVideoLinks(activeQuery || queryInput || 'Indian cooking recipe', langFilter === 'all' ? 'en' : langFilter),
    [activeQuery, queryInput, langFilter],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(queryInput);
  };

  const handleShare = async (video: CookingVideo) => {
    const shareText = `${video.title} (${video.channel}) — ${video.watchUrl}`;
    if (navigator.share) {
      await navigator.share({ title: video.title, text: video.channel, url: video.watchUrl }).catch(() => {});
    } else {
      await navigator.clipboard?.writeText(shareText);
      notify('Video link copied!', 'success');
    }
  };

  const applyFilterAndSearch = (patch: {
    lang?: VideoLanguageFilter;
    source?: VideoSourceFilter;
    duration?: VideoDurationFilter;
    beginner?: boolean;
    quick?: boolean;
  }) => {
    if (patch.lang !== undefined) setLangFilter(patch.lang);
    if (patch.source !== undefined) setSourceTab(patch.source);
    if (patch.duration !== undefined) setDurationFilter(patch.duration);
    if (patch.beginner !== undefined) setBeginnerOnly(patch.beginner);
    if (patch.quick !== undefined) setQuickOnly(patch.quick);
    if (activeQuery) runSearch(activeQuery, patch);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-forest-800 via-forest-700 to-forest-950 p-6 text-cream-50 shadow-elevated sm:p-8">
        <div className="absolute right-0 top-0 h-full w-1/2 bg-[radial-gradient(circle_at_85%_20%,rgba(233,196,106,0.22),transparent_65%)]" />
        <div className="relative space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
              <Video size={12} /> AI Cooking Video Finder
            </div>
            <button
              onClick={() => navigate('favorites')}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-cream-50 backdrop-blur-sm hover:bg-white/25"
            >
              <Bookmark size={12} /> Saved ({savedVideos.length})
            </button>
          </div>
          <div className="max-w-2xl">
            <h1 className="font-display text-2xl font-bold sm:text-3xl">
              What Do You Want To Cook?
            </h1>
            <p className="mt-1.5 text-sm text-forest-100/90">
              Search any dish, recipe, cuisine, or ingredient — discover real cooking tutorials across YouTube and web sources in Hindi, English &amp; Assamese.
            </p>
          </div>

          {/* Search Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-forest-600" />
              <input
                type="search"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Search Biryani, Momos, Chicken Curry, Paneer Masala, Chowmein, Cake..."
                className="w-full rounded-2xl border-0 bg-white py-3.5 pl-11 pr-10 text-sm text-forest-950 shadow-sm placeholder:text-forest-500/70 focus:outline-none focus:ring-2 focus:ring-saffron-400"
              />
              {queryInput && (
                <button
                  type="button"
                  onClick={() => setQueryInput('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-forest-500 hover:bg-cream-100"
                >
                  <X size={15} />
                </button>
              )}
            </div>
            <Button type="submit" variant="saffron" size="lg" className="shrink-0">
              <Search size={16} /> Find Videos
            </Button>
          </form>

          {/* Popular Dishes */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {POPULAR_DISHES.map((dish) => (
              <button
                key={dish}
                onClick={() => {
                  setQueryInput(dish);
                  runSearch(dish);
                }}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  activeQuery.toLowerCase() === dish.toLowerCase()
                    ? 'bg-saffron-400 text-forest-950'
                    : 'bg-white/15 text-cream-50 hover:bg-white/25'
                }`}
              >
                {dish}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Tabs + Filters */}
      <div className="kitchen-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Source Tabs */}
          <div className="flex gap-1 rounded-xl bg-cream-100 p-1 dark:bg-forest-950">
            {[
              { id: 'all' as VideoSourceFilter, label: 'All Videos', icon: <Globe size={13} /> },
              { id: 'youtube' as VideoSourceFilter, label: 'YouTube', icon: <Youtube size={13} /> },
              { id: 'web' as VideoSourceFilter, label: 'Other Websites', icon: <Tv size={13} /> },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => applyFilterAndSearch({ source: tab.id })}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  sourceTab === tab.id
                    ? 'bg-forest-700 text-cream-50 shadow-sm'
                    : 'text-forest-800 hover:bg-white dark:text-cream-200 dark:hover:bg-forest-800'
                }`}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>

          {/* Search Status */}
          <div className="flex flex-wrap items-center gap-2">
            {providerStatus.cached && <Badge tone="green">Cached</Badge>}
            <button
              onClick={() => navigate('cook-with-ingredients')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-forest-700 hover:underline dark:text-saffron-400"
            >
              <Sparkles size={13} /> Search by Ingredients Instead
            </button>
          </div>
        </div>

        {/* Language, Duration & Style Filters */}
        <div className="flex flex-wrap gap-2 pt-1">
          {LANG_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              onClick={() => applyFilterAndSearch({ lang: opt.id })}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                langFilter === opt.id
                  ? 'border-forest-700 bg-forest-700 text-cream-50'
                  : 'border-cream-300 bg-white text-forest-800 hover:border-forest-500 dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
          <span className="mx-1 hidden h-6 w-px bg-cream-300 sm:inline-block dark:bg-forest-700" />
          {[
            { id: 'any' as VideoDurationFilter, label: 'Any Length' },
            { id: 'short' as VideoDurationFilter, label: 'Short Videos (<4m)' },
            { id: 'medium' as VideoDurationFilter, label: 'Full Tutorials (4–20m)' },
          ].map((opt) => (
            <button
              key={opt.id}
              onClick={() => applyFilterAndSearch({ duration: opt.id })}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                durationFilter === opt.id
                  ? 'border-rose-600 bg-rose-600 text-white'
                  : 'border-cream-300 bg-white text-forest-800 hover:border-rose-400 dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
          <button
            onClick={() => applyFilterAndSearch({ beginner: !beginnerOnly })}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
              beginnerOnly
                ? 'border-amber-600 bg-amber-600 text-white'
                : 'border-cream-300 bg-white text-forest-800 hover:border-amber-400 dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100'
            }`}
          >
            Beginner Friendly
          </button>
          <button
            onClick={() => applyFilterAndSearch({ quick: !quickOnly })}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
              quickOnly
                ? 'border-emerald-600 bg-emerald-600 text-white'
                : 'border-cream-300 bg-white text-forest-800 hover:border-emerald-400 dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100'
            }`}
          >
            Quick Cooking
          </button>
        </div>
      </div>

      {/* Recent Search History */}
      {videoSearchHistory.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-forest-600 dark:text-forest-300">
            <History size={13} /> Recent:
          </span>
          {videoSearchHistory.slice(0, 8).map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setQueryInput(item.query);
                runSearch(item.query, { lang: item.language, source: item.sourceFilter });
              }}
              className="rounded-full bg-cream-200 px-3 py-1 text-xs font-medium text-forest-800 hover:bg-cream-300 dark:bg-forest-800 dark:text-cream-100 dark:hover:bg-forest-700"
            >
              {item.query}
            </button>
          ))}
          <button
            onClick={clearVideoSearchHistory}
            className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline"
          >
            <Trash2 size={12} /> Clear
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="kitchen-card flex flex-col items-center justify-center gap-3 p-12 text-center">
          <Loader2 size={28} className="animate-spin text-forest-700 dark:text-saffron-400" />
          <p className="text-sm font-semibold">Searching real cooking videos for “{activeQuery}”...</p>
        </div>
      )}

      {/* Real Video Results Grid */}
      {!loading && filteredVideos.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-forest-950 dark:text-cream-50">
              {filteredVideos.length} Real Cooking Videos for “{activeQuery}”
            </h2>
            <a
              href={externalLinks.youtube}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
            >
              More on YouTube <ExternalLink size={12} />
            </a>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredVideos.map((video) => {
              const saved = isVideoSaved(video.id, video.source);
              return (
                <article key={`${video.source}-${video.id}`} className="kitchen-card overflow-hidden flex flex-col group">
                  <button
                    onClick={() => openVideoDetail(video)}
                    className="relative aspect-video w-full overflow-hidden bg-forest-950 text-left"
                  >
                    {video.thumbnailUrl ? (
                      <img
                        src={video.thumbnailUrl}
                        alt={video.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-cream-200/60">
                        <Film size={36} />
                      </div>
                    )}
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20 transition group-hover:bg-black/35">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-600 text-white shadow-elevated transition group-hover:scale-110">
                        <Play size={20} fill="currentColor" className="ml-0.5" />
                      </span>
                    </div>
                    <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold text-white ${
                          video.source === 'YouTube' ? 'bg-rose-600' : 'bg-forest-700'
                        }`}
                      >
                        {video.source}
                      </span>
                      {video.language && (
                        <span className="rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                          {video.language}
                        </span>
                      )}
                    </div>
                    {video.duration && (
                      <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-black/80 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                        <Clock size={10} /> {video.duration}
                      </span>
                    )}
                  </button>

                  <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                    <div>
                      <button
                        onClick={() => openVideoDetail(video)}
                        className="text-left font-display text-sm font-bold leading-snug text-forest-950 line-clamp-2 hover:text-forest-700 dark:text-cream-50"
                      >
                        {video.title}
                      </button>
                      <p className="mt-1 text-xs text-forest-600/80 dark:text-forest-300 truncate">
                        {video.channel}
                        {video.publishedAt ? ` · ${video.publishedAt.slice(0, 10)}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <Button size="sm" className="flex-1" onClick={() => openVideoDetail(video)}>
                        <Play size={13} /> Watch
                      </Button>
                      <a
                        href={video.watchUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-8 items-center justify-center rounded-xl border border-cream-300 px-2.5 text-xs font-semibold text-forest-800 hover:bg-cream-100 dark:border-forest-700 dark:text-cream-100 dark:hover:bg-forest-800"
                        title="Open source website"
                      >
                        <ExternalLink size={13} />
                      </a>
                      <button
                        onClick={() => toggleSaveVideo(video)}
                        aria-label={saved ? 'Remove saved video' : 'Save video'}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-cream-300 text-forest-800 hover:bg-cream-100 dark:border-forest-700 dark:text-cream-100 dark:hover:bg-forest-800"
                      >
                        {saved ? <BookmarkCheck size={14} className="text-forest-700 dark:text-saffron-400" /> : <Bookmark size={14} />}
                      </button>
                      <button
                        onClick={() => handleShare(video)}
                        aria-label="Share video"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-cream-300 text-forest-800 hover:bg-cream-100 dark:border-forest-700 dark:text-cream-100 dark:hover:bg-forest-800"
                      >
                        <Share2 size={14} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {nextPageToken && (
            <div className="flex justify-center pt-2">
              <Button
                variant="secondary"
                disabled={loadingMore}
                onClick={() => runSearch(activeQuery, { pageToken: nextPageToken, append: true })}
              >
                {loadingMore ? <Loader2 size={15} className="animate-spin" /> : null}
                Load More Videos
              </Button>
            </div>
          )}
        </section>
      )}

      {/* Honest API Setup Card + Real Direct Platform Search Links (when API key isn't set or returns error) */}
      {!loading && (errorMessage || !hasSearched) && (
        <section className="kitchen-card p-5 space-y-4">
          {errorMessage && (
            <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-start sm:justify-between dark:border-amber-800/40 dark:bg-amber-950/30">
              <div className="flex items-start gap-3">
                <KeyRound size={20} className="mt-0.5 shrink-0 text-amber-700 dark:text-amber-300" />
                <div className="space-y-1">
                  <div className="text-sm font-bold text-amber-950 dark:text-amber-100">
                    In-App Video API Setup Notice
                  </div>
                  <p className="text-xs leading-relaxed text-amber-900/85 dark:text-amber-200/85">
                    {errorMessage}
                  </p>
                  {providerStatus.yt === false && (
                    <p className="text-[11px] text-amber-800/80 dark:text-amber-200/70">
                      For production security, add <code>YOUTUBE_API_KEY</code> (and optional <code>BRAVE_SEARCH_API_KEY</code>) in your backend <code>server/.env</code>. For private testing on this device, you can also paste your personal YouTube Data API v3 key in Settings → AI Connection.
                    </p>
                  )}
                </div>
              </div>
              <Button variant="secondary" size="sm" className="shrink-0" onClick={() => navigate('settings')}>
                Open AI &amp; Video Setup
              </Button>
            </div>
          )}

          <div>
            <h3 className="font-display text-base font-bold text-forest-950 dark:text-cream-50">
              Open Real Live Video Search for “{activeQuery || queryInput || 'Indian Recipes'}”
            </h3>
            <p className="mt-0.5 text-xs text-forest-600/80 dark:text-forest-300">
              These links open official live search results directly on each platform (zero fake videos or scraped data):
            </p>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: 'YouTube', sub: 'Full tutorials', href: externalLinks.youtube, cls: 'bg-rose-600 hover:bg-rose-700 text-white' },
              { label: 'YouTube Shorts', sub: 'Quick clips', href: externalLinks.shorts, cls: 'bg-red-700 hover:bg-red-800 text-white' },
              { label: 'Google Videos', sub: 'All websites', href: externalLinks.googleVideos, cls: 'bg-sky-700 hover:bg-sky-800 text-white' },
              { label: 'Instagram Reels', sub: 'Short reels', href: externalLinks.instagram, cls: 'bg-fuchsia-700 hover:bg-fuchsia-800 text-white' },
              { label: 'Facebook Videos', sub: 'Watch hub', href: externalLinks.facebook, cls: 'bg-indigo-700 hover:bg-indigo-800 text-white' },
            ].map((p) => (
              <a
                key={p.label}
                href={p.href}
                target="_blank"
                rel="noreferrer"
                className={`flex items-center justify-between rounded-2xl px-4 py-3 text-left transition ${p.cls}`}
              >
                <div>
                  <div className="text-xs font-bold">{p.label}</div>
                  <div className="text-[10px] opacity-85">{p.sub}</div>
                </div>
                <ExternalLink size={14} />
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Matching Recipe Companion: Ingredients & Step-by-Step Cooking Method right under videos */}
      {(() => {
        const raw = (activeQuery || queryInput || '').trim().toLowerCase();
        if (!raw) return null;
        const normalized = HINDI_DISH_ALIASES[raw] || raw;
        const tokens = normalized.split(/\s+/).filter((t) => t.length > 2);
        const matched = recipes.find((r) => {
          const hay = `${r.title} ${r.cuisine} ${r.tags.join(' ')}`.toLowerCase();
          return hay.includes(normalized) || (tokens.length > 0 && tokens.some((t) => hay.includes(t)));
        });
        if (!matched) return null;
        return (
          <section className="kitchen-card p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={matched.imageUrl}
                  alt={matched.title}
                  className="h-16 w-16 shrink-0 rounded-2xl object-cover"
                />
                <div>
                  <Badge tone="green">Recipe Guide · {matched.cuisine}</Badge>
                  <h3 className="mt-1 font-display text-lg font-bold text-forest-950 dark:text-cream-50">
                    {matched.title} — Ingredients &amp; Method
                  </h3>
                  <p className="text-xs text-forest-600/80 dark:text-forest-300">
                    Prep {matched.prepTimeMin}m · Cook {matched.cookTimeMin}m · {matched.difficulty} · {matched.servings} servings
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => navigate('cooking', { recipeId: matched.id })}>
                  <ChefHat size={13} /> Smart Cooking
                </Button>
                <Button size="sm" variant="secondary" onClick={() => addMissingIngredientsToList(matched)}>
                  <ShoppingCart size={13} /> Add Missing
                </Button>
                <Button size="sm" variant="ghost" onClick={() => navigate('recipe-detail', { recipeId: matched.id })}>
                  Full Recipe
                </Button>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2 border-t border-cream-200 pt-4 dark:border-forest-800">
              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-forest-700 dark:text-saffron-400">
                  Ingredients ({matched.ingredients.length})
                </h4>
                <ul className="space-y-1 text-xs">
                  {matched.ingredients.map((ing) => (
                    <li
                      key={ing.name}
                      className="flex justify-between border-b border-cream-200/70 py-1 dark:border-forest-800"
                    >
                      <span>{ing.name}</span>
                      <span className="font-semibold text-forest-800 dark:text-cream-100">
                        {ing.quantity} {ing.unit}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-forest-700 dark:text-saffron-400">
                  Step-by-Step Cooking Instructions
                </h4>
                <ol className="space-y-2 text-xs leading-relaxed">
                  {matched.steps.map((st) => (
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
      })()}

      {/* Recently Watched Videos */}
      {recentlyWatchedVideos.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-forest-950 dark:text-cream-50">
              Recently Watched Videos
            </h2>
            <button
              onClick={() => navigate('favorites')}
              className="text-xs font-semibold text-forest-700 hover:underline dark:text-saffron-400"
            >
              View All Saved
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {recentlyWatchedVideos.slice(0, 4).map((v) => (
              <button
                key={`recent-${v.source}-${v.id}`}
                onClick={() => openVideoDetail(v)}
                className="kitchen-card flex items-center gap-3 p-2.5 text-left hover:shadow-elevated"
              >
                <div className="h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-forest-950">
                  {v.thumbnailUrl ? (
                    <img src={v.thumbnailUrl} alt={v.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-cream-200/60">
                      <Play size={16} />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="line-clamp-2 text-xs font-bold text-forest-950 dark:text-cream-50">{v.title}</div>
                  <div className="truncate text-[11px] text-forest-600/80 dark:text-forest-300">{v.channel}</div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {!hasSearched && videos.length === 0 && recentlyWatchedVideos.length === 0 && (
        <EmptyState
          icon={<Video size={26} />}
          title="Search any dish to watch real tutorials"
          subtitle="Try Biryani, Momos, Chicken Curry, Paneer Masala, Chowmein, or Cake above."
        />
      )}
    </div>
  );
}
