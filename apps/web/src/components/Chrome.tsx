import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useStore } from "../lib/store";
import { useSoundPreference } from "../lib/sound";
import { ScrollProgressBar, Reveal } from "./Reveal";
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
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-50 bg-surface/85 shadow-[0_4px_20px_-2px_rgba(61,82,160,0.08)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-space-md px-margin md:px-margin-desktop">
        <div className="flex items-center gap-space-sm">
          <Logo />
          {variant === "compact" && (
            <span className="hidden rounded-full bg-surface-container px-2.5 py-1 font-label-code-sm text-body-sm text-on-surface-variant sm:inline-flex">
              Workspace
            </span>
          )}
        </div>

        <nav className="hidden items-center gap-space-lg md:flex">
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

        {user ? (
          <div className="relative flex items-center gap-space-sm" ref={menuRef}>
            <span className="hidden items-center gap-1.5 rounded-md bg-surface-container px-2 py-1 font-label-code-sm text-body-sm text-on-surface-variant sm:flex">
              <Icon name="local_fire_department" className="text-[16px] text-secondary" />
              <span className="font-semibold text-primary">{user.plan === "pro" ? "Pro" : "Free"}</span>
            </span>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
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
      </div>
      {variant === "default" && <ScrollProgressBar />}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="w-full bg-surface-container-lowest shadow-[0_-2px_16px_rgba(61,82,160,0.04)]">
      <Reveal variant="up">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-space-lg px-margin py-space-xl md:flex-row md:px-margin-desktop">
          <div className="flex flex-wrap items-center justify-center gap-space-sm">
            <Logo size="sm" />
            <span className="text-body-sm text-outline">© 2025 CodeCraft. Professional Interactive Learning.</span>
          </div>
          <div className="flex items-center gap-space-lg text-body-sm text-on-surface-variant">
            <Link className="transition-colors hover:text-on-surface" to="/roadmap">
              Curriculum
            </Link>
            <Link className="transition-colors hover:text-on-surface" to="/pricing">
              Plans
            </Link>
            <a className="transition-colors hover:text-on-surface" href="#docs">
              Documentation
            </a>
            <a className="transition-colors hover:text-on-surface" href="#status">
              System Status
            </a>
          </div>
        </div>
      </Reveal>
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
