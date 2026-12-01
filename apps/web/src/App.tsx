import { useEffect } from "react";
import type { ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { StoreProvider, useStore } from "./lib/store";
import { SiteFooter, SiteHeader } from "./components/Chrome";
import { Landing } from "./pages/Landing";
import { Dashboard, Roadmap } from "./pages/Progress";
import { Workspace } from "./pages/Workspace";
import { AuthPage } from "./pages/AuthPage";
import { Pricing } from "./pages/Pricing";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);
  return null;
}

function RequireAuth({ children }: { children: ReactNode }) {
  const { signedIn, authReady, user } = useStore();
  const location = useLocation();
  if (!authReady) return null;
  if (!signedIn) return <Navigate to="/auth" replace state={{ from: location.pathname }} />;
  // Wait for the authenticated profile before mounting a page that reads
  // progress or drafts, so a refresh never renders starter data first.
  if (!user) return null;
  return <>{children}</>;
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
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </StoreProvider>
  );
}
