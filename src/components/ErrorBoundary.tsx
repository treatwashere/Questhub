import { Component, type ReactNode } from 'react';
import { AlertOctagon, RotateCcw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
  resetKey?: string;
}
interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidUpdate(prev: Props) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  componentDidCatch(error: Error, info: unknown) {
    console.error('[QuestHub] UI error', error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;
    const isChunk = /Loading chunk|dynamically imported module|Failed to fetch/i.test(this.state.error.message);
    return (
      <div className="mx-auto max-w-lg py-16 text-center animate-enter">
        <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl border border-bad/30 bg-bad/10 text-bad">
          <AlertOctagon size={26} />
        </div>
        <h1 className="font-display text-xl font-semibold text-fg">{isChunk ? 'This page couldn’t load' : 'Something went wrong'}</h1>
        <p className="mt-2 text-sm text-muted">
          {isChunk
            ? 'Check your connection and try again — QuestHub may have been updated.'
            : 'An unexpected error occurred in this tool. Your saved data is safe.'}
        </p>
        <p className="mx-auto mt-3 max-w-sm truncate rounded-lg bg-surface-2 px-3 py-1.5 font-mono text-xs text-subtle">{this.state.error.message}</p>
        <div className="mt-6 flex justify-center gap-2">
          <button
            onClick={() => (isChunk ? window.location.reload() : this.setState({ error: null }))}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-accent px-4 text-sm font-medium text-accent-fg"
          >
            <RotateCcw size={16} /> Try again
          </button>
          <a href="/" className="inline-flex h-10 items-center gap-2 rounded-xl border border-line px-4 text-sm font-medium text-fg">
            <Home size={16} /> Overview
          </a>
        </div>
      </div>
    );
  }
}
