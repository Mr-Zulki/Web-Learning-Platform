import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { CURRICULUM } from "../content";
import { isModuleUnlocked } from "../lib/stats";
import { useStore } from "../lib/store";
import {
  AmbientBackground,
  CountUp,
  Magnetic,
  Reveal,
<<<<<<< HEAD
  RevealGroup,
=======
>>>>>>> 374e5cf (feat: premium motion system for landing page)
  SplitText,
  Spotlight,
  TiltCard,
} from "../components/motion";
import { Icon, SectionLabel } from "../components/ui";

const LazyConfetti = lazy(() => import("../components/motion/Confetti"));

const STATS = [
  { icon: "group", value: 12500, suffix: "+", decimals: 0, formatCommas: true, label: "Developers & Engineers" },
  { icon: "verified", value: 98, suffix: "%", decimals: 0, formatCommas: false, label: "Team completion rate" },
  { icon: "star", value: 4.9, suffix: "/5", decimals: 1, formatCommas: false, label: "Engineer rating" },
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

const CHECKLIST_ITEMS = [
  "Root element contains <article>",
  'Heading is h2 with class "title"',
  "Primary CTA has rounded corners",
];

const HTML_LINES: Array<{ n: number; content: ReactNode }> = [
  {
    n: 1,
    content: (
      <>
        <span className="text-[#f97583]">&lt;article</span> <span className="text-[#b392f0]">class</span>=
        <span className="text-[#9ecbff]">"promo-card"</span>
        <span className="text-[#f97583]">&gt;</span>
      </>
    ),
  },
  {
    n: 2,
    content: (
      <span className="pl-4">
        <span className="text-[#f97583]">&lt;div</span> <span className="text-[#b392f0]">class</span>=
        <span className="text-[#9ecbff]">"badge"</span>
        <span className="text-[#f97583]">&gt;</span>Interactive Lab<span className="text-[#f97583]">&lt;/div&gt;</span>
      </span>
    ),
  },
  {
    n: 3,
    content: (
      <span className="pl-4">
        <span className="text-[#f97583]">&lt;h2</span> <span className="text-[#b392f0]">class</span>=
        <span className="text-[#9ecbff]">"title"</span>
        <span className="text-[#f97583]">&gt;</span>Modern Front-End<span className="text-[#f97583]">&lt;/h2&gt;</span>
      </span>
    ),
  },
  {
    n: 4,
    content: (
      <span className="pl-4">
        <span className="text-[#f97583]">&lt;p</span> <span className="text-[#b392f0]">class</span>=
        <span className="text-[#9ecbff]">"description"</span>
        <span className="text-[#f97583]">&gt;</span>
      </span>
    ),
  },
  {
    n: 5,
    content: <span className="pl-8 text-[#79b8ff]">Learn directly in your browser with zero latency.</span>,
  },
  {
    n: 6,
    content: (
      <span className="pl-4">
        <span className="text-[#f97583]">&lt;/p&gt;</span>
      </span>
    ),
  },
  {
    n: 7,
    content: (
      <span className="pl-4">
        <span className="text-[#f97583]">&lt;button</span> <span className="text-[#b392f0]">class</span>=
        <span className="text-[#9ecbff]">"cta-btn"</span>
        <span className="text-[#f97583]">&gt;</span>Continue<span className="text-[#f97583]">&lt;/button&gt;</span>
      </span>
    ),
  },
  {
    n: 8,
    content: <span className="text-[#f97583]">&lt;/article&gt;</span>,
  },
];

const CSS_LINES: Array<{ n: number; content: ReactNode }> = [
  {
    n: 1,
    content: (
      <>
        <span className="text-[#b392f0]">.promo-card</span> {"{"}
      </>
    ),
  },
  {
    n: 2,
    content: (
      <span className="pl-4">
        <span className="text-[#79b8ff]">display</span>: <span className="text-[#9ecbff]">flex</span>;
      </span>
    ),
  },
  {
    n: 3,
    content: (
      <span className="pl-4">
        <span className="text-[#79b8ff]">flex-direction</span>: <span className="text-[#9ecbff]">column</span>;
      </span>
    ),
  },
  {
    n: 4,
    content: (
      <span className="pl-4">
        <span className="text-[#79b8ff]">gap</span>: <span className="text-[#9ecbff]">12px</span>;
      </span>
    ),
  },
  {
    n: 5,
    content: (
      <span className="pl-4">
        <span className="text-[#79b8ff]">border-radius</span>: <span className="text-[#9ecbff]">16px</span>;
      </span>
    ),
  },
  { n: 6, content: <>{"}"}</> },
  {
    n: 7,
    content: (
      <>
        <span className="text-[#b392f0]">.cta-btn</span> {"{"}
      </>
    ),
  },
  {
    n: 8,
    content: (
      <span className="pl-4">
        <span className="text-[#79b8ff]">border-radius</span>: <span className="text-[#9ecbff]">8px</span>; {"}"}
      </span>
    ),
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

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function AnimatedCheck({ checked }: { checked: boolean }) {
  const prefersReduced = useReducedMotion();
  return (
    <span
      aria-hidden="true"
      className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition-colors duration-300 ${
        checked ? "border-emerald-400 bg-emerald-500/20 text-emerald-400" : "border-[#505a7a] bg-transparent"
      }`}
    >
      <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none">
        <motion.path
          d="M3.2 8.4L6.4 11.6L12.8 4.8"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
          transition={prefersReduced ? { duration: 0 } : { duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
    </span>
  );
}

function TestimonialCard({
  testimonial,
  index,
}: {
  testimonial: (typeof TESTIMONIALS)[number];
  index: number;
}) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, amount: "some" });
<<<<<<< HEAD
  const direction = index % 2 === 0 ? "left" : "right";
  const words = testimonial.quote.split(" ");

  return (
    <Reveal direction={direction} className="h-full">
=======
  const variant = index === 0 ? "left" : index === 1 ? "up" : "right";
  const words = testimonial.quote.split(" ");

  return (
    <Reveal variant={variant} delay={index * 0.08} className="h-full">
>>>>>>> 374e5cf (feat: premium motion system for landing page)
      <div
        ref={ref}
        className="flex h-full flex-col justify-between rounded-2xl bg-surface-container-lowest p-space-xl shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
      >
        <div>
          <div className="mb-space-md flex text-amber-500">
            {Array.from({ length: 5 }).map((_, starIndex) => (
              <motion.span
                key={starIndex}
                className="inline-flex"
                initial={prefersReduced ? false : { opacity: 0, scale: 0.35, rotate: -25 }}
                animate={
                  prefersReduced || inView
                    ? { opacity: 1, scale: 1, rotate: 0 }
                    : { opacity: 0, scale: 0.35, rotate: -25 }
                }
                transition={
                  prefersReduced
                    ? { duration: 0 }
                    : {
                        type: "spring",
                        stiffness: 380,
                        damping: 18,
                        delay: 0.1 + starIndex * 0.075,
                      }
                }
              >
                <Icon name="star" filled className="text-[20px]" />
              </motion.span>
            ))}
          </div>
          <p className="text-body-md italic leading-relaxed text-on-surface">
            “
            {prefersReduced
              ? testimonial.quote
              : words.map((word, wIdx) => (
                  <motion.span
                    key={`${word}-${wIdx}`}
                    className="inline"
                    initial={{ opacity: 0 }}
                    animate={inView ? { opacity: 1 } : { opacity: 0 }}
                    transition={{
                      duration: 0.24,
                      delay: 0.18 + Math.min(wIdx, 30) * 0.022,
                    }}
                  >
                    {word}
                    {wIdx < words.length - 1 ? " " : ""}
                  </motion.span>
                ))}
            ”
          </p>
        </div>
        <div className="mt-space-lg flex items-center gap-space-md pt-space-md">
          <motion.span
            className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-secondary-fixed to-primary-fixed font-jakarta text-body-md font-bold text-on-secondary-fixed shadow-sm"
            initial={prefersReduced ? false : { scale: 0.3, opacity: 0 }}
            animate={prefersReduced || inView ? { scale: 1, opacity: 1 } : { scale: 0.3, opacity: 0 }}
            transition={
              prefersReduced
                ? { duration: 0 }
                : { type: "spring", stiffness: 320, damping: 18, delay: 0.24 }
            }
          >
            {testimonial.initials}
          </motion.span>
          <div>
            <h4 className="font-jakarta text-title-md font-bold text-on-surface">{testimonial.name}</h4>
            <p className="text-body-sm text-on-surface-variant">{testimonial.role}</p>
          </div>
        </div>
      </div>
    </Reveal>
  );
}

export function Landing() {
  const navigate = useNavigate();
  const { user } = useStore();
  const prefersReduced = useReducedMotion();

  const [headlineDone, setHeadlineDone] = useState(() => Boolean(prefersReduced));
  const [statsCompleteCount, setStatsCompleteCount] = useState(() => (prefersReduced ? STATS.length : 0));
  const allStatsDone = statsCompleteCount >= STATS.length;

  const [email, setEmail] = useState("");
  const [ctaState, setCtaState] = useState<"idle" | "submitting" | "success">("idle");
  const [emailError, setEmailError] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const submitTimersRef = useRef<number[]>([]);

  const [teaserTab, setTeaserTab] = useState<"html" | "css">("html");
  const [teaserTesting, setTeaserTesting] = useState(false);
  const [teaserRunCount, setTeaserRunCount] = useState(0);
  const [visibleLineCount, setVisibleLineCount] = useState<number>(() => (prefersReduced ? 8 : 0));
  const [typingCycle, setTypingCycle] = useState(0);
  const [checkedCount, setCheckedCount] = useState<number>(() => (prefersReduced ? CHECKLIST_ITEMS.length : 0));
  const [progressCycle, setProgressCycle] = useState(0);
  const [previewFlashKey, setPreviewFlashKey] = useState(0);
  const [rippleKey, setRippleKey] = useState(0);
  const [confettiKey, setConfettiKey] = useState(0);

  const teaserTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const confettiTimerRef = useRef<number | null>(null);

  // IDE scroll-driven rise from rotateX(14deg) -> 0deg (perspective 1200px)
<<<<<<< HEAD
  const heroBadgeRef = useRef<HTMLDivElement | null>(null);
  const heroBadgeInView = useInView(heroBadgeRef, { once: false, amount: "some" });
  const statsRowRef = useRef<HTMLDivElement | null>(null);
  const statsRowInView = useInView(statsRowRef, { once: false, amount: "some" });
  const curriculumRef = useRef<HTMLElement | null>(null);
  const curriculumInView = useInView(curriculumRef, { once: false, amount: "some" });
  const fastStartRef = useRef<HTMLDivElement | null>(null);
  const fastStartInView = useInView(fastStartRef, { once: false, amount: "some" });
  const ideScrollRef = useRef<HTMLDivElement | null>(null);
  const ideInView = useInView(ideScrollRef, { once: true, amount: "some" });
  const ideLoopInView = useInView(ideScrollRef, { once: false, amount: "some" });
=======
  const ideScrollRef = useRef<HTMLDivElement | null>(null);
  const ideInView = useInView(ideScrollRef, { once: true, amount: "some" });
>>>>>>> 374e5cf (feat: premium motion system for landing page)
  const { scrollYProgress: ideScrollProgress } = useScroll({
    target: ideScrollRef,
    offset: ["start 96%", "center 56%"],
  });
  const ideRotateXRaw = useTransform(ideScrollProgress, [0, 1], [14, 0]);
  const ideYRaw = useTransform(ideScrollProgress, [0, 1], [38, 0]);
  const ideScaleRaw = useTransform(ideScrollProgress, [0, 1], [0.97, 1]);
  const ideOpacityRaw = useTransform(ideScrollProgress, [0, 1], [0.76, 1]);

  const ideRotateX = useSpring(ideRotateXRaw, { stiffness: 150, damping: 24, mass: 0.7 });
  const ideY = useSpring(ideYRaw, { stiffness: 150, damping: 24, mass: 0.7 });
  const ideScale = useSpring(ideScaleRaw, { stiffness: 150, damping: 24, mass: 0.7 });

  const handleHeadlineComplete = useCallback(() => {
    setHeadlineDone(true);
  }, []);

  const handleStatComplete = useCallback(() => {
    setStatsCompleteCount((count) => Math.min(STATS.length, count + 1));
  }, []);

  // Ensure subtitle reveals even if browser pauses mount animation callback
  useEffect(() => {
    if (prefersReduced) {
      setHeadlineDone(true);
      setStatsCompleteCount(STATS.length);
      return;
    }
    const fallback = window.setTimeout(() => setHeadlineDone(true), 950);
    return () => window.clearTimeout(fallback);
  }, [prefersReduced]);

  useEffect(() => {
    return () => {
      if (teaserTimerRef.current !== null) window.clearTimeout(teaserTimerRef.current);
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      if (confettiTimerRef.current !== null) window.clearTimeout(confettiTimerRef.current);
      submitTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const activeLines = teaserTab === "html" ? HTML_LINES : CSS_LINES;

  // Type code line-by-line with a blinking caret, looping every 12 seconds
  useEffect(() => {
    if (prefersReduced) {
      setVisibleLineCount(activeLines.length);
      return;
    }
    if (!ideInView) return;

    setVisibleLineCount(0);
    const timers: number[] = [];
    const lineInterval = 420;
    for (let i = 1; i <= activeLines.length; i++) {
      timers.push(window.setTimeout(() => setVisibleLineCount(i), i * lineInterval));
    }
    timers.push(window.setTimeout(() => setTypingCycle((c) => c + 1), 12000));

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [prefersReduced, ideInView, teaserTab, typingCycle, activeLines.length]);

  // Checklist ticks green one by one with SVG check draw-in
  useEffect(() => {
    if (prefersReduced) {
      setCheckedCount(CHECKLIST_ITEMS.length);
      return;
    }
    if (!ideInView) return;

    setCheckedCount(0);
    const timers = CHECKLIST_ITEMS.map((_, idx) =>
      window.setTimeout(() => setCheckedCount(idx + 1), 500 + idx * 650),
    );
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [prefersReduced, ideInView, teaserRunCount]);

  // Trigger test progress fill & initial subtle confetti when IDE enters view
  useEffect(() => {
    if (prefersReduced || !ideInView) return;
    setProgressCycle((c) => c + 1);
  }, [prefersReduced, ideInView]);

  const runTeaserTests = () => {
    if (teaserTesting) return;
    setTeaserTesting(true);
    setCheckedCount(0);
    if (teaserTimerRef.current !== null) window.clearTimeout(teaserTimerRef.current);
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    if (confettiTimerRef.current !== null) window.clearTimeout(confettiTimerRef.current);

    teaserTimerRef.current = window.setTimeout(() => {
      setTeaserTesting(false);
      setTeaserRunCount((count) => count + 1);
      setProgressCycle((c) => c + 1);
      if (!prefersReduced) {
        setPreviewFlashKey((k) => k + 1);
        flashTimerRef.current = window.setTimeout(() => {
          setRippleKey((k) => k + 1);
        }, 320);
        confettiTimerRef.current = window.setTimeout(() => {
          setConfettiKey((k) => k + 1);
        }, 620);
      }
    }, 350);
  };

  const startPath = user ? "/workspace" : "/auth?mode=signup";

  const onCapture = (event: FormEvent) => {
    event.preventDefault();
    if (ctaState !== "idle") return;

    const trimmed = email.trim();
    if (!EMAIL_RE.test(trimmed)) {
      setEmailError(true);
      setShakeKey((k) => k + 1);
      return;
    }

    setEmailError(false);
    if (prefersReduced) {
      navigate(`/auth?mode=signup&email=${encodeURIComponent(trimmed)}`);
      return;
    }

    setCtaState("submitting");
    const t1 = window.setTimeout(() => {
      setCtaState("success");
    }, 520);
    const t2 = window.setTimeout(() => {
      navigate(`/auth?mode=signup&email=${encodeURIComponent(trimmed)}`);
    }, 1050);
    submitTimersRef.current.push(t1, t2);
  };

  return (
    <div className="w-full overflow-x-clip bg-surface">
      {/* HERO */}
      <section className="relative w-full overflow-hidden bg-gradient-to-b from-surface via-surface-container-low to-surface pb-24 pt-12 md:pb-32 md:pt-16">
<<<<<<< HEAD
        <AmbientBackground preset="heroFloat" driftDuration={8} />

        <div className="relative mx-auto w-full max-w-7xl px-margin md:px-margin-desktop">
          <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
            <Reveal direction="up" trigger="mount" delay={0}>
              <div
                ref={heroBadgeRef}
                data-in-view={!prefersReduced && heroBadgeInView ? "true" : "false"}
                className="cc-badge-border mb-space-lg inline-flex shadow-sm transition-transform duration-200 hover:scale-105"
              >
=======
        <AmbientBackground />

        <div className="relative mx-auto w-full max-w-7xl px-margin md:px-margin-desktop">
          <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
            <Reveal variant="pop" trigger="mount" delay={0}>
              <div className="cc-badge-border mb-space-lg inline-flex shadow-sm transition-transform duration-200 hover:scale-105">
>>>>>>> 374e5cf (feat: premium motion system for landing page)
                <div className="relative z-10 inline-flex items-center gap-space-xs rounded-full bg-surface-container-high px-space-md py-1.5">
                  <span className="text-body-sm">⚡</span>
                  <span className="font-jakarta text-label-pill font-bold uppercase tracking-wider text-primary">
                    CodeCraft Frontend Engineering Track
                  </span>
                </div>
              </div>
            </Reveal>

            <SplitText
              as="h1"
              trigger="mount"
              delay={0.08}
              stagger={0.055}
              onComplete={handleHeadlineComplete}
              className="text-balance font-jakarta text-[36px] font-extrabold leading-[44px] tracking-[-0.02em] text-on-surface md:text-display-lg"
              segments={[
                { text: "Learn HTML, CSS & JavaScript by " },
                {
                  text: "Actually Writing Code.",
                  className:
                    "bg-gradient-to-r from-primary via-violet-500 to-secondary bg-clip-text text-transparent cc-gradient-sweep",
                },
              ]}
            />

            <motion.p
              initial={prefersReduced ? false : { opacity: 0, y: 18 }}
              animate={prefersReduced || headlineDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
              transition={prefersReduced ? { duration: 0 } : { duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
              className="mt-space-lg max-w-2xl text-balance text-body-lg leading-relaxed text-on-surface-variant"
            >
              Interactive web engineering curriculum, instant in-browser test feedback, and real-time execution.
              Build production-grade layout instincts without local config overhead.
            </motion.p>

            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 18 }}
              animate={prefersReduced || headlineDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
              transition={
                prefersReduced ? { duration: 0 } : { duration: 0.54, delay: 0.12, ease: [0.22, 1, 0.36, 1] }
              }
              className="mt-space-xl flex w-full flex-col items-center justify-center gap-space-md sm:flex-row"
            >
              <Magnetic strength={9} className="w-full sm:w-auto">
                <Link
                  to={startPath}
                  className="primary-cta cc-btn-shift group flex w-full items-center justify-center gap-2 rounded-xl px-space-xl py-3.5 font-jakarta text-body-md font-semibold text-on-primary sm:w-auto"
                >
                  <span>{user ? "Continue Learning" : "Start Learning for Free"}</span>
                  {!user && <span className="text-body-sm opacity-80">(No Credit Card)</span>}
                  <Icon name="arrow_forward" className="text-[18px] transition-transform group-hover:translate-x-1" />
                </Link>
              </Magnetic>
              <Magnetic strength={7} className="w-full sm:w-auto">
                <a
                  href="#curriculum"
                  className="flex w-full items-center justify-center gap-space-sm rounded-xl bg-surface-container-high px-space-lg py-3.5 font-jakarta text-title-md text-on-secondary-container shadow-sm transition-all duration-150 hover:bg-surface-variant sm:w-auto"
                >
                  <Icon name="play_circle" filled className="text-[22px] text-secondary" />
                  <span>Explore {CURRICULUM.length} Core Lessons</span>
                </a>
              </Magnetic>
            </motion.div>

<<<<<<< HEAD
            <div ref={statsRowRef} className="mt-space-xl w-full">
              <RevealGroup
                trigger="mount"
                staggerChildren={0.1}
                delayChildren={0.28}
                className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-body-md text-on-surface-variant"
              >
                {STATS.map((stat, index) => (
                  <Reveal key={stat.label} direction="up" className="flex items-center gap-2">
=======
            <Reveal variant="up" trigger="mount" delay={0.34}>
              <div className="mt-space-xl flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-body-md text-on-surface-variant">
                {STATS.map((stat, index) => (
                  <div key={stat.label} className="flex items-center gap-2">
>>>>>>> 374e5cf (feat: premium motion system for landing page)
                    {index > 0 && (
                      <motion.span
                        className="mr-6 hidden h-1.5 w-1.5 rounded-full bg-outline-variant sm:inline-block"
                        animate={
<<<<<<< HEAD
                          allStatsDone && statsRowInView && !prefersReduced
                            ? { scale: [1, 1.3, 1], opacity: [0.65, 1, 0.65] }
                            : undefined
                        }
                        transition={{ duration: 2, repeat: Infinity, delay: index * 0.3, ease: "easeInOut" }}
=======
                          allStatsDone && !prefersReduced
                            ? { scale: [1, 1.45, 1], opacity: [0.65, 1, 0.65] }
                            : undefined
                        }
                        transition={{ duration: 2.2, repeat: Infinity, delay: index * 0.35, ease: "easeInOut" }}
>>>>>>> 374e5cf (feat: premium motion system for landing page)
                      />
                    )}
                    <Icon name={stat.icon} filled className="text-[20px] text-secondary" />
                    <span className="ml-1 font-jakarta text-headline-sm font-bold text-on-surface">
                      <CountUp
                        value={stat.value}
                        decimals={stat.decimals}
                        suffix={stat.suffix}
                        formatCommas={stat.formatCommas}
                        duration={1.3 + index * 0.15}
                        onComplete={handleStatComplete}
                      />
                    </span>
                    <span className="text-body-sm text-outline">{stat.label}</span>
                  </Reveal>
                ))}
              </RevealGroup>
            </div>
          </div>

          {/* IDE TEASER */}
          <div ref={ideScrollRef} style={{ perspective: 1200 }} className="relative mt-space-xl w-full">
            <motion.div
              style={
                prefersReduced
                  ? undefined
                  : {
                      rotateX: ideRotateX,
                      y: ideY,
                      scale: ideScale,
                      opacity: ideOpacityRaw,
                      transformOrigin: "center bottom",
                    }
              }
            >
              <TiltCard maxTilt={6} perspective={1200}>
<<<<<<< HEAD
                <div className="relative rounded-2xl">
                  {/* Breathing IDE border glow (opacity 0.4 -> 0.7, 4s loop, pauses off-screen) */}
                  {!prefersReduced && (
                    <motion.div
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-[1.5px] rounded-[calc(1rem+1.5px)] bg-gradient-to-r from-secondary-container via-primary-container to-secondary"
                      animate={ideLoopInView ? { opacity: [0.4, 0.7, 0.4] } : { opacity: 0.4 }}
                      transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                    />
                  )}
                  <div className="relative w-full overflow-hidden rounded-2xl shadow-editor transition-shadow duration-300 hover:shadow-[0_28px_72px_-12px_rgba(19,23,34,0.42)]">
=======
                <div className="relative w-full overflow-hidden rounded-2xl shadow-editor transition-shadow duration-300 hover:shadow-[0_28px_72px_-12px_rgba(19,23,34,0.42)]">
>>>>>>> 374e5cf (feat: premium motion system for landing page)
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
                          {CHECKLIST_ITEMS.map((item, idx) => {
                            const isChecked = idx < checkedCount;
                            return (
                              <motion.div
                                key={item}
                                initial={false}
                                animate={{
                                  backgroundColor: isChecked
                                    ? "rgba(16, 185, 129, 0.12)"
                                    : "rgba(37, 45, 74, 0.45)",
                                }}
                                transition={{ duration: 0.25 }}
                                className="flex items-center gap-2 rounded p-2 text-body-sm text-white"
                              >
                                <AnimatedCheck checked={isChecked} />
                                <span
                                  className={`font-mono text-[11px] transition-colors duration-300 ${
                                    isChecked ? "text-white" : "text-[#8697C4]"
                                  }`}
                                >
                                  {item}
                                </span>
                              </motion.div>
                            );
                          })}
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-space-md text-body-sm text-[#8697C4]">
                        <span>Automated grading</span>
                        <span className="font-semibold text-emerald-400">
                          {Math.min(checkedCount, CHECKLIST_ITEMS.length)} / {CHECKLIST_ITEMS.length} Complete
                        </span>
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
                        {activeLines.map((line, idx) => {
                          const shown = prefersReduced || idx < visibleLineCount;
                          const showCaret =
                            !prefersReduced &&
                            (idx === visibleLineCount - 1 || (visibleLineCount === 0 && idx === 0));
                          return (
                            <motion.div
                              key={`${teaserTab}-${typingCycle}-${line.n}`}
                              initial={false}
                              animate={{
                                opacity: shown ? 1 : 0,
                                x: shown ? 0 : -6,
                              }}
                              transition={prefersReduced ? { duration: 0 } : { duration: 0.22, ease: "easeOut" }}
                              className="flex items-center font-mono text-[12px] leading-7"
                            >
                              <span className="w-7 shrink-0 select-none text-[#505a7a]">{line.n}</span>
                              <span className="whitespace-nowrap">{line.content}</span>
                              {showCaret && (
                                <span
                                  aria-hidden="true"
                                  className="ml-0.5 inline-block h-4 w-[2px] animate-caret-blink bg-indigo-400"
                                />
                              )}
                            </motion.div>
                          );
                        })}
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
                          <span className="ml-1 rounded bg-emerald-700/60 px-1 py-0.5 text-[10px] text-emerald-100">
                            ⌘↵
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className="relative flex flex-col justify-between bg-surface p-space-md lg:col-span-4">
                      <div>
                        <div className="flex items-center justify-between pb-3 text-outline">
                          <div className="flex items-center gap-1.5">
                            <span className="relative flex h-2.5 w-2.5 items-center justify-center">
<<<<<<< HEAD
                              {!prefersReduced && ideLoopInView && (
=======
                              {!prefersReduced && (
>>>>>>> 374e5cf (feat: premium motion system for landing page)
                                <span
                                  aria-hidden="true"
                                  className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"
                                />
                              )}
                              <span className="relative h-2 w-2 rounded-full bg-emerald-500" />
                            </span>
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
                        <motion.div
                          key={previewFlashKey}
                          initial={false}
                          animate={
                            previewFlashKey > 0 && !prefersReduced
                              ? {
                                  scale: [1, 1.03, 1],
                                  boxShadow: [
                                    "0 4px 12px rgba(0,0,0,0.06)",
                                    "0 0 0 3px rgba(16,185,129,0.55), 0 14px 30px rgba(16,185,129,0.22)",
                                    "0 4px 12px rgba(0,0,0,0.06)",
                                  ],
                                }
                              : undefined
                          }
                          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                          className="relative mt-space-md flex flex-col gap-space-sm overflow-hidden rounded-xl bg-surface-container-lowest p-space-lg shadow-md transition-shadow hover:shadow-lg"
                        >
                          {previewFlashKey > 0 && !prefersReduced && (
                            <motion.div
                              key={`flash-${previewFlashKey}`}
                              aria-hidden="true"
                              initial={{ opacity: 0.5 }}
                              animate={{ opacity: 0 }}
                              transition={{ duration: 0.5 }}
                              className="pointer-events-none absolute inset-0 bg-emerald-400/20"
                            />
                          )}
                          <span className="self-start rounded-full bg-secondary-container px-2 py-0.5 font-jakarta text-label-pill uppercase text-on-secondary-container">
                            Interactive Lab
                          </span>
                          <h3 className="font-jakarta text-headline-sm font-bold text-on-surface">Modern Front-End</h3>
                          <p className="text-body-sm leading-relaxed text-on-surface-variant">
                            Learn directly in your browser with zero latency. Instant visual validation helps concepts
                            stick faster.
                          </p>
                          <div className="relative mt-2">
                            {rippleKey > 0 && !prefersReduced && (
                              <motion.span
                                key={`ripple-${rippleKey}`}
                                aria-hidden="true"
                                initial={{ scale: 0.96, opacity: 0.85 }}
                                animate={{ scale: 1.08, opacity: 0 }}
                                transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
                                className="pointer-events-none absolute -inset-1 rounded-xl border-2 border-indigo-400/80 shadow-[0_0_20px_rgba(99,102,241,0.55)]"
                              />
                            )}
                            <Link
                              to={startPath}
                              className="relative z-10 block w-full rounded-lg bg-primary py-2 text-center font-jakarta text-title-md text-on-primary transition-all duration-150 hover:bg-primary-container active:scale-[0.98]"
                            >
                              Continue
                            </Link>
                          </div>
                        </motion.div>
                      </div>

                      <div className="relative mt-4 overflow-hidden rounded-lg bg-emerald-50 p-space-sm text-emerald-900 shadow-sm">
                        <div className="flex items-center justify-between">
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
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-emerald-200/70">
                          <motion.div
                            key={`prog-${progressCycle}-${teaserTesting}`}
                            className="h-full w-full origin-left rounded-full bg-gradient-to-r from-emerald-500 via-emerald-400 to-indigo-500"
                            initial={prefersReduced ? false : { scaleX: teaserTesting ? 0.25 : 0 }}
                            animate={{ scaleX: teaserTesting ? 0.65 : 1 }}
                            transition={
                              prefersReduced
                                ? { duration: 0 }
                                : { duration: teaserTesting ? 0.35 : 0.72, ease: [0.22, 1, 0.36, 1] }
                            }
                          />
                        </div>
                      </div>

                      {confettiKey > 0 && !prefersReduced && (
                        <Suspense fallback={null}>
                          <LazyConfetti burstKey={confettiKey} />
                        </Suspense>
                      )}
                    </div>
                  </div>
                </div>
<<<<<<< HEAD
                </div>
=======
>>>>>>> 374e5cf (feat: premium motion system for landing page)
              </TiltCard>
            </motion.div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="w-full overflow-x-clip bg-surface-container-low py-20">
        <div className="mx-auto w-full max-w-7xl px-margin md:px-margin-desktop">
          <div className="mx-auto max-w-3xl text-center">
<<<<<<< HEAD
            <Reveal direction="up">
              <SectionLabel>Engineered for Accelerated Mastery</SectionLabel>
            </Reveal>
            <Reveal direction="up" delay={0.08}>
              <SplitText
                as="h2"
                mode="lines"
                lines={["Why Engineers Choose CodeCraft"]}
                delay={0.05}
                className="mt-2 font-jakarta text-headline-xl font-bold tracking-tight text-on-surface"
              />
            </Reveal>
            <Reveal direction="up" delay={0.16}>
=======
            <Reveal variant="fade">
              <SectionLabel>Engineered for Accelerated Mastery</SectionLabel>
            </Reveal>
            <SplitText
              as="h2"
              mode="lines"
              lines={["Why Engineers Choose CodeCraft"]}
              delay={0.08}
              className="mt-2 font-jakarta text-headline-xl font-bold tracking-tight text-on-surface"
            />
            <Reveal variant="up" delay={0.18}>
>>>>>>> 374e5cf (feat: premium motion system for landing page)
              <p className="mt-space-sm text-body-lg text-on-surface-variant">
                Passive video lectures create tutorial friction. CodeCraft replaces passive consumption with active,
                test-driven browser execution designed for modern software teams.
              </p>
            </Reveal>
          </div>

<<<<<<< HEAD
          <RevealGroup
            staggerChildren={0.1}
            delayChildren={0.05}
            viewport={{ once: true, amount: 0.12, margin: "0px 0px -80px 0px" }}
            className="mt-space-xl grid grid-cols-1 gap-space-lg md:grid-cols-3"
          >
            {FEATURES.map((feature) => (
              <Reveal key={feature.title} direction="up" scale={0.96} className="h-full">
                <Spotlight className="h-full">
                  <div className="group relative flex h-full flex-col justify-between rounded-2xl bg-surface-container-lowest p-space-xl shadow-md transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_24px_48px_-14px_rgba(61,82,160,0.22)]">
                    <div className="flex flex-col">
                      <motion.div
                        className={`mb-space-lg flex h-14 w-14 items-center justify-center rounded-xl shadow-sm ${feature.tint}`}
                        whileHover={prefersReduced ? undefined : { rotate: [0, -10, 6, 0], scale: 1.08 }}
                        transition={{ duration: 0.4 }}
                      >
                        <Icon name={feature.icon} filled className="text-[28px]" />
                      </motion.div>
                      <h3 className="font-jakarta text-headline-md font-semibold text-on-surface">
                        {feature.title}
                      </h3>
                      <p className="mt-space-sm text-body-md leading-relaxed text-on-surface-variant">
                        {feature.copy}
                      </p>
                    </div>
                    <div className="mt-space-lg flex items-center gap-space-xs pt-space-md font-jakarta text-title-md text-primary">
                      <span>{feature.footer}</span>
                      <Icon
                        name={feature.icon2}
                        className="text-[18px] transition-transform duration-200 group-hover:translate-x-1.5"
                      />
                    </div>
                  </div>
                </Spotlight>
              </Reveal>
            ))}
          </RevealGroup>
=======
          <div className="mt-space-xl grid grid-cols-1 gap-space-lg md:grid-cols-3">
            {FEATURES.map((feature, index) => {
              const featureVariant = index === 0 ? "left" : index === 1 ? "pop" : "right";
              return (
                <Reveal key={feature.title} variant={featureVariant} delay={index * 0.08} className="h-full">
                  <Spotlight className="h-full">
                    <div className="group relative flex h-full flex-col justify-between rounded-2xl bg-surface-container-lowest p-space-xl shadow-md transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_24px_48px_-14px_rgba(61,82,160,0.22)]">
                      <div className="flex flex-col">
                        <motion.div
                          className={`mb-space-lg flex h-14 w-14 items-center justify-center rounded-xl shadow-sm ${feature.tint}`}
                          animate={prefersReduced ? undefined : { y: [0, -5, 0] }}
                          transition={{
                            duration: 3.4 + index * 0.4,
                            repeat: Infinity,
                            ease: "easeInOut",
                            delay: index * 0.3,
                          }}
                          whileHover={prefersReduced ? undefined : { rotate: [0, -10, 6, 0], scale: 1.08 }}
                        >
                          <Icon name={feature.icon} filled className="text-[28px]" />
                        </motion.div>
                        <h3 className="font-jakarta text-headline-md font-semibold text-on-surface">
                          {feature.title}
                        </h3>
                        <p className="mt-space-sm text-body-md leading-relaxed text-on-surface-variant">
                          {feature.copy}
                        </p>
                      </div>
                      <div className="mt-space-lg flex items-center gap-space-xs pt-space-md font-jakarta text-title-md text-primary">
                        <span>{feature.footer}</span>
                        <Icon
                          name={feature.icon2}
                          className="text-[18px] transition-transform duration-200 group-hover:translate-x-1.5"
                        />
                      </div>
                    </div>
                  </Spotlight>
                </Reveal>
              );
            })}
          </div>
>>>>>>> 374e5cf (feat: premium motion system for landing page)
        </div>
      </section>

      {/* CURRICULUM */}
<<<<<<< HEAD
      <section ref={curriculumRef} id="curriculum" className="w-full overflow-x-clip bg-surface py-20">
        <div className="mx-auto w-full max-w-7xl px-margin md:px-margin-desktop">
          <div className="mb-space-xl flex flex-col justify-between gap-space-md md:flex-row md:items-end">
            <div>
              <Reveal direction="up">
                <SectionLabel className="text-primary">Frontend Engineering Track</SectionLabel>
              </Reveal>
              <Reveal direction="up" delay={0.08}>
                <SplitText
                  as="h2"
                  mode="lines"
                  lines={[
                    "From Markup to Modern",
                    `JavaScript in ${CURRICULUM.length} Modules`,
                  ]}
                  delay={0.05}
                  className="mt-2 max-w-2xl font-jakarta text-headline-xl font-bold tracking-tight text-on-surface"
                />
              </Reveal>
            </div>
            <Reveal direction="up" delay={0.16}>
=======
      <section id="curriculum" className="w-full overflow-x-clip bg-surface py-20">
        <div className="mx-auto w-full max-w-7xl px-margin md:px-margin-desktop">
          <div className="mb-space-xl flex flex-col justify-between gap-space-md md:flex-row md:items-end">
            <div>
              <Reveal variant="fade">
                <SectionLabel className="text-primary">Frontend Engineering Track</SectionLabel>
              </Reveal>
              <SplitText
                as="h2"
                mode="lines"
                lines={[
                  "From Markup to Modern",
                  `JavaScript in ${CURRICULUM.length} Modules`,
                ]}
                delay={0.08}
                className="mt-2 max-w-2xl font-jakarta text-headline-xl font-bold tracking-tight text-on-surface"
              />
            </div>
            <Reveal variant="up" delay={0.18}>
>>>>>>> 374e5cf (feat: premium motion system for landing page)
              <p className="max-w-md text-body-md text-on-surface-variant">
                Each module pairs focused architecture principles with automated test suites matching production
                frontend standards.
              </p>
            </Reveal>
          </div>

          <RevealGroup
            staggerChildren={0.08}
            delayChildren={0.05}
            viewport={{ once: true, amount: 0.05, margin: "0px 0px -80px 0px" }}
            className="grid grid-cols-1 gap-space-lg md:grid-cols-2 lg:grid-cols-3"
          >
            {CURRICULUM.map((module, index) => {
              const cardTarget =
                user && isModuleUnlocked(user.progress, module)
                  ? `/workspace/${module.challenges[0].id}`
                  : "/roadmap";
              return (
<<<<<<< HEAD
                <Reveal key={module.id} direction="up" className="h-full">
=======
                <Reveal key={module.id} variant="pop" delay={index * 0.08} className="h-full">
>>>>>>> 374e5cf (feat: premium motion system for landing page)
                  <TiltCard maxTilt={5} perspective={1000} className="h-full">
                    <Link
                      to={cardTarget}
                      className="group flex h-full flex-col justify-between rounded-2xl bg-surface-container-lowest p-space-lg shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-metallic-hover"
                    >
                      <div>
                        <div className="mb-space-md flex items-center justify-between">
                          <span
<<<<<<< HEAD
                            data-in-view={!prefersReduced && curriculumInView ? "true" : "false"}
                            className={`cc-lesson-shimmer rounded-md px-2.5 py-1 font-label-code-sm text-label-code-sm font-semibold ${
=======
                            className={`rounded-md px-2.5 py-1 font-label-code-sm text-label-code-sm font-semibold ${
>>>>>>> 374e5cf (feat: premium motion system for landing page)
                              index % 3 === 0
                                ? "bg-primary-fixed text-primary"
                                : index % 3 === 1
                                  ? "bg-secondary-fixed text-secondary"
                                  : "bg-tertiary-fixed text-tertiary"
                            }`}
                          >
                            Lesson {String(index + 1).padStart(2, "0")}
                          </span>
                          <span className="font-label-pill text-label-pill uppercase text-outline">
                            {module.level}
                          </span>
                        </div>
                        <h3 className="font-jakarta text-headline-sm font-semibold text-on-surface transition-colors group-hover:text-primary">
                          {module.title}
                        </h3>
                        <p className="mt-space-xs text-body-sm leading-relaxed text-on-surface-variant">
                          {module.summary}
                        </p>
                        <div className="mt-space-md flex flex-wrap gap-1.5">
                          {module.tags.map((tag) => (
                            <span
                              key={tag}
                              className="cc-tag-shimmer rounded bg-surface-container px-2 py-0.5 font-label-code-sm text-[11px] text-on-surface-variant"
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
                        <span className="cc-glow-underline flex items-center gap-1 font-jakarta text-title-md text-primary transition-transform group-hover:translate-x-1">
                          Launch Lab{" "}
                          <Icon
                            name="chevron_right"
                            className="text-[16px] transition-transform duration-200 group-hover:translate-x-0.5"
                          />
                        </span>
                      </div>
                    </Link>
                  </TiltCard>
                </Reveal>
              );
            })}

<<<<<<< HEAD
            <Reveal direction="scale" className="h-full">
              <div
                ref={fastStartRef}
                data-in-view={!prefersReduced && fastStartInView ? "true" : "false"}
                className="cc-conic-border h-full rounded-2xl shadow-lg transition-transform duration-200 hover:-translate-y-1"
              >
=======
            <Reveal variant="scale" delay={0.14} className="h-full">
              <div className="cc-conic-border h-full rounded-2xl shadow-lg transition-transform duration-200 hover:-translate-y-1">
>>>>>>> 374e5cf (feat: premium motion system for landing page)
                <div className="relative z-10 flex h-full flex-col justify-between rounded-[calc(1rem-2px)] bg-gradient-to-br from-primary via-primary-container to-secondary p-space-xl text-on-primary">
                  <div>
                    <span className="rounded-full bg-white/20 px-2.5 py-1 font-jakarta text-label-pill uppercase tracking-wider text-white">
                      Fast Start
                    </span>
                    <h3 className="mt-space-md font-jakarta text-headline-md font-bold text-white">
                      Try Lesson 1 Right Now
                    </h3>
                    <p className="mt-space-xs text-body-md leading-relaxed text-white/80">
                      No account creation needed to explore the lab. Open the live sandbox and write your very first
                      HTML doctype within 30 seconds.
                    </p>
                  </div>
                  <Link
                    to={startPath}
<<<<<<< HEAD
                    data-in-view={!prefersReduced && fastStartInView ? "true" : "false"}
=======
>>>>>>> 374e5cf (feat: premium motion system for landing page)
                    className="cc-pulse-ring mt-space-xl flex w-full items-center justify-center gap-space-xs rounded-xl bg-white px-space-md py-3.5 font-jakarta text-title-md font-semibold text-primary shadow-md transition-all duration-150 hover:-translate-y-0.5 hover:bg-surface-bright active:scale-[0.98]"
                  >
                    <span>Launch Interactive Sandbox</span>
                    <Icon name="terminal" className="text-[18px]" />
                  </Link>
                </div>
              </div>
            </Reveal>
          </RevealGroup>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="w-full overflow-x-clip bg-surface-container-low py-20">
        <div className="mx-auto w-full max-w-7xl px-margin md:px-margin-desktop">
          <div className="mx-auto mb-space-xl max-w-2xl text-center">
<<<<<<< HEAD
            <Reveal direction="up">
              <SectionLabel>Engineering Velocity</SectionLabel>
            </Reveal>
            <Reveal direction="up" delay={0.08}>
              <SplitText
                as="h2"
                mode="lines"
                lines={["Trusted by 12,000+ Developers", "& Modern Teams"]}
                delay={0.05}
                className="mt-2 font-jakarta text-headline-xl font-bold tracking-tight text-on-surface"
              />
            </Reveal>
            <Reveal direction="up" delay={0.16}>
=======
            <Reveal variant="fade">
              <SectionLabel>Engineering Velocity</SectionLabel>
            </Reveal>
            <SplitText
              as="h2"
              mode="lines"
              lines={["Trusted by 12,000+ Developers", "& Modern Teams"]}
              delay={0.08}
              className="mt-2 font-jakarta text-headline-xl font-bold tracking-tight text-on-surface"
            />
            <Reveal variant="up" delay={0.18}>
>>>>>>> 374e5cf (feat: premium motion system for landing page)
              <p className="mt-space-sm text-body-lg text-on-surface-variant">
                See how immediate feedback accelerates skill velocity from day one.
              </p>
            </Reveal>
<<<<<<< HEAD
=======
          </div>

          <div className="grid grid-cols-1 gap-space-lg md:grid-cols-3">
            {TESTIMONIALS.map((testimonial, index) => (
              <TestimonialCard key={testimonial.name} testimonial={testimonial} index={index} />
            ))}
>>>>>>> 374e5cf (feat: premium motion system for landing page)
          </div>

          <RevealGroup
            staggerChildren={0.12}
            delayChildren={0.05}
            viewport={{ once: true, amount: 0.12, margin: "0px 0px -80px 0px" }}
            className="grid grid-cols-1 gap-space-lg md:grid-cols-3"
          >
            {TESTIMONIALS.map((testimonial, index) => (
              <TestimonialCard key={testimonial.name} testimonial={testimonial} index={index} />
            ))}
          </RevealGroup>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="w-full overflow-x-clip bg-surface py-20">
        <div className="mx-auto w-full max-w-7xl px-margin md:px-margin-desktop">
          <Reveal direction="up">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-primary via-primary-container to-secondary p-space-xl text-on-primary shadow-2xl md:p-16">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-20 -right-20 h-96 w-96 rounded-full bg-white/10 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-12 -top-12 h-64 w-64 rounded-full bg-secondary-fixed/20 blur-2xl"
              />
              <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center text-center">
                <div className="mb-space-md flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-white backdrop-blur-md">
                  <Icon name="terminal" className="text-[26px]" />
                </div>
<<<<<<< HEAD
                <Reveal direction="up" delay={0.06}>
                  <SplitText
                    as="h2"
                    mode="lines"
                    lines={["Ready to build your first website today?"]}
                    className="font-jakarta text-headline-xl font-extrabold tracking-tight text-white"
                  />
                </Reveal>
                <Reveal direction="up" delay={0.14}>
=======
                <SplitText
                  as="h2"
                  mode="lines"
                  lines={["Ready to build your first website today?"]}
                  className="font-jakarta text-headline-xl font-extrabold tracking-tight text-white"
                />
                <Reveal variant="up" delay={0.14}>
>>>>>>> 374e5cf (feat: premium motion system for landing page)
                  <p className="mt-space-sm max-w-lg text-body-lg text-white/90">
                    Join 12,500+ engineers writing clean, modern HTML and CSS with instant automated verification.
                  </p>
                </Reveal>
                <motion.form
                  key={shakeKey}
                  noValidate
                  onSubmit={onCapture}
                  initial={false}
                  animate={
                    shakeKey > 0 && emailError && !prefersReduced
                      ? { x: [0, -8, 8, -5, 5, -2, 2, 0] }
                      : { x: 0 }
                  }
                  transition={{ duration: 0.42, ease: "easeInOut" }}
                  className="mt-space-xl flex w-full max-w-md flex-col gap-space-xs sm:flex-row"
                >
                  <div className="cc-input-glow flex-1">
                    <input
                      type="email"
                      required
                      aria-invalid={emailError || undefined}
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        if (emailError) setEmailError(false);
                      }}
                      placeholder="Enter your email address"
                      className={`relative z-10 w-full rounded-xl bg-white px-space-md py-3.5 text-body-md text-on-surface shadow-sm placeholder:text-outline focus:outline-none ${
                        emailError ? "ring-2 ring-red-400" : ""
                      }`}
                    />
                  </div>
                  <motion.button
                    type="submit"
                    disabled={ctaState !== "idle"}
                    whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                    animate={
                      ctaState === "success" && !prefersReduced
                        ? { scale: [1, 1.07, 1], boxShadow: "0 0 28px rgba(52, 211, 153, 0.7)" }
                        : undefined
                    }
                    transition={{ duration: 0.36 }}
                    className={`flex min-w-[144px] items-center justify-center gap-space-xs whitespace-nowrap rounded-xl px-space-lg py-3.5 font-jakarta text-title-md font-semibold shadow-md transition-colors duration-200 ${
                      ctaState === "success"
                        ? "bg-emerald-500 text-white"
                        : "bg-inverse-surface text-inverse-on-surface hover:bg-black"
                    }`}
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {ctaState === "submitting" ? (
                        <motion.span
                          key="spinner"
                          initial={{ opacity: 0, scale: 0.6 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.6 }}
                          className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white"
                          aria-label="Submitting"
                        />
                      ) : ctaState === "success" ? (
                        <motion.span
                          key="check"
                          initial={{ opacity: 0, scale: 0.5 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.5 }}
                          className="flex items-center gap-1"
                        >
                          <Icon name="check" className="text-[20px]" />
                        </motion.span>
                      ) : (
                        <motion.span
                          key="idle"
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          className="flex items-center gap-space-xs"
                        >
                          <span>Get Started</span>
                          <Icon name="chevron_right" className="text-[18px]" />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.button>
                </motion.form>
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
