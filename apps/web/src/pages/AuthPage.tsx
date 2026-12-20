import { CURRICULUM, TOTAL_CHALLENGES } from "../content";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useStore } from "../lib/store";
import { isSupabaseConfigured } from "../lib/supabase";
import { ParallaxLayer, Reveal } from "../components/Reveal";
import { Icon, Logo, Pill } from "../components/ui";

export function AuthPage() {
  const { signedIn, authNotice, clearAuthNotice, signIn, signUp, signInAsGuest } = useStore();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState<"signin" | "signup">(params.get("mode") === "signup" ? "signup" : "signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const redirectTo = (location.state as { from?: string } | null)?.from ?? "/dashboard";

  useEffect(() => {
    const requested = params.get("mode") === "signup" ? "signup" : "signin";
    setMode(requested);
  }, [params]);

  useEffect(() => {
    if (signedIn) navigate(redirectTo, { replace: true });
  }, [signedIn, navigate, redirectTo]);

  if (signedIn) return <Navigate to={redirectTo} replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setConfirmationMessage(null);
    clearAuthNotice();
    setBusy(true);
    const result =
      mode === "signup" ? await signUp(name, email, password) : await signIn(email, password);
    setBusy(false);
    if (!result.ok) {
      setError(result.error ?? "Something went wrong.");
      return;
    }
    if (result.needsConfirmation) {
      setConfirmationMessage(
        result.message ?? "Check your email inbox and click the confirmation link to continue."
      );
      return;
    }
    navigate(redirectTo, { replace: true });
  };

  const activeError = error ?? (authNotice?.kind === "error" ? authNotice.message : null);
  const activeSuccess =
    confirmationMessage ?? (authNotice?.kind === "success" ? authNotice.message : null);

  return (
    <div className="flex min-h-screen bg-surface">
      <div className="relative hidden w-[46%] flex-col justify-between overflow-hidden bg-gradient-to-br from-primary via-primary-container to-secondary p-space-xl text-on-primary lg:flex">
        <ParallaxLayer speed={0.1} className="pointer-events-none absolute -right-24 -top-24">
          <div className="h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        </ParallaxLayer>
        <ParallaxLayer speed={-0.08} className="pointer-events-none absolute -bottom-32 -left-16">
          <div className="h-96 w-96 rounded-full bg-secondary-fixed/20 blur-3xl" />
        </ParallaxLayer>

        <div className="relative">
          <Reveal variant="left" delay={0}>
            <Link to="/" className="inline-flex items-center gap-2 transition-opacity hover:opacity-90" aria-label="CodeCraft home">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 backdrop-blur">
                <Icon name="terminal" className="text-[20px]" />
              </span>
              <span className="font-jakarta text-title-md font-bold tracking-tight text-white">CodeCraft</span>
            </Link>
          </Reveal>
        </div>

        <div className="relative max-w-md">
          <Reveal variant="left" delay={60}>
            <Pill className="bg-white/15 text-white">Frontend Engineering Track</Pill>
            <h1 className="mt-space-md font-jakarta text-[38px] font-extrabold leading-[46px] tracking-[-0.03em] text-white">
              Write code from the very first minute.
            </h1>
            <p className="mt-space-md text-body-lg text-white/80">
              Every lesson ends in a real assertion suite running against your rendered page. No videos, no setup, no
              guesswork.
            </p>
          </Reveal>
          <Reveal variant="up" delay={150}>
            <div className="mt-space-xl space-y-3">
              {[
                `${TOTAL_CHALLENGES} automated challenges across ${CURRICULUM.length} modules`,
                "Split-screen IDE with instant live preview",
                "Progress, streaks and verified credentials",
              ].map((item) => (
                <div key={item} className="flex items-center gap-2 text-body-md text-white/90">
                  <Icon name="check_circle" filled className="text-[20px] text-white" />
                  {item}
                </div>
              ))}
            </div>
          </Reveal>
        </div>

        <div className="relative flex items-center justify-between text-body-sm text-white/60">
          <span>© 2026 CodeCraft</span>
          <span className="flex items-center gap-1">
            <Icon name="lock" className="text-[14px]" />
            {isSupabaseConfigured ? "Account-synced progress" : "Local-first storage"}
          </span>
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center px-margin py-space-xl">
        <div className="w-full max-w-md">
          <div className="mb-space-lg flex items-center justify-between lg:hidden">
            <Logo />
            <Link to="/" className="text-body-sm text-on-surface-variant hover:text-primary">
              Back home
            </Link>
          </div>

          <Reveal variant="pop" delay={60}>
            <div className="rounded-2xl bg-surface-container-lowest p-space-lg shadow-metallic md:p-space-xl">
            <div className="mb-space-lg flex rounded-lg bg-surface-container p-1">
              {(
                [
                  { id: "signin", label: "Sign in" },
                  { id: "signup", label: "Create account" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMode(tab.id);
                    setError(null);
                    setConfirmationMessage(null);
                    clearAuthNotice();
                  }}
                  className={`flex-1 rounded-md px-3 py-2 font-jakarta text-body-sm transition-all duration-150 active:scale-[0.98] ${
                    mode === tab.id
                      ? "bg-surface-container-lowest font-semibold text-primary shadow-sm"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <h2 className="font-jakarta text-headline-md text-on-surface">
              {mode === "signup" ? "Start the frontend track" : "Welcome back"}
            </h2>
            <p className="mt-1 text-body-md text-on-surface-variant">
              {mode === "signup"
                ? isSupabaseConfigured
                  ? "Free forever. Progress syncs to your account across browsers."
                  : "Free forever. Progress is saved in this browser."
                : "Pick up exactly where your last challenge left off."}
            </p>

            <form onSubmit={submit} className="mt-space-lg space-y-space-md">
              {mode === "signup" && (
                <label className="block">
                  <span className="mb-1.5 block font-jakarta text-body-sm font-semibold text-on-surface">Full name</span>
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                    autoComplete="name"
                    placeholder="Ada Lovelace"
                    className="w-full rounded-lg border border-outline-variant/70 bg-white px-space-md py-2.5 text-body-md text-on-surface transition-colors placeholder:text-outline focus:border-secondary focus:outline-none focus:ring-4 focus:ring-secondary/20"
                  />
                </label>
              )}

              <label className="block">
                <span className="mb-1.5 block font-jakarta text-body-sm font-semibold text-on-surface">Email</span>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  autoComplete="email"
                  placeholder="you@company.com"
                  className="w-full rounded-lg border border-outline-variant/70 bg-white px-space-md py-2.5 text-body-md text-on-surface transition-colors placeholder:text-outline focus:border-secondary focus:outline-none focus:ring-4 focus:ring-secondary/20"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 flex items-center justify-between font-jakarta text-body-sm font-semibold text-on-surface">
                  Password
                  <span className="font-inter text-[11px] font-normal text-outline">
                    {mode === "signup" ? "8+ characters" : ""}
                  </span>
                </span>
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-outline-variant/70 bg-white px-space-md py-2.5 text-body-md text-on-surface transition-colors placeholder:text-outline focus:border-secondary focus:outline-none focus:ring-4 focus:ring-secondary/20"
                />
              </label>

              {activeError && (
                <div className="flex items-start gap-2 rounded-lg bg-error-container p-space-sm text-body-sm text-on-error-container">
                  <Icon name="error" className="text-[18px]" />
                  <span>{activeError}</span>
                </div>
              )}

              {activeSuccess && (
                <div className="flex items-start gap-2 rounded-lg bg-emerald-50 p-space-sm text-body-sm text-emerald-900 ring-1 ring-emerald-500/30">
                  <Icon name="check_circle" filled className="text-[18px] text-emerald-600" />
                  <span>{activeSuccess}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="primary-cta flex w-full items-center justify-center gap-2 rounded-lg px-space-md py-3 font-jakarta text-body-md font-semibold text-on-primary transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-70"
              >
                {busy ? (
                  <>
                    <Icon name="hourglass_top" className="text-[18px]" /> Working…
                  </>
                ) : (
                  <>
                    {mode === "signup" ? "Create free account" : "Sign in"}
                    <Icon name="arrow_forward" className="text-[18px]" />
                  </>
                )}
              </button>
            </form>

            <div className="my-space-lg flex items-center gap-3">
              <span className="h-px flex-1 bg-surface-container-high" />
              <span className="font-jakarta text-[10px] uppercase tracking-widest text-outline">or</span>
              <span className="h-px flex-1 bg-surface-container-high" />
            </div>

            <button
              type="button"
              onClick={() => {
                signInAsGuest();
                navigate("/dashboard", { replace: true });
              }}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-outline-variant/70 bg-surface-container-low px-space-md py-2.5 font-jakarta text-body-sm font-semibold text-primary transition-all duration-150 hover:bg-surface-container active:scale-[0.98]"
            >
              <Icon name="person" className="text-[18px]" />
              Explore the demo account (Sarah M.)
            </button>

            <p className="mt-space-md text-center text-[11px] leading-4 text-outline">
              {isSupabaseConfigured
                ? "Accounts and progress sync to your CodeCraft account, so you can sign in from any browser."
                : "Local mode: authentication is not configured, so accounts and progress stay only in this browser."}
            </p>
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
