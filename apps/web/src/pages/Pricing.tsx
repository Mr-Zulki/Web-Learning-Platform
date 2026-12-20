import { useState } from "react";
import { Link } from "react-router-dom";
import {
  DEFAULT_AI_FREE_DAILY_LIMIT,
  DEFAULT_AI_PRO_DAILY_LIMIT,
} from "@codecraft/shared";
import { useStore } from "../lib/store";
import { CURRICULUM, TOTAL_CHALLENGES } from "../content";
import { PageShell } from "../components/Chrome";
import { Reveal } from "../components/Reveal";
import { Icon, Pill, SectionLabel } from "../components/ui";

const PLANS = [
  {
    id: "free" as const,
    name: "Starter (Free)",
    price: "$0",
    cadence: "forever",
    description: "Everything you need to master the core HTML, CSS, and JavaScript curriculum.",
    features: [
      `All ${CURRICULUM.length} core modules & ${TOTAL_CHALLENGES} interactive challenges`,
      "Live in-browser IDE, preview & automated assertions",
      "Basic progress, streak & activity tracking",
      `CodeCraft Buddy AI Tutor (${DEFAULT_AI_FREE_DAILY_LIMIT} requests / day via Groq)`,
      "2 free previews from the Advanced Challenges track",
    ],
  },
  {
    id: "pro" as const,
    name: "Pro",
    price: "$19",
    cadence: "per month · billing coming soon",
    description: "Deeper insights, personalized guidance, and AI-powered code reviews.",
    features: [
      "Everything in Starter (Free)",
      `Expanded AI Tutor quota (${DEFAULT_AI_PRO_DAILY_LIMIT} requests / day)`,
      "AI Code Review (Explain, Hint, Debug + Review My Code)",
      "Personalized Learning Roadmap recommendations",
      "Advanced Analytics Dashboard (30-day trends & accuracy)",
      "All 6 Advanced Coding Challenges & 3 Project-Based Labs",
    ],
  },
];

const COMPARISON_ROWS: Array<{
  label: string;
  free: string | boolean;
  pro: string | boolean;
}> = [
  { label: "Core curriculum & live IDE", free: true, pro: true },
  { label: "Basic progress & streak tracking", free: true, pro: true },
  {
    label: "Daily AI Tutor quota (Groq)",
    free: `${DEFAULT_AI_FREE_DAILY_LIMIT} / day`,
    pro: `${DEFAULT_AI_PRO_DAILY_LIMIT} / day`,
  },
  { label: "AI Explain, Hint & Debug modes", free: true, pro: true },
  { label: "AI Code Review (/ai/review)", free: false, pro: true },
  { label: "Personalized learning roadmap", free: false, pro: true },
  { label: "Advanced analytics dashboard", free: false, pro: true },
  { label: "Advanced coding challenges", free: "2 previews", pro: "All 6 labs" },
  { label: "Project-based learning labs", free: false, pro: "3 guided labs" },
];

