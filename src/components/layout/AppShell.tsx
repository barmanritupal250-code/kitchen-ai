import React, { useState } from 'react';
import {
  Activity,
  Bell,
  BookOpen,
  CalendarDays,
  ChefHat,
  Globe,
  Heart,
  Home,
  LifeBuoy,
  MessageSquareText,
  Moon,
  Package,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Sun,
  User,
  Menu,
  X,
  Camera,
  UtensilsCrossed,
  Video,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { AppRoute, Language } from '../../types';
import { KitchenLogo } from '../ui/Logo';
import { LANGUAGE_LABELS } from '../../i18n/translations';

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    route,
    navigate,
    t,
    settings,
    toggleTheme,
    language,
    setLanguage,
    unreadCount,
    expiringItems,
    user,
    globalSearch,
    setGlobalSearch,
  } = useApp();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);

  const navGroups: Array<{
    title: string;
    items: Array<{ id: AppRoute; label: string; icon: React.ReactNode; badge?: number }>;
  }> = [
    {
      title: 'Discover',
      items: [
        { id: 'home', label: t.nav.home, icon: <Home size={18} /> },
        { id: 'video-finder', label: 'Video Finder', icon: <Video size={18} /> },
        { id: 'cook-with-ingredients', label: 'What Can I Cook?', icon: <UtensilsCrossed size={18} /> },
        { id: 'recipes', label: 'Discover', icon: <BookOpen size={18} /> },
        { id: 'ai-hub', label: 'AI Kitchen', icon: <Sparkles size={18} /> },
        { id: 'scanner', label: t.nav.scanner, icon: <Camera size={18} /> },
        { id: 'generator', label: t.nav.generator, icon: <ChefHat size={18} /> },
        { id: 'assistant', label: t.nav.assistant, icon: <MessageSquareText size={18} /> },
      ],
    },
    {
      title: 'Manage Kitchen',
      items: [
        { id: 'kitchen', label: t.nav.kitchen, icon: <Package size={18} />, badge: expiringItems.length || undefined },
        { id: 'planner', label: t.nav.planner, icon: <CalendarDays size={18} /> },
        { id: 'shopping', label: t.nav.shopping, icon: <ShoppingCart size={18} /> },
        { id: 'nutrition', label: 'Nutrition', icon: <Activity size={18} /> },
        { id: 'favorites', label: t.nav.favorites, icon: <Heart size={18} /> },
      ],
    },
    {
      title: 'Account',
      items: [
        { id: 'notifications', label: t.nav.notifications, icon: <Bell size={18} />, badge: unreadCount || undefined },
        { id: 'profile', label: t.nav.profile, icon: <User size={18} /> },
        { id: 'settings', label: t.nav.settings, icon: <Settings size={18} /> },
        { id: 'help', label: 'Help Center', icon: <LifeBuoy size={18} /> },
        { id: 'admin', label: t.nav.admin, icon: <ShieldCheck size={18} /> },
      ],
    },
  ];

  const handleNav = (id: AppRoute) => {
    navigate(id);
    setDrawerOpen(false);
  };

  // Full-screen cooking mode hides shell chrome for distraction-free cooking
  if (route === 'cooking') {
    return <div className="min-h-screen bg-cream-100 dark:bg-forest-950">{children}</div>;
  }

  return (
    <div className="flex min-h-screen bg-cream-100 text-forest-950 dark:bg-forest-950 dark:text-cream-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-cream-200 bg-white dark:border-forest-800/80 dark:bg-[#0D2118] lg:flex sticky top-0 h-screen">
        <div className="flex h-16 items-center justify-between px-5 border-b border-cream-200/80 dark:border-forest-800/60">
          <button onClick={() => handleNav('home')} className="text-left">
            <KitchenLogo size={36} showText />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {navGroups.map((group) => (
            <div key={group.title}>
              <div className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-forest-500/70 dark:text-forest-400/70">
                {group.title}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active =
                    route === item.id ||
                    (item.id === 'recipes' && route === 'recipe-detail') ||
                    (item.id === 'video-finder' && route === 'video-detail');
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNav(item.id)}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                        active
                          ? 'bg-forest-700 text-cream-50 shadow-sm dark:bg-forest-500'
                          : 'text-forest-800 hover:bg-cream-100 dark:text-cream-200/90 dark:hover:bg-forest-800/50'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        {item.icon}
                        {item.label}
                      </span>
                      {item.badge ? (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            active
                              ? 'bg-saffron-400 text-forest-950'
                              : 'bg-forest-100 text-forest-700 dark:bg-forest-800 dark:text-saffron-400'
                          }`}
                        >
                          {item.badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-cream-200/80 p-3 dark:border-forest-800/60">
          <button
            onClick={() => handleNav('profile')}
            className="flex w-full items-center gap-3 rounded-xl bg-cream-100/90 p-2.5 text-left transition hover:bg-cream-200 dark:bg-forest-900/70 dark:hover:bg-forest-800"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest-700 text-sm font-bold text-cream-50">
              {(user?.fullName || 'C').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-forest-950 dark:text-cream-50">
                {user?.fullName || 'Guest Chef'}
              </div>
              <div className="truncate text-[11px] text-forest-600/75 dark:text-forest-300">
                {user?.isLocalSession ? 'Local Mode' : user?.email || 'Explore'}
              </div>
            </div>
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <div className="relative flex w-72 max-w-[82vw] flex-col bg-white shadow-elevated dark:bg-[#0D2118]">
            <div className="flex h-16 items-center justify-between border-b border-cream-200 px-4 dark:border-forest-800">
              <KitchenLogo size={34} showText />
              <button
                onClick={() => setDrawerOpen(false)}
                className="rounded-full p-1.5 text-forest-700 hover:bg-cream-100 dark:text-cream-100 dark:hover:bg-forest-800"
              >
                <X size={20} />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
              {navGroups.map((group) => (
                <div key={group.title}>
                  <div className="mb-1 px-3 text-[10px] font-bold uppercase tracking-widest text-forest-500/70">
                    {group.title}
                  </div>
                  {group.items.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => handleNav(item.id)}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium ${
                        route === item.id
                          ? 'bg-forest-700 text-cream-50'
                          : 'text-forest-800 hover:bg-cream-100 dark:text-cream-100 dark:hover:bg-forest-800/50'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        {item.icon}
                        {item.label}
                      </span>
                      {item.badge ? (
                        <span className="rounded-full bg-saffron-400 px-2 py-0.5 text-[10px] font-bold text-forest-950">
                          {item.badge}
                        </span>
                      ) : null}
                    </button>
                  ))}
                </div>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-cream-200/80 bg-cream-100/85 px-4 backdrop-blur-md dark:border-forest-800/70 dark:bg-forest-950/85 lg:px-6 safe-top">
          <button
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-cream-300 bg-white text-forest-800 lg:hidden dark:border-forest-800 dark:bg-forest-900 dark:text-cream-100"
          >
            <Menu size={18} />
          </button>

          <button onClick={() => handleNav('home')} className="lg:hidden">
            <KitchenLogo size={32} />
          </button>

          {/* Search bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigate('recipes');
            }}
            className="relative hidden flex-1 max-w-md sm:block"
          >
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-forest-500/70" />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder={t.home.searchPlaceholder}
              className="w-full rounded-xl border border-cream-300 bg-white py-2 pl-10 pr-4 text-sm text-forest-950 placeholder:text-forest-500/60 focus:border-forest-500 focus:outline-none focus:ring-2 focus:ring-forest-500/20 dark:border-forest-800 dark:bg-forest-900/70 dark:text-cream-100"
            />
          </form>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            {/* Quick Language Switcher */}
            <div className="relative">
              <button
                onClick={() => setLangMenuOpen((v) => !v)}
                aria-label="Switch language"
                className="flex h-9 items-center gap-1.5 rounded-xl border border-cream-300 bg-white px-2.5 text-xs font-semibold text-forest-800 transition hover:bg-cream-50 dark:border-forest-800 dark:bg-forest-900 dark:text-cream-100"
              >
                <Globe size={15} />
                <span className="uppercase">{language}</span>
              </button>
              {langMenuOpen && (
                <div className="absolute right-0 mt-2 w-44 rounded-2xl border border-cream-200 bg-white p-1.5 shadow-elevated dark:border-forest-800 dark:bg-[#10261C] z-50">
                  {(['en', 'hi', 'as'] as Language[]).map((lang) => (
                    <button
                      key={lang}
                      onClick={() => {
                        setLanguage(lang);
                        setLangMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold ${
                        language === lang
                          ? 'bg-forest-700 text-cream-50'
                          : 'text-forest-800 hover:bg-cream-100 dark:text-cream-100 dark:hover:bg-forest-800'
                      }`}
                    >
                      <span>{LANGUAGE_LABELS[lang]}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-cream-300 bg-white text-forest-800 transition hover:bg-cream-50 dark:border-forest-800 dark:bg-forest-900 dark:text-saffron-400"
            >
              {settings.theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            {/* Notifications */}
            <button
              onClick={() => navigate('notifications')}
              aria-label="Notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-cream-300 bg-white text-forest-800 transition hover:bg-cream-50 dark:border-forest-800 dark:bg-forest-900 dark:text-cream-100"
            >
              <Bell size={16} />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* Assistant quick pill on desktop */}
            <button
              onClick={() => navigate('assistant')}
              className="hidden items-center gap-1.5 rounded-xl bg-forest-700 px-3 py-2 text-xs font-semibold text-cream-50 shadow-sm hover:bg-forest-600 md:inline-flex"
            >
              <ChefHat size={15} /> {t.home.askAssistant}
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-28 pt-5 sm:px-6 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation: Home, Discover, AI Kitchen, My Kitchen, Profile */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-cream-200 bg-white/95 backdrop-blur-md dark:border-forest-800 dark:bg-[#0D2118]/95 lg:hidden safe-bottom">
        <div className="mx-auto flex max-w-lg items-center justify-around px-2 pt-2">
          <MobileNavBtn icon={<Home size={20} />} label={t.nav.home} active={route === 'home'} onClick={() => navigate('home')} />
          <MobileNavBtn
            icon={<BookOpen size={20} />}
            label="Discover"
            active={route === 'recipes' || route === 'recipe-detail'}
            onClick={() => navigate('recipes')}
          />
          <button
            onClick={() => navigate('cook-with-ingredients')}
            aria-label="What Can I Cook & Videos"
            className={`relative -mt-6 flex flex-col items-center justify-center gap-0.5 transition active:scale-95`}
          >
            <span
              className={`flex h-13 w-13 h-[52px] w-[52px] items-center justify-center rounded-2xl bg-gradient-to-br from-rose-600 to-forest-800 text-cream-50 shadow-elevated ring-4 ring-white dark:ring-[#0D2118] ${
                route === 'cook-with-ingredients' ? 'ring-saffron-400' : ''
              }`}
            >
              <UtensilsCrossed size={21} />
            </span>
            <span className="text-[9px] font-bold text-forest-800 dark:text-saffron-400 leading-none">
              Cook+Video
            </span>
          </button>
          <MobileNavBtn
            icon={<Package size={20} />}
            label="My Kitchen"
            active={route === 'kitchen'}
            onClick={() => navigate('kitchen')}
            badge={expiringItems.length}
          />
          <MobileNavBtn
            icon={<User size={20} />}
            label={t.nav.profile}
            active={route === 'profile' || route === 'settings'}
            onClick={() => navigate('profile')}
          />
        </div>
      </nav>
    </div>
  );
}

function MobileNavBtn({
  icon,
  label,
  active,
  onClick,
  badge,
}: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
  badge?: number;
}) {
  return (
    <button
      onClick={onClick}
      className={`relative flex min-w-[54px] flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-[10px] font-semibold transition ${
        active ? 'text-forest-700 dark:text-saffron-400' : 'text-forest-600/60 dark:text-forest-300/60'
      }`}
    >
      {icon}
      <span>{label}</span>
      {badge && badge > 0 ? (
        <span className="absolute right-2 top-0 h-2 w-2 rounded-full bg-rose-500" />
      ) : null}
    </button>
  );
}
