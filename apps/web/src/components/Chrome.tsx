import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
<<<<<<< HEAD
import { motion, useInView, useReducedMotion } from "framer-motion";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useStore } from "../lib/store";
import { useSoundPreference } from "../lib/sound";
import { Reveal, RevealGroup, ScrollProgress } from "./motion";
=======
import { motion, useReducedMotion } from "framer-motion";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useStore } from "../lib/store";
import { useSoundPreference } from "../lib/sound";
import { Reveal } from "./Reveal";
import { ScrollProgress } from "./motion";
>>>>>>> 374e5cf (feat: premium motion system for landing page)
import { Avatar, Icon, Logo, Pill } from "./ui";

const NAV = [
  { to: "/", label: "Home", end: true },
  { to: "/roadmap", label: "Roadmap" },
  { to: "/workspace", label: "Workspace" },
  { to: "/dashboard", label: "Dashboard" },
];

export function SiteHeader({ variant = "default" }: { variant?: "default" | "compact" }) {
  const { user, signOut } = useStore();
  const [soundEnabled, toggleSound] = useSoundPreference();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [headerHidden, setHeaderHidden] = useState(false);
  const prefersReduced = useReducedMotion();
  const menuRef = useRef<HTMLDivElement | null>(null);
  const lastScrollYRef = useRef(0);

  useEffect(() => {
    setMenuOpen(false);
    setMobileNavOpen(false);
    setHeaderHidden(false);
  }, [location.pathname]);

  useEffect(() => {
    if (variant !== "default") return;
    let rafId = 0;

    const updateScroll = () => {
      rafId = 0;
      const currentY = Math.max(0, window.scrollY);
      setScrolled(currentY > 40);

      if (prefersReduced || menuOpen || mobileNavOpen || currentY < 80) {
        setHeaderHidden(false);
      } else {
        const delta = currentY - lastScrollYRef.current;
        if (delta > 8) {
          setHeaderHidden(true);
        } else if (delta < -6) {
          setHeaderHidden(false);
        }
      }
      lastScrollYRef.current = currentY;
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateScroll);
    };

    updateScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [variant, prefersReduced, menuOpen, mobileNavOpen]);

  useEffect(() => {
    if (!menuOpen && !mobileNavOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setMobileNavOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen, mobileNavOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [menuOpen]);

  return (
    <>
      {variant === "default" && <ScrollProgress />}
      <motion.header
        initial={false}
        animate={{ y: variant === "default" && headerHidden && !prefersReduced ? "-100%" : "0%" }}
        transition={prefersReduced ? { duration: 0 } : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className={`sticky top-0 z-50 transition-colors duration-300 ${
          scrolled && variant === "default"
            ? "bg-surface/75 shadow-[0_8px_28px_-4px_rgba(61,82,160,0.12)] backdrop-blur-2xl border-b border-outline-variant/25"
            : "bg-surface/85 shadow-[0_4px_20px_-2px_rgba(61,82,160,0.08)] backdrop-blur-xl"
        }`}
      >
        <div
          className={`mx-auto flex w-full max-w-7xl items-center justify-between gap-space-md px-margin transition-[height] duration-300 md:px-margin-desktop ${
            scrolled && variant === "default" ? "h-14" : "h-16"
          }`}
        >
        <div className="flex items-center gap-space-sm">
          <Logo />
          {variant === "compact" && (
            <span className="hidden rounded-full bg-surface-container px-2.5 py-1 font-label-code-sm text-body-sm text-on-surface-variant sm:inline-flex">
              Workspace
            </span>
          )}
        </div>

        <nav className="hidden items-center gap-space-lg md:flex" aria-label="Main">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `rounded-lg px-3 py-1.5 font-jakarta text-body-md transition-all duration-150 active:scale-[0.98] ${
                  isActive
                    ? "bg-surface-container font-semibold text-primary shadow-sm"
                    : "text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-space-xs">
          {user ? (
            <div className="relative flex items-center gap-space-sm" ref={menuRef}>
              <span className="hidden items-center gap-1.5 rounded-md bg-surface-container px-2 py-1 font-label-code-sm text-body-sm text-on-surface-variant sm:flex">
                <Icon name="local_fire_department" className="text-[16px] text-secondary" />
                <span className="font-semibold text-primary">{user.plan === "pro" ? "Pro" : "Free"}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  setMenuOpen((open) => !open);
                }}
                className="flex items-center gap-2 rounded-full border border-surface-container-high p-1 pl-1 pr-2 transition-all duration-150 hover:bg-surface-container-high active:scale-[0.98]"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
              >
                <Avatar name={user.name} className="h-8 w-8" />
                <span className="hidden font-jakarta text-body-sm font-medium text-on-surface sm:inline">
                  {user.name}
                </span>
                <Icon
                  name="expand_more"
                  className={`text-[18px] text-outline transition-transform duration-200 ${menuOpen ? "rotate-180" : ""}`}
                />
              </button>

              {menuOpen && (
                <div className="cc-dropdown-in absolute right-0 top-[calc(100%+10px)] w-64 overflow-hidden rounded-xl bg-surface-container-lowest shadow-modal">
                  <div className="border-b border-surface-container-high px-space-md py-space-md">
                    <p className="font-jakarta text-body-sm font-bold text-on-surface">{user.name}</p>
                    <p className="truncate text-body-sm text-on-surface-variant">{user.email}</p>
                    <div className="mt-2">
                      <Pill tone={user.plan === "pro" ? "secondary" : "neutral"}>
                        {user.plan === "pro" ? "Pro plan" : "Free plan"}
                      </Pill>
                    </div>
                  </div>
                  <div className="flex flex-col p-1">
                    {[
                      { to: "/dashboard", label: "Dashboard", icon: "dashboard" },
                      { to: "/roadmap", label: "Learning roadmap", icon: "route" },
                      { to: "/workspace", label: "Workspace", icon: "code_blocks" },
                      { to: "/pricing", label: "Plans & billing", icon: "workspace_premium" },
                    ].map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-body-md text-on-surface-variant transition-colors duration-150 hover:bg-surface-container-low hover:text-primary"
                      >
                        <Icon name={item.icon} className="text-[18px]" />
                        {item.label}
                      </Link>
                    ))}
                    <button
                      type="button"
                      onClick={() => toggleSound()}
                      aria-pressed={soundEnabled}
                      className="flex items-center justify-between rounded-lg px-3 py-2 text-left text-body-md text-on-surface-variant transition-colors duration-150 hover:bg-surface-container-low hover:text-primary"
                    >
                      <span className="flex items-center gap-2">
                        <Icon name={soundEnabled ? "volume_up" : "volume_off"} className="text-[18px]" />
                        Celebration sound
                      </span>
                      <span className="font-label-pill text-[10px] font-bold uppercase text-primary">
                        {soundEnabled ? "On" : "Off"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        signOut();
                        navigate("/");
                      }}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-left text-body-md text-on-surface-variant transition-colors duration-150 hover:bg-error-container/60 hover:text-error"
                    >
                      <Icon name="logout" className="text-[18px]" />
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-space-sm">
              <Link
                to="/auth"
                className="hidden rounded-lg px-3 py-1.5 font-jakarta text-body-md text-on-surface-variant transition-all duration-150 hover:bg-surface-container-low hover:text-primary active:scale-[0.98] sm:block"
              >
                Sign in
              </Link>
              <Link
                to="/auth?mode=signup"
                className="primary-cta flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-jakarta text-body-sm font-semibold text-on-primary transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98]"
              >
                Start free
                <Icon name="arrow_forward" className="text-[16px]" />
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setMobileNavOpen((open) => !open);
            }}
            aria-label={mobileNavOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileNavOpen}
            aria-controls="mobile-nav"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-primary md:hidden"
          >
            <Icon name={mobileNavOpen ? "close" : "menu"} className="text-[22px]" />
          </button>
        </div>
      </div>

      {mobileNavOpen && (
        <nav
          id="mobile-nav"
          aria-label="Mobile navigation"
          className="border-t border-surface-container-high bg-surface/95 px-margin py-space-sm backdrop-blur-xl md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileNavOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 font-jakarta text-body-md transition-colors ${
                    isActive
                      ? "bg-surface-container font-semibold text-primary"
                      : "text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <NavLink
              to="/pricing"
              onClick={() => setMobileNavOpen(false)}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 font-jakarta text-body-md transition-colors ${
                  isActive
                    ? "bg-surface-container font-semibold text-primary"
                    : "text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
                }`
              }
            >
              Plans
            </NavLink>
            {!user && (
              <Link
                to="/auth"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg px-3 py-2 font-jakarta text-body-md text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-primary"
              >
                Sign in
              </Link>
            )}
          </div>
        </nav>
      )}
      </motion.header>
    </>
  );
}

