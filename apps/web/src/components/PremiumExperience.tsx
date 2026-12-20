import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import {
  ADVANCED_CHALLENGE_CATALOG,
  DEFAULT_AI_FREE_DAILY_LIMIT,
  DEFAULT_AI_PRO_DAILY_LIMIT,
  PREMIUM_PROJECT_CATALOG,
  type AdvancedChallengesResponse,
  type AiStatusResponse,
  type DetailedAnalyticsResponse,
  type EntitlementsResponse,
  type PersonalizedRoadmapResponse,
  type PremiumProjectsResponse,
} from "@codecraft/shared";
import { api } from "../lib/api";
import { useAiTutorContext } from "../lib/ai-context";
import {
  buildLocalAdvancedChallenges,
  buildLocalDetailedAnalytics,
  buildLocalPersonalizedRoadmap,
  buildLocalPremiumProjects,
  loadCompletedProjectSteps,
  saveCompletedProjectSteps,
} from "../lib/premium-local";
import { useStore } from "../lib/store";
import { Icon, Pill } from "./ui";
import { AnimatedProgressBar, CountUp, PulseDot } from "./motion";
import {
  AiUsageCardSkeleton,
  AnalyticsPanelSkeleton,
  EmptyStateCard,
  InlineErrorCard,
  PersonalizedRoadmapSkeleton,
  SkeletonCrossfade,
  useSkeletonGate,
} from "./skeleton";

interface CachedPremiumPayload {
  entitlements: EntitlementsResponse | null;
  aiStatus: AiStatusResponse | null;
  analytics: DetailedAnalyticsResponse | null;
  roadmap: PersonalizedRoadmapResponse | null;
  advancedChallenges: AdvancedChallengesResponse | null;
  projects: PremiumProjectsResponse | null;
}

// Module-level cache keyed by user + sync mode so route revisits render
// immediately without flashing skeletons again.
const premiumCache = new Map<string, CachedPremiumPayload>();

export interface PremiumDataState {
  loading: boolean;
  hasCachedData: boolean;
  isPro: boolean;
  entitlements: EntitlementsResponse | null;
  aiStatus: AiStatusResponse | null;
  analytics: DetailedAnalyticsResponse | null;
  roadmap: PersonalizedRoadmapResponse | null;
  advancedChallenges: AdvancedChallengesResponse | null;
  projects: PremiumProjectsResponse | null;
  error: string | null;
  reload: () => void;
}

