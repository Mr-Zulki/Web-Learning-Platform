import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";
import { Icon } from "./ui";

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Top-level React error boundary.
 *
 * Catches unexpected render errors and renders a clean 500 fallback without
 * relying on router or store context that may be part of the failure.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Log message/stack only in development to keep production consoles clean.
    if (import.meta.env.DEV) {
      console.error("Unhandled UI error:", error, info.componentStack);
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-surface px-margin py-space-xl">
        <section
          role="alert"
          className="w-full max-w-xl rounded-2xl bg-surface-container-lowest p-space-xl text-center shadow-metallic"
        >
          <div className="mx-auto mb-space-md flex h-14 w-14 items-center justify-center rounded-2xl bg-error-container text-on-error-container">
            <Icon name="cloud_off" className="text-[28px]" />
          </div>
          <p className="font-jakarta text-label-pill font-bold uppercase tracking-[0.14em] text-outline">
            500 • Server / Application Error
          </p>
          <h1 className="mt-2 font-jakarta text-headline-md font-bold text-on-surface">
            Something went wrong on our side
          </h1>
          <p className="mt-space-sm text-body-md leading-relaxed text-on-surface-variant">
            An unexpected error interrupted this screen. Reload the page or return home—your saved progress is safe.
          </p>
          <div className="mt-space-lg flex flex-col justify-center gap-space-sm sm:flex-row">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="primary-cta flex items-center justify-center gap-2 rounded-lg px-space-lg py-2.5 font-jakarta text-body-sm font-semibold text-on-primary transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98]"
            >
              <Icon name="refresh" className="text-[18px]" />
              Reload page
            </button>
            <a
              href="/"
              className="flex items-center justify-center gap-2 rounded-lg border border-outline-variant/70 bg-surface-container-low px-space-lg py-2.5 font-jakarta text-body-sm font-semibold text-on-surface-variant transition-colors hover:bg-surface-container hover:text-primary"
            >
              <Icon name="home" className="text-[18px]" />
              Home
            </a>
          </div>
        </section>
      </div>
    );
  }
}
