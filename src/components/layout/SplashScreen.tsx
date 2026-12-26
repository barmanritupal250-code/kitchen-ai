import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';

export function SplashScreen({ onFinish }: { onFinish: () => void }) {
  const [progress, setProgress] = useState(12);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setProgress(52), 260);
    const t2 = setTimeout(() => setProgress(88), 720);
    const t3 = setTimeout(() => setProgress(100), 1100);
    const t4 = setTimeout(() => setExiting(true), 1350);
    const t5 = setTimeout(onFinish, 1700);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      clearTimeout(t5);
    };
  }, [onFinish]);

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gradient-to-br from-forest-900 via-forest-800 to-forest-950 text-cream-50 transition-opacity duration-300 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(233,196,106,0.14),transparent_55%)]" />
      <div className="relative flex flex-col items-center px-6 text-center">
        <div className="relative mb-6 h-24 w-24 overflow-hidden rounded-3xl shadow-elevated ring-2 ring-saffron-400/40 animate-pulse-soft">
          <img src="/images/app-icon.png" alt="Kitchen AI" className="h-full w-full object-cover" />
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-saffron-400 backdrop-blur-sm">
          <Sparkles size={12} /> Culinary Intelligence
        </div>
        <h1 className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-5xl">
          KITCHEN <span className="text-saffron-400">AI</span>
        </h1>
        <p className="mt-2 text-sm text-forest-200 sm:text-base">
          Your Smart AI Kitchen Assistant.
        </p>

        <div className="mt-10 h-1.5 w-52 overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-gradient-to-r from-forest-300 via-saffron-400 to-cream-100 transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