export function usePremiumData(): PremiumDataState {
  const { user, cloudSync } = useStore();
  const cacheKey = user ? `${user.id}:${cloudSync ? "cloud" : "local"}` : null;
  const cached = cacheKey ? premiumCache.get(cacheKey) ?? null : null;

  const [loading, setLoading] = useState<boolean>(() => Boolean(user && !cached));
  const [entitlements, setEntitlements] = useState<EntitlementsResponse | null>(
    () => cached?.entitlements ?? null
  );
  const [aiStatus, setAiStatus] = useState<AiStatusResponse | null>(() => cached?.aiStatus ?? null);
  const [analytics, setAnalytics] = useState<DetailedAnalyticsResponse | null>(
    () => cached?.analytics ?? null
  );
  const [roadmap, setRoadmap] = useState<PersonalizedRoadmapResponse | null>(
    () => cached?.roadmap ?? null
  );
  const [advancedChallenges, setAdvancedChallenges] = useState<AdvancedChallengesResponse | null>(
    () => cached?.advancedChallenges ?? null
  );
  const [projects, setProjects] = useState<PremiumProjectsResponse | null>(
    () => cached?.projects ?? null
  );
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (options?: { force?: boolean }) => {
      if (!user || !cacheKey) return;
      const existing = premiumCache.get(cacheKey);
      if (existing && !options?.force) {
        setEntitlements(existing.entitlements);
        setAiStatus(existing.aiStatus);
        setAnalytics(existing.analytics);
        setRoadmap(existing.roadmap);
        setAdvancedChallenges(existing.advancedChallenges);
        setProjects(existing.projects);
        setLoading(false);
        setError(null);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        if (!cloudSync) {
          const plan = user.plan;
          const limit = plan === "pro" ? DEFAULT_AI_PRO_DAILY_LIMIT : DEFAULT_AI_FREE_DAILY_LIMIT;
          const now = new Date();
          const nextEntitlements: EntitlementsResponse = {
            plan,
            aiDailyLimit: limit,
            billingAvailable: false,
            features: {
              core_curriculum: true,
              basic_analytics: true,
              ai_tutor: true,
              ai_code_review: plan === "pro",
              personalized_roadmap: plan === "pro",
              advanced_challenges: plan === "pro",
              premium_projects: plan === "pro",
              detailed_analytics: plan === "pro",
            },
            aiQuota: {
              dateUtc: now.toISOString().slice(0, 10),
              usedToday: 0,
              dailyLimit: limit,
              remainingToday: limit,
              resetsAt: new Date(
                Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
              ).toISOString(),
            },
          };
          const nextAiStatus: AiStatusResponse = {
            configured: false,
            provider: null,
            model: null,
            reason: "Local preview mode: sign in with a cloud account to use CodeCraft Buddy.",
          };
          const nextAnalytics = plan === "pro" ? buildLocalDetailedAnalytics(plan, user.progress) : null;
          const nextRoadmap = plan === "pro" ? buildLocalPersonalizedRoadmap(plan, user.progress) : null;
          const nextAdv = buildLocalAdvancedChallenges(plan);
          const nextProjects = plan === "pro" ? buildLocalPremiumProjects(plan) : null;

          setEntitlements(nextEntitlements);
          setAiStatus(nextAiStatus);
          setAnalytics(nextAnalytics);
          setRoadmap(nextRoadmap);
          setAdvancedChallenges(nextAdv);
          setProjects(nextProjects);
          premiumCache.set(cacheKey, {
            entitlements: nextEntitlements,
            aiStatus: nextAiStatus,
            analytics: nextAnalytics,
            roadmap: nextRoadmap,
            advancedChallenges: nextAdv,
            projects: nextProjects,
          });
          return;
        }

        const [entRes, statusRes, advRes] = await Promise.allSettled([
          api.getEntitlements(),
          api.getAiStatus(),
          api.getAdvancedChallenges(),
        ]);

        let serverPlan = user.plan;
        let nextEntitlements: EntitlementsResponse | null = null;
        if (entRes.status === "fulfilled") {
          nextEntitlements = entRes.value;
          setEntitlements(nextEntitlements);
          serverPlan = entRes.value.plan;
        } else {
          setError("Could not load plan entitlements.");
        }

        const nextAiStatus = statusRes.status === "fulfilled" ? statusRes.value : null;
        if (nextAiStatus) setAiStatus(nextAiStatus);

        const nextAdv = advRes.status === "fulfilled" ? advRes.value : null;
        if (nextAdv) setAdvancedChallenges(nextAdv);

        let nextAnalytics: DetailedAnalyticsResponse | null = null;
        let nextRoadmap: PersonalizedRoadmapResponse | null = null;
        let nextProjects: PremiumProjectsResponse | null = null;

        if (serverPlan === "pro") {
          const [analyticsRes, roadmapRes, projectsRes] = await Promise.allSettled([
            api.getDetailedAnalytics(),
            api.getPersonalizedRoadmap(),
            api.getPremiumProjects(),
          ]);
          nextAnalytics = analyticsRes.status === "fulfilled" ? analyticsRes.value : null;
          nextRoadmap = roadmapRes.status === "fulfilled" ? roadmapRes.value : null;
          nextProjects = projectsRes.status === "fulfilled" ? projectsRes.value : null;
        }

        setAnalytics(nextAnalytics);
        setRoadmap(nextRoadmap);
        setProjects(nextProjects);

        if (nextEntitlements) {
          premiumCache.set(cacheKey, {
            entitlements: nextEntitlements,
            aiStatus: nextAiStatus,
            analytics: nextAnalytics,
            roadmap: nextRoadmap,
            advancedChallenges: nextAdv,
            projects: nextProjects,
          });
        }
      } finally {
        setLoading(false);
      }
    },
    [cacheKey, cloudSync, user]
  );

  useEffect(() => {
    void load();
  }, [load]);

  const isPro = (entitlements?.plan ?? user?.plan ?? "free") === "pro";
  const hasCachedData = Boolean(cacheKey && premiumCache.has(cacheKey));

  return {
    loading,
    hasCachedData,
    isPro,
    entitlements,
    aiStatus,
    analytics,
    roadmap,
    advancedChallenges,
    projects,
    error,
    reload: () => void load({ force: true }),
  };
}

export function PremiumBadge({ label = "Pro" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#233a87] to-[#5a79d1] px-2.5 py-0.5 font-jakarta text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
      <Icon name="workspace_premium" className="text-[12px]" />
      {label}
    </span>
  );
}

