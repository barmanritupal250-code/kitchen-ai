import { useState } from 'react';
import {
  Activity,
  BookOpen,
  Lock,
  MessageSquare,
  ShieldCheck,
  Trash2,
  Users,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { isSupabaseConfigured } from '../../lib/supabase';
import { Badge, Button } from '../ui/Shared';

export function AdminView() {
  const { user, recipes, deleteRecipe, supportTickets, updateTicketStatus, apiHealth, scanHistory } = useApp();
  const [tab, setTab] = useState<'overview' | 'recipes' | 'support' | 'config'>('overview');

  const isAuthorizedAdmin = !user?.isLocalSession && user?.role === 'admin';

  if (!isAuthorizedAdmin) {
    return (
      <div className="mx-auto max-w-xl py-10 animate-fade-in">
        <div className="kitchen-card p-8 text-center space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-forest-100 text-forest-700 dark:bg-forest-800 dark:text-saffron-400">
            <Lock size={28} />
          </div>
          <h1 className="font-display text-2xl font-bold text-forest-950 dark:text-cream-50">
            Protected Admin Dashboard
          </h1>
          <p className="text-sm text-forest-700/80 dark:text-cream-200/75 leading-relaxed">
            Access requires an authenticated Supabase account with <code>profiles.role = &apos;admin&apos;</code>.
            For security, admin credentials are never hardcoded or exposed in frontend code.
          </p>
          <div className="rounded-xl border border-amber-300/70 bg-amber-50 p-4 text-left text-xs text-amber-950 dark:border-amber-700/50 dark:bg-amber-950/40 dark:text-amber-200 space-y-1">
            <div className="flex items-center gap-1.5 font-bold">
              <AlertTriangle size={14} /> How to enable Admin Access
            </div>
            <p>1. Configure <code>VITE_SUPABASE_URL</code> &amp; <code>VITE_SUPABASE_ANON_KEY</code>.</p>
            <p>2. Run <code>supabase/migrations/001_kitchen_ai_schema.sql</code>.</p>
            <p>3. Promote your account in SQL Editor: <code>UPDATE public.profiles SET role = &apos;admin&apos; WHERE email = &apos;you@domain.com&apos;;</code></p>
          </div>
          <div className="flex justify-center gap-2 text-xs">
            <Badge tone={isSupabaseConfigured ? 'green' : 'amber'}>
              Supabase: {isSupabaseConfigured ? 'Configured' : 'Not Configured'}
            </Badge>
            <Badge tone={apiHealth?.aiConfigured ? 'green' : 'amber'}>
              AI Backend: {apiHealth?.aiConfigured ? 'Online' : 'Offline'}
            </Badge>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <ShieldCheck size={24} className="text-forest-600 dark:text-saffron-400" /> Admin Console
          </h1>
          <p className="text-sm text-forest-700/75 dark:text-cream-200/70">
            Platform metrics, recipes, support requests, and AI monitoring.
          </p>
        </div>
        <div className="flex gap-1.5 rounded-xl bg-white p-1 border border-cream-200 dark:bg-forest-900 dark:border-forest-800">
          {(['overview', 'recipes', 'support', 'config'] as const).map((id) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                tab === id ? 'bg-forest-700 text-cream-50' : 'text-forest-800 dark:text-cream-200'
              }`}
            >
              {id}
            </button>
          ))}
        </div>
      </div>

      {tab === 'overview' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="kitchen-card p-5">
            <BookOpen size={18} className="text-forest-600" />
            <div className="mt-2 font-display text-3xl font-bold">{recipes.length}</div>
            <div className="text-xs text-forest-600 dark:text-forest-300">Active Recipes</div>
          </div>
          <div className="kitchen-card p-5">
            <Activity size={18} className="text-emerald-600" />
            <div className="mt-2 font-display text-3xl font-bold">{scanHistory.length}</div>
            <div className="text-xs text-forest-600 dark:text-forest-300">Scans Logged</div>
          </div>
          <div className="kitchen-card p-5">
            <MessageSquare size={18} className="text-amber-600" />
            <div className="mt-2 font-display text-3xl font-bold">
              {supportTickets.filter((t) => t.status === 'open').length}
            </div>
            <div className="text-xs text-forest-600 dark:text-forest-300">Open Support Tickets</div>
          </div>
          <div className="kitchen-card p-5">
            <Users size={18} className="text-sky-600" />
            <div className="mt-2 font-display text-3xl font-bold">RLS</div>
            <div className="text-xs text-forest-600 dark:text-forest-300">Protected by Supabase</div>
          </div>
        </div>
      )}

      {tab === 'recipes' && (
        <div className="kitchen-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-cream-200 text-xs uppercase text-forest-600 dark:border-forest-800">
              <tr>
                <th className="p-3">Recipe</th>
                <th className="p-3">Cuisine</th>
                <th className="p-3">Diet</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200 dark:divide-forest-800">
              {recipes.map((r) => (
                <tr key={r.id}>
                  <td className="p-3 font-semibold">{r.title}</td>
                  <td className="p-3">{r.cuisine}</td>
                  <td className="p-3"><Badge tone="green">{r.dietType}</Badge></td>
                  <td className="p-3 text-right">
                    <Button variant="ghost" size="sm" onClick={() => deleteRecipe(r.id)}>
                      <Trash2 size={14} className="text-rose-500" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'support' && (
        <div className="space-y-3">
          {supportTickets.length === 0 ? (
            <div className="kitchen-card p-8 text-center text-sm text-forest-600">No support requests submitted.</div>
          ) : (
            supportTickets.map((tkt) => (
              <div key={tkt.id} className="kitchen-card p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-sm">{tkt.subject}</div>
                  <p className="text-xs text-forest-700/80 dark:text-cream-200/75">{tkt.message}</p>
                  <span className="text-[11px] opacity-65">{tkt.email}</span>
                </div>
                <select
                  value={tkt.status}
                  onChange={(e) => updateTicketStatus(tkt.id, e.target.value as typeof tkt.status)}
                  className="rounded-lg border border-cream-300 bg-cream-50 px-2 py-1 text-xs dark:border-forest-700 dark:bg-forest-900"
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'config' && (
        <div className="kitchen-card p-5 space-y-2 text-sm">
          <div>Supabase Connected: <strong>{isSupabaseConfigured ? 'Yes' : 'No'}</strong></div>
          <div>AI Provider Configured: <strong>{apiHealth?.aiConfigured ? apiHealth.provider : 'No'}</strong></div>
        </div>
      )}
    </div>
  );
}
