import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Flame,
  Heart,
  Info,
  Star,
  X,
  AlertTriangle,
} from 'lucide-react';
import type { Recipe } from '../../types';
import { useApp } from '../../context/AppContext';

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline' | 'saffron';
  size?: 'sm' | 'md' | 'lg';
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-forest-500/40';
  const variants = {
    primary: 'bg-forest-700 hover:bg-forest-600 text-cream-50 shadow-soft dark:bg-forest-500 dark:hover:bg-forest-400',
    secondary: 'bg-forest-100 hover:bg-forest-200/80 text-forest-800 dark:bg-forest-800/80 dark:hover:bg-forest-700 dark:text-cream-100',
    outline: 'border border-forest-300 dark:border-forest-700 text-forest-800 dark:text-cream-100 hover:bg-forest-50 dark:hover:bg-forest-900/60',
    ghost: 'text-forest-700 dark:text-cream-100 hover:bg-forest-100/70 dark:hover:bg-forest-800/50',
    danger: 'bg-red-600 hover:bg-red-700 text-white',
    saffron: 'bg-saffron-400 hover:bg-saffron-500 text-forest-950 shadow-soft',
  };
  const sizes = {
    sm: 'text-xs px-3 py-1.5',
    md: 'text-sm px-4 py-2.5',
    lg: 'text-base px-6 py-3.5',
  };
  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Badge({
  children,
  tone = 'green',
  className = '',
}: {
  children: React.ReactNode;
  tone?: 'green' | 'cream' | 'amber' | 'red' | 'slate';
  className?: string;
}) {
  const tones = {
    green: 'bg-forest-100 text-forest-800 dark:bg-forest-800/80 dark:text-forest-200',
    cream: 'bg-cream-200 text-forest-800 dark:bg-forest-900 dark:text-cream-200',
    amber: 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200',
    red: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200',
    slate: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}

export function DietDot({ diet }: { diet: Recipe['dietType'] }) {
  const color = diet === 'Non-Vegetarian' ? 'bg-red-600' : 'bg-emerald-600';
  const border = diet === 'Non-Vegetarian' ? 'border-red-600' : 'border-emerald-600';
  return (
    <span
      className={`inline-flex h-4 w-4 items-center justify-center rounded-[4px] border ${border} bg-white/95`}
      title={diet}
      aria-label={diet}
    >
      <span className={`h-2 w-2 rounded-full ${color}`} />
    </span>
  );
}

export function RatingStars({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <div className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          className={i <= Math.round(rating) ? 'fill-saffron-500 text-saffron-500' : 'text-cream-300 dark:text-forest-700'}
        />
      ))}
    </div>
  );
}

export function RecipeCard({
  recipe,
  compact = false,
  matchCount,
}: {
  recipe: Recipe;
  compact?: boolean;
  matchCount?: number;
}) {
  const { navigate, favoriteIds, toggleFavorite } = useApp();
  const isFav = favoriteIds.includes(recipe.id);
  const totalMin = recipe.prepTimeMin + recipe.cookTimeMin;

  return (
    <article
      onClick={() => navigate('recipe-detail', { recipeId: recipe.id })}
      className={`group cursor-pointer overflow-hidden kitchen-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-elevated ${
        compact ? 'min-w-[235px] max-w-[250px] shrink-0' : 'w-full'
      }`}
    >
      <div className={`relative overflow-hidden ${compact ? 'h-36' : 'h-44 sm:h-48'}`}>
        <img
          src={recipe.imageUrl}
          alt={recipe.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15" />
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <DietDot diet={recipe.dietType} />
          <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-forest-900 backdrop-blur-sm">
            <Clock size={11} /> {totalMin}m
          </span>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(recipe.id);
          }}
          aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-forest-900 shadow-sm backdrop-blur-sm transition hover:scale-110"
        >
          <Heart size={15} className={isFav ? 'fill-rose-500 text-rose-500' : 'text-forest-800'} />
        </button>
        {matchCount !== undefined && matchCount > 0 && (
          <div className="absolute bottom-2.5 left-3">
            <span className="rounded-full bg-forest-700/95 px-2.5 py-0.5 text-[10px] font-semibold text-cream-50 backdrop-blur-sm">
              {matchCount} pantry match{matchCount > 1 ? 'es' : ''}
            </span>
          </div>
        )}
      </div>
      <div className="p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-forest-500 dark:text-saffron-400">
            {recipe.cuisine} · {recipe.mealType}
          </span>
          <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-forest-800 dark:text-cream-100">
            <Star size={12} className="fill-saffron-500 text-saffron-500" />
            {recipe.rating.toFixed(1)}
          </span>
        </div>
        <h3 className="mt-1 line-clamp-1 font-display text-base font-semibold text-forest-950 dark:text-cream-50">
          {recipe.title}
        </h3>
        {!compact && (
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-forest-700/75 dark:text-cream-200/70">
            {recipe.description}
          </p>
        )}
        <div className="mt-2.5 flex items-center justify-between text-[11px] text-forest-700/80 dark:text-forest-200">
          <span className="inline-flex items-center gap-1">
            <Flame size={12} className="text-saffron-600 dark:text-saffron-400" />
            ~{recipe.nutritionEstimate.calories} kcal
          </span>
          <span className="font-medium">{recipe.difficulty}</span>
        </div>
      </div>
    </article>
  );
}

export function EmptyState({
  icon,
  title,
  subtitle,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-cream-300 bg-white/60 px-6 py-12 text-center dark:border-forest-800 dark:bg-forest-900/30">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-100 text-forest-700 dark:bg-forest-800 dark:text-forest-200">
        {icon}
      </div>
      <h3 className="font-display text-lg font-semibold text-forest-900 dark:text-cream-50">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-forest-700/75 dark:text-cream-200/70">{subtitle}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4 animate-fade-in">
      <div className="w-full max-w-lg rounded-t-3xl bg-white shadow-elevated dark:bg-[#10261C] sm:rounded-3xl animate-slide-up max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-cream-200 bg-white/95 px-5 py-4 backdrop-blur dark:border-forest-800 dark:bg-[#10261C]/95">
          <h3 className="font-display text-lg font-semibold text-forest-950 dark:text-cream-50">{title}</h3>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-full p-1.5 text-forest-600 hover:bg-cream-200 dark:text-cream-200 dark:hover:bg-forest-800"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function ToastHost() {
  const { toasts } = useApp();
  if (!toasts.length) return null;
  return (
    <div className="fixed bottom-20 left-1/2 z-[60] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col gap-2 md:bottom-6 md:left-auto md:right-6 md:translate-x-0 pointer-events-none">
      {toasts.map((toast) => {
        const icon =
          toast.type === 'success' ? (
            <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
          ) : toast.type === 'error' ? (
            <AlertCircle size={16} className="text-red-400 shrink-0" />
          ) : toast.type === 'warning' ? (
            <AlertTriangle size={16} className="text-amber-400 shrink-0" />
          ) : (
            <Info size={16} className="text-sky-400 shrink-0" />
          );
        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-center gap-2.5 rounded-xl bg-forest-950 px-4 py-3 text-sm font-medium text-cream-50 shadow-elevated ring-1 ring-white/10 animate-slide-up"
          >
            {icon}
            <span>{toast.message}</span>
          </div>
        );
      })}
    </div>
  );
}
