import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CURRICULUM } from "../content";
import { isModuleUnlocked } from "../lib/stats";
import { useStore } from "../lib/store";
import { ParallaxLayer, Reveal } from "../components/Reveal";
import { Icon, SectionLabel } from "../components/ui";

const STATS = [
  { icon: "group", value: "12,500+", label: "Developers & Engineers" },
  { icon: "verified", value: "98%", label: "Team completion rate" },
  { icon: "star", value: "4.9/5", label: "Engineer rating" },
];

const FEATURES = [
  {
    icon: "menu_book",
    title: "Read & Understand",
    copy: "Concise, bite-sized lessons focused on practical modern web fundamentals without endless walls of theoretical text.",
    footer: "Learn in 5-minute sprints",
    icon2: "bolt",
    tint: "bg-secondary-fixed text-primary",
  },
  {
    icon: "code",
    title: "Live In-Browser IDE",
    copy: "Write real HTML and CSS with instant hot-reloading preview right in your browser. No terminal commands or complex config.",
    footer: "Real-time live DOM reload",
    icon2: "sync",
    tint: "bg-primary-fixed text-primary",
  },
  {
    icon: "fact_check",
    title: "Instant Automated Testing",
    copy: "Get immediate validation and helpful diagnostic hints as you type every line of code. Never get stuck without a path forward.",
    footer: "Automated assertion checks",
    icon2: "check_circle",
    tint: "bg-tertiary-fixed text-tertiary",
  },
];

const TESTIMONIALS = [
  {
    quote:
      "I spent weeks on passive video courses without true layout independence. On CodeCraft, the immediate visual assertion tests explained margin behavior and flexbox instantly. Pure velocity.",
    name: "Elena Rostova",
    role: "Frontend Engineer at Veloce",
    initials: "ER",
  },
  {
    quote:
      "The split-screen IDE feels as slick as VS Code, but with zero installation pain. The keyboard hotkey support (⌘ + Enter to test) makes the interactive flow super addictive.",
    name: "Marcus Chen",
    role: "Product Designer & Builder",
    initials: "MC",
  },
  {
    quote:
      "Our engineering cohort onboarded with CodeCraft during sprint prep. It eliminated syntax friction before our first sprint demo. Incredible interactive developer experience!",
    name: "Tariq Al-Mansoor",
    role: "Associate Software Engineer",
    initials: "TA",
  },
];