export function AiUsageCard({ data }: { data: PremiumDataState }) {
  const { requestOpenTutor } = useAiTutorContext();
  const { isPro, entitlements, aiStatus, loading, error, reload } = data;
  const { showSkeleton, timedOut } = useSkeletonGate({
    loading,
    hasData: Boolean(entitlements),
  });
  const dailyLimit =
    entitlements?.aiDailyLimit ?? (isPro ? DEFAULT_AI_PRO_DAILY_LIMIT : DEFAULT_AI_FREE_DAILY_LIMIT);
  const remaining = entitlements?.aiQuota.remainingToday ?? dailyLimit;
  const used = entitlements?.aiQuota.usedToday ?? 0;
  const pct = dailyLimit > 0 ? Math.min(100, Math.round((remaining / dailyLimit) * 100)) : 0;

  return (
    <SkeletonCrossfade
      crossfadeKey="ai-usage"
      loading={showSkeleton}
      skeleton={<AiUsageCardSkeleton />}
    >
      {timedOut || (error && !entitlements) ? (
        <InlineErrorCard
          message={timedOut ? "Loading AI quota took too long. Please retry." : (error ?? undefined)}
          onRetry={reload}
        />
      ) : (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-outline-variant/40 bg-gradient-to-r from-surface-container-lowest via-surface-container-lowest to-primary-fixed/30 p-space-lg shadow-metallic md:flex-row md:items-center">
          <div className="flex min-w-0 flex-1 items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#233a87] to-[#7091e6] text-white shadow-sm">
              <Icon name="smart_toy" className="text-[22px]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-jakarta text-title-md font-bold text-on-surface">
                  CodeCraft Buddy Quota
                </h2>
                {isPro ? <PremiumBadge label="Pro · 50/day" /> : <Pill tone="neutral">Free · {dailyLimit}/day</Pill>}
                {aiStatus?.configured && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-500/20">
                    <PulseDot sizeClass="h-1.5 w-1.5" colorClass="bg-emerald-500" />
                    Groq live
                  </span>
                )}
              </div>
              <p className="mt-1 text-body-sm text-on-surface-variant">
                <strong className="font-semibold text-primary">
                  {remaining} of {dailyLimit}
                </strong>{" "}
                AI Tutor requests remaining today ({used} used · resets midnight UTC).
                {isPro
                  ? " AI Code Review is unlocked."
                  : ` Upgrade to Pro for ${DEFAULT_AI_PRO_DAILY_LIMIT}/day & AI Code Review.`}
              </p>
              <div className="mt-2.5 max-w-sm">
                <AnimatedProgressBar value={pct} tone="gradient" height="h-1.5" shimmer={pct > 0 && pct < 100} />
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => requestOpenTutor(isPro ? "review" : "hint")}
              className="primary-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-jakarta text-body-sm font-semibold text-white transition-all hover:-translate-y-0.5 active:scale-[0.98]"
            >
              <Icon name={isPro ? "rate_review" : "chat"} className="text-[16px]" />
              {isPro ? "AI Code Review" : "Ask Buddy"}
            </button>
            {!isPro && (
              <Link
                to="/pricing"
                className="inline-flex items-center gap-1 rounded-xl border border-outline-variant/60 bg-white px-3.5 py-2 font-jakarta text-body-sm font-semibold text-primary transition-colors hover:bg-surface-container-low"
              >
                Compare plans
              </Link>
            )}
          </div>
        </div>
      )}
    </SkeletonCrossfade>
  );
}

