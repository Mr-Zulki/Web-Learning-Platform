import { Link, useNavigate } from "react-router-dom";
import { PageShell } from "../components/Chrome";
import { Reveal } from "../components/Reveal";
import { Icon } from "../components/ui";

export function NotFound() {
  const navigate = useNavigate();

  return (
    <PageShell>
      <section className="relative isolate flex min-h-[72vh] items-center justify-center overflow-hidden bg-gradient-to-b from-surface via-surface-container-low to-surface px-margin py-20 md:px-margin-desktop">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute left-1/2 top-1/2 h-[min(72vw,620px)] w-[min(72vw,620px)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/5 blur-3xl" />
          <div className="absolute left-[12%] top-[18%] h-3 w-3 rounded-full bg-secondary/50 shadow-[0_0_28px_rgba(112,145,230,0.55)]" />
          <div className="absolute right-[16%] top-[28%] h-2 w-2 rounded-full bg-primary/40" />
          <div className="absolute bottom-[18%] right-[24%] h-4 w-4 rounded-full border border-secondary/40" />
          <div className="absolute inset-0 grid-fade opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
        </div>

        <Reveal variant="pop" className="w-full">
          <div className="mx-auto w-full max-w-2xl text-center">
            <div className="mx-auto mb-7 flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-container-lowest text-primary shadow-metallic ring-1 ring-outline-variant/40">
              <Icon name="explore_off" className="text-[32px]" />
            </div>

            <p className="font-label-code-sm text-xs font-bold uppercase tracking-[0.24em] text-primary">
              Error 404 · Lost in the code
            </p>

            <h1 className="mt-3 font-jakarta text-[clamp(5.5rem,20vw,11rem)] font-extrabold leading-[0.88] tracking-[-0.09em] text-primary/10">
              404
            </h1>

            <h2 className="-mt-2 font-jakarta text-headline-lg font-bold tracking-tight text-on-surface sm:text-headline-xl">
              Looks like this page went off the grid.
            </h2>
            <p className="mx-auto mt-space-md max-w-lg text-body-md leading-relaxed text-on-surface-variant">
              The link may be outdated, or this page may have moved. Your learning progress is safe — let's get you back on track.
            </p>

            <div className="mt-space-xl flex flex-col items-center justify-center gap-space-sm sm:flex-row">
              <Link
                to="/"
                className="primary-cta inline-flex w-full items-center justify-center gap-2 rounded-lg px-space-lg py-3 font-jakarta text-body-sm font-semibold text-on-primary sm:w-auto"
              >
                <Icon name="home" className="text-[18px]" />
                Back to home
              </Link>
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-outline-variant bg-surface-container-lowest px-space-lg py-3 font-jakarta text-body-sm font-semibold text-primary transition-colors hover:bg-surface-container sm:w-auto"
              >
                <Icon name="arrow_back" className="text-[18px]" />
                Go back
              </button>
            </div>

            <div className="mx-auto mt-12 flex max-w-md items-center justify-center gap-3 rounded-xl border border-outline-variant/50 bg-surface-container-lowest/80 px-space-md py-space-sm text-left shadow-sm backdrop-blur">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary-container text-on-secondary-container">
                <Icon name="terminal" className="text-[18px]" />
              </span>
              <div className="min-w-0">
                <p className="font-jakarta text-body-sm font-semibold text-on-surface">Keep building</p>
                <p className="text-xs text-on-surface-variant">Your next lesson is only a click away.</p>
              </div>
              <Link to="/workspace" className="ml-auto shrink-0 text-body-sm font-semibold text-primary hover:underline">
                Workspace
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </PageShell>
  );
}