export function SiteFooter() {
  const prefersReduced = useReducedMotion();
  const logoRef = useRef<HTMLDivElement | null>(null);
  const logoInView = useInView(logoRef, { once: false, amount: "some" });

  return (
    <footer className="w-full overflow-x-clip bg-surface-container-lowest shadow-[0_-2px_16px_rgba(61,82,160,0.04)]">
      <RevealGroup
        staggerChildren={0.12}
        delayChildren={0.05}
        viewport={{ once: true, amount: 0.2, margin: "0px 0px -20px 0px" }}
        className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-space-lg px-margin py-space-xl md:flex-row md:px-margin-desktop"
      >
        <Reveal direction="up" className="flex flex-wrap items-center justify-center gap-space-sm">
          <div
            ref={logoRef}
            data-in-view={!prefersReduced && logoInView ? "true" : "false"}
            className="cc-footer-glow rounded-lg"
          >
            <Logo size="sm" />
          </div>
<<<<<<< HEAD
          <span className="text-body-sm text-outline">© 2026 CodeCraft. Professional Interactive Learning.</span>
        </Reveal>
        <Reveal direction="up">
          <nav
            className="flex flex-wrap items-center justify-center gap-space-lg text-body-sm text-on-surface-variant"
            aria-label="Footer"
          >
=======
          <nav className="flex flex-wrap items-center justify-center gap-space-lg text-body-sm text-on-surface-variant" aria-label="Footer">
>>>>>>> 374e5cf (feat: premium motion system for landing page)
            <Link className="cc-footer-link transition-colors hover:text-on-surface" to="/roadmap">
              Curriculum
            </Link>
            <Link className="cc-footer-link transition-colors hover:text-on-surface" to="/pricing">
              Plans
            </Link>
            <Link className="cc-footer-link transition-colors hover:text-on-surface" to="/dashboard">
              Dashboard
            </Link>
            <Link className="cc-footer-link transition-colors hover:text-on-surface" to="/auth">
              Account
            </Link>
          </nav>
        </Reveal>
      </RevealGroup>
    </footer>
  );
}

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}