export function AdvancedAnalyticsPanel({ data }: { data: PremiumDataState }) {
  const { isPro, analytics, loading, error, reload } = data;
  const { showSkeleton, timedOut } = useSkeletonGate({
    loading: isPro && loading,
    hasData: Boolean(analytics),
  });
  const prefersReduced = useReducedMotion();
  const chartRef = useRef<HTMLDivElement | null>(null);
  const chartInView = useInView(chartRef, { once: true, amount: "some" });
  const series = analytics?.activityLast30Days ?? [];
  const maxCount = Math.max(1, ...series.map((d) => d.count));

  if (!isPro) {
    const previewBars = [2, 4, 3, 6, 5, 8, 4, 7, 9, 6, 5, 10, 7, 8, 12];
    return (
      <section className="relative overflow-hidden rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-space-lg shadow-metallic md:p-space-xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-jakarta text-headline-md text-on-surface">
                Advanced Analytics Dashboard
              </h2>
              <PremiumBadge />
            </div>
            <p className="mt-1 text-body-sm text-on-surface-variant">
              30-day practice velocity, runs per active day, and per-challenge assertion accuracy.
            </p>
          </div>
          <Link
            to="/pricing"
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 font-jakarta text-body-sm font-semibold text-white transition-colors hover:bg-secondary"
          >
            <Icon name="lock_open" className="text-[16px]" />
            Unlock Pro Insights
          </Link>
        </div>

        <div className="relative mt-space-lg overflow-hidden rounded-xl bg-surface-container-low p-space-lg">
          <div className="pointer-events-none select-none blur-[3px] opacity-65" aria-hidden="true">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {["Active Days", "Avg Runs / Day", "Solved Labs", "Best Streak"].map((label) => (
                <div key={label} className="rounded-lg bg-white p-3">
                  <span className="text-[10px] font-semibold uppercase text-outline">{label}</span>
                  <p className="mt-1 font-jakarta text-headline-sm font-bold text-primary">—</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex h-24 items-end gap-2">
              {previewBars.map((val, idx) => (
                <div
                  key={idx}
                  className="flex-1 rounded-t bg-gradient-to-t from-primary to-secondary-container"
                  style={{ height: `${val * 7}px` }}
                />
              ))}
            </div>
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-surface-container-lowest/45 px-4 text-center backdrop-blur-[1px]">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#233a87] to-[#7091e6] text-white shadow-md">
              <Icon name="insights" className="text-[22px]" />
            </span>
            <p className="mt-2 font-jakarta text-title-md font-bold text-on-surface">
              Track your real learning velocity
            </p>
            <p className="mt-1 max-w-md text-body-sm text-on-surface-variant">
              Pro unlocks 30-day trends, challenge accuracy breakdowns, and active-day pacing metrics.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-secondary/25 bg-surface-container-lowest p-space-lg shadow-metallic md:p-space-xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-jakarta text-headline-md text-on-surface">
              Advanced Analytics Dashboard
            </h2>
            <PremiumBadge label="Pro Active" />
          </div>
          <p className="mt-1 text-body-sm text-on-surface-variant">
            30-day coding trend, consistency metrics, and assertion accuracy per challenge.
          </p>
        </div>
      </div>

      <SkeletonCrossfade
        crossfadeKey="analytics-panel"
        loading={showSkeleton}
        skeleton={<AnalyticsPanelSkeleton />}
      >
        {timedOut || (error && !analytics) ? (
          <InlineErrorCard
            className="mt-space-lg"
            message={timedOut ? "Loading analytics took too long. Please retry." : "Detailed analytics are temporarily unavailable."}
            onRetry={reload}
          />
        ) : analytics ? (
          <>
          <div className="mt-space-lg grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Active Days", num: analytics.totals.activeDays, decimals: 0, icon: "calendar_today" },
              {
                label: "Avg Runs / Day",
                num: analytics.totals.averageRunsPerActiveDay,
                decimals: Number.isInteger(analytics.totals.averageRunsPerActiveDay) ? 0 : 1,
                icon: "speed",
              },
              {
                label: "Completed Labs",
                num: analytics.totals.completedChallenges,
                decimals: 0,
                icon: "verified",
              },
              {
                label: "Practice Hours",
                num: Number((analytics.totals.seconds / 3600).toFixed(1)),
                decimals: 1,
                icon: "schedule",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-surface-container-high bg-surface-container-low p-space-md"
              >
                <div className="flex items-center justify-between text-outline">
                  <span className="font-jakarta text-[10px] font-bold uppercase tracking-wider">
                    {item.label}
                  </span>
                  <Icon name={item.icon} className="text-[16px] text-secondary" />
                </div>
                <p className="mt-1.5 font-jakarta text-headline-sm font-bold text-on-surface">
                  <CountUp value={item.num} decimals={item.decimals} duration={1.1} />
                </p>
              </div>
            ))}
          </div>

          <div className="mt-space-lg rounded-xl bg-surface-container-low p-space-md">
            <div className="mb-2 flex items-center justify-between text-body-sm">
              <span className="font-jakarta font-semibold text-on-surface">
                Last 30 Days Activity
              </span>
              <span className="font-mono text-[11px] text-outline">
                Peak: {Math.max(0, ...series.map((d) => d.count))} runs/day
              </span>
            </div>
            <div ref={chartRef} className="flex h-28 items-end gap-[3px] sm:gap-1" role="img" aria-label="30-day activity bar chart">
              {series.map((day, idx) => {
                const heightPx = day.count === 0 ? 4 : Math.max(10, Math.round((day.count / maxCount) * 96));
                return (
                  <motion.div
                    key={day.date}
                    title={`${day.date}: ${day.count} run${day.count === 1 ? "" : "s"}`}
                    initial={prefersReduced ? false : { scaleY: 0 }}
                    animate={prefersReduced || chartInView ? { scaleY: 1 } : { scaleY: 0 }}
                    transition={
                      prefersReduced
                        ? { duration: 0 }
                        : { duration: 0.65, ease: [0.22, 1, 0.36, 1], delay: Math.min(idx * 0.018, 0.45) }
                    }
                    className={`origin-bottom flex-1 rounded-t transition-opacity hover:opacity-80 ${
                      day.count === 0
                        ? "bg-surface-container-highest"
                        : "bg-gradient-to-t from-primary to-secondary"
                    }`}
                    style={{ height: `${heightPx}px` }}
                  />
                );
              })}
            </div>
            <div className="mt-2 flex justify-between font-mono text-[10px] text-outline">
              <span>{series[0]?.date ?? ""}</span>
              <span>Today</span>
            </div>
          </div>

          <div className="mt-space-lg">
            <h3 className="font-jakarta text-title-md font-semibold text-on-surface">
              Challenge Accuracy Breakdown
            </h3>
            {analytics.challengeAccuracy.length === 0 ? (
              <EmptyStateCard
                icon="analytics"
                title="No accuracy data yet"
                description="Run your first challenge tests in the workspace to populate accuracy insights."
                className="mt-3"
              />
            ) : (
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {analytics.challengeAccuracy.slice(0, 9).map((row) => (
                  <Link
                    key={row.challengeId}
                    to={`/workspace/${row.challengeId}`}
                    className="flex items-center justify-between rounded-xl border border-surface-container-high bg-surface-container-low/70 px-3.5 py-2.5 text-body-sm transition-all hover:border-secondary/40 hover:bg-surface-container-low"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-mono text-[12px] font-semibold text-primary">
                        {row.challengeId}
                      </p>
                      <p className="text-[11px] text-on-surface-variant">
                        {row.passed} passed {row.completedAt ? "· Completed" : "· In progress"}
                      </p>
                    </div>
                    <Icon
                      name={row.completedAt ? "check_circle" : "play_arrow"}
                      filled={Boolean(row.completedAt)}
                      className={`shrink-0 text-[18px] ${
                        row.completedAt ? "text-emerald-600" : "text-secondary"
                      }`}
                    />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </>
        ) : (
          <InlineErrorCard
            className="mt-space-md"
            message="Detailed analytics are temporarily unavailable. Please try refreshing."
            onRetry={reload}
          />
        )}
      </SkeletonCrossfade>
    </section>
  );
}

export function PersonalizedRoadmapPanel({ data }: { data: PremiumDataState }) {
  const { isPro, roadmap, loading, error, reload } = data;
  const { showSkeleton, timedOut } = useSkeletonGate({
    loading: isPro && loading,
    hasData: Boolean(roadmap),
  });
  const { requestOpenTutor } = useAiTutorContext();

  const priorityTone = (priority: "high" | "medium" | "low") => {
    if (priority === "high") return "bg-error-container/70 text-on-error-container";
    if (priority === "medium") return "bg-secondary-fixed text-on-secondary-fixed";
    return "bg-surface-container-high text-on-surface-variant";
  };

  if (!isPro) {
    return (
      <div className="rounded-2xl border border-outline-variant/50 bg-gradient-to-br from-surface-container-lowest to-secondary-fixed/25 p-space-lg shadow-metallic">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Icon name="route" className="text-[20px] text-primary" />
            <span className="font-jakarta text-title-md font-bold text-on-surface">
              Personalized Roadmap
            </span>
          </div>
          <PremiumBadge />
        </div>
        <p className="mt-2 text-body-sm leading-relaxed text-on-surface-variant">
          Get prioritized next steps tailored to your partially solved labs, streak consistency, and
          completed assertions.
        </p>
        <div className="mt-3 space-y-2 opacity-70" aria-hidden="true">
          <div className="flex items-center gap-2 rounded-lg bg-surface-container-low px-3 py-2 text-[12px] text-on-surface-variant">
            <Icon name="lock" className="text-[14px] text-outline" />
            High-priority unfinished assertion focus
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-surface-container-low px-3 py-2 text-[12px] text-on-surface-variant">
            <Icon name="lock" className="text-[14px] text-outline" />
            Weekly pacing &amp; AI review cadence
          </div>
        </div>
        <Link
          to="/pricing"
          className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 font-jakarta text-body-sm font-semibold text-white transition-colors hover:bg-secondary"
        >
          Unlock Personalized Roadmap
          <Icon name="arrow_forward" className="text-[16px]" />
        </Link>
      </div>
    );
  }

  return (
    <SkeletonCrossfade
      crossfadeKey="personalized-roadmap"
      loading={showSkeleton}
      skeleton={<PersonalizedRoadmapSkeleton />}
    >
      <div className="rounded-2xl border border-secondary/30 bg-surface-container-lowest p-space-lg shadow-metallic">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Icon name="auto_awesome" className="text-[20px] text-secondary" />
            <span className="font-jakarta text-title-md font-bold text-on-surface">
              Your Personalized Focus
            </span>
          </div>
          <PremiumBadge label="Pro" />
        </div>

        {timedOut || (error && !roadmap) ? (
          <InlineErrorCard
            className="mt-3"
            message={timedOut ? "Recommendations took too long to load." : "Could not load recommendations right now."}
            onRetry={reload}
          />
        ) : roadmap ? (
          roadmap.focusAreas.length === 0 ? (
            <EmptyStateCard
              icon="route"
              title="All caught up"
              description="Complete a few more workspace runs to generate tailored focus recommendations."
              className="mt-3"
            />
          ) : (
            <>
              <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-on-surface-variant">
                <span className="rounded-full bg-surface-container-low px-2.5 py-1 font-medium">
                  {roadmap.statsSummary.completedChallenges} completed
                </span>
                <span className="rounded-full bg-surface-container-low px-2.5 py-1 font-medium">
                  {roadmap.statsSummary.totalRuns} runs
                </span>
                <span className="rounded-full bg-surface-container-low px-2.5 py-1 font-medium">
                  {roadmap.statsSummary.practiceHours}h practice
                </span>
              </div>

              <div className="mt-space-md space-y-2.5">
                {roadmap.focusAreas.map((area) => (
                  <div
                    key={area.id}
                    className="rounded-xl border border-surface-container-high bg-surface-container-low/70 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-jakarta text-body-sm font-bold text-on-surface">{area.title}</p>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 font-jakarta text-[9px] font-bold uppercase ${priorityTone(
                          area.priority
                        )}`}
                      >
                        {area.priority}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] leading-relaxed text-on-surface-variant">
                      {area.reason}
                    </p>
                    {area.id === "deepen-review" && (
                      <button
                        type="button"
                        onClick={() => requestOpenTutor("review")}
                        className="mt-2 inline-flex items-center gap-1 font-jakarta text-[11px] font-semibold text-secondary hover:underline"
                      >
                        Open AI Code Review
                        <Icon name="arrow_forward" className="text-[13px]" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </>
          )
        ) : (
          <EmptyStateCard
            icon="auto_awesome"
            title="Generating recommendations"
            description="Your focus plan will appear shortly."
            className="mt-3"
          />
        )}
      </div>
    </SkeletonCrossfade>
  );
}

export function AdvancedChallengesSection({ data }: { data: PremiumDataState }) {
  const { isPro } = data;

  return (
    <section className="rounded-2xl bg-surface-container-lowest p-space-lg shadow-metallic md:p-space-xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-jakarta text-headline-md text-on-surface">
              Advanced Coding Challenges
            </h2>
            {isPro ? (
              <PremiumBadge label="All 6 Unlocked" />
            ) : (
              <Pill tone="secondary">2 Free Previews · 4 Pro</Pill>
            )}
          </div>
          <p className="mt-1 text-body-sm text-on-surface-variant">
            Modern CSS architecture, async JavaScript, and capstone labs mapped to the live IDE.
          </p>
        </div>
        {!isPro && (
          <Link
            to="/pricing"
            className="inline-flex items-center gap-1 font-jakarta text-body-sm font-semibold text-primary hover:text-secondary"
          >
            See Pro benefits
            <Icon name="arrow_forward" className="text-[16px]" />
          </Link>
        )}
      </div>

      <div className="mt-space-lg grid grid-cols-1 gap-space-md md:grid-cols-2 lg:grid-cols-3">
        {ADVANCED_CHALLENGE_CATALOG.map((item) => {
          const unlocked = isPro || item.previewFree;
          return (
            <div
              key={item.id}
              className={`flex flex-col justify-between rounded-xl border p-space-md transition-all ${
                unlocked
                  ? "border-surface-container-high bg-surface-container-low/60 hover:-translate-y-0.5 hover:border-secondary/40 hover:shadow-sm"
                  : "border-outline-variant/40 bg-surface-container-low/40 opacity-90"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-outline">
                    {item.focus}
                  </span>
                  {item.previewFree && !isPro ? (
                    <Pill tone="secondary">Free Preview</Pill>
                  ) : !unlocked ? (
                    <PremiumBadge />
                  ) : (
                    <Pill tone="primary">{item.difficulty}</Pill>
                  )}
                </div>
                <h3 className="mt-2 font-jakarta text-title-md font-bold text-on-surface">
                  {item.title}
                </h3>
                <p className="mt-1 text-body-sm leading-relaxed text-on-surface-variant">
                  {item.objective}
                </p>
              </div>

              <div className="mt-space-md flex items-center justify-between border-t border-surface-container-high pt-3">
                <span className="text-[11px] text-outline">
                  {item.estimatedMinutes} min · {item.xp} XP
                </span>
                {unlocked ? (
                  <Link
                    to={`/workspace/${item.workspaceChallengeId}`}
                    className="inline-flex items-center gap-1 font-jakarta text-body-sm font-semibold text-primary hover:text-secondary"
                  >
                    Open Lab
                    <Icon name="arrow_forward" className="text-[15px]" />
                  </Link>
                ) : (
                  <Link
                    to="/pricing"
                    className="inline-flex items-center gap-1 font-jakarta text-body-sm font-semibold text-outline hover:text-primary"
                  >
                    <Icon name="lock" className="text-[14px]" />
                    Pro
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function PremiumProjectsSection({ data }: { data: PremiumDataState }) {
  const { user, cloudSync } = useStore();
  const { requestOpenTutor } = useAiTutorContext();
  const { isPro, projects: serverProjects } = data;
  const userId = user?.id ?? "anon";
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>(() =>
    cloudSync ? {} : loadCompletedProjectSteps(userId)
  );
  const [saveError, setSaveError] = useState<string | null>(null);
  const [migratedUserId, setMigratedUserId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string>(PREMIUM_PROJECT_CATALOG[0].id);

  // Local mode uses browser storage; cloud mode uses server-persisted progress
  // and performs a one-time migration of any legacy local checked milestones.
  useEffect(() => {
    if (!cloudSync) {
      setCheckedSteps(loadCompletedProjectSteps(userId));
      setSaveError(null);
      return;
    }

    if (!isPro || !serverProjects) return;

    const remote = { ...(serverProjects.progress ?? {}) };
    setCheckedSteps(remote);

    if (migratedUserId === userId) return;
    setMigratedUserId(userId);

    const localLegacy = loadCompletedProjectSteps(userId);
    const toMigrate: Array<{ projectId: string; stepId: string }> = [];
    for (const project of PREMIUM_PROJECT_CATALOG) {
      for (const step of project.steps) {
        if (localLegacy[step.id] && !remote[step.id]) {
          toMigrate.push({ projectId: project.id, stepId: step.id });
        }
      }
    }

    if (toMigrate.length === 0) return;

    void (async () => {
      const migrated: Record<string, boolean> = {};
      let allSucceeded = true;
      for (const entry of toMigrate) {
        try {
          await api.setProjectStep(entry.projectId, entry.stepId, true);
          migrated[entry.stepId] = true;
        } catch {
          allSucceeded = false;
        }
      }
      if (Object.keys(migrated).length > 0) {
        setCheckedSteps((prev) => ({ ...prev, ...migrated }));
      }
      if (allSucceeded) {
        saveCompletedProjectSteps(userId, {});
      }
    })();
  }, [cloudSync, isPro, serverProjects, userId, migratedUserId]);

  const toggleStep = (projectId: string, stepId: string) => {
    setSaveError(null);
    const previous = Boolean(checkedSteps[stepId]);
    const nextValue = !previous;

    setCheckedSteps((prev) => {
      const next = { ...prev, [stepId]: nextValue };
      if (!cloudSync) {
        saveCompletedProjectSteps(userId, next);
      }
      return next;
    });

    if (!cloudSync) return;

    void api.setProjectStep(projectId, stepId, nextValue).catch(() => {
      setCheckedSteps((prev) => ({ ...prev, [stepId]: previous }));
      setSaveError("Could not save milestone progress. Please try again.");
    });
  };

  const projects = useMemo(() => PREMIUM_PROJECT_CATALOG, []);

  return (
    <section className="rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-space-lg shadow-metallic md:p-space-xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-jakarta text-headline-md text-on-surface">
              Project-Based Learning Labs
            </h2>
            <PremiumBadge label={isPro ? "Unlocked" : "Pro"} />
          </div>
          <p className="mt-1 text-body-sm text-on-surface-variant">
            Guided portfolio projects with milestone checklists, live workspace starters, and AI Code Review.
            {cloudSync && isPro ? " Progress syncs to your account across browsers." : ""}
          </p>
        </div>
        {!isPro && (
          <Link
            to="/pricing"
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 font-jakarta text-body-sm font-semibold text-white transition-colors hover:bg-secondary"
          >
            Unlock Projects
            <Icon name="arrow_forward" className="text-[16px]" />
          </Link>
        )}
      </div>

      {saveError && (
        <div
          role="alert"
          className="mt-space-md flex items-center gap-2 rounded-xl bg-error-container/70 px-space-md py-2 text-body-sm text-on-error-container"
        >
          <Icon name="error" className="text-[18px]" />
          <span>{saveError}</span>
        </div>
      )}

      <div className="mt-space-lg grid grid-cols-1 gap-space-md lg:grid-cols-3">
        {projects.map((project) => {
          const completedCount = project.steps.filter((step) => checkedSteps[step.id]).length;
          const pct = Math.round((completedCount / project.steps.length) * 100);
          const isExpanded = isPro && expandedId === project.id;

          return (
            <div
              key={project.id}
              className={`flex flex-col justify-between rounded-2xl border p-space-lg transition-all ${
                isPro
                  ? "border-secondary/25 bg-surface-container-low/55 hover:border-secondary/50"
                  : "border-outline-variant/40 bg-surface-container-low/35"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Pill tone={project.difficulty === "Advanced" ? "primary" : "secondary"}>
                    {project.difficulty}
                  </Pill>
                  <span className="font-mono text-[11px] text-outline">
                    ~{project.estimatedHours}h
                  </span>
                </div>
                <h3 className="mt-3 font-jakarta text-title-md font-bold text-on-surface">
                  {project.title}
                </h3>
                <p className="mt-1 text-body-sm leading-relaxed text-on-surface-variant">
                  {project.subtitle}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {project.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-surface-container px-2 py-0.5 font-mono text-[10px] font-medium text-on-surface-variant"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                {isPro ? (
                  <div className="mt-4">
                    <div className="mb-1.5 flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-on-surface">Checklist progress</span>
                      <span className="font-mono text-primary">
                        {completedCount}/{project.steps.length}
                      </span>
                    </div>
                    <AnimatedProgressBar value={pct} tone="gradient" height="h-1.5" shimmer={pct > 0 && pct < 100} />

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? "" : project.id)}
                      className="mt-3 inline-flex items-center gap-1 font-jakarta text-[12px] font-semibold text-secondary hover:underline"
                    >
                      <Icon name={isExpanded ? "expand_less" : "expand_more"} className="text-[16px]" />
                      {isExpanded ? "Hide milestones" : "Show milestones"}
                    </button>

                    {isExpanded && (
                      <ul className="mt-2.5 space-y-2">
                        {project.steps.map((step) => {
                          const done = Boolean(checkedSteps[step.id]);
                          return (
                            <li key={step.id}>
                              <label className="flex cursor-pointer items-start gap-2 rounded-lg bg-white/85 p-2 text-[12px] transition-colors hover:bg-white">
                                <input
                                  type="checkbox"
                                  checked={done}
                                  onChange={() => toggleStep(project.id, step.id)}
                                  className="mt-0.5 h-4 w-4 rounded border-outline-variant text-primary focus:ring-secondary"
                                />
                                <span className={done ? "text-outline line-through" : "text-on-surface"}>
                                  <strong className="font-semibold">{step.title}</strong>
                                  <span className="block text-[11px] text-on-surface-variant">
                                    {step.detail}
                                  </span>
                                </span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                ) : (
                  <div className="mt-4 flex items-center gap-2 rounded-xl border border-dashed border-outline-variant/60 bg-white/60 px-3 py-2 text-[12px] text-on-surface-variant">
                    <Icon name="lock" className="shrink-0 text-[15px] text-outline" />
                    <span>{project.steps.length} guided milestones unlocked with Pro</span>
                  </div>
                )}
              </div>

              <div className="mt-space-md flex flex-wrap items-center gap-2 border-t border-surface-container-high pt-3">
                {isPro ? (
                  <>
                    <Link
                      to={`/workspace/${project.relatedChallengeId}`}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-primary px-3 py-2 font-jakarta text-[12px] font-semibold text-white transition-colors hover:bg-secondary"
                    >
                      Open Lab
                      <Icon name="arrow_forward" className="text-[14px]" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => requestOpenTutor("review")}
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-outline-variant/60 bg-white px-3 py-2 font-jakarta text-[12px] font-semibold text-primary transition-colors hover:bg-surface-container"
                    >
                      <Icon name="rate_review" className="text-[14px]" />
                      Review
                    </button>
                  </>
                ) : (
                  <Link
                    to="/pricing"
                    className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-surface-container-high px-3 py-2 font-jakarta text-[12px] font-semibold text-primary transition-colors hover:bg-surface-variant"
                  >
                    <Icon name="workspace_premium" className="text-[15px]" />
                    Preview in Pro Plan
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
