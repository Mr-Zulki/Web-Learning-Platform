import { useRef } from "react";
import type { ReactNode } from "react";
import { motion, useInView, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { Link } from "react-router-dom";
import { CURRICULUM } from "../content";
import { useStore } from "../lib/store";
import {
  activitySeries,
  bestStreak,
  computeStreak,
  isChallengeMastered,
  isModuleComplete,
  isModuleUnlocked,
  moduleProgress,
  nextChallenge,
  overallStats,
  todayKey,
} from "../lib/stats";
import { BADGES } from "../lib/badges";
import { Icon, Pill, SectionLabel } from "../components/ui";
import {
  AmbientBackground,
  AnimatedProgressBar,
  CountUp,
  Magnetic,
  PulseDot,
  Reveal,
  RevealGroup,
  Spotlight,
  TiltCard,
  useIsDesktopPointer,
} from "../components/motion";
import { SiteFooter, SiteHeader } from "../components/Chrome";
import {
  AdvancedAnalyticsPanel,
  AdvancedChallengesSection,
  AiUsageCard,
  PersonalizedRoadmapPanel,
  PremiumBadge,
  PremiumProjectsSection,
  usePremiumData,
} from "../components/PremiumExperience";
import { ADVANCED_MODULE_IDS } from "@codecraft/shared";

function StatCard({
  label,
  value,
  suffix,
  icon,
  footer,
  children,
  primary = false,
}: {
  label: string;
  value: ReactNode;
  suffix?: string;
  icon?: ReactNode;
  footer: ReactNode;
  children?: ReactNode;
  primary?: boolean;
}) {
  const prefersReduced = useReducedMotion();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const inView = useInView(cardRef, { once: false, amount: "some" });

  const inner = (
    <div
      className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-xl bg-surface-container-lowest p-space-xl shadow-metallic transition-all duration-200 hover:-translate-y-1 hover:shadow-metallic-hover ${
        primary ? "z-10" : ""
      }`}
    >
      <div className="flex items-start justify-between">
        <div className="flex flex-col gap-1">
          <span className="font-jakarta text-label-pill uppercase tracking-wider text-outline">{label}</span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="font-jakarta text-headline-xl text-on-surface">{value}</span>
            {suffix && <span className="font-jakarta text-title-md font-normal text-outline">{suffix}</span>}
          </div>
        </div>
        {children}
        {icon}
      </div>
      <div className="mt-space-lg flex items-center justify-between rounded-lg bg-surface-container-low p-space-sm text-body-sm">
        {footer}
      </div>
    </div>
  );

  if (primary) {
    return (
      <div
        ref={cardRef}
        data-in-view={!prefersReduced && inView ? "true" : "false"}
        className="cc-border-shimmer h-full"
      >
        {inner}
      </div>
    );
  }

  return (
    <div ref={cardRef} className="h-full">
      {inner}
    </div>
  );
}

function ProgressRing({ ringOffset, mastered, total }: { ringOffset: number; mastered: number; total: number }) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, amount: "some" });

  return (
    <div ref={ref} className="relative h-12 w-12 shrink-0">
      <svg className="h-12 w-12 -rotate-90" viewBox="0 0 44 44">
        <circle
          className="text-surface-container-high"
          cx="22"
          cy="22"
          fill="none"
          r="18"
          stroke="currentColor"
          strokeWidth="4"
        />
        <motion.circle
          className="text-primary"
          cx="22"
          cy="22"
          fill="none"
          r="18"
          stroke="currentColor"
          strokeDasharray="113.09"
          initial={prefersReduced ? false : { strokeDashoffset: 113.09 }}
          animate={{ strokeDashoffset: prefersReduced || inView ? ringOffset : 113.09 }}
          transition={prefersReduced ? { duration: 0 } : { duration: 1, ease: "easeOut", delay: 0.1 }}
          strokeLinecap="round"
          strokeWidth="4"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center font-label-code-sm font-bold text-primary">
        {mastered}/{total}
      </div>
    </div>
  );
}

function VelocityChart({
  series,
  maxRuns,
}: {
  series: Array<{ key: string; count: number; weekday: number }>;
  maxRuns: number;
}) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, amount: "some" });

  return (
    <div ref={ref} className="mt-space-md flex h-24 items-end justify-between gap-2 rounded-lg bg-surface-container-low p-space-md">
      {series.map((day, idx) => (
        <div key={day.key} className="flex flex-1 flex-col items-center gap-1">
          <motion.div
            className="w-full origin-bottom rounded-t bg-gradient-to-t from-primary to-secondary hover:opacity-85"
            initial={prefersReduced ? false : { scaleY: 0 }}
            animate={prefersReduced || inView ? { scaleY: 1 } : { scaleY: 0 }}
            transition={
              prefersReduced
                ? { duration: 0 }
                : { duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.08 + idx * 0.05 }
            }
            style={{ height: `${Math.max(6, (day.count / maxRuns) * 58)}px` }}
            title={`${day.count} runs`}
          />
          <span className="font-label-code-sm text-[10px] text-outline">
            {["S", "M", "T", "W", "T", "F", "S"][day.weekday]}
          </span>
        </div>
      ))}
    </div>
  );
}

function HeatmapGrid({
  series,
  heatTone,
}: {
  series: Array<{ key: string; count: number }>;
  heatTone: (count: number) => string;
}) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, amount: "some" });

  return (
    <div ref={ref} className="grid grid-cols-7 gap-2">
      {series.map((day, idx) => (
        <motion.div
          key={day.key}
          title={`${day.key}: ${day.count} run${day.count === 1 ? "" : "s"}`}
          initial={prefersReduced ? false : { opacity: 0, scale: 0.7 }}
          animate={prefersReduced || inView ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.7 }}
          transition={
            prefersReduced
              ? { duration: 0 }
              : { duration: 0.35, ease: [0.22, 1, 0.36, 1], delay: Math.min(idx * 0.015, 0.4) }
          }
          className={`h-8 rounded transition-transform duration-150 hover:scale-105 ${
            day.key === todayKey()
              ? "relative bg-primary ring-2 ring-primary ring-offset-2 ring-offset-surface-container-low"
              : heatTone(day.count)
          }`}
        />
      ))}
    </div>
  );
}

function ActiveMilestoneRing() {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: false, amount: "some" });

  return (
    <span ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full">
      {!prefersReduced && inView && (
        <motion.span
          className="absolute inset-0 rounded-full border-2 border-primary"
          animate={{ scale: [1, 1.15, 1.15], opacity: [0.6, 0, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeOut" }}
        />
      )}
    </span>
  );
}

function RoadmapTimeline({
  progress,
  activeId,
}: {
  progress: NonNullable<ReturnType<typeof useStore>["user"]>["progress"];
  activeId: string | undefined;
}) {
  const prefersReduced = useReducedMotion();
  const isDesktop = useIsDesktopPointer();
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const timelineInView = useInView(timelineRef, { once: false, amount: "some" });

  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ["start 80%", "end 60%"],
  });
  const lineScaleY = useSpring(scrollYProgress, { stiffness: 140, damping: 24, restDelta: 0.001 });

  return (
    <div ref={timelineRef} className="relative mt-space-lg">
      {/* Dashed base rail */}
      <div className="absolute bottom-6 left-[7px] top-6 w-px border-l border-dashed border-outline-variant/70 md:left-[15px]" />

      {/* Scroll-drawn gradient line */}
      <motion.div
        aria-hidden="true"
        className="absolute bottom-6 left-[7px] top-6 w-[2px] -translate-x-[0.5px] origin-top rounded-full bg-gradient-to-b from-primary via-secondary to-primary-container md:left-[15px]"
        style={{ scaleY: prefersReduced ? 1 : lineScaleY }}
      />

      {/* Traveling dot along connecting line (desktop only, paused off-screen) */}
      {isDesktop && !prefersReduced && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-6 left-[7px] top-6 w-px overflow-hidden md:left-[15px]"
        >
          <motion.div
            className="relative h-full w-full"
            animate={timelineInView ? { y: ["0%", "100%"], opacity: [0, 0.55, 0.55, 0] } : undefined}
            transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
          >
            <span className="absolute -left-[4px] top-0 h-2.5 w-2.5 rounded-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.65)]" />
          </motion.div>
        </div>
      )}

      <div className="flex flex-col gap-space-md">
        {CURRICULUM.map((module, index) => {
          const moduleStats = moduleProgress(progress, module);
          const complete = isModuleComplete(progress, module);
          const unlocked = isModuleUnlocked(progress, module);
          const isActive = activeId === module.id;
          const firstUnfinished =
            module.challenges.find((challenge) => !isChallengeMastered(progress, challenge)) ??
            module.challenges[0];
          const sideDirection = index % 2 === 0 ? "left" : "right";

          return (
            <Reveal
              key={module.id}
              direction={sideDirection}
              delay={index < 3 ? index * 0.15 : 0}
              viewport={{ once: true, amount: 0.15, margin: "0px 0px -60px 0px" }}
            >
              <div className="relative pl-8 md:pl-12">
                <span
                  className={`absolute left-0 top-5 flex h-4 w-4 items-center justify-center rounded-full transition-transform duration-200 md:h-8 md:w-8 ${
                    complete
                      ? "bg-surface-container-lowest text-primary ring-1 ring-primary/20"
                      : isActive
                        ? "bg-primary text-white shadow-md"
                        : "bg-surface-container-high text-outline"
                  }`}
                >
                  {isActive && <ActiveMilestoneRing />}
                  <Icon
                    name={complete ? "check" : isActive ? "play_arrow" : "lock"}
                    className="relative z-10 text-[10px] md:text-[15px]"
                  />
                </span>

                <Spotlight className="rounded-xl">
                  <div
                    className={`rounded-xl p-space-lg transition-all duration-200 ${
                      unlocked ? "hover:-translate-y-1 hover:shadow-metallic-hover" : ""
                    } ${
                      isActive
                        ? "bg-surface-container-lowest shadow-metallic ring-1 ring-secondary/30"
                        : complete
                          ? "bg-surface-container-lowest shadow-sm"
                          : "bg-surface-container-low/70"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <span className="flex flex-wrap items-center gap-1.5 font-label-code-sm text-[10.5px] uppercase tracking-[0.12em] text-outline">
                        Module 0{module.order} <span className="px-1">•</span> {module.focus}
                        {(ADVANCED_MODULE_IDS as readonly string[]).includes(module.id) && (
                          <span className="rounded-full bg-secondary-fixed/70 px-2 py-0 text-[9px] font-bold uppercase text-primary">
                            Advanced
                          </span>
                        )}
                      </span>
                      {complete ? (
                        <Pill tone="primary" className="bg-surface-container-high">
                          <Icon name="check" className="text-[13px]" /> Completed
                        </Pill>
                      ) : isActive ? (
                        <Pill tone="secondary">
                          <PulseDot sizeClass="h-1.5 w-1.5" colorClass="bg-secondary" /> In Progress
                        </Pill>
                      ) : (
                        <Pill tone="neutral">
                          <Icon name="lock" className="text-[13px]" /> Not started
                        </Pill>
                      )}
                    </div>

                    <h2
                      className={`mt-2 font-jakarta text-headline-sm font-bold tracking-tight ${
                        unlocked ? "text-on-surface" : "text-outline"
                      }`}
                    >
                      {module.order}. {module.title}
                    </h2>
                    <p className="mt-1 max-w-xl text-body-sm leading-relaxed text-on-surface-variant">
                      {module.summary}
                    </p>

                    <div className="mt-space-md flex flex-wrap items-center gap-x-space-md gap-y-1 text-body-sm text-on-surface-variant">
                      <span className="flex items-center gap-1">
                        <Icon name="schedule" className="text-[16px] text-outline" /> {module.minutes} min reading
                      </span>
                      <span className="flex items-center gap-1">
                        <Icon name="assignment_turned_in" className="text-[16px] text-outline" />{" "}
                        {module.challenges.length} Challenges ({moduleStats.mastered} Verified)
                      </span>
                      <span className="flex items-center gap-1">
                        <Icon name="star" className="text-[16px] text-amber-500" /> {module.xp} XP
                      </span>
                    </div>

                    {isActive && (
                      <div className="mt-space-md rounded-lg bg-surface-container-low p-space-md">
                        <div className="flex items-center justify-between font-label-code-sm text-[10.5px] uppercase tracking-wider text-outline">
                          <span>Checkpoint track</span>
                          <span>{moduleStats.percent}% of lesson complete</span>
                        </div>
                        <div className="mt-2 flex gap-1">
                          {module.challenges.map((challenge) => (
                            <div
                              key={challenge.id}
                              className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                                isChallengeMastered(progress, challenge) ? "bg-primary" : "bg-surface-container-high"
                              }`}
                            />
                          ))}
                        </div>
                        <div className="mt-2 flex justify-between font-label-code-sm text-[10.5px] text-on-surface-variant">
                          <span>{module.challenges[0].title}</span>
                          <span className="font-semibold text-secondary">
                            {module.challenges.filter((challenge) => isChallengeMastered(progress, challenge)).length + 1}.{" "}
                            {firstUnfinished.title} · Current
                          </span>
                          <span>{module.challenges[module.challenges.length - 1].title}</span>
                        </div>
                      </div>
                    )}

                    <div className="mt-space-md flex flex-wrap items-center justify-between gap-space-sm">
                      <div className="flex items-center gap-3">
                        {complete ? (
                          <Link
                            to={`/workspace/${module.challenges[0].id}`}
                            className="flex items-center gap-1.5 rounded-lg bg-surface-container-high px-space-md py-2 font-jakarta text-body-sm font-semibold text-primary transition-all duration-150 hover:bg-surface-variant active:scale-[0.98]"
                          >
                            <Icon name="history" className="text-[16px]" /> Review Lesson
                          </Link>
                        ) : unlocked ? (
                          <Link
                            to={`/workspace/${firstUnfinished.id}`}
                            className="primary-cta flex items-center gap-1.5 rounded-lg px-space-md py-2 font-jakarta text-body-sm font-semibold text-on-primary transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98]"
                          >
                            Resume Workspace (Challenge {module.challenges.indexOf(firstUnfinished) + 1}/{module.challenges.length})
                            <Icon name="arrow_forward" className="text-[16px]" />
                          </Link>
                        ) : (
                          <span className="flex items-center gap-1.5 rounded-lg bg-surface-container px-space-md py-2 font-jakarta text-body-sm text-outline">
                            <Icon name="lock" className="text-[16px]" /> Unlock upon completing Lesson {module.order - 1}
                          </span>
                        )}
                      </div>
                      {complete && (
                        <Pill tone="secondary">
                          <Icon name="verified" className="text-[13px]" /> Credential earned
                        </Pill>
                      )}
                    </div>
                  </div>
                </Spotlight>
              </div>
            </Reveal>
          );
        })}
      </div>
    </div>
  );
}

export function Dashboard() {
  const { user } = useStore();
  const premiumData = usePremiumData();
  const prefersReduced = useReducedMotion();
  if (!user) return null;

  const progress = user.progress;
  const stats = overallStats(progress);
  const streak = computeStreak(progress.activity);
  const best = Math.max(progress.streakBest, bestStreak(progress.activity));
  const hours = Number((progress.seconds / 3600).toFixed(1));
  const next = nextChallenge(progress);
  const runsToday = progress.activity[todayKey()] ?? 0;
  const series = activitySeries(progress.activity, 28);
  const maxRuns = Math.max(1, ...series.map((day) => day.count));
  const firstName = user.name.split(" ")[0];

  const heatTone = (count: number) => {
    if (count === 0) return "bg-surface-container";
    const ratio = count / maxRuns;
    if (ratio > 0.66) return "bg-primary";
    if (ratio > 0.33) return "bg-secondary-container";
    return "bg-secondary-fixed";
  };

  const ringOffset = 113.09 * (1 - stats.modulePercent / 100);
  const solvedPct = (stats.solvedChallenges / stats.totalChallenges) * 100;

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <SiteHeader />
      <main className="relative w-full flex-1 overflow-x-clip bg-surface">
        <AmbientBackground driftDuration={30} showCursor={false} />
        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col gap-space-xl px-margin py-space-xl md:px-margin-desktop">
          {/* WELCOME */}
          <Reveal direction="up" trigger="mount">
            <div className="relative w-full overflow-hidden rounded-xl bg-surface-container-lowest shadow-[0_4px_24px_rgba(61,82,160,0.08)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-secondary-fixed/50 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-20 right-1/3 h-80 w-80 rounded-full bg-primary-fixed/40 blur-3xl"
              />
              <div className="relative z-10 flex flex-col justify-between gap-space-lg p-space-lg md:p-space-xl lg:flex-row lg:items-center">
                <div className="flex max-w-2xl flex-col gap-space-xs">
                  <div className="flex flex-wrap items-center gap-space-xs">
                    <Pill tone="secondary">Frontend Track</Pill>
                    <span className="text-body-sm text-outline">•</span>
                    <span className="text-body-sm font-medium text-on-surface-variant">
                      {premiumData.isPro ? <PremiumBadge label="Pro Plan" /> : "Free Plan"}
                    </span>
                  </div>
                  <h1 className="font-jakarta text-[26px] font-bold leading-[34px] tracking-[-0.015em] text-on-surface md:text-headline-xl">
                    Welcome back, {firstName}! 👋
                  </h1>
                  <p className="text-body-lg text-on-surface-variant">
                    {stats.masteredModules >= CURRICULUM.length
                      ? "Every module is mastered. Your verified credential is ready to claim."
                      : `You are ${stats.percent}% through the HTML, CSS & JavaScript track. Keep your velocity high!`}
                  </p>
                  <div className="flex flex-wrap items-center gap-space-md pt-space-xs text-body-sm text-on-surface-variant">
                    <div className="flex items-center gap-1.5">
                      <Icon name="verified" filled className="text-[18px] text-primary" />
                      <span>
                        {stats.masteredModules} of {CURRICULUM.length} lessons mastered
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Icon name="trending_up" className="text-[18px] text-secondary" />
                      <span>{stats.solvedChallenges} challenges verified</span>
                    </div>
                  </div>
                </div>

                <Magnetic strength={7} className="shrink-0">
                  <Link
                    to={`/workspace/${next.challenge.id}`}
                    className="primary-cta group flex items-center justify-between gap-space-md rounded-xl px-space-lg py-space-md transition-all hover:scale-[1.02] active:scale-[0.99]"
                  >
                    <div className="flex flex-col text-left">
                      <span className="font-jakarta text-label-pill uppercase tracking-wider text-primary-fixed">
                        Next Step
                      </span>
                      <span className="font-jakarta text-body-md font-semibold text-on-primary">
                        Continue: {next.challenge.title}
                      </span>
                    </div>
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/20 backdrop-blur-md transition-transform group-hover:translate-x-1">
                      <Icon name="arrow_forward" className="text-[20px] text-on-primary" />
                    </div>
                  </Link>
                </Magnetic>
              </div>
            </div>
          </Reveal>

          {/* KPI CARDS */}
          <RevealGroup
            staggerChildren={0.1}
            delayChildren={0.05}
            viewport={{ once: true, amount: 0.12, margin: "0px 0px -60px 0px" }}
            className="grid grid-cols-1 gap-space-lg sm:grid-cols-2 lg:grid-cols-4"
          >
            <Reveal direction="scale" className="h-full">
              <TiltCard maxTilt={5} className="h-full">
                <StatCard
                  primary
                  label="Total Progress"
                  value={<CountUp value={stats.percent} suffix="%" duration={1.2} />}
                  footer={
                    <>
                      <span className="text-on-surface-variant">Modules finished</span>
                      <span className="font-semibold text-primary">
                        {stats.masteredModules} of {CURRICULUM.length} lessons
                      </span>
                    </>
                  }
                >
                  <ProgressRing
                    ringOffset={ringOffset}
                    mastered={stats.masteredModules}
                    total={CURRICULUM.length}
                  />
                </StatCard>
              </TiltCard>
            </Reveal>

            <Reveal direction="scale" className="h-full">
              <TiltCard maxTilt={5} className="h-full">
                <StatCard
                  label="Challenges Solved"
                  value={<CountUp value={stats.solvedChallenges} duration={1.2} />}
                  suffix={`/ ${stats.totalChallenges}`}
                  icon={
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary-fixed text-on-secondary-fixed">
                      <Icon name="task_alt" className="text-[24px]" />
                    </div>
                  }
                  footer={
                    <div className="w-full">
                      <AnimatedProgressBar value={solvedPct} tone="gradient" height="h-2" shimmer={solvedPct > 0 && solvedPct < 100} />
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-on-surface-variant">Assertions: {stats.percent}%</span>
                        <span className="font-semibold text-secondary">
                          {stats.totalChallenges - stats.solvedChallenges} left
                        </span>
                      </div>
                    </div>
                  }
                />
              </TiltCard>
            </Reveal>

            <Reveal direction="scale" className="h-full">
              <TiltCard maxTilt={5} className="h-full">
                <StatCard
                  label="Current Streak"
                  value={<CountUp value={streak} suffix={streak === 1 ? " Day" : " Days"} duration={1.2} />}
                  icon={
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface-container-high text-[22px]">
                      🔥
                    </div>
                  }
                  footer={
                    <>
                      <span className="text-on-surface-variant">Personal Best</span>
                      <div className="flex items-center gap-1 font-semibold text-on-surface">
                        <span>{best} Days</span>
                        <Icon name="military_tech" className="text-[16px] text-secondary" />
                      </div>
                    </>
                  }
                />
              </TiltCard>
            </Reveal>

            <Reveal direction="scale" className="h-full">
              <TiltCard maxTilt={5} className="h-full">
                <StatCard
                  label="Time in Workspace"
                  value={<CountUp value={hours} decimals={1} duration={1.2} />}
                  suffix="Hours"
                  icon={
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-fixed text-on-primary-fixed">
                      <Icon name="terminal" className="text-[24px]" />
                    </div>
                  }
                  footer={
                    <>
                      <span className="text-on-surface-variant">Active IDE runs today</span>
                      <span className="font-semibold text-primary">{runsToday} runs</span>
                    </>
                  }
                />
              </TiltCard>
            </Reveal>
          </RevealGroup>

          {/* AI QUOTA & PLAN STATUS */}
          <Reveal direction="up">
            <AiUsageCard data={premiumData} />
          </Reveal>

          {/* ACTIVE CHALLENGE + MENTOR */}
          <div className="grid grid-cols-1 gap-space-lg lg:grid-cols-12">
            <Reveal direction="left" className="h-full lg:col-span-7">
              <div className="flex h-full flex-col justify-between gap-space-lg rounded-xl bg-surface-container-lowest p-space-lg shadow-[0_4px_24px_rgba(61,82,160,0.08)] transition-shadow duration-200 hover:shadow-metallic-hover md:p-space-xl">
                <div>
                  <div className="mb-space-sm flex flex-wrap items-center justify-between gap-space-sm">
                    <div className="flex items-center gap-space-xs">
                      <PulseDot sizeClass="h-2.5 w-2.5" colorClass="bg-secondary" />
                      <span className="font-jakarta text-label-pill font-bold uppercase tracking-wider text-secondary">
                        {isChallengeMastered(progress, next.challenge) ? "Review" : "In Progress"}
                      </span>
                    </div>
                    <span className="font-label-code-sm text-label-code-sm text-outline">
                      Lesson {next.module.order} • Step {next.index + 1} of {next.module.challenges.length}
                    </span>
                  </div>
                  <h2 className="mb-2 font-jakarta text-headline-md text-on-surface">{next.challenge.title}</h2>
                  <p className="mb-space-md text-body-md text-on-surface-variant">{next.challenge.objective}</p>

                  <div className="mb-space-md rounded-xl bg-surface-container-low p-space-md">
                    <div className="flex items-center gap-space-sm">
                      <Icon name="flag" className="text-[20px] text-primary" />
                      <div className="flex flex-col">
                        <span className="font-jakarta text-label-pill uppercase text-outline">Current checkpoint</span>
                        <span className="font-jakarta text-title-md text-on-surface">
                          {next.challenge.assertions.length} assertions to verify
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-xl bg-tertiary shadow-inner">
                    <div className="flex items-center justify-between bg-surface-container-highest/20 px-space-md py-2 font-label-code-sm text-body-sm text-on-tertiary-container">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-error" />
                        <span className="h-2.5 w-2.5 rounded-full bg-secondary-container" />
                        <span className="h-2.5 w-2.5 rounded-full bg-primary-fixed-dim" />
                        <span className="ml-2 text-on-tertiary">styles.css</span>
                      </div>
                      <span className="text-xs text-on-tertiary-container/70">Read-only buffer</span>
                    </div>
                    <pre className="overflow-x-auto p-space-md font-label-code-sm text-[12px] leading-relaxed text-on-tertiary">
                      <code>{next.challenge.starter.css.split("\n").slice(0, 12).join("\n")}</code>
                    </pre>
                  </div>
                </div>

                <div className="flex flex-col items-center justify-between gap-space-md pt-space-xs sm:flex-row">
                  <div className="flex items-center gap-2 text-body-sm text-on-surface-variant">
                    <Icon name="schedule" className="text-[18px] text-outline" />
                    <span>{next.module.minutes} min module · {next.module.xp} XP</span>
                  </div>
                  <Magnetic strength={6} className="w-full sm:w-auto">
                    <Link
                      to={`/workspace/${next.challenge.id}`}
                      className="flex w-full items-center justify-center gap-space-xs rounded-lg bg-primary px-space-lg py-space-sm font-jakarta text-title-md text-on-primary shadow-md transition-all duration-150 hover:-translate-y-0.5 hover:bg-secondary active:scale-[0.98] sm:w-auto"
                    >
                      <Icon name="code_blocks" className="text-[20px]" />
                      <span>Resume in Live Editor</span>
                    </Link>
                  </Magnetic>
                </div>
              </div>
            </Reveal>

            <div className="flex h-full flex-col gap-space-md lg:col-span-5">
              <Reveal direction="right" delay={0.06}>
                <div className="flex flex-col justify-between rounded-xl bg-surface-container-high/60 p-space-lg shadow-sm">
                  <div className="flex items-start gap-space-md">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-secondary font-jakarta text-body-md font-bold text-white">
                      AM
                    </div>
                    <div className="flex flex-col">
                      <span className="font-jakarta text-title-md text-on-surface">Alex Mercer</span>
                      <span className="text-body-sm text-on-surface-variant">Frontend Architect • Track Mentor</span>
                      <p className="mt-2 rounded-lg bg-surface-container-lowest/80 p-space-sm text-body-sm text-on-surface">
                        “Keep specificity scores low! Whenever chaining classes like{" "}
                        <code className="rounded bg-surface-container px-1 font-mono text-[11px]">.card.is-active</code>,
                        double-check that you aren't fighting element tags.”
                      </p>
                    </div>
                  </div>
                </div>
              </Reveal>

              <Reveal direction="up" delay={0.12} className="flex flex-1 flex-col">
                <div className="flex flex-1 flex-col justify-between rounded-xl bg-surface-container-lowest p-space-lg shadow-sm">
                  <div>
                    <div className="mb-space-sm flex items-center justify-between">
                      <span className="font-jakarta text-label-pill uppercase text-outline">Quick Cheatsheet</span>
                      <Icon name="bookmark" className="text-[18px] text-outline" />
                    </div>
                    <h3 className="mb-space-sm font-jakarta text-title-md text-on-surface">CSS Specificity Cheat</h3>
                    <RevealGroup staggerChildren={0.05} delayChildren={0.05} as="ul" className="space-y-2 text-body-sm text-on-surface-variant">
                      {[
                        { rule: "Element (h1, div)", score: "0, 0, 1", tone: "text-primary" },
                        { rule: "Class / Attribute (.btn)", score: "0, 1, 0", tone: "text-secondary" },
                        { rule: "ID Selector (#main-nav)", score: "1, 0, 0", tone: "text-on-surface" },
                      ].map((row) => (
                        <Reveal
                          key={row.rule}
                          as="li"
                          direction="up"
                          distance={24}
                          className="cc-row-slide flex items-center justify-between rounded bg-surface-container-low p-2"
                        >
                          <span>{row.rule}</span>
                          <span className={`font-label-code-sm font-semibold ${row.tone}`}>{row.score}</span>
                        </Reveal>
                      ))}
                    </RevealGroup>
                  </div>
                  <div className="flex items-center justify-between pt-space-md text-body-sm text-secondary">
                    <Magnetic strength={5}>
                      <Link to="/roadmap" className="flex items-center gap-1 font-semibold hover:underline">
                        <span>Open learning roadmap</span>
                        <Icon name="arrow_forward" className="text-[16px]" />
                      </Link>
                    </Magnetic>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>

          {/* CURRICULUM TABLE */}
          <Reveal direction="up" viewport={{ once: true, amount: 0.05, margin: "0px 0px -60px 0px" }}>
            <div className="rounded-xl bg-surface-container-lowest p-space-lg shadow-[0_4px_24px_rgba(61,82,160,0.08)] md:p-space-xl">
              <div className="mb-space-lg flex flex-col justify-between gap-space-sm sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-jakarta text-headline-md text-on-surface">Curriculum Roadmap Status</h2>
                  <p className="text-body-md text-on-surface-variant">HTML, CSS &amp; JavaScript Foundations: {CURRICULUM.length} Core Modules</p>
                </div>
                <div className="flex items-center gap-space-xs text-body-sm text-outline">
                  <Icon name="info" className="text-[18px]" />
                  <span>Passing threshold: 100% test assertions</span>
                </div>
              </div>

              <div className="w-full overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead className="border-b border-surface-container-high">
                    <tr className="bg-surface-container-low font-jakarta text-label-pill uppercase tracking-wider text-outline">
                      <th className="rounded-l-lg px-space-lg py-space-md">Module &amp; Focus</th>
                      <th className="px-space-md py-space-md">Status</th>
                      <th className="px-space-md py-space-md">Score</th>
                      <th className="px-space-md py-space-md">Assertions</th>
                      <th className="px-space-md py-space-md">Completion</th>
                      <th className="rounded-r-lg px-space-lg py-space-md text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="text-body-md text-on-surface">
                    {CURRICULUM.map((module, rowIndex) => {
                      const moduleStats = moduleProgress(progress, module);
                      const complete = isModuleComplete(progress, module);
                      const unlocked = isModuleUnlocked(progress, module);
                      const active = !complete && unlocked;
                      const lastChallenge = module.challenges[module.challenges.length - 1];
                      const firstUnfinished =
                        module.challenges.find((challenge) => !isChallengeMastered(progress, challenge)) ??
                        module.challenges[0];
                      const completedAt = progress.completed[lastChallenge.id];
                      const cellTone = unlocked ? "transition-colors" : "transition-colors opacity-60";

                      return (
                        <motion.tr
                          key={module.id}
                          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 20 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, amount: "some" }}
                          transition={
                            prefersReduced
                              ? { duration: 0.2, ease: "easeOut" }
                              : { type: "spring", stiffness: 120, damping: 16, delay: rowIndex * 0.05 }
                          }
                          className={`group/row bg-[linear-gradient(90deg,rgba(112,145,230,0.12),rgba(139,92,246,0.05))] bg-[length:0%_100%] bg-left bg-no-repeat transition-[background-size] duration-300 ease-out hover:bg-[length:100%_100%] ${
                            active ? "bg-primary-fixed/20" : ""
                          }`}
                        >
                          <td className={`px-space-lg py-space-lg ${cellTone}`}>
                            <div className="flex items-center gap-space-md">
                              <div
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-label-code-sm font-semibold ${
                                  active ? "bg-primary text-on-primary" : "bg-surface-container-high text-primary"
                                }`}
                              >
                                {module.order < 10 ? `0${module.order}` : `${module.order}`}
                              </div>
                              <div>
                                <span className={`block font-jakarta text-title-md ${active ? "text-primary" : ""}`}>
                                  {module.title}
                                </span>
                                <span className="text-body-sm text-on-surface-variant">{module.summary.slice(0, 62)}…</span>
                              </div>
                            </div>
                          </td>
                          <td className={`px-space-md py-space-lg ${cellTone}`}>
                            {complete ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-high px-space-md py-1 font-jakarta text-label-pill uppercase text-primary">
                                <Icon name="check_circle" className="text-[16px]" /> Completed
                              </span>
                            ) : active ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary-fixed px-space-md py-1 font-jakarta text-label-pill uppercase text-on-secondary-fixed">
                                <PulseDot sizeClass="h-2 w-2" colorClass="bg-secondary" /> Active
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-high px-space-md py-1 font-jakarta text-label-pill uppercase text-outline">
                                <Icon name="lock" className="text-[16px]" /> Locked
                              </span>
                            )}
                          </td>
                          <td className={`px-space-md py-space-lg ${cellTone}`}>
                            <div className="flex items-center gap-space-sm">
                              <span className={`font-bold ${active ? "text-primary" : complete ? "text-on-surface" : "text-outline"}`}>
                                {moduleStats.percent}%
                              </span>
                              <div className="w-20">
                                <AnimatedProgressBar
                                  value={moduleStats.percent}
                                  tone={active ? "secondary" : "primary"}
                                  height="h-2"
                                  shimmer={active}
                                  delay={rowIndex * 0.04}
                                />
                              </div>
                            </div>
                          </td>
                          <td className={`px-space-md py-space-lg ${cellTone}`}>
                            <span
                              className={`font-label-code-sm ${
                                active ? "font-semibold text-secondary" : complete ? "text-on-surface-variant" : "text-outline"
                              }`}
                            >
                              {moduleStats.passed} / {moduleStats.total}
                            </span>
                          </td>
                          <td className={`px-space-md py-space-lg text-body-sm text-on-surface-variant ${cellTone}`}>
                            {completedAt
                              ? new Date(completedAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
                              : active
                                ? "In Progress"
                                : `Unlocks after Module ${module.order - 1}`}
                          </td>
                          <td className={`px-space-lg py-space-lg text-right ${cellTone}`}>
                            {unlocked ? (
                              <Magnetic strength={5} className="inline-block">
                                <Link
                                  to={`/workspace/${active ? firstUnfinished.id : module.challenges[0].id}`}
                                  className={`inline-flex rounded-lg px-space-md py-1.5 font-jakarta text-body-sm transition-all duration-150 active:scale-[0.98] ${
                                    active
                                      ? "bg-primary px-space-lg text-on-primary shadow-sm hover:bg-secondary"
                                      : "text-primary hover:bg-surface-container-high"
                                  }`}
                                >
                                  {active ? "Resume" : "Review"}
                                </Link>
                              </Magnetic>
                            ) : (
                              <Icon name="lock" className="text-[20px] text-outline" />
                            )}
                          </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </Reveal>

          {/* ACHIEVEMENTS + ACTIVITY */}
          <div className="grid grid-cols-1 gap-space-lg lg:grid-cols-12">
            <Reveal direction="up" className="lg:col-span-7" viewport={{ once: true, amount: 0.08, margin: "0px 0px -60px 0px" }}>
              <div className="flex h-full flex-col justify-between rounded-xl bg-surface-container-lowest p-space-lg shadow-[0_4px_24px_rgba(61,82,160,0.08)] md:p-space-xl">
                <div>
                  <div className="mb-space-md flex items-center justify-between">
                    <div>
                      <h2 className="font-jakarta text-headline-md text-on-surface">Achievements &amp; Badges</h2>
                      <p className="text-body-md text-on-surface-variant">
                        Earn verified skill credentials as you submit clean tests
                      </p>
                    </div>
                    <span className="rounded-full bg-surface-container-high px-space-md py-1 font-jakarta text-label-pill font-bold uppercase text-primary">
                      {stats.masteredModules} of {CURRICULUM.length} Earned
                    </span>
                  </div>
                  <RevealGroup
                    staggerChildren={0.05}
                    delayChildren={0.05}
                    viewport={{ once: true, amount: 0.08, margin: "0px 0px -60px 0px" }}
                    className="mt-space-lg grid grid-cols-1 gap-space-md sm:grid-cols-2 md:grid-cols-3"
                  >
                    {BADGES.map((badge, index) => {
                      const module = CURRICULUM.find((item) => item.id === badge.module);
                      const earned = module ? isModuleComplete(progress, module) : false;
                      const moduleStats = module ? moduleProgress(progress, module) : null;
                      return (
                        <Reveal key={badge.name} direction="scale" className="h-full">
                          <div
                            className={`group flex h-full flex-col items-center rounded-xl p-space-lg text-center transition-all duration-200 hover:-translate-y-1 hover:shadow-metallic ${
                              earned
                                ? "bg-surface-container-low ring-1 ring-primary/10 hover:bg-surface-container hover:ring-primary/25"
                                : "bg-surface-container-high/30"
                            }`}
                          >
                            <div
                              className={`mb-space-sm flex h-14 w-14 items-center justify-center rounded-2xl shadow-md transition-transform duration-200 group-hover:scale-105 ${
                                earned
                                  ? "cc-badge-shine bg-gradient-to-tr from-primary to-secondary text-on-primary group-hover:scale-110 group-hover:-rotate-3"
                                  : "bg-surface-container-highest text-secondary"
                              }`}
                            >
                              <Icon name={badge.icon} className="text-[28px]" />
                            </div>
                            <span className={`font-jakarta text-title-md ${earned ? "text-on-surface" : "text-outline"}`}>
                              {badge.name}
                            </span>
                            {earned ? (
                              <span className="mt-space-sm rounded-full bg-secondary-fixed px-space-sm py-0.5 font-jakarta text-label-pill font-bold uppercase text-on-secondary-fixed">
                                Unlocked
                              </span>
                            ) : (
                              <>
                                <div className="mt-space-sm w-24">
                                  <AnimatedProgressBar value={moduleStats?.percent ?? 0} tone="secondary" height="h-1.5" />
                                </div>
                                <span className="mt-1.5 font-jakarta text-label-pill font-bold uppercase text-secondary">
                                  {moduleStats?.percent ?? 0}% complete
                                </span>
                              </>
                            )}
                            <span className="sr-only">Badge {index + 1}</span>
                          </div>
                        </Reveal>
                      );
                    })}

                    <Reveal direction="scale" className="h-full">
                      <div className="flex h-full flex-col items-center justify-center rounded-xl bg-surface-container-low/50 p-space-lg text-center transition-all duration-200 hover:-translate-y-0.5 hover:bg-surface-container-low">
                        <Icon name="workspace_premium" className="mb-1.5 text-[32px] text-outline" />
                        <span className="font-jakarta text-title-md text-on-surface-variant">Track Diploma</span>
                        <span className="mt-space-sm font-jakarta text-label-pill font-semibold uppercase text-outline">
                          {stats.percent >= 100 ? "Ready to claim" : `Unlocks at 100%`}
                        </span>
                      </div>
                    </Reveal>
                  </RevealGroup>
                </div>
              </div>
            </Reveal>

            <Reveal direction="up" delay={0.15} className="h-full lg:col-span-5">
              <div className="flex h-full flex-col justify-between rounded-xl bg-surface-container-lowest p-space-lg shadow-[0_4px_24px_rgba(61,82,160,0.08)] md:p-space-xl">
                <div>
                  <div className="mb-space-sm flex items-center justify-between">
                    <h2 className="font-jakarta text-headline-md text-on-surface">Coding Activity</h2>
                    <span className="font-label-code-sm text-on-surface-variant">Last 4 Weeks</span>
                  </div>
                  <p className="mb-space-md text-body-md text-on-surface-variant">
                    Daily test runs recorded by the in-browser compiler.
                  </p>

                  <div className="flex flex-col gap-2 rounded-xl bg-surface-container-low p-space-md">
                    <div className="flex items-center justify-between px-1 text-body-sm text-on-surface-variant">
                      <span>Mon</span>
                      <span>Wed</span>
                      <span>Fri</span>
                      <span>Sun</span>
                    </div>
                    <HeatmapGrid series={series} heatTone={heatTone} />
                    <div className="flex items-center justify-between pt-space-xs text-body-sm text-outline">
                      <span>Less active</span>
                      <div className="flex items-center gap-1.5">
                        <span className="h-3 w-3 rounded bg-surface-container" />
                        <span className="h-3 w-3 rounded bg-secondary-fixed" />
                        <span className="h-3 w-3 rounded bg-secondary-container" />
                        <span className="h-3 w-3 rounded bg-primary" />
                      </div>
                      <span>High activity</span>
                    </div>
                  </div>
                </div>

                <div className="mt-space-md flex items-center justify-between border-t-0 pt-space-md text-body-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-on-surface">{progress.runs} test executions</span>
                    <span className="text-outline">total</span>
                  </div>
                  <span className="font-jakarta text-label-pill font-bold uppercase text-secondary">
                    {streak >= 3 ? "Consistent" : "Warming up"}
                  </span>
                </div>
              </div>
            </Reveal>
          </div>

          {/* PREMIUM ANALYTICS, ADVANCED CHALLENGES & PROJECTS */}
          <Reveal direction="up" delay={0.15} viewport={{ once: true, amount: 0.1, margin: "0px 0px -60px 0px" }}>
            <AdvancedAnalyticsPanel data={premiumData} />
          </Reveal>

          <Reveal direction="up" viewport={{ once: true, amount: 0.1, margin: "0px 0px -60px 0px" }}>
            <AdvancedChallengesSection data={premiumData} />
          </Reveal>

          <Reveal direction="up" viewport={{ once: true, amount: 0.1, margin: "0px 0px -60px 0px" }}>
            <PremiumProjectsSection data={premiumData} />
          </Reveal>

          {/* HELP BAR */}
          <Reveal direction="up">
            <div className="flex flex-col items-center justify-between gap-space-md rounded-xl bg-surface-container-high/40 p-space-md md:flex-row md:p-space-lg">
              <div className="flex items-center gap-space-md">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary-fixed text-on-secondary-fixed">
                  <Icon name="lightbulb" className="text-[22px]" />
                </div>
                <div>
                  <span className="block font-jakarta text-title-md text-on-surface">
                    Need a hand with {next.challenge.title}?
                  </span>
                  <span className="text-body-sm text-on-surface-variant">
                    Open the directive panel's syntax quick-sheet, or reveal the reference solution to compare approaches.
                  </span>
                </div>
              </div>
              <div className="flex w-full items-center gap-space-sm md:w-auto">
                <Magnetic strength={5} className="w-full md:w-auto">
                  <Link
                    to={`/workspace/${next.challenge.id}`}
                    className="block w-full rounded-lg bg-surface-container-lowest px-space-md py-space-sm text-center font-jakarta text-title-md text-primary shadow-sm transition-all duration-150 hover:bg-surface-container-high active:scale-[0.98] md:w-auto"
                  >
                    Open Workspace
                  </Link>
                </Magnetic>
                <Magnetic strength={5} className="w-full md:w-auto">
                  <Link
                    to="/pricing"
                    className="block w-full rounded-lg bg-primary px-space-md py-space-sm text-center font-jakarta text-title-md text-on-primary shadow-sm transition-all duration-150 hover:bg-secondary active:scale-[0.98] md:w-auto"
                  >
                    Plans
                  </Link>
                </Magnetic>
              </div>
            </div>
          </Reveal>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export function Roadmap() {
  const { user, cloudSync } = useStore();
  const premiumData = usePremiumData();
  if (!user) return null;

  const progress = user.progress;
  const stats = overallStats(progress);
  const series = activitySeries(progress.activity, 7);
  const maxRuns = Math.max(1, ...series.map((day) => day.count));
  const active = CURRICULUM.find((module) => !isModuleComplete(progress, module) && isModuleUnlocked(progress, module));
  const next = nextChallenge(progress);
  const remainingMinutes = CURRICULUM.reduce((sum, module) => {
    const moduleStats = moduleProgress(progress, module);
    return sum + Math.round(module.minutes * (1 - moduleStats.percent / 100));
  }, 0);

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <SiteHeader />
      <main className="relative flex-1 overflow-x-clip">
        <AmbientBackground driftDuration={30} showCursor={false} />
        <div className="relative z-10 mx-auto w-full max-w-7xl px-margin py-space-xl md:px-margin-desktop">
          <Reveal direction="up" trigger="mount">
            <div className="mb-space-lg flex flex-wrap items-center justify-between gap-space-sm">
              <SectionLabel className="text-primary">Curriculum Track • Core Path 01</SectionLabel>
              <span className="font-label-code-sm text-[11px] uppercase tracking-wider text-outline">
                Track_ID: FED-2025-V1 • EST_HOURS: 2.2H
              </span>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 gap-space-xl lg:grid-cols-12">
            <div className="lg:col-span-8">
              <Reveal direction="up" trigger="mount" delay={0.06}>
                <h1 className="font-jakarta text-[30px] font-extrabold leading-[40px] tracking-[-0.025em] text-primary md:text-[40px] md:leading-[50px]">
                  Web Development Learning Roadmap
                </h1>
                <p className="mt-space-sm max-w-xl text-body-md text-on-surface-variant">
                  Master HTML5 &amp; CSS3 step-by-step with interactive coding challenges, live rendered workspaces, and
                  automated verification.
                </p>
              </Reveal>

              {/* Overall status (mobile placement) */}
              <Reveal direction="scale" delay={0.08} className="lg:hidden">
                <div className="mt-space-lg rounded-xl bg-surface-container-lowest p-space-lg shadow-metallic">
                  <div className="flex items-center justify-between">
                    <span className="font-jakarta text-label-pill uppercase tracking-wider text-outline">
                      Overall track status
                    </span>
                    <span className="font-label-code-sm font-semibold text-primary">
                      <CountUp value={stats.modulePercent} suffix="% Complete" duration={1.1} />
                    </span>
                  </div>
                  <p className="mt-1 font-jakarta text-headline-sm text-on-surface">
                    {stats.masteredModules} of {CURRICULUM.length} Lessons Mastered
                  </p>
                  <AnimatedProgressBar
                    value={stats.modulePercent}
                    className="mt-3"
                    tone="gradient"
                    height="h-2"
                    shimmer={stats.modulePercent > 0 && stats.modulePercent < 100}
                  />
                </div>
              </Reveal>

              <RoadmapTimeline progress={progress} activeId={active?.id} />

              <Reveal direction="scale">
                <div className="mt-space-lg flex flex-col items-center justify-between gap-space-md rounded-xl bg-surface-container-lowest p-space-md shadow-sm md:flex-row md:p-space-lg">
                  <div className="flex items-center gap-space-md">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-fixed text-primary">
                      <Icon name="code_blocks" className="text-[22px]" />
                    </div>
                    <div>
                      <span className="block font-jakarta text-title-md font-semibold text-on-surface">
                        Ready to continue {active ? `Lesson ${active.order}` : "the track"}?
                      </span>
                      <span className="text-body-sm text-on-surface-variant">
                        Your playground code for {next.challenge.title} is saved{" "}
                        {cloudSync ? "to your account." : "in this browser."}
                      </span>
                    </div>
                  </div>
                  <Link
                    to={`/workspace/${next.challenge.id}`}
                    className="w-full rounded-lg bg-primary px-space-lg py-2.5 text-center font-jakarta text-title-md font-semibold text-on-primary shadow-md transition-all duration-150 hover:-translate-y-0.5 hover:bg-secondary active:scale-[0.98] md:w-auto"
                  >
                    Open Workspace IDE
                  </Link>
                </div>
              </Reveal>
            </div>

            {/* RIGHT RAIL */}
            <RevealGroup
              staggerChildren={0.1}
              delayChildren={0.05}
              viewport={{ once: true, amount: 0.08, margin: "0px 0px -60px 0px" }}
              className="flex flex-col gap-space-lg lg:col-span-4"
            >
              <Reveal direction="scale">
                <PersonalizedRoadmapPanel data={premiumData} />
              </Reveal>

              <Reveal direction="scale">
                <div className="rounded-xl bg-surface-container-lowest p-space-lg shadow-metallic">
                  <div className="flex items-center justify-between">
                    <span className="font-jakarta text-label-pill uppercase tracking-wider text-outline">
                      Overall track status
                    </span>
                    <span className="font-label-code-sm font-semibold text-primary">
                      <CountUp value={stats.modulePercent} suffix="% Complete" duration={1.1} />
                    </span>
                  </div>
                  <p className="mt-1 font-jakarta text-headline-sm text-on-surface">
                    {stats.masteredModules} of {CURRICULUM.length} Lessons Mastered
                  </p>
                  <AnimatedProgressBar
                    value={stats.modulePercent}
                    className="mt-3"
                    tone="secondary"
                    height="h-2"
                    shimmer={stats.modulePercent > 0 && stats.modulePercent < 100}
                  />
                  <div className="mt-space-md flex items-center justify-between text-body-sm text-on-surface-variant">
                    <span className="flex items-center gap-1">
                      <Icon name="schedule" className="text-[16px] text-outline" /> Est. remaining: {remainingMinutes} min
                    </span>
                    <span className="flex items-center gap-1">
                      <Icon name="military_tech" className="text-[16px] text-secondary" /> {stats.solvedChallenges}/
                      {stats.totalChallenges} labs
                    </span>
                  </div>
                </div>
              </Reveal>

              <Reveal direction="scale">
                <div className="group rounded-xl bg-surface-container-lowest p-space-lg shadow-metallic transition-shadow duration-200 hover:shadow-metallic-hover">
                  <div className="flex items-center justify-between">
                    <span className="font-jakarta text-label-pill uppercase tracking-wider text-outline">
                      Track Credential
                    </span>
                    <Pill tone="neutral" className="bg-surface-container-high">
                      {stats.modulePercent >= 100 ? "Unlocked" : `Locked • ${stats.modulePercent}%`}
                    </Pill>
                  </div>

                  <div className="relative mt-space-md overflow-hidden rounded-xl bg-gradient-to-br from-primary-fixed via-surface-container to-secondary-fixed p-space-lg">
                    <div className="grid-fade absolute inset-0 opacity-40" />
                    <div className="relative flex flex-col items-center text-center">
                      <div className="cc-badge-shine flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-primary to-secondary text-white shadow-lg transition-transform duration-300 group-hover:scale-105">
                        <Icon name="workspace_premium" className="text-[32px]" />
                      </div>
                      <span className="mt-3 font-jakarta text-title-md font-extrabold tracking-tight text-primary">
                        Verified HTML, CSS &amp; JavaScript
                      </span>
                      <span className="font-label-pill text-[10px] font-bold uppercase tracking-[0.18em] text-primary/70">
                        Foundations Badge
                      </span>
                      <span className="mt-2 font-label-code-sm text-[10px] text-primary/50">HASH: #UNI-092-2025</span>
                    </div>
                  </div>

                  <p className="mt-space-md font-jakarta text-title-md text-on-surface">Milestone Credential</p>
                  <p className="mt-1 text-body-sm leading-relaxed text-on-surface-variant">
                    Complete all {CURRICULUM.length} modules to earn your Verified HTML, CSS &amp; JavaScript Foundations Badge and publishable
                    portfolio credential.
                  </p>
                  <div className="mt-space-md flex items-center justify-between border-t border-surface-container-high pt-space-sm text-body-sm">
                    <span className="text-on-surface-variant">
                      Required: {stats.masteredModules} / {CURRICULUM.length} Complete
                    </span>
                    <span className="font-semibold text-secondary">
                      {CURRICULUM.length - stats.masteredModules} Left
                    </span>
                  </div>
                </div>
              </Reveal>

              <Reveal direction="up" delay={0.15}>
                <div className="rounded-xl bg-surface-container-lowest p-space-lg shadow-metallic">
                  <div className="flex items-center justify-between">
                    <span className="font-jakarta text-title-md font-semibold text-on-surface">Learning Velocity</span>
                    <Icon name="trending_up" className="text-[20px] text-primary" />
                  </div>
                  <VelocityChart series={series} maxRuns={maxRuns} />
                  <div className="mt-space-md space-y-2 text-body-sm">
                    {[
                      ["Completed Code Exercises", `${stats.solvedChallenges} / ${stats.totalChallenges}`],
                      ["Live Console Verifications", `${stats.percent}% Passed`],
                      ["Active Coding Streak", `${computeStreak(progress.activity)} Days 🔥`],
                    ].map(([label, value]) => (
                      <div key={label} className="flex items-center justify-between">
                        <span className="text-on-surface-variant">{label}</span>
                        <span className="font-semibold text-on-surface">{value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </Reveal>

              <Reveal direction="up" delay={0.12}>
                <div className="rounded-xl bg-surface-container-low p-space-lg">
                  <div className="flex items-center gap-2">
                    <Icon name="menu_book" className="text-[20px] text-primary" />
                    <span className="font-jakarta text-title-md font-semibold text-on-surface">Fast Track Docs</span>
                  </div>
                  <p className="mt-1 text-body-sm text-on-surface-variant">
                    Instant references available within your IDE console panel while solving challenges.
                  </p>
                  <RevealGroup staggerChildren={0.05} delayChildren={0.05} className="mt-space-md flex flex-col gap-2">
                    {[
                      "HTML5 Standard Elements Cheat Sheet",
                      "CSS Specificity Calculator & Matrix",
                      "Box Model Visualizer Debug Tool",
                    ].map((doc) => (
                      <Reveal
                        key={doc}
                        direction="up"
                        distance={24}
                        className="cc-row-slide flex items-center justify-between gap-2 rounded-lg bg-surface-container-lowest/75 px-space-md py-2.5 text-body-sm text-on-surface-variant"
                      >
                        <span>{doc}</span>
                        <span className="shrink-0 rounded-full bg-surface-container px-2 py-0.5 font-label-pill text-[10px] font-semibold uppercase tracking-wide text-outline">
                          Coming soon
                        </span>
                      </Reveal>
                    ))}
                  </RevealGroup>
                </div>
              </Reveal>
            </RevealGroup>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
