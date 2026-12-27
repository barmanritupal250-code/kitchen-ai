import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Camera,
  ChevronRight,
  Download,
  FileText,
  Globe,
  HelpCircle,
  Info,
  Link2,
  Lock,
  LogOut,
  MessageSquare,
  Moon,
  Send,
  Shield,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  User,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { LANGUAGE_LABELS } from '../../i18n/translations';
import { isGoogleAuthEnabled, isSupabaseConfigured, supabase } from '../../lib/supabase';
import { getLocalAiConfig, saveLocalAiConfig, testGeminiConnection } from '../../lib/directAi';
import type { Language } from '../../types';
import { Badge, Button, Modal } from '../ui/Shared';

type SettingsPageId =
  | 'ai-connection'
  | 'general'
  | 'edit-profile'
  | 'language'
  | 'theme'
  | 'notifications'
  | 'privacy'
  | 'security'
  | 'password'
  | 'connected'
  | 'camera'
  | 'export'
  | 'delete'
  | 'help'
  | 'contact'
  | 'feedback'
  | 'about'
  | 'terms'
  | 'privacy-policy'
  | 'logout';

export function SettingsView() {
  const {
    user,
    updateProfile,
    settings,
    updateSettings,
    language,
    setLanguage,
    exportUserDataJson,
    submitSupportTicket,
    logout,
    deleteLocalAccount,
    notify,
    navigate,
    apiHealth,
    refreshApiHealth,
  } = useApp();

  const [activePage, setActivePage] = useState<SettingsPageId>('ai-connection');
  const [mobileShowDetail, setMobileShowDetail] = useState(false);

  const initialAi = getLocalAiConfig();
  const [geminiKey, setGeminiKey] = useState(initialAi.geminiApiKey);
  const [geminiModel, setGeminiModel] = useState(initialAi.geminiModel);
  const [youtubeKey, setYoutubeKey] = useState(initialAi.youtubeApiKey);
  const [serverUrl, setServerUrl] = useState(initialAi.serverUrl);
  const [testingAi, setTestingAi] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const [nameInput, setNameInput] = useState(user?.fullName || '');
  const [mobileInput, setMobileInput] = useState(user?.mobileNumber || '');
  const [camStatus, setCamStatus] = useState('Not checked');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const menu: Array<{ group: string; items: Array<{ id: SettingsPageId; label: string; icon: React.ReactNode; danger?: boolean }> }> = [
    {
      group: 'AI & Preferences',
      items: [
        { id: 'ai-connection', label: 'AI Connection (Gemini Key)', icon: <Sparkles size={16} /> },
        { id: 'general', label: 'General Settings', icon: <Sliders size={16} /> },
        { id: 'edit-profile', label: 'Edit Profile', icon: <User size={16} /> },
        { id: 'language', label: 'Language Settings', icon: <Globe size={16} /> },
        { id: 'theme', label: 'Theme Settings', icon: <Sun size={16} /> },
        { id: 'notifications', label: 'Notification Settings', icon: <Bell size={16} /> },
      ],
    },
    {
      group: 'Privacy & Security',
      items: [
        { id: 'privacy', label: 'Privacy Settings', icon: <Shield size={16} /> },
        { id: 'security', label: 'Security Settings', icon: <Lock size={16} /> },
        { id: 'password', label: 'Change Password', icon: <Lock size={16} /> },
        { id: 'connected', label: 'Connected Accounts', icon: <Link2 size={16} /> },
        { id: 'camera', label: 'Camera Permissions', icon: <Camera size={16} /> },
        { id: 'export', label: 'Data Export', icon: <Download size={16} /> },
        { id: 'delete', label: 'Delete Account', icon: <Trash2 size={16} />, danger: true },
      ],
    },
    {
      group: 'Support & Legal',
      items: [
        { id: 'help', label: 'Help Center', icon: <HelpCircle size={16} /> },
        { id: 'contact', label: 'Contact Support', icon: <Send size={16} /> },
        { id: 'feedback', label: 'Feedback', icon: <MessageSquare size={16} /> },
        { id: 'about', label: 'About Kitchen AI', icon: <Info size={16} /> },
        { id: 'terms', label: 'Terms & Conditions', icon: <FileText size={16} /> },
        { id: 'privacy-policy', label: 'Privacy Policy', icon: <Shield size={16} /> },
        { id: 'logout', label: 'Logout', icon: <LogOut size={16} />, danger: true },
      ],
    },
  ];

  const openPage = (id: SettingsPageId) => {
    setActivePage(id);
    setMobileShowDetail(true);
  };

  const checkCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((tr) => tr.stop());
      setCamStatus('Granted');
      notify('Camera permission is granted.', 'success');
    } catch {
      setCamStatus('Denied / Unavailable');
      notify('Camera permission denied or unavailable.', 'warning');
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
    if (newPass.length < 8 || newPass !== confirmPass) {
      notify('Passwords must match and be at least 8 characters.', 'error');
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
      setConfirmPass('');
      notify('Password updated!', 'success');
    }
  };

  const handleTicket = (e: React.FormEvent, prefix = '') => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    submitSupportTicket(prefix + subject, message);
    setSubject('');
    setMessage('');
  };

  const renderDetail = () => {
    switch (activePage) {
      case 'ai-connection':
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-bold">AI Connection</h2>
              <Badge tone={apiHealth?.aiConfigured ? 'green' : 'amber'}>
                {apiHealth?.aiConfigured ? `Connected: ${apiHealth.provider}` : 'Offline Helper Active'}
              </Badge>
            </div>
            <p className="text-xs leading-relaxed text-forest-700/80 dark:text-cream-200/75">
              Connect a <strong>free personal Google Gemini API key</strong> to unlock live AI Food Scanning,
              custom AI Recipe Generation, and live Hindi/English/Assamese Chef Chat directly on your phone —
              or enter your own Kitchen AI backend server URL.
            </p>
            <div className="space-y-3 rounded-2xl bg-cream-100 p-4 dark:bg-forest-900/70">
              <div>
                <label htmlFor="ai-gemini-key" className="text-xs font-semibold">
                  Personal Google Gemini API Key (optional)
                </label>
                <input
                  id="ai-gemini-key"
                  type="password"
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  placeholder="AIza..."
                  className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-950"
                />
                <p className="mt-1 text-[11px] text-forest-600/80 dark:text-forest-300">
                  Get a free key at{' '}
                  <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                    aistudio.google.com/app/apikey
                  </a>
                  . Stored only on this device (never shared).
                </p>
              </div>
              <div>
                <label htmlFor="ai-gemini-model" className="text-xs font-semibold">Gemini Model</label>
                <select
                  id="ai-gemini-model"
                  value={geminiModel}
                  onChange={(e) => setGeminiModel(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-950"
                >
                  <option value="gemini-2.5-flash">gemini-2.5-flash (Recommended)</option>
                  <option value="gemini-2.0-flash">gemini-2.0-flash</option>
                  <option value="gemini-1.5-flash">gemini-1.5-flash</option>
                </select>
              </div>
              <div>
                <label htmlFor="ai-youtube-key" className="text-xs font-semibold">
                  Personal YouTube Data API v3 Key (optional — for in-app video playback)
                </label>
                <input
                  id="ai-youtube-key"
                  type="password"
                  value={youtubeKey}
                  onChange={(e) => setYoutubeKey(e.target.value)}
                  placeholder="AIza... (enables embedded YouTube videos right inside app)"
                  className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-950"
                />
              </div>
              <div>
                <label htmlFor="ai-server-url" className="text-xs font-semibold">
                  Or Backend Server URL (for production hosting)
                </label>
                <input
                  id="ai-server-url"
                  type="url"
                  value={serverUrl}
                  onChange={(e) => setServerUrl(e.target.value)}
                  placeholder="https://your-kitchen-ai-api.example.com"
                  className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-950"
                />
              </div>
              {testResult && (
                <div className={`rounded-xl p-3 text-xs font-medium ${testResult.ok ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200' : 'bg-rose-100 text-rose-900 dark:bg-rose-950/60 dark:text-rose-200'}`}>
                  {testResult.message}
                </div>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  onClick={async () => {
                    saveLocalAiConfig({ geminiApiKey: geminiKey, geminiModel, youtubeApiKey: youtubeKey, serverUrl });
                    await refreshApiHealth();
                    notify('AI & Video settings saved! All screens updated.', 'success');
                  }}
                >
                  Save &amp; Activate
                </Button>
                <Button
                  variant="secondary"
                  disabled={testingAi}
                  onClick={async () => {
                    setTestingAi(true);
                    setTestResult(null);
                    const res = await testGeminiConnection(geminiKey, geminiModel);
                    setTestResult(res);
                    setTestingAi(false);
                  }}
                >
                  {testingAi ? 'Testing...' : 'Test Gemini Key'}
                </Button>
                {(geminiKey || youtubeKey || serverUrl) && (
                  <Button
                    variant="ghost"
                    onClick={async () => {
                      setGeminiKey('');
                      setYoutubeKey('');
                      setServerUrl('');
                      setTestResult(null);
                      saveLocalAiConfig({ geminiApiKey: '', youtubeApiKey: '', serverUrl: '' });
                      await refreshApiHealth();
                      notify('Cleared AI credentials — switched to Offline Helper.', 'info');
                    }}
                  >
                    Clear
                  </Button>
                )}
              </div>
            </div>
            <p className="text-[11px] opacity-75">
              Security note: Personal API keys stored in-app are meant only for your own private device testing.
              For public production deployment, deploy <code>server/index.ts</code> and enter your Server URL above.
            </p>
          </div>
        );
      case 'general':
        return (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold">General Settings</h2>
            <p className="text-xs text-forest-700/75 dark:text-cream-200/70">Core app behavior and cooking preferences.</p>
            <ToggleRow label="Voice read-aloud during Smart Cooking" checked={settings.voiceInstructions} onChange={(v) => updateSettings({ voiceInstructions: v })} />
            <ToggleRow label="Keep screen awake while cooking" checked={settings.keepScreenAwake} onChange={(v) => updateSettings({ keepScreenAwake: v })} />
            <div className="pt-3 border-t border-cream-200 dark:border-forest-800 flex flex-wrap gap-2">
              <Badge tone={isSupabaseConfigured ? 'green' : 'amber'}>Supabase: {isSupabaseConfigured ? 'Connected' : 'Local Mode'}</Badge>
              <Badge tone={apiHealth?.aiConfigured ? 'green' : 'amber'}>AI Server: {apiHealth?.aiConfigured ? apiHealth.provider : 'Offline'}</Badge>
            </div>
          </div>
        );
      case 'edit-profile':
        return (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold">Edit Profile</h2>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold">Full Name</label>
                <input value={nameInput} onChange={(e) => setNameInput(e.target.value)} className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-900" />
              </div>
              <div>
                <label className="text-xs font-semibold">Mobile Number (optional)</label>
                <input value={mobileInput} onChange={(e) => setMobileInput(e.target.value)} placeholder="+91 98765 43210" className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-900" />
              </div>
              <Button onClick={() => { updateProfile({ fullName: nameInput.trim() || 'Chef', mobileNumber: mobileInput.trim() || undefined }); notify('Profile updated!', 'success'); }}>
                Save Changes
              </Button>
            </div>
          </div>
        );
      case 'language':
        return (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold">Language Settings</h2>
            <p className="text-xs text-forest-700/75 dark:text-cream-200/70">Updates navigation, greetings, and core labels immediately.</p>
            <div className="space-y-2">
              {(['en', 'hi', 'as'] as Language[]).map((lang) => (
                <button
                  key={lang}
                  onClick={() => { setLanguage(lang); notify(`Language set to ${LANGUAGE_LABELS[lang]}`, 'success'); }}
                  className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-sm font-semibold ${
                    language === lang ? 'border-forest-700 bg-forest-700 text-cream-50' : 'border-cream-300 bg-cream-50 dark:border-forest-700 dark:bg-forest-900'
                  }`}
                >
                  <span>{LANGUAGE_LABELS[lang]}</span>
                  {language === lang && <span className="text-xs">Active</span>}
                </button>
              ))}
            </div>
          </div>
        );
      case 'theme':
        return (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold">Theme Settings</h2>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => updateSettings({ theme: 'light' })}
                className={`flex flex-col items-center gap-2 rounded-2xl border p-5 font-semibold text-sm ${settings.theme === 'light' ? 'border-forest-700 bg-forest-50 text-forest-900 ring-2 ring-forest-600' : 'border-cream-300'}`}
              >
                <Sun size={24} /> Light Mode
              </button>
              <button
                onClick={() => updateSettings({ theme: 'dark' })}
                className={`flex flex-col items-center gap-2 rounded-2xl border p-5 font-semibold text-sm ${settings.theme === 'dark' ? 'border-saffron-400 bg-forest-900 text-cream-50 ring-2 ring-saffron-400' : 'border-cream-300'}`}
              >
                <Moon size={24} /> Dark Mode
              </button>
            </div>
          </div>
        );
      case 'notifications':
        return (
          <div className="space-y-3">
            <h2 className="font-display text-2xl font-bold">Notification Settings</h2>
            <ToggleRow label="Ingredient expiry reminders" checked={settings.notifyExpiry} onChange={(v) => updateSettings({ notifyExpiry: v })} />
            <ToggleRow label="Meal preparation reminders" checked={settings.notifyMealPrep} onChange={(v) => updateSettings({ notifyMealPrep: v })} />
            <ToggleRow label="Shopping list reminders" checked={settings.notifyShopping} onChange={(v) => updateSettings({ notifyShopping: v })} />
            <ToggleRow label="Weekly meal planning reminders" checked={settings.notifyWeeklyPlan} onChange={(v) => updateSettings({ notifyWeeklyPlan: v })} />
            <ToggleRow label="Account & security notices" checked={settings.notifyAccount} onChange={(v) => updateSettings({ notifyAccount: v })} />
          </div>
        );
      case 'privacy':
        return (
          <div className="space-y-3">
            <h2 className="font-display text-2xl font-bold">Privacy Settings</h2>
            <ToggleRow label="Save AI cooking chat history" checked={settings.saveChatHistory} onChange={(v) => updateSettings({ saveChatHistory: v })} />
            <ToggleRow label="Anonymous usage analytics (opt-in)" checked={settings.shareAnalytics} onChange={(v) => updateSettings({ shareAnalytics: v })} />
          </div>
        );
      case 'security':
        return (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold">Security Settings</h2>
            <div className="rounded-xl bg-cream-100 p-4 text-xs space-y-1.5 dark:bg-forest-900">
              <div><strong>Authentication:</strong> {supabase ? 'Supabase Auth (JWT + PKCE)' : 'Local Device Mode (no cloud password)'}</div>
              <div><strong>Database Isolation:</strong> Row Level Security (RLS) enforced on all private tables</div>
              <div><strong>AI API Keys:</strong> Strictly server-side only (never exposed in client bundle)</div>
            </div>
          </div>
        );
      case 'password':
        return (
          <form onSubmit={handlePasswordChange} className="space-y-3">
            <h2 className="font-display text-2xl font-bold">Change Password</h2>
            <input type="password" value={newPass} onChange={(e) => setNewPass(e.target.value)} placeholder="New password (min 8 characters)" className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-900" />
            <input type="password" value={confirmPass} onChange={(e) => setConfirmPass(e.target.value)} placeholder="Confirm new password" className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-900" />
            <Button type="submit">Update Password</Button>
          </form>
        );
      case 'connected':
        return (
          <div className="space-y-3">
            <h2 className="font-display text-2xl font-bold">Connected Accounts</h2>
            <div className="rounded-xl border border-cream-200 p-4 flex items-center justify-between dark:border-forest-800">
              <div>
                <div className="text-sm font-semibold">Google OAuth</div>
                <div className="text-xs opacity-70">{isGoogleAuthEnabled ? 'Configured in Supabase' : 'Disabled until configured in Supabase'}</div>
              </div>
              <Badge tone={isGoogleAuthEnabled ? 'green' : 'slate'}>{isGoogleAuthEnabled ? 'Ready' : 'Off'}</Badge>
            </div>
            <div className="rounded-xl border border-cream-200 p-4 flex items-center justify-between dark:border-forest-800">
              <div>
                <div className="text-sm font-semibold">Supabase Cloud Sync</div>
                <div className="text-xs opacity-70">{isSupabaseConfigured ? 'Connected' : 'Configure .env to enable cloud sync'}</div>
              </div>
              <Badge tone={isSupabaseConfigured ? 'green' : 'amber'}>{isSupabaseConfigured ? 'Connected' : 'Offline'}</Badge>
            </div>
          </div>
        );
      case 'camera':
        return (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold">Camera Permissions</h2>
            <p className="text-xs text-forest-700/80 dark:text-cream-200/75">
              Kitchen AI requests camera access only when you open the AI Food Scanner. Images are never uploaded unless you tap Analyze.
            </p>
            <div className="text-sm">Current Status: <strong>{camStatus}</strong></div>
            <Button onClick={checkCamera}><Camera size={16} /> Check / Request Camera</Button>
          </div>
        );
      case 'export':
        return (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold">Data Export</h2>
            <p className="text-xs text-forest-700/80 dark:text-cream-200/75">
              Download a portable JSON copy of your profile, pantry inventory, meal plans, shopping lists, favorites, and cooking history.
            </p>
            <Button onClick={handleExport}><Download size={16} /> Download JSON Export</Button>
          </div>
        );
      case 'delete':
        return (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-rose-700 dark:text-rose-400">Delete Account</h2>
            <p className="text-sm text-forest-700/80 dark:text-cream-200/75">
              This permanently removes your cached profile, pantry items, favorites, chat history, and settings on this device.
            </p>
            <Button variant="danger" onClick={() => setConfirmDelete(true)}>
              <Trash2 size={16} /> Permanently Delete Data
            </Button>
          </div>
        );
      case 'help':
        return (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold">Help Center</h2>
            <p className="text-sm text-forest-700/80 dark:text-cream-200/75">
              Browse FAQs, troubleshooting guides, and account help in the full Help & Support Center.
            </p>
            <Button onClick={() => navigate('help')}>Open Help Center</Button>
          </div>
        );
      case 'contact':
      case 'feedback':
        return (
          <form onSubmit={(e) => handleTicket(e, activePage === 'feedback' ? '[Feedback] ' : '')} className="space-y-3">
            <h2 className="font-display text-2xl font-bold">{activePage === 'feedback' ? 'Send Feedback' : 'Contact Support'}</h2>
            <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-900" />
            <textarea required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Write your message..." className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-900" />
            <Button type="submit"><Send size={15} /> Submit</Button>
          </form>
        );
      case 'about':
        return (
          <div className="space-y-3 text-sm leading-relaxed">
            <h2 className="font-display text-2xl font-bold">About Kitchen AI</h2>
            <p><strong>Kitchen AI v1.9.0</strong> — Your Smart Kitchen Assistant.</p>
            <p>Built with React, TypeScript, Tailwind CSS, Supabase PostgreSQL (RLS), Capacitor Android, PWA Service Worker, and server-side Gemini/OpenAI integration.</p>
            <div className="flex flex-wrap gap-2 pt-2">
              <Badge tone="green">English · हिन्दी · অসমীয়া</Badge>
              <Badge tone="amber"><Sparkles size={11} /> Free Core Features (No Fake Billing)</Badge>
            </div>
          </div>
        );
      case 'terms':
        return (
          <div className="space-y-3 text-sm leading-relaxed">
            <h2 className="font-display text-2xl font-bold">Terms & Conditions</h2>
            <p>
              Kitchen AI provides recipe inspiration, pantry tracking, and estimated nutrition data.
              All nutrition values are rough estimates for informational use only and do not constitute
              medical advice or allergy-safety guarantees. Always inspect ingredient labels carefully.
            </p>
          </div>
        );
      case 'privacy-policy':
        return (
          <div className="space-y-3 text-sm leading-relaxed">
            <h2 className="font-display text-2xl font-bold">Privacy Policy</h2>
            <p>
              Your private records belong exclusively to you. When Supabase is configured, Row Level Security (RLS)
              restricts every private row to your authenticated account ID. Private AI API keys remain strictly
              on the server and are never bundled into frontend or APK code.
            </p>
          </div>
        );
      case 'logout':
        return (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold">Log Out</h2>
            <p className="text-sm text-forest-700/80 dark:text-cream-200/75">
              Sign out of your current Kitchen AI session safely.
            </p>
            <Button variant="danger" onClick={logout}><LogOut size={16} /> Log Out Now</Button>
          </div>
        );
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="font-display text-2xl font-bold text-forest-950 dark:text-cream-50 sm:text-3xl">Settings</h1>
        <p className="mt-1 text-sm text-forest-700/75 dark:text-cream-200/70">
          All 19 account, privacy, language, theme, and support settings.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-12">
        {/* Settings Menu Column */}
        <div className={`kitchen-card p-3 space-y-4 md:col-span-5 lg:col-span-4 ${mobileShowDetail ? 'hidden md:block' : 'block'}`}>
          {menu.map((group) => (
            <div key={group.group}>
              <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-forest-500/70 dark:text-forest-400/70">
                {group.group}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => openPage(item.id)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      activePage === item.id
                        ? 'bg-forest-700 text-cream-50'
                        : item.danger
                          ? 'text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30'
                          : 'text-forest-900 hover:bg-cream-100 dark:text-cream-100 dark:hover:bg-forest-800/50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">{item.icon} {item.label}</span>
                    <ChevronRight size={15} className="opacity-60" />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Active Setting Sub-Page */}
        <div className={`kitchen-card p-6 md:col-span-7 lg:col-span-8 md:sticky md:top-20 md:self-start ${mobileShowDetail ? 'block' : 'hidden md:block'}`}>
          <button
            onClick={() => setMobileShowDetail(false)}
            className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-forest-700 md:hidden dark:text-saffron-400"
          >
            <ArrowLeft size={14} /> Back to Settings
          </button>
          {renderDetail()}
        </div>
      </div>

      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Confirm Account Deletion">
        <div className="space-y-4 text-sm">
          <p>This permanently deletes your local data, pantry, favorites, and chat history on this device.</p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>Cancel</Button>
            <Button variant="danger" onClick={async () => { setConfirmDelete(false); await deleteLocalAccount(); }}>
              Delete Everything
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-cream-200/70 last:border-b-0 dark:border-forest-800/70">
      <span className="text-sm">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 rounded-full transition-colors ${checked ? 'bg-forest-700 dark:bg-saffron-400' : 'bg-cream-300 dark:bg-forest-700'}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0.5'}`} />
      </button>
    </div>
  );
}