export function Landing() {
  const navigate = useNavigate();
  const { user } = useStore();
  const [email, setEmail] = useState("");
  const [teaserTab, setTeaserTab] = useState<"html" | "css">("html");
  const [teaserTesting, setTeaserTesting] = useState(false);
  const [teaserRunCount, setTeaserRunCount] = useState(0);
  const teaserTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (teaserTimerRef.current !== null) window.clearTimeout(teaserTimerRef.current);
    };
  }, []);

  const runTeaserTests = () => {
    if (teaserTesting) return;
    setTeaserTesting(true);
    if (teaserTimerRef.current !== null) window.clearTimeout(teaserTimerRef.current);
    teaserTimerRef.current = window.setTimeout(() => {
      setTeaserTesting(false);
      setTeaserRunCount((count) => count + 1);
    }, 350);
  };

  const startPath = user ? "/workspace" : "/auth?mode=signup";
  const onCapture = (event: FormEvent) => {
    event.preventDefault();
    navigate(`/auth?mode=signup&email=${encodeURIComponent(email)}`);
  };

  return (
    <div className="w-full bg-surface">
      {/* HERO */}
      <section className="relative w-full overflow-hidden bg-gradient-to-b from-surface via-surface-container-low to-surface pb-24 pt-12 md:pb-32 md:pt-16">
        <ParallaxLayer speed={0.14} className="pointer-events-none absolute left-1/2 top-1/4">
          <div className="h-[480px] w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-secondary-fixed/40 blur-[120px]" />
        </ParallaxLayer>
        <ParallaxLayer speed={-0.1} className="pointer-events-none absolute -right-24 top-1/3">
          <div className="h-[340px] w-[420px] rounded-full bg-primary-fixed/50 blur-[100px]" />
        </ParallaxLayer>

        <div className="relative mx-auto w-full max-w-7xl px-margin md:px-margin-desktop">
          <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
            <Reveal variant="pop" delay={0}>
              <div className="mb-space-lg inline-flex items-center gap-space-xs rounded-full bg-surface-container-high px-space-md py-1.5 shadow-sm transition-transform duration-200 hover:scale-105">
                <span className="text-body-sm">⚡</span>
                <span className="font-jakarta text-label-pill font-bold uppercase tracking-wider text-primary">
                  CodeCraft Frontend Engineering Track
                </span>
              </div>
            </Reveal>

            <Reveal variant="up" delay={60}>
              <h1 className="text-balance font-jakarta text-[36px] font-extrabold leading-[44px] tracking-[-0.02em] text-on-surface md:text-display-lg">
                Learn HTML, CSS &amp; JavaScript by{" "}
                <span className="bg-gradient-to-r from-primary via-secondary to-primary-container bg-clip-text text-transparent">
                  Actually Writing Code.
                </span>
              </h1>
            </Reveal>

            <Reveal variant="up" delay={120}>
              <p className="mt-space-lg max-w-2xl text-balance text-body-lg leading-relaxed text-on-surface-variant">
                Interactive web engineering curriculum, instant in-browser test feedback, and real-time execution.
                Build production-grade layout instincts without local config overhead.
              </p>
            </Reveal>

            <Reveal variant="up" delay={180} className="w-full">
              <div className="mt-space-xl flex w-full flex-col items-center justify-center gap-space-md sm:flex-row">
                <Link
                  to={startPath}
                  className="primary-cta group flex w-full items-center justify-center gap-2 rounded-xl px-space-xl py-3.5 font-jakarta text-body-md font-semibold text-on-primary transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98] sm:w-auto"
                >
                  <span>{user ? "Continue Learning" : "Start Learning for Free"}</span>
                  {!user && <span className="text-body-sm opacity-80">(No Credit Card)</span>}
                  <Icon name="arrow_forward" className="text-[18px] transition-transform group-hover:translate-x-1" />
                </Link>
                <a
                  href="#curriculum"
                  className="flex w-full items-center justify-center gap-space-sm rounded-xl bg-surface-container-high px-space-lg py-3.5 font-jakarta text-title-md text-on-secondary-container shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:bg-surface-variant active:scale-[0.98] sm:w-auto"
                >
                  <Icon name="play_circle" filled className="text-[22px] text-secondary" />
                  <span>Explore {CURRICULUM.length} Core Lessons</span>
                </a>
              </div>
            </Reveal>

            <Reveal variant="up" delay={230}>
              <div className="mt-space-xl flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-body-md text-on-surface-variant">
                {STATS.map((stat, index) => (
                  <div key={stat.label} className="flex items-center gap-2">
                    {index > 0 && <span className="mr-6 hidden h-1.5 w-1.5 rounded-full bg-outline-variant sm:inline-block" />}
                    <Icon name={stat.icon} filled className="text-[20px] text-secondary" />
                    <span className="ml-1 font-jakarta text-headline-sm font-bold text-on-surface">{stat.value}</span>
                    <span className="text-body-sm text-outline">{stat.label}</span>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>

          {/* IDE TEASER */}
          <Reveal variant="scale" delay={200}>
            <div className="relative mt-space-xl w-full overflow-hidden rounded-2xl shadow-editor transition-shadow duration-300 hover:shadow-[0_28px_72px_-12px_rgba(19,23,34,0.42)]">
            <div className="flex w-full items-center justify-between bg-editor-base px-space-md py-3 shadow-sm">
              <div className="flex items-center gap-space-sm">
                <div className="flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-full bg-[#ff5f56]" />
                  <span className="h-3 w-3 rounded-full bg-[#ffbd2e]" />
                  <span className="h-3 w-3 rounded-full bg-[#27c93f]" />
                </div>
                <div className="ml-space-md hidden items-center gap-space-xs rounded-md bg-editor-elevated px-2 py-1 text-[#ADBBDA] sm:flex">
                  <Icon name="terminal" className="text-[15px]" />
                  <span className="font-label-code-sm text-label-code-sm">workspace-sandbox.html</span>
                </div>
              </div>
              <div className="flex items-center gap-space-sm">
                <span className="hidden rounded-full bg-editor-elevated px-2.5 py-1 font-label-code-sm text-label-code-sm text-[#ADBBDA] sm:inline">
                  Lesson 01: HTML Structure
                </span>
                <div className="flex items-center gap-1 rounded bg-emerald-500/20 px-2.5 py-1 font-label-code-sm text-label-code-sm font-semibold text-emerald-400">
                  <Icon name="check_circle" className="text-[15px]" />
                  <span>All Tests Passed! 🎉</span>
                </div>
              </div>
            </div>

            <div className="grid min-h-[460px] grid-cols-1 bg-[#1a1f30] lg:grid-cols-12">
              <div className="flex flex-col justify-between bg-editor-base p-space-lg lg:col-span-3">
                <div className="flex flex-col gap-space-sm">
                  <div className="flex items-center gap-space-xs">
                    <span className="rounded bg-secondary/30 px-2 py-0.5 font-jakarta text-label-pill uppercase text-secondary-fixed">
                      Task 1 of 3
                    </span>
                    <span className="text-body-sm text-[#8697C4]">4 mins left</span>
                  </div>
                  <h2 className="font-jakarta text-headline-sm font-semibold text-white">Build a Semantic Card</h2>
                  <p className="mt-1 text-body-md text-[#ADBBDA]">
                    Add an{" "}
                    <code className="rounded bg-editor-elevated px-1.5 py-0.5 font-label-code-sm text-secondary-fixed">
                      &lt;article&gt;
                    </code>{" "}
                    element wrapping a heading and an action button styled with CSS flexbox.
                  </p>
                  <div className="mt-space-md flex flex-col gap-2">
                    {[
                      "Root element contains <article>",
                      'Heading is h2 with class "title"',
                      "Primary CTA has rounded corners",
                    ].map((item) => (
                      <div
                        key={item}
                        className="flex items-center gap-2 rounded bg-emerald-500/10 p-2 text-body-sm text-white"
                      >
                        <Icon name="check_circle" className="text-[18px] text-emerald-400" />
                        <span className="font-mono text-[11px]">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between pt-space-md text-body-sm text-[#8697C4]">
                  <span>Automated grading</span>
                  <span className="font-semibold text-emerald-400">3 / 3 Complete</span>
                </div>
              </div>

              <div className="flex flex-col bg-[#171c2c] p-space-md font-label-code-sm text-label-code-sm shadow-inner lg:col-span-5">
                <div className="flex items-center justify-between pb-3 text-[#ADBBDA]">
                  <div className="flex items-center gap-space-md">
                    <button
                      type="button"
                      onClick={() => setTeaserTab("html")}
                      aria-pressed={teaserTab === "html"}
                      className={`flex items-center gap-1 transition-colors ${
                        teaserTab === "html" ? "font-semibold text-white" : "text-[#8697C4] hover:text-white"
                      }`}
                    >
                      {teaserTab === "html" && <span className="h-2 w-2 rounded-full bg-secondary" />}
                      index.html
                    </button>
                    <button
                      type="button"
                      onClick={() => setTeaserTab("css")}
                      aria-pressed={teaserTab === "css"}
                      className={`flex items-center gap-1 transition-colors ${
                        teaserTab === "css" ? "font-semibold text-white" : "text-[#8697C4] hover:text-white"
                      }`}
                    >
                      {teaserTab === "css" && <span className="h-2 w-2 rounded-full bg-secondary" />}
                      style.css
                    </button>
                  </div>
                  <span className="text-[#8697C4]">UTF-8</span>
                </div>
                <div className="flex flex-1 flex-col gap-1 overflow-x-auto py-2 text-[#c5c5d3]">
                  {(teaserTab === "html"
                    ? [
                        { n: 1, content: <><span className="text-[#f97583]">&lt;article</span> <span className="text-[#b392f0]">class</span>=<span className="text-[#9ecbff]">"promo-card"</span><span className="text-[#f97583]">&gt;</span></> },
                        { n: 2, content: <span className="pl-4"><span className="text-[#f97583]">&lt;div</span> <span className="text-[#b392f0]">class</span>=<span className="text-[#9ecbff]">"badge"</span><span className="text-[#f97583]">&gt;</span>Interactive Lab<span className="text-[#f97583]">&lt;/div&gt;</span></span> },
                        { n: 3, content: <span className="pl-4"><span className="text-[#f97583]">&lt;h2</span> <span className="text-[#b392f0]">class</span>=<span className="text-[#9ecbff]">"title"</span><span className="text-[#f97583]">&gt;</span>Modern Front-End<span className="text-[#f97583]">&lt;/h2&gt;</span></span> },
                        { n: 4, content: <span className="pl-4"><span className="text-[#f97583]">&lt;p</span> <span className="text-[#b392f0]">class</span>=<span className="text-[#9ecbff]">"description"</span><span className="text-[#f97583]">&gt;</span></span> },
                        { n: 5, content: <span className="pl-8 text-[#79b8ff]">Learn directly in your browser with zero latency.</span> },
                        { n: 6, content: <span className="pl-4"><span className="text-[#f97583]">&lt;/p&gt;</span></span> },
                        { n: 7, content: <span className="pl-4"><span className="text-[#f97583]">&lt;button</span> <span className="text-[#b392f0]">class</span>=<span className="text-[#9ecbff]">"cta-btn"</span><span className="text-[#f97583]">&gt;</span>Continue<span className="text-[#f97583]">&lt;/button&gt;</span></span> },
                        { n: 8, content: <span className="text-[#f97583]">&lt;/article&gt;</span> },
                      ]
                    : [
                        { n: 1, content: <><span className="text-[#b392f0]">.promo-card</span> {"{"}</> },
                        { n: 2, content: <span className="pl-4"><span className="text-[#79b8ff]">display</span>: <span className="text-[#9ecbff]">flex</span>;</span> },
                        { n: 3, content: <span className="pl-4"><span className="text-[#79b8ff]">flex-direction</span>: <span className="text-[#9ecbff]">column</span>;</span> },
                        { n: 4, content: <span className="pl-4"><span className="text-[#79b8ff]">gap</span>: <span className="text-[#9ecbff]">12px</span>;</span> },
                        { n: 5, content: <span className="pl-4"><span className="text-[#79b8ff]">border-radius</span>: <span className="text-[#9ecbff]">16px</span>;</span> },
                        { n: 6, content: <>{"}"}</> },
                        { n: 7, content: <><span className="text-[#b392f0]">.cta-btn</span> {"{"}</> },
                        { n: 8, content: <span className="pl-4"><span className="text-[#79b8ff]">border-radius</span>: <span className="text-[#9ecbff]">8px</span>; {"}"}</span> },
                      ]
                  ).map((line) => (
                    <div key={line.n} className="flex font-mono text-[12px] leading-7">
                      <span className="w-7 select-none text-[#505a7a]">{line.n}</span>
                      <span>{line.content}</span>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between pt-3">
                  <span className="text-body-sm text-[#8697C4]">Auto-saves instantly</span>
                  <button
                    type="button"
                    onClick={runTeaserTests}
                    disabled={teaserTesting}
                    className="run-cta flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-label-code-sm font-semibold text-white shadow-sm transition-transform active:scale-[0.98] disabled:opacity-80"
                  >
                    <Icon name={teaserTesting ? "hourglass_top" : "play_arrow"} className="text-[16px]" />
                    {teaserTesting ? "Running…" : "Run Tests"}
                    <span className="ml-1 rounded bg-emerald-700/60 px-1 py-0.5 text-[10px] text-emerald-100">⌘↵</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col justify-between bg-surface p-space-md lg:col-span-4">
                <div>
                  <div className="flex items-center justify-between pb-3 text-outline">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                      <span className="text-body-sm font-medium text-on-surface">Live Preview</span>
                    </div>
                    <Link
                      to={startPath}
                      aria-label="Open interactive workspace"
                      title="Open interactive workspace"
                      className="rounded p-0.5 text-outline transition-colors hover:bg-surface-container hover:text-primary"
                    >
                      <Icon name="open_in_new" className="text-[18px]" />
                    </Link>
                  </div>
                  <div className="mt-space-md flex flex-col gap-space-sm rounded-xl bg-surface-container-lowest p-space-lg shadow-md transition-all hover:shadow-lg">
                    <span className="self-start rounded-full bg-secondary-container px-2 py-0.5 font-jakarta text-label-pill uppercase text-on-secondary-container">
                      Interactive Lab
                    </span>
                    <h3 className="font-jakarta text-headline-sm font-bold text-on-surface">Modern Front-End</h3>
                    <p className="text-body-sm leading-relaxed text-on-surface-variant">
                      Learn directly in your browser with zero latency. Instant visual validation helps concepts stick
                      faster.
                    </p>
                    <Link
                      to={startPath}
                      className="mt-2 block w-full rounded-lg bg-primary py-2 text-center font-jakarta text-title-md text-on-primary transition-all duration-150 hover:bg-primary-container active:scale-[0.98]"
                    >
                      Continue
                    </Link>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between rounded-lg bg-emerald-50 p-space-sm text-emerald-900 shadow-sm">
                  <div className="flex items-center gap-2">
                    <Icon
                      name={teaserTesting ? "hourglass_top" : "check_circle"}
                      filled={!teaserTesting}
                      className="text-[20px] text-emerald-600"
                    />
                    <span className="text-body-sm font-semibold">
                      {teaserTesting
                        ? "Running 3 Assertions…"
                        : teaserRunCount > 0
                          ? `Test Suite: 100% Passed (Run #${teaserRunCount})`
                          : "Test Suite: 100% Passed"}
                    </span>
                  </div>
                  <span className="font-label-code-sm text-label-code-sm text-emerald-700">
                    {teaserTesting ? "…" : "12ms"}
                  </span>
                </div>
              </div>
            </div>
          </div>
          </Reveal>
        </div>
      </section>

      {/* FEATURES */}
      <section className="w-full bg-surface-container-low py-20">
        <div className="mx-auto w-full max-w-7xl px-margin md:px-margin-desktop">
          <Reveal variant="up">
            <div className="mx-auto max-w-3xl text-center">
              <SectionLabel>Engineered for Accelerated Mastery</SectionLabel>
              <h2 className="mt-2 font-jakarta text-headline-xl font-bold tracking-tight text-on-surface">
                Why Engineers Choose CodeCraft
              </h2>
              <p className="mt-space-sm text-body-lg text-on-surface-variant">
                Passive video lectures create tutorial friction. CodeCraft replaces passive consumption with active,
                test-driven browser execution designed for modern software teams.
              </p>
            </div>
          </Reveal>

          <div className="mt-space-xl grid grid-cols-1 gap-space-lg md:grid-cols-3">
            {FEATURES.map((feature, index) => {
              const featureVariant = index === 0 ? "left" : index === 1 ? "pop" : "right";
              return (
                <Reveal key={feature.title} variant={featureVariant} delay={index * 80} className="h-full">
                  <div className="group relative flex h-full flex-col justify-between rounded-2xl bg-surface-container-lowest p-space-xl shadow-md transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl">
                    <div className="flex flex-col">
                      <div
                        className={`mb-space-lg flex h-14 w-14 items-center justify-center rounded-xl shadow-sm transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3 ${feature.tint}`}
                      >
                        <Icon name={feature.icon} filled className="text-[28px]" />
                      </div>
                      <h3 className="font-jakarta text-headline-md font-semibold text-on-surface">{feature.title}</h3>
                      <p className="mt-space-sm text-body-md leading-relaxed text-on-surface-variant">{feature.copy}</p>
                    </div>
                    <div className="mt-space-lg flex items-center gap-space-xs pt-space-md font-jakarta text-title-md text-primary">
                      <span>{feature.footer}</span>
                      <Icon name={feature.icon2} className="text-[18px] transition-transform duration-200 group-hover:translate-x-0.5" />
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* CURRICULUM */}
      <section id="curriculum" className="w-full bg-surface py-20">
        <div className="mx-auto w-full max-w-7xl px-margin md:px-margin-desktop">
          <Reveal variant="up">
            <div className="mb-space-xl flex flex-col justify-between gap-space-md md:flex-row md:items-end">
              <div>
                <SectionLabel className="text-primary">Frontend Engineering Track</SectionLabel>
                <h2 className="mt-2 max-w-2xl font-jakarta text-headline-xl font-bold tracking-tight text-on-surface">
                  From Markup to Modern JavaScript in {CURRICULUM.length} Modules
                </h2>
              </div>
              <p className="max-w-md text-body-md text-on-surface-variant">
                Each module pairs focused architecture principles with automated test suites matching production frontend
                standards.
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 gap-space-lg md:grid-cols-2 lg:grid-cols-3">
            {CURRICULUM.map((module, index) => {
              const cardTarget =
                user && isModuleUnlocked(user.progress, module)
                  ? `/workspace/${module.challenges[0].id}`
                  : "/roadmap";
              return (
              <Reveal key={module.id} variant="pop" delay={(index % 3) * 70} className="h-full">
                <Link
                  to={cardTarget}
                  className="group flex h-full flex-col justify-between rounded-2xl bg-surface-container-lowest p-space-lg shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-metallic-hover"
                >
                  <div>
                    <div className="mb-space-md flex items-center justify-between">
                      <span
                        className={`rounded-md px-2.5 py-1 font-label-code-sm text-label-code-sm font-semibold ${
                          index % 3 === 0
                            ? "bg-primary-fixed text-primary"
                            : index % 3 === 1
                              ? "bg-secondary-fixed text-secondary"
                              : "bg-tertiary-fixed text-tertiary"
                        }`}
                      >
                        Lesson {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="font-label-pill text-label-pill uppercase text-outline">{module.level}</span>
                    </div>
                    <h3 className="font-jakarta text-headline-sm font-semibold text-on-surface transition-colors group-hover:text-primary">
                      {module.title}
                    </h3>
                    <p className="mt-space-xs text-body-sm leading-relaxed text-on-surface-variant">{module.summary}</p>
                    <div className="mt-space-md flex flex-wrap gap-1.5">
                      {module.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-surface-container px-2 py-0.5 font-label-code-sm text-[11px] text-on-surface-variant"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="mt-space-lg flex items-center justify-between pt-space-sm text-body-sm">
                    <span className="text-outline">
                      {module.minutes} mins · {module.challenges.length} Challenges
                    </span>
                    <span className="flex items-center gap-1 font-jakarta text-title-md text-primary transition-transform group-hover:translate-x-1">
                      Launch Lab <Icon name="chevron_right" className="text-[16px]" />
                    </span>
                  </div>
                </Link>
              </Reveal>
              );
            })}

            <Reveal variant="scale" delay={140} className="h-full">
              <div className="flex h-full flex-col justify-between rounded-2xl bg-gradient-to-br from-primary via-primary-container to-secondary p-space-xl text-on-primary shadow-lg transition-transform duration-200 hover:-translate-y-1">
                <div>
                  <span className="rounded-full bg-white/20 px-2.5 py-1 font-jakarta text-label-pill uppercase tracking-wider text-white">
                    Fast Start
                  </span>
                  <h3 className="mt-space-md font-jakarta text-headline-md font-bold text-white">
                    Try Lesson 1 Right Now
                  </h3>
                  <p className="mt-space-xs text-body-md leading-relaxed text-white/80">
                    No account creation needed to explore the lab. Open the live sandbox and write your very first HTML
                    doctype within 30 seconds.
                  </p>
                </div>
                <Link
                  to={startPath}
                  className="mt-space-xl flex w-full items-center justify-center gap-space-xs rounded-xl bg-white px-space-md py-3.5 font-jakarta text-title-md font-semibold text-primary shadow-md transition-all duration-150 hover:-translate-y-0.5 hover:bg-surface-bright active:scale-[0.98]"
                >
                  <span>Launch Interactive Sandbox</span>
                  <Icon name="terminal" className="text-[18px]" />
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="w-full bg-surface-container-low py-20">
        <div className="mx-auto w-full max-w-7xl px-margin md:px-margin-desktop">
          <Reveal variant="up">
            <div className="mx-auto mb-space-xl max-w-2xl text-center">
              <SectionLabel>Engineering Velocity</SectionLabel>
              <h2 className="mt-2 font-jakarta text-headline-xl font-bold tracking-tight text-on-surface">
                Trusted by 12,000+ Developers &amp; Modern Teams
              </h2>
              <p className="mt-space-sm text-body-lg text-on-surface-variant">
                See how immediate feedback accelerates skill velocity from day one.
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 gap-space-lg md:grid-cols-3">
            {TESTIMONIALS.map((testimonial, index) => {
              const variant = index === 0 ? "left" : index === 1 ? "pop" : "right";
              return (
                <Reveal key={testimonial.name} variant={variant} delay={index * 80} className="h-full">
                  <div className="flex h-full flex-col justify-between rounded-2xl bg-surface-container-lowest p-space-xl shadow-md transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
                    <div>
                      <div className="mb-space-md flex text-amber-500">
                        {Array.from({ length: 5 }).map((_, starIndex) => (
                          <Icon key={starIndex} name="star" filled className="text-[20px]" />
                        ))}
                      </div>
                      <p className="text-body-md italic leading-relaxed text-on-surface">“{testimonial.quote}”</p>
                    </div>
                    <div className="mt-space-lg flex items-center gap-space-md pt-space-md">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-secondary-fixed to-primary-fixed font-jakarta text-body-md font-bold text-on-secondary-fixed shadow-sm">
                        {testimonial.initials}
                      </span>
                      <div>
                        <h4 className="font-jakarta text-title-md font-bold text-on-surface">{testimonial.name}</h4>
                        <p className="text-body-sm text-on-surface-variant">{testimonial.role}</p>
                      </div>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="w-full bg-surface py-20">
        <div className="mx-auto w-full max-w-7xl px-margin md:px-margin-desktop">
          <Reveal variant="scale">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-primary via-primary-container to-secondary p-space-xl text-on-primary shadow-2xl md:p-16">
              <ParallaxLayer speed={0.1} className="pointer-events-none absolute -bottom-20 -right-20">
                <div className="h-96 w-96 rounded-full bg-white/10 blur-3xl" />
              </ParallaxLayer>
              <ParallaxLayer speed={-0.08} className="pointer-events-none absolute -left-12 -top-12">
                <div className="h-64 w-64 rounded-full bg-secondary-fixed/20 blur-2xl" />
              </ParallaxLayer>
              <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center text-center">
                <div className="mb-space-md flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-white backdrop-blur-md">
                  <Icon name="terminal" className="text-[26px]" />
                </div>
                <h2 className="font-jakarta text-headline-xl font-extrabold tracking-tight text-white">
                  Ready to build your first website today?
                </h2>
                <p className="mt-space-sm max-w-lg text-body-lg text-white/90">
                  Join 12,500+ engineers writing clean, modern HTML and CSS with instant automated verification.
                </p>
                <form onSubmit={onCapture} className="mt-space-xl flex w-full max-w-md flex-col gap-space-xs sm:flex-row">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="Enter your email address"
                    className="flex-1 rounded-xl bg-white px-space-md py-3.5 text-body-md text-on-surface shadow-sm placeholder:text-outline focus:outline-none focus:ring-4 focus:ring-white/30"
                  />
                  <button
                    type="submit"
                    className="flex items-center justify-center gap-space-xs whitespace-nowrap rounded-xl bg-inverse-surface px-space-lg py-3.5 font-jakarta text-title-md font-semibold text-inverse-on-surface shadow-md transition-all duration-150 hover:bg-black active:scale-[0.98]"
                  >
                    <span>Get Started</span>
                    <Icon name="chevron_right" className="text-[18px]" />
                  </button>
                </form>
                <p className="mt-space-md flex items-center gap-1.5 text-body-sm text-white/70">
                  <Icon name="lock" className="text-[16px]" />
                  <span>Zero spam. No credit card required. Free instant access.</span>
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
