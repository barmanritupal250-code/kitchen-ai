import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error) {
    console.error('Kitchen AI ErrorBoundary caught:', error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream-100 p-6 text-center dark:bg-forest-950">
        <div className="w-full max-w-md rounded-3xl border border-cream-200 bg-white p-8 shadow-elevated dark:border-forest-800 dark:bg-[#10261C]">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
            <AlertTriangle size={28} />
          </div>
          <h1 className="font-display text-2xl font-bold text-forest-950 dark:text-cream-50">
            Something went wrong
          </h1>
          <p className="mt-2 text-sm text-forest-700/80 dark:text-cream-200/75">
            {this.state.message}
          </p>
          <button
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              window.location.reload();
            }}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-forest-700 px-5 py-2.5 text-sm font-semibold text-cream-50 hover:bg-forest-600"
          >
            <RefreshCw size={16} /> Reload Kitchen AI
          </button>
        </div>
      </div>
    );
  }
}
