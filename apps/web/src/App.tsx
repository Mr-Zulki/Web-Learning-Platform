import { lazy, Suspense, useEffect, useState } from "react";
import type { ReactNode } from "react";
<<<<<<< HEAD
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
=======
import { MotionConfig } from "framer-motion";
>>>>>>> 374e5cf (feat: premium motion system for landing page)
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { StoreProvider, useStore } from "./lib/store";
import { AiTutorContextProvider } from "./lib/ai-context";
import { frontendConfigIssues, isProductionConfigError } from "./lib/supabase";
import { AiTutor } from "./components/AiTutor";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { SiteFooter, SiteHeader } from "./components/Chrome";
import { Icon } from "./components/ui";
import { DashboardPageSkeleton, PageLoader, RoadmapPageSkeleton } from "./components/skeleton";
import type { ErrorStatusCode } from "./pages/ErrorPage";

const Landing = lazy(() => import("./pages/Landing").then((m) => ({ default: m.Landing })));
const Dashboard = lazy(() => import("./pages/Progress").then((m) => ({ default: m.Dashboard })));
const Roadmap = lazy(() => import("./pages/Progress").then((m) => ({ default: m.Roadmap })));
const Workspace = lazy(() => import("./pages/Workspace").then((m) => ({ default: m.Workspace })));
const AuthPage = lazy(() => import("./pages/AuthPage").then((m) => ({ default: m.AuthPage })));
const Pricing = lazy(() => import("./pages/Pricing").then((m) => ({ default: m.Pricing })));
const ErrorPage = lazy(() => import("./pages/ErrorPage").then((m) => ({ default: m.ErrorPage })));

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

function inferAccountErrorStatus(message: string | null): ErrorStatusCode {
  if (!message) return 500;
  const lower = message.toLowerCase();
  if (lower.includes("401") || lower.includes("unauthorized") || lower.includes("authentication")) {
    return 401;
  }
  if (lower.includes("403") || lower.includes("forbidden") || lower.includes("permission")) {
    return 403;
  }
  if (lower.includes("429") || lower.includes("too many requests") || lower.includes("rate limit")) {
    return 429;
  }
  return 500;
}

function RouteLoadingFallback({ pathname }: { pathname: string }) {
  if (pathname.startsWith("/dashboard")) return <DashboardPageSkeleton />;
  if (pathname.startsWith("/roadmap")) return <RoadmapPageSkeleton />;
  return <PageLoader />;
}

function RequireAuth({ children }: { children: ReactNode }) {
  const { signedIn, authReady, user, meLoading, meError, retryMe, signOut } = useStore();
  const location = useLocation();
  if (!authReady) return <RouteLoadingFallback pathname={location.pathname} />;
  if (!signedIn) {
    // Guard against redirect loops if /auth somehow ended up as the origin.
    const from = location.pathname === "/auth" ? "/dashboard" : location.pathname;
    return <Navigate to="/auth" replace state={{ from }} />;
  }
  if (user) return <>{children}</>;
  // Wait for the authenticated profile before mounting a page that reads
  // progress or drafts, so a refresh never renders starter data first.
  if (meLoading) return <RouteLoadingFallback pathname={location.pathname} />;
  const status = inferAccountErrorStatus(meError);
  return (
    <ErrorPage
      status={status}
      message={meError ?? "The CodeCraft service is temporarily unavailable. Please try again."}
      onRetry={retryMe}
      onSignOut={signOut}
    />
  );
}

function InitialPageLoaderOverlay() {
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    // Dismiss once initial route content has mounted (no artificial delay).
    const raf = window.requestAnimationFrame(() => {
      setVisible(false);
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="initial-page-loader"
          initial={{ opacity: 1, scale: 1 }}
          exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 1.05 }}
          transition={{ duration: prefersReduced ? 0.12 : 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none fixed inset-0 z-[95]"
        >
          <PageLoader />
        </motion.div>
      )}
    </AnimatePresence>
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

function ConfigurationErrorScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-margin py-space-xl">
      <section
        role="alert"
        className="w-full max-w-xl rounded-2xl bg-surface-container-lowest p-space-xl text-center shadow-metallic"
      >
        <div className="mx-auto mb-space-md flex h-12 w-12 items-center justify-center rounded-xl bg-error-container text-on-error-container">
          <Icon name="error" className="text-[24px]" />
        </div>
        <h1 className="font-jakarta text-headline-md text-on-surface">
          Production configuration error
        </h1>
        <p className="mt-space-sm text-body-md text-on-surface-variant">
          This deployment is missing required Supabase settings. Sign-in and account
          sync are disabled until these settings are configured.
        </p>
        <ul className="mt-space-md space-y-2 rounded-lg bg-error-container/50 p-space-md text-left text-body-sm text-on-error-container">
          {frontendConfigIssues.map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function FloatingAiTutorHost() {
  const { pathname } = useLocation();
  const showOnRoute =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/roadmap") ||
    pathname.startsWith("/workspace");
  if (!showOnRoute) return null;
  return <AiTutor />;
}

export default function App() {
  if (isProductionConfigError) {
    return <ConfigurationErrorScreen />;
  }

  // MotionConfig intentionally omits reducedMotion="user": reduced-motion handling
  // lives inside components/motion/Reveal.tsx via useReducedMotion() so OS reduced-motion
  // users still get a crisp 0.2s opacity fade with zero movement instead of instant skips.
  return (
<<<<<<< HEAD
    <ErrorBoundary>
      <StoreProvider>
        <AiTutorContextProvider>
          <BrowserRouter>
            <ScrollToTop />
            <AuthCallbackNavigator />
            <AuthNoticeToast />
            <InitialPageLoaderOverlay />
            <Suspense fallback={<PageLoader />}>
=======
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <StoreProvider>
          <AiTutorContextProvider>
            <BrowserRouter>
              <ScrollToTop />
              <AuthCallbackNavigator />
              <AuthNoticeToast />
>>>>>>> 374e5cf (feat: premium motion system for landing page)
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
                <Route path="/401" element={<ErrorPage status={401} />} />
                <Route path="/403" element={<ErrorPage status={403} />} />
                <Route path="/404" element={<ErrorPage status={404} />} />
                <Route path="/429" element={<ErrorPage status={429} />} />
                <Route path="/500" element={<ErrorPage status={500} />} />
                <Route path="*" element={<ErrorPage status={404} />} />
              </Routes>
<<<<<<< HEAD
            </Suspense>
            <FloatingAiTutorHost />
          </BrowserRouter>
        </AiTutorContextProvider>
      </StoreProvider>
    </ErrorBoundary>
=======
              <FloatingAiTutorHost />
            </BrowserRouter>
          </AiTutorContextProvider>
        </StoreProvider>
      </ErrorBoundary>
    </MotionConfig>
>>>>>>> 374e5cf (feat: premium motion system for landing page)
  );
}
