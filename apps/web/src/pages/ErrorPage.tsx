import { Link } from "react-router-dom";
import { useStore } from "../lib/store";
import { PageShell } from "../components/Chrome";
import { Icon } from "../components/ui";

export type ErrorStatusCode = 401 | 403 | 404 | 429 | 500;

interface ErrorCopy {
  badge: string;
  icon: string;
  title: string;
  description: string;
  tone: string;
}

const ERROR_COPY: Record<ErrorStatusCode, ErrorCopy> = {
  401: {
    badge: "401 • Authentication Required",
    icon: "lock",
    title: "Please sign in to continue",
    description:
      "Your session is missing or expired. Sign in to resume your CodeCraft lessons and synced progress.",
    tone: "bg-primary-fixed text-primary",
  },
  403: {
    badge: "403 • Access Denied",
    icon: "shield",
    title: "You don't have access to this page",
    description:
      "This resource is restricted to accounts with the required permissions or plan entitlement.",
    tone: "bg-amber-500/15 text-amber-800",
  },
  404: {
    badge: "404 • Page Not Found",
    icon: "explore_off",
    title: "We couldn't find that page",
    description:
      "The link may be outdated or the address may have been typed incorrectly. Use the links below to get back on track.",
    tone: "bg-secondary-fixed text-primary",
  },
  429: {
    badge: "429 • Too Many Requests",
    icon: "hourglass_top",
    title: "Slow down for a moment",
    description:
      "We received too many requests in a short window. Wait a minute and try again—your progress is safe.",
    tone: "bg-amber-500/15 text-amber-800",
  },
  500: {
    badge: "500 • Server Error",
    icon: "cloud_off",
    title: "Something went wrong on our side",
    description:
      "An unexpected error interrupted this page. Try reloading or return to your dashboard while we recover.",
    tone: "bg-error-container text-on-error-container",
  },
};

export interface ErrorPageProps {
  status: ErrorStatusCode;
  message?: string;
  onRetry?: () => void;
  onSignOut?: () => void;
  /** Render without PageShell (used by ErrorBoundary when router/header may fail). */
  standalone?: boolean;
}

export function ErrorPage({
  status,
  message,
  onRetry,
  onSignOut,
  standalone = false,
}: ErrorPageProps) {
  const { signedIn } = useStoreSafe();
  const copy = ERROR_COPY[status];

  const card = (
    <section
      role="alert"
      aria-labelledby={`error-title-${status}`}
      className="mx-auto flex w-full max-w-xl flex-1 items-center justify-center px-margin py-space-xl"
    >
      <div className="w-full rounded-2xl bg-surface-container-lowest p-space-xl text-center shadow-metallic">
        <div className={`mx-auto mb-space-md flex h-14 w-14 items-center justify-center rounded-2xl ${copy.tone}`}>
          <Icon name={copy.icon} className="text-[28px]" />
        </div>
        <p className="font-jakarta text-label-pill font-bold uppercase tracking-[0.14em] text-outline">
          {copy.badge}
        </p>
        <h1
          id={`error-title-${status}`}
          className="mt-2 font-jakarta text-headline-md font-bold text-on-surface"
        >
          {copy.title}
        </h1>
        <p className="mt-space-sm text-body-md leading-relaxed text-on-surface-variant">
          {message ?? copy.description}
        </p>

        <div className="mt-space-lg flex flex-col justify-center gap-space-sm sm:flex-row sm:flex-wrap">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="primary-cta flex items-center justify-center gap-2 rounded-lg px-space-lg py-2.5 font-jakarta text-body-sm font-semibold text-on-primary transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98]"
            >
              <Icon name="refresh" className="text-[18px]" />
              Try again
            </button>
          )}

          {signedIn ? (
            <Link
              to="/dashboard"
              className={`${
                onRetry
                  ? "border border-outline-variant/70 bg-surface-container-low text-primary hover:bg-surface-container"
                  : "primary-cta text-on-primary hover:-translate-y-0.5"
              } flex items-center justify-center gap-2 rounded-lg px-space-lg py-2.5 font-jakarta text-body-sm font-semibold transition-all duration-150 active:scale-[0.98]`}
            >
              <Icon name="dashboard" className="text-[18px]" />
              Go to Dashboard
            </Link>
          ) : (
            <Link
              to="/auth"
              className={`${
                onRetry
                  ? "border border-outline-variant/70 bg-surface-container-low text-primary hover:bg-surface-container"
                  : "primary-cta text-on-primary hover:-translate-y-0.5"
              } flex items-center justify-center gap-2 rounded-lg px-space-lg py-2.5 font-jakarta text-body-sm font-semibold transition-all duration-150 active:scale-[0.98]`}
            >
              <Icon name="login" className="text-[18px]" />
              Sign in
            </Link>
          )}

          {status === 403 && (
            <Link
              to="/pricing"
              className="flex items-center justify-center gap-2 rounded-lg border border-outline-variant/70 bg-surface-container-low px-space-lg py-2.5 font-jakarta text-body-sm font-semibold text-primary transition-colors hover:bg-surface-container"
            >
              <Icon name="workspace_premium" className="text-[18px]" />
              View plans
            </Link>
          )}

          <Link
            to="/"
            className="flex items-center justify-center gap-2 rounded-lg border border-outline-variant/70 bg-surface-container-low px-space-lg py-2.5 font-jakarta text-body-sm font-semibold text-on-surface-variant transition-colors hover:bg-surface-container hover:text-primary"
          >
            <Icon name="home" className="text-[18px]" />
            Home
          </Link>

          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="flex items-center justify-center gap-2 rounded-lg border border-outline-variant/70 bg-surface-container-low px-space-lg py-2.5 font-jakarta text-body-sm font-semibold text-on-surface-variant transition-colors hover:bg-error-container/60 hover:text-error"
            >
              <Icon name="logout" className="text-[18px]" />
              Sign out
            </button>
          )}
        </div>
      </div>
    </section>
  );

  if (standalone) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-surface">
        {card}
      </div>
    );
  }

  return <PageShell>{card}</PageShell>;
}

/**
 * Allows `ErrorPage` to render safely even inside an ErrorBoundary that sits
 * above `StoreProvider`.
 */
function useStoreSafe(): { signedIn: boolean } {
  try {
    const store = useStore();
    return { signedIn: store.signedIn };
  } catch {
    return { signedIn: false };
  }
}