export function Pricing() {
  const { user, cloudSync, setPlan } = useStore();
  const [notice, setNotice] = useState<{ kind: "info"; message: string } | null>(null);

  const choose = (plan: "free" | "pro") => {
    if (!user) return;
    if (cloudSync) {
      setNotice({
        kind: "info",
        message:
          "Payment billing is not enabled yet. Plan entitlements are enforced server-side and self-upgrades are disabled.",
      });
      window.setTimeout(() => setNotice(null), 5000);
      return;
    }
    setPlan(plan);
    setNotice({
      kind: "info",
      message:
        plan === "pro"
          ? "Local demo preview set to Pro (no subscription or charge)."
          : "Local demo preview set to Starter (Free).",
    });
    window.setTimeout(() => setNotice(null), 4000);
  };

  return (
    <PageShell>
      <section className="w-full bg-gradient-to-b from-surface via-surface-container-low to-surface py-14 sm:py-16">
        <div className="mx-auto w-full max-w-7xl px-margin md:px-margin-desktop">
          <Reveal variant="up">
            <div className="mx-auto max-w-2xl text-center">
              <SectionLabel>Plans &amp; Entitlements</SectionLabel>
              <h1 className="mt-2 font-jakarta text-headline-xl font-bold tracking-tight text-on-surface">
                Learn free. Go deeper with Pro.
              </h1>
              <p className="mt-space-sm text-body-lg text-on-surface-variant">
                Every core lesson is free forever. Pro unlocks expanded Groq AI quotas, AI Code
                Review, personalized roadmaps, advanced analytics, and guided project labs.
              </p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-outline-variant/50 bg-surface-container-lowest px-4 py-1.5 text-body-sm text-on-surface-variant shadow-sm">
                <Icon name="info" className="text-[16px] text-secondary" />
                <span>Billing is not enabled yet — no payments or subscriptions are active.</span>
              </div>
            </div>
          </Reveal>

          <div className="mt-space-xl grid grid-cols-1 gap-space-lg md:grid-cols-2 lg:mx-auto lg:max-w-4xl">
            {PLANS.map((plan, index) => {
              const isCurrent = user ? user.plan === plan.id : false;
              const isProCard = plan.id === "pro";
              return (
                <Reveal
                  key={plan.id}
                  variant={index === 0 ? "left" : "right"}
                  delay={index === 0 ? 60 : 130}
                  className="h-full"
                >
                  <div
                    className={`relative flex h-full flex-col justify-between rounded-2xl p-space-xl shadow-metallic transition-all duration-200 hover:-translate-y-1 hover:shadow-metallic-hover ${
                      isProCard
                        ? "bg-surface-container-lowest ring-2 ring-secondary/40"
                        : "bg-surface-container-lowest"
                    }`}
                  >
                    {isProCard && (
                      <span className="absolute -top-3 left-space-xl">
                        <Pill tone="secondary" className="shadow-sm">
                          <Icon name="workspace_premium" className="text-[13px]" /> Full AI &amp; Labs
                        </Pill>
                      </span>
                    )}

                    <div>
                      <h2 className="font-jakarta text-headline-sm font-bold text-on-surface">
                        {plan.name}
                      </h2>
                      <p className="mt-1 text-body-sm text-on-surface-variant">{plan.description}</p>
                      <div className="mt-space-md flex flex-wrap items-baseline gap-1.5">
                        <span className="font-jakarta text-[40px] font-extrabold tracking-tight text-on-surface">
                          {plan.price}
                        </span>
                        <span className="text-body-sm text-outline">{plan.cadence}</span>
                      </div>

                      <ul className="mt-space-lg space-y-2.5">
                        {plan.features.map((feature) => (
                          <li
                            key={feature}
                            className="flex items-start gap-2 text-body-sm text-on-surface-variant"
                          >
                            <Icon
                              name="check_circle"
                              filled
                              className="mt-0.5 shrink-0 text-[17px] text-secondary"
                            />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-space-xl">
                      {user ? (
                        <button
                          type="button"
                          disabled={isCurrent}
                          onClick={() => choose(plan.id)}
                          className={`flex w-full items-center justify-center gap-2 rounded-xl px-space-md py-3 font-jakarta text-body-md font-semibold transition-all duration-150 ${
                            isCurrent
                              ? "cursor-default bg-surface-container text-on-surface-variant"
                              : cloudSync
                                ? "bg-surface-container-high text-on-surface-variant hover:bg-surface-variant"
                                : isProCard
                                  ? "primary-cta text-on-primary hover:-translate-y-0.5 active:scale-[0.98]"
                                  : "bg-surface-container-high text-primary hover:bg-surface-variant active:scale-[0.98]"
                          }`}
                        >
                          {isCurrent ? (
                            <>
                              <Icon name="check" className="text-[18px]" /> Current plan
                            </>
                          ) : cloudSync ? (
                            <>
                              <Icon name="lock" className="text-[18px]" />
                              {isProCard ? "Billing coming soon" : "Managed by server"}
                            </>
                          ) : (
                            <>
                              {isProCard ? "Preview Pro (local demo)" : "Switch to Starter"}
                              <Icon name="arrow_forward" className="text-[18px]" />
                            </>
                          )}
                        </button>
                      ) : (
                        <Link
                          to="/auth?mode=signup"
                          className="primary-cta flex w-full items-center justify-center gap-2 rounded-xl px-space-md py-3 font-jakarta text-body-md font-semibold text-on-primary transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98]"
                        >
                          Create a free account
                          <Icon name="arrow_forward" className="text-[18px]" />
                        </Link>
                      )}
                      <p className="mt-space-sm text-center text-[11px] text-outline">
                        {cloudSync
                          ? "Server-side entitlements enforced. Self-service upgrades are disabled while billing is off."
                          : "No real charge. Local preview only lets you inspect Free vs Pro UI states."}
                      </p>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>

          {/* Feature comparison table matching real backend entitlements */}
          <Reveal variant="up" delay={160}>
            <div className="mx-auto mt-space-xl max-w-4xl overflow-hidden rounded-2xl border border-outline-variant/40 bg-surface-container-lowest shadow-metallic">
              <div className="border-b border-surface-container-high px-space-lg py-space-md">
                <h2 className="font-jakarta text-title-md font-bold text-on-surface">
                  Feature comparison
                </h2>
                <p className="text-body-sm text-on-surface-variant">
                  Directly mirrors backend entitlement checks on the Fastify API.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-body-sm">
                  <thead>
                    <tr className="bg-surface-container-low font-jakarta text-[11px] uppercase tracking-wider text-outline">
                      <th className="px-space-lg py-3">Capability</th>
                      <th className="px-space-md py-3 text-center">Starter (Free)</th>
                      <th className="px-space-md py-3 text-center text-primary">Pro</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-container-high">
                    {COMPARISON_ROWS.map((row) => {
                      const renderCell = (value: string | boolean, emphasize = false) => {
                        if (typeof value === "boolean") {
                          return value ? (
                            <Icon
                              name="check_circle"
                              filled
                              className={`text-[18px] ${emphasize ? "text-primary" : "text-secondary"}`}
                            />
                          ) : (
                            <span className="text-outline">—</span>
                          );
                        }
                        return (
                          <span
                            className={`font-jakarta text-[12px] font-semibold ${
                              emphasize ? "text-primary" : "text-on-surface-variant"
                            }`}
                          >
                            {value}
                          </span>
                        );
                      };

                      return (
                        <tr key={row.label} className="hover:bg-surface-container-low/40">
                          <td className="px-space-lg py-3 font-medium text-on-surface">
                            {row.label}
                          </td>
                          <td className="px-space-md py-3 text-center">{renderCell(row.free)}</td>
                          <td className="px-space-md py-3 text-center">
                            {renderCell(row.pro, true)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </Reveal>

          <Reveal variant="up" delay={200}>
            <div className="mx-auto mt-space-xl flex max-w-3xl flex-wrap items-center justify-center gap-x-space-lg gap-y-2 text-body-sm text-on-surface-variant">
              {[
                { icon: "lock", label: "No card required" },
                { icon: "verified_user", label: "Server-enforced entitlements" },
                { icon: "bolt", label: "Groq-powered AI Tutor" },
              ].map((item) => (
                <span key={item.label} className="flex items-center gap-1.5">
                  <Icon name={item.icon} className="text-[16px] text-secondary" />
                  {item.label}
                </span>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {notice && (
        <div className="fixed bottom-6 left-1/2 z-50 w-[min(92vw,440px)] -translate-x-1/2 animate-fade-up">
          <div className="flex items-center gap-2 rounded-xl bg-primary-fixed/95 px-space-md py-space-sm shadow-modal ring-1 ring-primary/20">
            <Icon name="info" className="shrink-0 text-[20px] text-primary" />
            <p className="text-body-sm font-medium text-on-surface">{notice.message}</p>
          </div>
        </div>
      )}
    </PageShell>
  );
}
