import React, { useRef, useState } from 'react';
import {
  ChefHat,
  Copy,
  Loader2,
  Send,
  Settings,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { sendAssistantChatApi } from '../../lib/api';
import { hasPersonalGeminiKey } from '../../lib/directAi';
import { generateOfflineChefReply } from '../../lib/offlineChef';
import { Badge, Button } from '../ui/Shared';

const SUGGESTED_QUESTIONS = [
  'What can I cook today with what is in my kitchen?',
  'What can I make with potatoes and onions?',
  'How do I make crispy restaurant-style masala dosa?',
  'What can replace heavy cream in butter chicken?',
  'Explain the tempering (tadka) cooking technique.',
  'Suggest a balanced high-protein dinner under 30 minutes.',
];

export function AssistantView() {
  const {
    chatMessages,
    addChatMessage,
    clearChat,
    kitchenItems,
    recipes,
    preferences,
    language,
    apiHealth,
    navigate,
    notify,
  } = useApp();

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const liveReady = Boolean(apiHealth?.aiConfigured || hasPersonalGeminiKey());

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;
    setInput('');
    addChatMessage({ role: 'user', content: trimmed });
    setSending(true);

    const context = `Diet: ${preferences.dietPreference}; Allergies: ${preferences.allergies.join(', ') || 'None'}; Pantry: ${kitchenItems.map((i) => i.name).join(', ')}.`;
    const history = [
      ...chatMessages.slice(-10).map((m) => ({ role: m.role, content: m.content })),
      { role: 'user' as const, content: trimmed },
    ];

    const { reply, error } = await sendAssistantChatApi({
      messages: history,
      context,
      language,
    });
    setSending(false);

    if (reply) {
      addChatMessage({ role: 'assistant', content: reply });
    } else if (error?.code === 'GEMINI_ERROR' || error?.code === 'AI_ERROR') {
      addChatMessage({
        role: 'assistant',
        content: `Live AI error: ${error.message}`,
        isError: true,
      });
    } else {
      // Seamless honest fallback: genuinely helpful Offline Kitchen Helper!
      const helperReply = generateOfflineChefReply({
        query: trimmed,
        kitchenItems,
        recipes,
        language,
      });
      addChatMessage({ role: 'assistant', content: helperReply });
    }
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const copyText = async (txt: string) => {
    await navigator.clipboard?.writeText(txt);
    notify('Copied response', 'success');
  };

  return (
    <div className="flex h-[calc(100vh-11rem)] min-h-[520px] flex-col gap-4 animate-fade-in lg:h-[calc(100vh-8rem)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-bold text-forest-950 dark:text-cream-50 sm:text-3xl">
              AI Cooking Assistant
            </h1>
            <Badge tone={liveReady ? 'green' : 'amber'}>
              {liveReady ? 'Live Gemini AI' : 'Offline Helper'}
            </Badge>
          </div>
          <p className="text-xs text-forest-700/75 dark:text-cream-200/70">
            Ask about recipes, substitutions, cooking techniques, or pantry ideas — works offline &amp; live!
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate('settings')}>
            <Settings size={14} /> {liveReady ? 'AI Settings' : 'Connect Live AI'}
          </Button>
          {chatMessages.length > 0 && (
            <Button variant="ghost" size="sm" onClick={clearChat}>
              <Trash2 size={15} /> Clear
            </Button>
          )}
        </div>
      </div>

      {/* Messages Container */}
      <div className="kitchen-card flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
        {chatMessages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center space-y-5 py-6">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-forest-100 text-forest-700 dark:bg-forest-800 dark:text-saffron-400">
              <ChefHat size={32} />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold">How can I help in your kitchen?</h2>
              <p className="mt-1 max-w-md text-xs text-forest-700/75 dark:text-cream-200/70">
                Your assistant reads your pantry ({kitchenItems.length} items) and answers right away.
                {!liveReady && ' Connect a free Gemini API key in Settings → AI Connection for live conversational AI.'}
              </p>
            </div>
            <div className="grid w-full max-w-2xl gap-2 sm:grid-cols-2">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  onClick={() => sendMessage(q)}
                  className="rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-left text-xs font-medium text-forest-900 transition hover:border-forest-500 hover:bg-forest-50 dark:border-forest-800 dark:bg-forest-900/70 dark:text-cream-100"
                >
                  <Sparkles size={12} className="mr-1.5 inline text-forest-500 dark:text-saffron-400" />
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          chatMessages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`group relative max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap sm:max-w-[75%] ${
                  msg.role === 'user'
                    ? 'bg-forest-700 text-cream-50 rounded-br-sm'
                    : msg.isError
                      ? 'bg-rose-50 text-rose-900 border border-rose-200 rounded-bl-sm dark:bg-rose-950/50 dark:text-rose-200 dark:border-rose-800'
                      : 'bg-cream-100 text-forest-950 rounded-bl-sm dark:bg-forest-900 dark:text-cream-100'
                }`}
              >
                {msg.content}
                {msg.role === 'assistant' && !msg.isError && (
                  <button
                    onClick={() => copyText(msg.content)}
                    className="mt-2 flex items-center gap-1 text-[10px] font-semibold opacity-60 hover:opacity-100"
                  >
                    <Copy size={11} /> Copy
                  </button>
                )}
              </div>
            </div>
          ))
        )}
        {sending && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 rounded-2xl bg-cream-100 px-4 py-2.5 text-xs font-medium dark:bg-forest-900">
              <Loader2 size={14} className="animate-spin text-forest-600" /> Thinking...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask anything (e.g. 'aloo se kya banau?' or 'replace cream')..."
          className="flex-1 rounded-2xl border border-cream-300 bg-white px-4 py-3 text-sm shadow-soft focus:border-forest-500 focus:outline-none dark:border-forest-800 dark:bg-forest-900 dark:text-cream-100"
        />
        <Button type="submit" size="lg" disabled={sending || !input.trim()}>
          <Send size={18} />
        </Button>
      </form>
    </div>
  );
}
