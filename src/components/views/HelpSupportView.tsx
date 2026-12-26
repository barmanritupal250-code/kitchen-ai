import React, { useState } from 'react';
import { ChevronDown, ChevronUp, HelpCircle, LifeBuoy, MessageSquareWarning, Send, Shield } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Button } from '../ui/Shared';

const FAQS = [
  {
    q: 'Why does the AI Food Scanner show "AI Vision Backend Not Configured"?',
    a: 'For security, Kitchen AI never puts private API keys inside the mobile app or browser code. Start the backend proxy (npm run server) with GEMINI_API_KEY (or OPENAI_API_KEY) configured, or add ingredients manually anytime.',
  },
  {
    q: 'Does Kitchen AI work offline?',
    a: 'Yes for core kitchen features! All 11 curated recipes, studio food images, My Kitchen pantry, Weekly Meal Planner, Smart Shopping Lists, cooking timers, and settings work offline. Live AI vision, AI recipe generation, and AI chat require internet access to the backend API.',
  },
  {
    q: 'How do I switch between English, Hindi, and Assamese?',
    a: 'Tap the language button in the top header or visit Settings → Language Settings to switch instantly between English, हिन्दी (Hindi), and অসমীয়া (Assamese).',
  },
  {
    q: 'How is my kitchen data protected?',
    a: 'When connected to Supabase PostgreSQL, Row Level Security (RLS) policies guarantee users can only read and modify their own private inventory, meal plans, shopping lists, chat history, and settings.',
  },
  {
    q: 'Are nutrition numbers medical advice?',
    a: 'No. Nutrition numbers are rough reference estimates per serving based on standard ingredient averages. Always verify packaged labels for severe food allergies or medical dietary requirements.',
  },
];

export function HelpSupportView() {
  const { submitSupportTicket } = useApp();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [tab, setTab] = useState<'faq' | 'contact' | 'report' | 'feedback'>('faq');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    const prefix = tab === 'report' ? '[Bug Report] ' : tab === 'feedback' ? '[Feedback] ' : '';
    submitSupportTicket(prefix + subject, message);
    setSubject('');
    setMessage('');
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-forest-950 dark:text-cream-50 sm:text-3xl flex items-center gap-2">
          <LifeBuoy size={24} className="text-forest-600 dark:text-saffron-400" /> Help & Support Center
        </h1>
        <p className="mt-1 text-sm text-forest-700/75 dark:text-cream-200/70">
          FAQs, contact support, problem reporting, privacy help, and product feedback.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-xl bg-white p-1 border border-cream-200 dark:bg-forest-900 dark:border-forest-800 w-fit">
        {[
          { id: 'faq', label: 'FAQ', icon: <HelpCircle size={13} /> },
          { id: 'contact', label: 'Contact Support', icon: <Send size={13} /> },
          { id: 'report', label: 'Report Problem', icon: <MessageSquareWarning size={13} /> },
          { id: 'feedback', label: 'Send Feedback', icon: <Shield size={13} /> },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id as typeof tab)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
              tab === item.id ? 'bg-forest-700 text-cream-50' : 'text-forest-800 dark:text-cream-200'
            }`}
          >
            {item.icon} {item.label}
          </button>
        ))}
      </div>

      {tab === 'faq' ? (
        <div className="space-y-2.5">
          {FAQS.map((item, idx) => (
            <div key={idx} className="kitchen-card overflow-hidden">
              <button
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="flex w-full items-center justify-between p-4 text-left text-sm font-semibold"
              >
                <span>{item.q}</span>
                {openFaq === idx ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
              {openFaq === idx && (
                <div className="border-t border-cream-200 px-4 pb-4 pt-3 text-xs leading-relaxed text-forest-700/85 dark:border-forest-800 dark:text-cream-200/80">
                  {item.a}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="kitchen-card p-6 space-y-4">
          <h2 className="font-display text-lg font-bold">
            {tab === 'report' ? 'Report a Problem' : tab === 'feedback' ? 'Send Feedback' : 'Contact Support'}
          </h2>
          <div>
            <label className="text-xs font-semibold">Subject</label>
            <input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={tab === 'report' ? 'Which screen or feature had an issue?' : 'Short summary'}
              className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-900"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Message</label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Include as much detail as possible..."
              className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-900"
            />
          </div>
          <Button type="submit">
            <Send size={15} /> Submit
          </Button>
        </form>
      )}
    </div>
  );
}
