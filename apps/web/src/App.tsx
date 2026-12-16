import { useEffect } from "react";
import type { ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { StoreProvider, useStore } from "./lib/store";
import { PageShell, SiteFooter, SiteHeader } from "./components/Chrome";
import { Icon } from "./components/ui";
import { Landing } from "./pages/Landing";
import { Dashboard, Roadmap } from "./pages/Progress";
import { Workspace } from "./pages/Workspace";
import { AuthPage } from "./pages/AuthPage";
import { Pricing } from "./pages/Pricing";
import { NotFound } from "./pages/NotFound";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);
  return null;
}

function AuthCallbackNavigator() {
  const { callbackRedirectTo, clearCallbackRedirectTo } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!callbackRedirectTo) return;
    const target = callbackRedirectTo;
    clearCallbackRedirectTo();
    if (location.pathname !== target) {
      navigate(target, { replace: true });
    }
  }, [callbackRedirectTo, clearCallbackRedirectTo, location.pathname, navigate]);

  return null;
}

function AuthNoticeToast() {
  const { authNotice, clearAuthNotice } = useStore();
  const location = useLocation();

  useEffect(() => {
    if (!authNotice || authNotice.kind !== "success" || location.pathname === "/auth") return;
    const timer = window.setTimeout(clearAuthNotice, 5000);
    return () => window.clearTimeout(timer);
  }, [authNotice, clearAuthNotice, location.pathname]);

  if (!authNotice || authNotice.kind !== "success" || location.pathname === "/auth") return null;

  return (
    <div className="fixed bottom-6 left-1/2 z-50 w-[min(92vw,420px)] -translate-x-1/2 animate-fade-up">
      <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-space-md py-space-sm shadow-modal ring-1 ring-emerald-500/30">
        <Icon name="check_circle" filled className="text-[20px] text-emerald-600" />
        <p className="text-body-sm font-medium text-emerald-900">{authNotice.message}</p>
      </div>
    </div>
  );
}

function AuthLoading({ message }: { message: string }) {
  return (
    <PageShell>
      <section className="mx-auto flex min-h-[60vh] w-full max-w-xl flex-1 items-center justify-center px-margin py-space-xl">
        <div className="flex flex-col items-center gap-space-md text-center" role="status" aria-live="polite">
          <span className="h-9 w-9 animate-spin rounded-full border-4 border-outline-variant border-t-primary" />
          <p className="text-body-md text-on-surface-variant">{message}</p>
        </div>
      </section>
    </PageShell>
  );
}

function RequireAuth({ children }: { children: ReactNode }) {
  const { signedIn, authReady, user, meLoading, meError, retryMe, signOut } = useStore();
  const location = useLocation();
  if (!authReady) return <AuthLoading message="Checking your session..." />;
  if (!signedIn) return <Navigate to="/auth" replace state={{ from: location.pathname }} />;
  if (user) return <>{children}</>;
  // Wait for the authenticated profile before mounting a page that reads
  // progress or drafts, so a refresh never renders starter data first.
  if (meLoading) return <AuthLoading message="Loading your account..." />;
  return (
    <PageShell>
      <section className="mx-auto flex w-full max-w-xl flex-1 items-center justify-center px-margin py-space-xl">
        <div className="w-full rounded-2xl bg-surface-container-lowest p-space-xl text-center shadow-metallic">
          <div className="mx-auto mb-space-md flex h-12 w-12 items-center justify-center rounded-xl bg-error-container text-on-error-container">
            <Icon name="cloud_off" className="text-[24px]" />
          </div>
          <h1 className="font-jakarta text-headline-md text-on-surface">
            Unable to load your account
          </h1>
          <p className="mt-space-sm text-body-md text-on-surface-variant">
            {meError ?? "The CodeCraft service is temporarily unavailable. Please try again."}
          </p>
          <div className="mt-space-lg flex flex-col justify-center gap-space-sm sm:flex-row">
            <button
              type="button"
              onClick={retryMe}
              className="primary-cta flex items-center justify-center gap-2 rounded-lg px-space-lg py-2.5 font-jakarta text-body-sm font-semibold text-on-primary"
            >
              <Icon name="refresh" className="text-[18px]" />
              Try again
            </button>
            <button
              type="button"
              onClick={signOut}
              className="flex items-center justify-center gap-2 rounded-lg border border-outline-variant/70 bg-surface-container-low px-space-lg py-2.5 font-jakarta text-body-sm font-semibold text-primary transition-colors hover:bg-surface-container"
            >
              <Icon name="logout" className="text-[18px]" />
              Sign out
            </button>
          </div>
        </div>
      </section>
    </PageShell>
  );
}

function LandingRoute() {
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <SiteHeader />
      <main className="flex-1">
        <Landing />
      </main>
      <SiteFooter />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <ScrollToTop />
        <AuthCallbackNavigator />
        <AuthNoticeToast />
        <Routes>
          <Route path="/" element={<LandingRoute />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route
            path="/dashboard"
            element={
              <RequireAuth>
                <Dashboard />
              </RequireAuth>
            }
          />
          <Route
            path="/roadmap"
            element={
              <RequireAuth>
                <Roadmap />
              </RequireAuth>
            }
          />
          <Route
            path="/workspace"
            element={
              <RequireAuth>
                <Workspace />
              </RequireAuth>
            }
          />
          <Route
            path="/workspace/:challengeId"
            element={
              <RequireAuth>
                <Workspace />
              </RequireAuth>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </StoreProvider>
  );
}
