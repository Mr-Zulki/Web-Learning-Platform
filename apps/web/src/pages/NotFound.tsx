import { Link } from "react-router-dom";
import { SiteFooter, SiteHeader } from "../components/Chrome";
import { Icon } from "../components/ui";

export function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <SiteHeader />
      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-margin py-20 md:px-margin-desktop">
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[min(90vw,720px)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary-fixed/40 blur-[110px]" />
        <section className="relative mx-auto w-full max-w-xl text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-container-high text-primary shadow-sm">
            <Icon name="route_off" className="text-[30px]" />
          </div>
          <p className="font-label-code-sm text-label-md font-bold uppercase tracking-[0.2em] text-primary">
            Error 404
          </p>
          <h1 className="mt-3 font-jakarta text-display-sm font-extrabold tracking-tight text-on-surface">
            This page took a wrong turn.
          </h1>
          <p className="mx-auto mt-4 max-w-md text-body-lg text-on-surface-variant">
            The page may have moved, or the address might be incorrect. Let’s get you back to learning.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/"
              className="primary-cta inline-flex items-center justify-center gap-2 rounded-lg px-6 py-3 font-jakarta text-body-sm font-semibold text-on-primary"
            >
              <Icon name="home" className="text-[18px]" />
              Back to home
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-outline-variant bg-surface-container-low px-6 py-3 font-jakarta text-body-sm font-semibold text-primary transition-colors hover:bg-surface-container"
            >
              Open dashboard
              <Icon name="arrow_forward" className="text-[18px]" />
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
