import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}
interface State {
  error: Error | null;
  componentStack: string;
}

/** Outermost React boundary: a render crash shows a readable error box instead of a blank page. */
export class AppErrorBoundary extends Component<Props, State> {
  state: State = { error: null, componentStack: "" };

  static getDerivedStateFromError(error: unknown): Partial<State> {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    this.setState({ componentStack: info.componentStack ?? "" });
    console.error("[KIRA] render hatası:", error, info.componentStack);
  }

  render() {
    const { error, componentStack } = this.state;
    if (!error) return this.props.children;
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#070B14] p-4 text-slate-200">
        <div
          role="alert"
          data-testid="app-error-boundary"
          className="w-full max-w-3xl rounded-2xl border border-rose-400/40 bg-rose-950/30 p-5 shadow-[0_0_40px_rgba(244,63,94,0.15)] backdrop-blur"
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-rose-300">KIRA · arayüz hatası</p>
          <h1 className="mt-2 font-heading text-xl text-rose-50">Ekran çizilirken bir hata oluştu</h1>
          <p data-testid="app-error-message" className="mt-3 break-words font-mono text-sm text-rose-100">
            {error.name}: {error.message}
          </p>
          <pre
            data-testid="app-error-stack"
            className="mt-3 max-h-[45vh] overflow-auto whitespace-pre-wrap rounded-lg bg-black/40 p-3 font-mono text-[11px] leading-relaxed text-slate-300"
          >
            {error.stack ?? "(stack yok)"}
            {componentStack ? `\n\nBileşen yığını:${componentStack}` : ""}
          </pre>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              data-testid="app-error-retry"
              onClick={() => this.setState({ error: null, componentStack: "" })}
              className="rounded-lg border border-sky-400/40 px-3 py-1.5 text-sm text-sky-100 transition-colors hover:bg-sky-400/10"
            >
              Yeniden dene
            </button>
            <button
              type="button"
              data-testid="app-error-reload"
              onClick={() => window.location.reload()}
              className="rounded-lg bg-sky-400/20 px-3 py-1.5 text-sm text-sky-50 transition-colors hover:bg-sky-400/30"
            >
              Sayfayı yenile
            </button>
          </div>
        </div>
      </div>
    );
  }
}
