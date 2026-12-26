import React, { useState } from 'react';
import {
  Bell,
  Camera,
  Download,
  Globe,
  HelpCircle,
  Info,
  Lock,
  LogOut,
  Moon,
  Shield,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { LANGUAGE_LABELS } from '../../i18n/translations';
import { supabase } from '../../lib/supabase';
import type { Language } from '../../types';
import { Badge, Button, Modal } from '../ui/Shared';

export function SettingsView() {
  const {
    t,
    settings,
    updateSettings,
    language,
    setLanguage,
    exportUserDataJson,
    submitSupportTicket,
    logout,
    deleteLocalAccount,
    notify,
    apiHealth,
  } = useApp();

  const [camStatus, setCamStatus] = useState<string>('Unknown');
  const [newPass, setNewPass] = useState('');
  const [supportSubject, setSupportSubject] = useState('');
  const [supportMsg, setSupportMsg] = useState('');
  const [legalModal, setLegalModal] = useState<'about' | 'terms' | 'privacy' | 'premium' | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const checkCameraPermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((tr) => tr.stop());
      setCamStatus('Granted');
      notify('Camera permission is granted.', 'success');
    } catch {
      setCamStatus('Denied / Unavailable');
      notify('Camera permission is not enabled on this device.', 'warning');
    }
  };

  const handleExport = () => {
    const blob = new Blob([exportUserDataJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kitchen-ai-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Data exported as JSON.', 'success');
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass.length < 8) {
      notify('Password must be at least 8 characters.', 'error');
      return;
    }
    if (!supabase) {
      notify('Password updates require a connected Supabase Auth session.', 'warning');
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: newPass });
    if (error) notify(error.message, 'error');
    else {
      setNewPass('');
      notify('Password updated successfully.', 'success');
    }
  };

  const handleSupport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportSubject.trim() || !supportMsg.trim()) return;
    submitSupportTicket(supportSubject, supportMsg);
    setSupportSubject('');
    setSupportMsg('');
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-forest-950 dark:text-cream-50 sm:text-3xl">
          {t.settings.title}
        </h1>
        <p className="mt-1 text-sm text-forest-700/75 dark:text-cream-200/70">
          Manage appearance, languages, notifications, security, privacy, and data controls.
        </p>
      </div>

      {/* Appearance & Language */}
      <div className="kitchen-card p-5 space-y-5">
        <h2 className="font-display text-lg font-bold flex items-center gap-2">
          <Globe size={18} className="text-forest-600 dark:text-saffron-400" /> {t.settings.language} & {t.settings.theme}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold">{t.settings.language}</label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(['en', 'hi', 'as'] as Language[]).map((lang) => (
                <button
                  key={lang}
                  onClick={() => setLanguage(lang)}
                  className={`rounded-xl border px-2 py-2.5 text-xs font-semibold ${
                    language === lang
                      ? 'border-forest-700 bg-forest-700 text-cream-50'
                      : 'border-cream-300 bg-cream-50 dark:border-forest-700 dark:bg-forest-900'
                  }`}
                >
                  {LANGUAGE_LABELS[lang].split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold">{t.settings.theme}</label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                onClick={() => updateSettings({ theme: 'light' })}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold ${
                  settings.theme === 'light'
                    ? 'border-forest-700 bg-forest-700 text-cream-50'
                    : 'border-cream-300 bg-cream-50 dark:border-forest-700 dark:bg-forest-900'
                }`}
              >
                <Sun size={14} /> {t.settings.light}
              </button>
              <button
                onClick={() => updateSettings({ theme: 'dark' })}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold ${
                  settings.theme === 'dark'
                    ? 'border-forest-700 bg-forest-700 text-cream-50'
                    : 'border-cream-300 bg-cream-50 dark:border-forest-700 dark:bg-forest-900'
                }`}
              >
                <Moon size={14} /> {t.settings.dark}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Notifications */}
      <div className="kitchen-card p-5 space-y-3">
        <h2 className="font-display text-lg font-bold flex items-center gap-2">
          <Bell size={18} className="text-forest-600 dark:text-saffron-400" /> {t.settings.notifications}
        </h2>
        {[
          { key: 'notifyExpiry' as const, label: 'Ingredient expiry reminders' },
          { key: 'notifyMealPrep' as const, label: 'Meal preparation reminders' },
          { key: 'notifyShopping' as const, label: 'Shopping list reminders' },
          { key: 'notifyWeeklyPlan' as const, label: 'Weekly meal planning digest' },
          { key: 'notifyAccount' as const, label: 'Important account notifications' },
        ].map((item) => (
          <ToggleRow
            key={item.key}
            label={item.label}
            checked={settings[item.key]}
            onChange={(val) => updateSettings({ [item.key]: val })}
          />
        ))}
      </div>

      {/* Privacy & Camera */}
      <div className="kitchen-card p-5 space-y-3">
        <h2 className="font-display text-lg font-bold flex items-center gap-2">
          <Shield size={18} className="text-forest-600 dark:text-saffron-400" /> {t.settings.privacy} & Permissions
        </h2>
        <ToggleRow
          label="Save AI assistant chat history"
          checked={settings.saveChatHistory}
          onChange={(val) => updateSettings({ saveChatHistory: val })}
        />
        <ToggleRow
          label="Anonymous usage analytics (opt-in)"
          checked={settings.shareAnalytics}
          onChange={(val) => updateSettings({ shareAnalytics: val })}
        />
        <div className="flex items-center justify-between pt-2 border-t border-cream-200 dark:border-forest-800">
          <div className="flex items-center gap-2 text-sm">
            <Camera size={16} className="text-forest-600" />
            <span>{t.settings.cameraPermission}: <strong>{camStatus}</strong></span>
          </div>
          <Button variant="outline" size="sm" onClick={checkCameraPermission}>
            Check / Request
          </Button>
        </div>
      </div>

      {/* Security & Change Password */}
      <div className="kitchen-card p-5 space-y-4">
        <h2 className="font-display text-lg font-bold flex items-center gap-2">
          <Lock size={18} className="text-forest-600 dark:text-saffron-400" /> {t.settings.security}
        </h2>
        <form onSubmit={handlePasswordChange} className="flex flex-col gap-2 sm:flex-row">
          <input
            type="password"
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
            placeholder="New password (min 8 chars)"
            className="flex-1 rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm dark:border-forest-700 dark:bg-forest-900"
          />
          <Button type="submit" variant="secondary">{t.settings.changePassword}</Button>
        </form>
        <div className="flex flex-wrap gap-2 text-xs">
          <Badge tone={supabase ? 'green' : 'amber'}>
            Supabase: {supabase ? 'Connected' : 'Not Configured'}
          </Badge>
          <Badge tone={apiHealth?.aiConfigured ? 'green' : 'amber'}>
            AI Server: {apiHealth?.aiConfigured ? `Online (${apiHealth.provider})` : 'Not Connected'}
          </Badge>
        </div>
      </div>

      {/* Help & Support */}
      <div className="kitchen-card p-5 space-y-3">
        <h2 className="font-display text-lg font-bold flex items-center gap-2">
          <HelpCircle size={18} className="text-forest-600 dark:text-saffron-400" /> {t.settings.helpSupport}
        </h2>
        <form onSubmit={handleSupport} className="space-y-2.5">
          <input
            value={supportSubject}
            onChange={(e) => setSupportSubject(e.target.value)}
            placeholder="Subject"
            className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm dark:border-forest-700 dark:bg-forest-900"
          />
          <textarea
            value={supportMsg}
            onChange={(e) => setSupportMsg(e.target.value)}
            rows={3}
            placeholder="Describe your issue or feedback..."
            className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm dark:border-forest-700 dark:bg-forest-900"
          />
          <Button type="submit" size="sm">Submit Request</Button>
        </form>
      </div>

      {/* Legal, Premium & Data Actions */}
      <div className="kitchen-card p-5 space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setLegalModal('premium')}>
            <Sparkles size={14} /> Kitchen AI Pro (Preview)
          </Button>
          <Button variant="outline" size="sm" onClick={() => setLegalModal('about')}>
            <Info size={14} /> {t.settings.about}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setLegalModal('terms')}>
            {t.settings.terms}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setLegalModal('privacy')}>
            {t.settings.privacyPolicy}
          </Button>
        </div>

        <div className="flex flex-wrap gap-2.5 border-t border-cream-200 pt-4 dark:border-forest-800">
          <Button variant="secondary" onClick={handleExport}>
            <Download size={15} /> {t.settings.dataExport}
          </Button>
          <Button variant="outline" onClick={logout}>
            <LogOut size={15} /> {t.common.logout}
          </Button>
          <Button variant="danger" onClick={() => setConfirmDelete(true)}>
            <Trash2 size={15} /> {t.settings.deleteAccount}
          </Button>
        </div>
      </div>

      {/* Legal / Info Modal */}
      <Modal
        open={Boolean(legalModal)}
        onClose={() => setLegalModal(null)}
        title={
          legalModal === 'about'
            ? 'About Kitchen AI'
            : legalModal === 'terms'
              ? 'Terms & Conditions'
              : legalModal === 'privacy'
                ? 'Privacy Policy'
                : 'Kitchen AI Pro — Roadmap'
        }
      >
        <div className="space-y-3 text-sm leading-relaxed text-forest-800 dark:text-cream-200">
          {legalModal === 'about' && (
            <>
              <p><strong>Kitchen AI v1.0.0</strong> — Your Smart AI Kitchen Assistant.</p>
              <p>Built with React, TypeScript, Tailwind CSS, Supabase PostgreSQL (RLS), Capacitor Android, and server-side AI vision/text APIs.</p>
              <p className="text-xs opacity-75">Languages supported: English, Hindi, Assamese.</p>
            </>
          )}
          {legalModal === 'terms' && (
            <p>
              Kitchen AI provides recipe inspiration, pantry tracking, and general estimated nutrition data.
              Estimated calories and macros are for informational purposes only and do not constitute medical,
              dietary, or allergy-safety guarantees. Always verify ingredient labels for severe allergies.
            </p>
          )}
          {legalModal === 'privacy' && (
            <p>
              Your kitchen inventory, meal plans, shopping lists, and preferences belong exclusively to you.
              When Supabase is configured, Row Level Security (RLS) restricts private rows to your authenticated
              user ID. API keys for AI vision and generation remain strictly server-side and are never embedded in the app.
            </p>
          )}
          {legalModal === 'premium' && (
            <>
              <p>
                Core Kitchen AI features remain free to use. Optional future <strong>Kitchen AI Pro</strong> tiers
                are architected in the database (<code>plan_tier</code>) without any fake payment flows:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-xs">
                <li>Extended AI vision scans & custom recipe generation limits</li>
                <li>Multi-week adaptive family meal planning</li>
                <li>Curated chef collections & custom themes</li>
              </ul>
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                Billing is intentionally disabled — connect Stripe or Razorpay server-side before accepting payments.
              </p>
            </>
          )}
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Confirm Account Deletion">
        <div className="space-y-4 text-sm">
          <p>This permanently clears your local profile, kitchen inventory, chat history, and saved data on this device.</p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={async () => {
                setConfirmDelete(false);
                await deleteLocalAccount();
              }}
            >
              Delete All Data
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className="text-sm text-forest-900 dark:text-cream-100">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 rounded-full transition-colors ${
          checked ? 'bg-forest-700 dark:bg-saffron-400' : 'bg-cream-300 dark:bg-forest-700'
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
}
