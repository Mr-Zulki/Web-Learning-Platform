import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../lib/store";
import { CURRICULUM, TOTAL_CHALLENGES } from "../content";
import { PageShell } from "../components/Chrome";
import { Reveal } from "../components/Reveal";
import { Icon, Pill, SectionLabel } from "../components/ui";

const PLANS = [
  {
    id: "free" as const,
    name: "Starter",
    price: "$0",
    cadence: "forever",
    description: "Everything you need to work through the core lessons.",
    features: [
      `All ${CURRICULUM.length} modules and ${TOTAL_CHALLENGES} challenges`,
      "Live in-browser IDE and preview",
      "Automated assertion suites",
      "Local progress and streak tracking",
    ],
    cta: "Current plan",
  },
  {
    id: "pro" as const,
    name: "Professional",
    price: "$19",
    cadence: "per month",
    description: "For engineers who want the credential and a reviewed capstone.",
    features: [
      "Everything in Starter",
      "Verified HTML, CSS & JavaScript foundation credential",
      "Capstone project review by a track mentor",
      "Portfolio export of every solved lab",
      "Priority directive hints on stuck assertions",
    ],
    cta: "Upgrade to Pro",
  },
];

export function Pricing() {
  const { user, setPlan } = useStore();
  const [notice, setNotice] = useState<string | null>(null);

  const choose = (plan: "free" | "pro") => {
    if (!user) return;
    setPlan(plan);
    setNotice(
      plan === "pro"
        ? "Professional plan activated. Your credential is unlocked at 100% completion."
        : "Switched back to the Starter plan.",
    );
    window.setTimeout(() => setNotice(null), 4000);
  };

  return (
    <PageShell>
      <section className="w-full bg-gradient-to-b from-surface via-surface-container-low to-surface py-16">
        <div className="mx-auto w-full max-w-7xl px-margin md:px-margin-desktop">
          <Reveal variant="up">
            <div className="mx-auto max-w-2xl text-center">
              <SectionLabel>Plans</SectionLabel>
              <h1 className="mt-2 font-jakarta text-headline-xl font-bold tracking-tight text-on-surface">
                Learn free. Certify when you are ready.
              </h1>
              <p className="mt-space-sm text-body-lg text-on-surface-variant">
                The entire curriculum is free. Upgrade when you want a verifiable credential and a reviewed capstone.
              </p>
            </div>
          </Reveal>

          <div className="mt-space-xl grid grid-cols-1 gap-space-lg md:grid-cols-2 lg:mx-auto lg:max-w-4xl">
            {PLANS.map((plan, index) => {
              const isCurrent = user ? user.plan === plan.id : false;
              return (
                <Reveal
                  key={plan.id}
                  variant={index === 0 ? "left" : "right"}
                  delay={index === 0 ? 60 : 130}
                  className="h-full"
                >
                  <div
                    className={`relative flex h-full flex-col justify-between rounded-2xl p-space-xl shadow-metallic transition-all duration-200 hover:-translate-y-1 hover:shadow-metallic-hover ${
                      plan.id === "pro"
                        ? "bg-surface-container-lowest ring-2 ring-secondary/40"
                        : "bg-surface-container-lowest"
                    }`}
                  >
                  {plan.id === "pro" && (
                    <span className="absolute -top-3 left-space-xl">
                      <Pill tone="secondary" className="shadow-sm">
                        <Icon name="workspace_premium" className="text-[13px]" /> Most chosen
                      </Pill>
                    </span>
                  )}

                  <div>
                    <h2 className="font-jakarta text-headline-sm font-bold text-on-surface">{plan.name}</h2>
                    <p className="mt-1 text-body-sm text-on-surface-variant">{plan.description}</p>
                    <div className="mt-space-md flex items-baseline gap-1.5">
                      <span className="font-jakarta text-[40px] font-extrabold tracking-tight text-on-surface">
                        {plan.price}
                      </span>
                      <span className="text-body-sm text-outline">{plan.cadence}</span>
                    </div>

                    <ul className="mt-space-lg space-y-2.5">
                      {plan.features.map((feature) => (
                        <li key={feature} className="flex items-start gap-2 text-body-sm text-on-surface-variant">
                          <Icon name="check_circle" filled className="mt-0.5 text-[17px] text-secondary" />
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
                        className={`flex w-full items-center justify-center gap-2 rounded-lg px-space-md py-3 font-jakarta text-body-md font-semibold transition-all duration-150 ${
                          isCurrent
                            ? "cursor-default bg-surface-container text-on-surface-variant"
                            : plan.id === "pro"
                              ? "primary-cta text-on-primary hover:-translate-y-0.5 active:scale-[0.98]"
                              : "bg-surface-container-high text-primary hover:bg-surface-variant active:scale-[0.98]"
                        }`}
                      >
                        {isCurrent ? (
                          <>
                            <Icon name="check" className="text-[18px]" /> Current plan
                          </>
                        ) : (
                          <>
                            {plan.id === "pro" ? "Upgrade to Pro" : "Switch to Starter"}
                            <Icon name="arrow_forward" className="text-[18px]" />
                          </>
                        )}
                      </button>
                    ) : (
                      <Link
                        to="/auth?mode=signup"
                        className="primary-cta flex w-full items-center justify-center gap-2 rounded-lg px-space-md py-3 font-jakarta text-body-md font-semibold text-on-primary transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98]"
                      >
                        Create a free account
                        <Icon name="arrow_forward" className="text-[18px]" />
                      </Link>
                    )}
                    <p className="mt-space-sm text-center text-[11px] text-outline">
                      Billing is simulated in this build — plans switch instantly with no charge.
                    </p>
                  </div>
                  </div>
                </Reveal>
              );
            })}
          </div>

          <Reveal variant="up" delay={180}>
            <div className="mx-auto mt-space-xl flex max-w-3xl flex-wrap items-center justify-center gap-x-space-lg gap-y-2 text-body-sm text-on-surface-variant">
              {[
                { icon: "lock", label: "No card required" },
                { icon: "cancel", label: "Cancel anytime" },
                { icon: "school", label: "Team seats available" },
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
        <div className="fixed bottom-6 left-1/2 z-50 w-[min(92vw,420px)] -translate-x-1/2 animate-fade-up">
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-space-md py-space-sm shadow-modal ring-1 ring-emerald-500/30">
            <Icon name="check_circle" filled className="text-[20px] text-emerald-600" />
            <p className="text-body-sm font-medium text-emerald-900">{notice}</p>
          </div>
        </div>
      )}
    </PageShell>
  );
}
