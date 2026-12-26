import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ListChecks,
  Pause,
  Play,
  RotateCcw,
  SunMedium,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Button } from '../ui/Shared';

interface ActiveTimer {
  id: string;
  label: string;
  remaining: number;
  running: boolean;
}

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function CookingModeView() {
  const { selectedRecipe, navigate, recordCooked, notify } = useApp();
  const [stepIdx, setStepIdx] = useState(0);
  const [servings, setServings] = useState(selectedRecipe?.servings || 2);
  const [timers, setTimers] = useState<ActiveTimer[]>([]);
  const [showIngredients, setShowIngredients] = useState(false);
  const [checkedIngs, setCheckedIngs] = useState<string[]>([]);
  const [voiceOn, setVoiceOn] = useState(false);
  const [wakeLockOn, setWakeLockOn] = useState(false);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  if (!selectedRecipe) {
    navigate('recipes');
    return null;
  }

  const steps = selectedRecipe.steps;
  const current = steps[stepIdx] || steps[0];
  const scale = servings / Math.max(1, selectedRecipe.servings);

  // Countdown tick
  useEffect(() => {
    const interval = setInterval(() => {
      setTimers((prev) =>
        prev.map((tm) => {
          if (!tm.running || tm.remaining <= 0) return tm;
          if (tm.remaining === 1) {
            notify(`Timer finished: ${tm.label}!`, 'warning');
            try {
              const ctx = new AudioContext();
              const osc = ctx.createOscillator();
              osc.frequency.value = 880;
              osc.connect(ctx.destination);
              osc.start();
              setTimeout(() => osc.stop(), 350);
            } catch {
              // Audio unavailable
            }
            return { ...tm, remaining: 0, running: false };
          }
          return { ...tm, remaining: tm.remaining - 1 };
        }),
      );
    }, 1000);
    return () => clearInterval(interval);
  }, [notify]);

  // Speak step when voiceOn toggles or step changes
  useEffect(() => {
    if (!voiceOn || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(`Step ${current.stepNumber}. ${current.instruction}`);
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
    return () => window.speechSynthesis.cancel();
  }, [voiceOn, stepIdx, current]);

  // Screen Wake Lock
  const toggleWakeLock = async () => {
    try {
      const nav = navigator as unknown as {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      if (!nav.wakeLock) {
        notify('Keep-screen-awake is not supported by this browser.', 'info');
        return;
      }
      if (wakeLockOn && wakeLockRef.current) {
        await wakeLockRef.current.release();
        wakeLockRef.current = null;
        setWakeLockOn(false);
      } else {
        wakeLockRef.current = await nav.wakeLock.request('screen');
        setWakeLockOn(true);
        notify('Screen will stay awake while cooking.', 'success');
      }
    } catch {
      notify('Unable to activate screen wake lock.', 'warning');
    }
  };

  useEffect(() => {
    return () => {
      wakeLockRef.current?.release().catch(() => {});
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  const startStepTimer = () => {
    if (!current.timerSeconds) return;
    const id = `step-${current.stepNumber}`;
    setTimers((prev) => {
      const exists = prev.find((t) => t.id === id);
      if (exists) return prev.map((t) => (t.id === id ? { ...t, running: true } : t));
      return [...prev, { id, label: `Step ${current.stepNumber}`, remaining: current.timerSeconds!, running: true }];
    });
  };

  const progressPct = ((stepIdx + 1) / steps.length) * 100;

  return (
    <div className="flex min-h-screen flex-col bg-cream-100 text-forest-950 dark:bg-forest-950 dark:text-cream-100">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-cream-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-forest-800 dark:bg-[#0D2118]/95 safe-top">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2">
          <button
            onClick={() => navigate('recipe-detail', { recipeId: selectedRecipe.id })}
            className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-sm font-semibold hover:bg-cream-100 dark:hover:bg-forest-800"
          >
            <X size={18} /> Exit
          </button>
          <div className="min-w-0 text-center">
            <div className="truncate font-display text-base font-bold">{selectedRecipe.title}</div>
            <div className="text-[11px] font-semibold text-forest-600 dark:text-saffron-400">
              Step {stepIdx + 1} of {steps.length}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setVoiceOn((v) => !v)}
              aria-label="Toggle voice instructions"
              className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                voiceOn
                  ? 'border-forest-700 bg-forest-700 text-cream-50'
                  : 'border-cream-300 bg-white dark:border-forest-700 dark:bg-forest-900'
              }`}
            >
              {voiceOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </button>
            <button
              onClick={toggleWakeLock}
              aria-label="Keep screen awake"
              className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                wakeLockOn
                  ? 'border-saffron-500 bg-saffron-400 text-forest-950'
                  : 'border-cream-300 bg-white dark:border-forest-700 dark:bg-forest-900'
              }`}
            >
              <SunMedium size={16} />
            </button>
            <button
              onClick={() => setShowIngredients((v) => !v)}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-cream-300 bg-white px-2.5 text-xs font-semibold dark:border-forest-700 dark:bg-forest-900"
            >
              <ListChecks size={16} /> <span className="hidden sm:inline">Ingredients</span>
            </button>
          </div>
        </div>
        <div className="mx-auto mt-2.5 h-1.5 max-w-4xl overflow-hidden rounded-full bg-cream-200 dark:bg-forest-800">
          <div className="h-full rounded-full bg-forest-600 transition-all duration-300 dark:bg-saffron-400" style={{ width: `${progressPct}%` }} />
        </div>
      </header>

      {/* Active Multi-Timers Strip */}
      {timers.length > 0 && (
        <div className="border-b border-cream-200 bg-forest-50/70 px-4 py-2 dark:border-forest-800 dark:bg-forest-900/50">
          <div className="mx-auto flex max-w-4xl gap-2 overflow-x-auto no-scrollbar">
            {timers.map((tm) => (
              <div
                key={tm.id}
                className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold shadow-sm ${
                  tm.remaining === 0
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'bg-white text-forest-900 dark:bg-forest-800 dark:text-cream-50'
                }`}
              >
                <Timer size={13} />
                <span>{tm.label}: {formatSec(tm.remaining)}</span>
                <button
                  onClick={() =>
                    setTimers((prev) => prev.map((x) => (x.id === tm.id ? { ...x, running: !x.running } : x)))
                  }
                >
                  {tm.running ? <Pause size={13} /> : <Play size={13} />}
                </button>
                <button onClick={() => setTimers((prev) => prev.filter((x) => x.id !== tm.id))}>
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Step Card */}
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center gap-5 p-5 pb-24 sm:p-8 sm:pb-24">
        <div className="kitchen-card overflow-hidden">
          <div className="relative h-44 sm:h-56 overflow-hidden">
            <img src={selectedRecipe.imageUrl} alt={selectedRecipe.title} className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            <span className="absolute bottom-4 left-5 rounded-full bg-saffron-400 px-3 py-1 text-xs font-bold text-forest-950">
              Step {current.stepNumber} / {steps.length}
            </span>
          </div>

          <div className="p-6 sm:p-8 space-y-5">
            <p className="font-display text-2xl font-semibold leading-snug text-forest-950 dark:text-cream-50 sm:text-3xl">
              {current.instruction}
            </p>
            {current.tip && (
              <div className="rounded-2xl bg-forest-50 p-4 text-sm text-forest-800 dark:bg-forest-900/70 dark:text-forest-200">
                <span className="font-bold text-forest-700 dark:text-saffron-400">Chef Tip: </span>
                {current.tip}
              </div>
            )}

            {current.timerSeconds && (
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="saffron" onClick={startStepTimer}>
                  <Timer size={16} /> Start {Math.round(current.timerSeconds / 60)} min Timer
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setTimers((prev) =>
                      prev.map((x) =>
                        x.id === `step-${current.stepNumber}`
                          ? { ...x, remaining: current.timerSeconds!, running: false }
                          : x,
                      ),
                    )
                  }
                >
                  <RotateCcw size={14} /> Reset
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Stepper dots */}
        <div className="flex justify-center gap-2">
          {steps.map((s, idx) => (
            <button
              key={s.stepNumber}
              onClick={() => setStepIdx(idx)}
              className={`h-2.5 rounded-full transition-all ${
                idx === stepIdx ? 'w-8 bg-forest-700 dark:bg-saffron-400' : idx < stepIdx ? 'w-2.5 bg-emerald-500' : 'w-2.5 bg-cream-300 dark:bg-forest-700'
              }`}
              aria-label={`Go to step ${s.stepNumber}`}
            />
          ))}
        </div>
      </main>

      {/* Bottom Controls */}
      <footer className="sticky bottom-0 border-t border-cream-200 bg-white/95 px-4 py-4 backdrop-blur dark:border-forest-800 dark:bg-[#0D2118]/95 safe-bottom">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
          <Button
            variant="outline"
            size="lg"
            disabled={stepIdx === 0}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
          >
            <ArrowLeft size={18} /> Previous
          </Button>
          {stepIdx < steps.length - 1 ? (
            <Button size="lg" onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}>
              Next Step <ArrowRight size={18} />
            </Button>
          ) : (
            <Button
              variant="saffron"
              size="lg"
              onClick={() => {
                recordCooked(selectedRecipe, servings);
                navigate('favorites');
              }}
            >
              <CheckCircle2 size={18} /> Finish & Log Meal
            </Button>
          )}
        </div>
      </footer>

      {/* Ingredient Checklist Drawer */}
      {showIngredients && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm">
          <div className="flex h-full w-full max-w-sm flex-col bg-white p-5 shadow-elevated dark:bg-[#10261C]">
            <div className="flex items-center justify-between border-b border-cream-200 pb-3 dark:border-forest-800">
              <h3 className="font-display text-lg font-bold">Ingredient Checklist</h3>
              <button onClick={() => setShowIngredients(false)}><X size={20} /></button>
            </div>
            <div className="my-3 flex items-center justify-between rounded-xl bg-cream-100 px-3 py-2 text-xs font-semibold dark:bg-forest-900">
              <span>Adjust Servings</span>
              <div className="flex items-center gap-2">
                <button onClick={() => setServings((s) => Math.max(1, s - 1))} className="h-6 w-6 rounded bg-white dark:bg-forest-800">−</button>
                <span>{servings}</span>
                <button onClick={() => setServings((s) => Math.min(20, s + 1))} className="h-6 w-6 rounded bg-white dark:bg-forest-800">+</button>
              </div>
            </div>
            <ul className="flex-1 space-y-2 overflow-y-auto">
              {selectedRecipe.ingredients.map((ing) => {
                const done = checkedIngs.includes(ing.name);
                return (
                  <li
                    key={ing.name}
                    onClick={() =>
                      setCheckedIngs((prev) =>
                        prev.includes(ing.name) ? prev.filter((x) => x !== ing.name) : [...prev, ing.name],
                      )
                    }
                    className={`flex cursor-pointer items-center justify-between rounded-xl p-3 text-sm ${
                      done ? 'bg-forest-50 line-through opacity-60 dark:bg-forest-900/40' : 'bg-cream-50 dark:bg-forest-900'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className={`flex h-5 w-5 items-center justify-center rounded border ${done ? 'bg-forest-700 text-white border-forest-700' : 'border-forest-300'}`}>
                        {done && <Check size={12} />}
                      </span>
                      {ing.name}
                    </span>
                    <span className="text-xs font-bold text-forest-700 dark:text-saffron-400">
                      {Math.round(ing.quantity * scale * 10) / 10} {ing.unit}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
