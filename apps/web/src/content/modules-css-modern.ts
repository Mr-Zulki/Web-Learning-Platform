import { test } from "../lib/test-utils";
import type { Challenge } from "../lib/types";

const base = `body {
  margin: 0;
  padding: 28px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
  background-color: #FCF8FF;
}

h2 {
  font-family: 'Plus Jakarta Sans', sans-serif;
  color: #233A87;
}`;

export const cssModernChallenges: Challenge[] = [
  {
    id: "css-modern-1",
    title: "Custom Properties & Design Tokens",
    objective:
      "Stop repeating hex codes. Define a small token set on `:root`, consume it with `var()`, and override a token on one component so a dark card can reuse every rule without a second stylesheet.",
    bullets: [
      "`:root` defines `--brand`, `--surface`, `--ink`, `--space-md`, and `--radius-card`",
      "At least four `var(--…)` references consume the tokens",
      "`.card` resolves to a white surface with a `16px` radius and padding",
      "`.card--dark` overrides `--surface` and `--ink` locally",
      "The dark card's paragraph resolves to white text",
    ],
    syntax: [
      { code: ":root { --brand: #233A87; }", kind: "Token", description: "Declares a value once for the whole document." },
      { code: "color: var(--brand);", kind: "Consume", description: "Reads the token at computed-value time." },
      { code: ".card--dark { --surface: #233A87; }", kind: "Scope", description: "Overrides a token for that subtree only." },
      { code: "var(--space-md, 16px)", kind: "Fallback", description: "Uses the second value when the token is missing." },
    ],
    starter: {
      html: `<section class="tokens">
  <h2>Design tokens</h2>
  <article class="card">
    <h3>Light card</h3>
    <p>Hex values are repeated in every rule.</p>
  </article>
  <article class="card card--dark">
    <h3>Dark card</h3>
    <p>A second theme needs a second set of rules.</p>
  </article>
</section>`,
      css: `body {
  margin: 0;
  padding: 28px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
  background-color: #F7F1FE;
}

.tokens {
  display: grid;
  gap: 16px;
  max-width: 520px;
}

.tokens h2 {
  font-family: 'Plus Jakarta Sans', sans-serif;
  color: #233A87;
}

.card {
  padding: 16px;
  border-radius: 16px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
}

.card h3 {
  margin: 0 0 6px;
  font-family: 'Plus Jakarta Sans', sans-serif;
  color: #233A87;
}

.card p {
  margin: 0;
  color: #1c1a23;
  line-height: 1.6;
}

.card--dark {
  background-color: #233A87;
  border-color: #3D52A0;
}

.card--dark h3,
.card--dark p {
  color: #FFFFFF;
}`,
    },
    solution: {
      html: `<section class="tokens">
  <h2>Design tokens</h2>
  <article class="card">
    <h3>Light card</h3>
    <p>Every value comes from one token set.</p>
  </article>
  <article class="card card--dark">
    <h3>Dark card</h3>
    <p>A local override changes the theme.</p>
  </article>
</section>`,
      css: `:root {
  --brand: #233A87;
  --accent: #3D52A0;
  --surface: #FFFFFF;
  --ink: #1c1a23;
  --space-md: 16px;
  --radius-card: 16px;
}

body {
  margin: 0;
  padding: 28px;
  font-family: 'Inter', sans-serif;
  color: var(--ink);
  background-color: #F7F1FE;
}

.tokens {
  display: grid;
  gap: var(--space-md);
  max-width: 520px;
}

.tokens h2 {
  font-family: 'Plus Jakarta Sans', sans-serif;
  color: var(--brand);
  margin: 0;
}

.card {
  padding: var(--space-md);
  border-radius: var(--radius-card);
  background-color: var(--surface);
  border: 1px solid #E5E0ED;
}

.card h3 {
  margin: 0 0 6px;
  font-family: 'Plus Jakarta Sans', sans-serif;
  color: var(--brand);
}

.card p {
  margin: 0;
  color: var(--ink);
  line-height: 1.6;
}

.card--dark {
  --surface: #233A87;
  --ink: #FFFFFF;
  --brand: #FFFFFF;
  border-color: var(--accent);
}`,
    },
    assertions: [
      test("tokens", "Root defines the core tokens", (ctx) =>
        ctx.hasRule(":root", "--brand") &&
        ctx.hasRule(":root", "--surface") &&
        ctx.hasRule(":root", "--space-md") &&
        ctx.hasRule(":root", "--radius-card"),
      ),
      test("var-usage", "Rules consume tokens with var()", (ctx) =>
        (ctx.css.match(/var\(--[a-z-]+\)/g) ?? []).length >= 4,
      ),
      test("theme-override", "Dark card overrides its surface locally", (ctx) =>
        ctx.sameColor(ctx.style(".card", "background-color"), "#FFFFFF") &&
        ctx.sameColor(ctx.style(".card--dark", "background-color"), "#233A87"),
      ),
      test("spacing", "Cards use the spacing and radius tokens", (ctx) =>
        ctx.px(".card", "padding-top") === 16 && ctx.px(".card", "border-top-left-radius") === 16,
      ),
      test("inherited-ink", "Dark card text resolves through the scoped token", (ctx) =>
        ctx.sameColor(ctx.style(".card--dark p", "color"), "#FFFFFF"),
      ),
    ],
  },
  {
    id: "css-modern-2",
    title: "Transitions & Transforms",
    objective:
      "State changes should feel connected, not sudden. Transition only the properties that change, keep durations short, and move or scale an element with `transform` so the browser can composite it without reflowing the page.",
    bullets: [
      "The CTA transitions background and transform for `180ms`",
      "Hovering the CTA raises it and deepens the background",
      "Cards transition transform and shadow over `200ms`",
      "A lifted card is offset and scaled with `transform`",
    ],
    syntax: [
      { code: "transition: background-color 180ms ease, transform 180ms ease;", kind: "Transition", description: "Names each property that may animate." },
      { code: "transform: translateY(-2px) scale(1.02);", kind: "Transform", description: "Moves and scales without changing layout." },
      { code: "box-shadow: 0 18px 32px -16px rgba(35, 58, 135, 0.45);", kind: "Elevation", description: "Deepens the shadow as the card lifts." },
    ],
    starter: {
      html: `<section class="motion-lab">
  <h2>Interactive states</h2>
  <button class="cta" type="button">Start lesson</button>

  <article class="card">
    <h3>Hover the card</h3>
    <p>The lift should feel immediate but not abrupt.</p>
  </article>

  <article class="card card--lifted">
    <h3>Lifted card</h3>
    <p>This one is pre-transform for comparison.</p>
  </article>
</section>`,
      css: `${base}

.motion-lab {
  display: grid;
  gap: 14px;
  max-width: 480px;
}

.cta {
  justify-self: start;
  padding: 10px 20px;
  border: none;
  border-radius: 10px;
  background-color: #3D52A0;
  color: #FFFFFF;
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.card {
  padding: 20px;
  border-radius: 16px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
  box-shadow: 0 4px 12px -8px rgba(35, 58, 135, 0.35);
}

.card h3 {
  margin: 0 0 6px;
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 17px;
  color: #233A87;
}

.card p {
  margin: 0;
  color: #444651;
  line-height: 1.6;
}`,
    },
    solution: {
      html: `<section class="motion-lab">
  <h2>Interactive states</h2>
  <button class="cta" type="button">Start lesson</button>

  <article class="card">
    <h3>Hover the card</h3>
    <p>The lift should feel immediate but not abrupt.</p>
  </article>

  <article class="card card--lifted">
    <h3>Lifted card</h3>
    <p>This one is pre-transform for comparison.</p>
  </article>
</section>`,
      css: `${base}

.motion-lab {
  display: grid;
  gap: 14px;
  max-width: 480px;
}

.cta {
  justify-self: start;
  padding: 10px 20px;
  border: none;
  border-radius: 10px;
  background-color: #3D52A0;
  color: #FFFFFF;
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 180ms ease, transform 180ms ease;
}

.cta:hover {
  background-color: #233A87;
  transform: translateY(-2px) scale(1.02);
}

.card {
  padding: 20px;
  border-radius: 16px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
  box-shadow: 0 4px 12px -8px rgba(35, 58, 135, 0.35);
  transition: transform 200ms ease, box-shadow 200ms ease;
}

.card:hover {
  transform: translateY(-4px);
  box-shadow: 0 18px 32px -16px rgba(35, 58, 135, 0.45);
}

.card--lifted {
  transform: translateY(-4px) scale(1.02);
  box-shadow: 0 18px 32px -16px rgba(35, 58, 135, 0.45);
}

.card h3 {
  margin: 0 0 6px;
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 17px;
  color: #233A87;
}

.card p {
  margin: 0;
  color: #444651;
  line-height: 1.6;
}`,
    },
    assertions: [
      test("cta-transition", "CTA transitions for 180ms", (ctx) =>
        ctx.near(ctx.px(".cta", "transition-duration"), 0.18, 0.01),
      ),
      test("cta-properties", "Only background and transform animate on the CTA", (ctx) => {
        const properties = ctx.style(".cta", "transition-property");
        return properties.includes("background-color") && properties.includes("transform");
      }),
      test("hover-state", "Hover rule moves and recolors the CTA", (ctx) =>
        ctx.hasRule(".cta:hover", "transform") && ctx.hasRule(".cta:hover", "background-color"),
      ),
      test("transform", "Lifted card is offset and scaled", (ctx) => {
        const transform = ctx.style(".card--lifted", "transform");
        return transform !== "none" && transform.includes("1.02") && transform.includes("-4");
      }),
      test("card-transition", "Cards transition transform for 200ms", (ctx) =>
        ctx.near(ctx.px(".card", "transition-duration"), 0.2, 0.01) &&
        ctx.style(".card", "transition-property").includes("transform"),
      ),
    ],
  },
  {
    id: "css-modern-3",
    title: "Keyframe Animations & Motion",
    objective:
      "Transitions react to state; keyframes run on their own. Choreograph a multi-step pulse and a staggered entrance, then switch both off for visitors who ask for reduced motion.",
    bullets: [
      "A `@keyframes pulse` rule declares three steps",
      "`.pulse` runs the animation for `2s`, infinitely",
      "`.card` enters with a `slide-up` animation and a delay",
      "`prefers-reduced-motion: reduce` disables both animations",
    ],
    syntax: [
      { code: "@keyframes pulse { 0% { … } 50% { … } 100% { … } }", kind: "Keyframes", description: "Defines the poses of a multi-step animation." },
      { code: "animation: pulse 2s ease-in-out infinite;", kind: "Shorthand", description: "Name, duration, easing, and iteration count." },
      { code: "animation-delay: 120ms;", kind: "Stagger", description: "Offsets the start so entrances do not fire together." },
      { code: "@media (prefers-reduced-motion: reduce) { … }", kind: "Preference", description: "Respects the operating-system motion setting." },
    ],
    starter: {
      html: `<section class="motion">
  <h2>Build health</h2>
  <p class="status"><span class="pulse"></span> All assertions passing</p>

  <article class="card">
    <h3>Entrance</h3>
    <p>Cards should arrive with a short, staggered lift.</p>
  </article>
</section>`,
      css: `${base}

.motion {
  display: grid;
  gap: 14px;
  max-width: 460px;
}

.status {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  color: #385BAC;
  font-weight: 600;
}

.pulse {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 9999px;
  background-color: #22C55E;
}

.card {
  padding: 20px;
  border-radius: 16px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
}

.card h3 {
  margin: 0 0 6px;
  font-family: 'Plus Jakarta Sans', sans-serif;
  color: #233A87;
  font-size: 17px;
}

.card p {
  margin: 0;
  color: #444651;
  line-height: 1.6;
}`,
    },
    solution: {
      html: `<section class="motion">
  <h2>Build health</h2>
  <p class="status"><span class="pulse"></span> All assertions passing</p>

  <article class="card">
    <h3>Entrance</h3>
    <p>Cards should arrive with a short, staggered lift.</p>
  </article>
</section>`,
      css: `${base}

.motion {
  display: grid;
  gap: 14px;
  max-width: 460px;
}

.status {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  color: #385BAC;
  font-weight: 600;
}

.pulse {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 9999px;
  background-color: #22C55E;
  animation: pulse 2s ease-in-out infinite;
}

.card {
  padding: 20px;
  border-radius: 16px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
  animation: slide-up 400ms ease 120ms both;
}

.card h3 {
  margin: 0 0 6px;
  font-family: 'Plus Jakarta Sans', sans-serif;
  color: #233A87;
  font-size: 17px;
}

.card p {
  margin: 0;
  color: #444651;
  line-height: 1.6;
}

@keyframes pulse {
  0% {
    transform: scale(1);
    opacity: 1;
  }
  50% {
    transform: scale(1.15);
    opacity: 0.7;
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}

@keyframes slide-up {
  from {
    transform: translateY(12px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .pulse,
  .card {
    animation: none;
  }
}`,
    },
    assertions: [
      test("keyframes", "Keyframes are declared", (ctx) =>
        ctx.hasAtRule("keyframes") && /@keyframes\s+pulse/.test(ctx.css),
      ),
      test("steps", "Pulse animation declares three steps", (ctx) => {
        const css = ctx.css.replace(/\s+/g, " ");
        return /0% \{[\s\S]*50% \{[\s\S]*100% \{/.test(css);
      }),
      test("pulse", "Pulse runs infinitely for two seconds", (ctx) =>
        ctx.style(".pulse", "animation-name") === "pulse" &&
        ctx.near(ctx.px(".pulse", "animation-duration"), 2, 0.01) &&
        ctx.style(".pulse", "animation-iteration-count") === "infinite",
      ),
      test("stagger", "Card enters after a short delay", (ctx) =>
        ctx.style(".card", "animation-name") === "slide-up" &&
        ctx.near(ctx.px(".card", "animation-delay"), 0.12, 0.01),
      ),
      test("reduced-motion", "Reduced motion turns the animation off", (ctx) =>
        /@media\s*\(prefers-reduced-motion:\s*reduce\)/.test(ctx.css) &&
        /prefers-reduced-motion[\s\S]*animation:\s*none/.test(ctx.css),
      ),
    ],
  },
  {
    id: "css-modern-4",
    title: "Responsive Design & Media Queries",
    objective:
      "Mobile-first means the narrow layout is the default and breakpoints only add space. Write one column first, widen with `min-width` queries, and let `clamp()` scale type and padding between fixed bounds.",
    bullets: [
      "The default layout is a single column",
      "Breakpoints at `640px` and `960px` add columns",
      "Only `min-width` queries are used",
      "The headline scales with `clamp()` between 1.5rem and 2.25rem",
      "Cards use a `16px` gap and the section is capped at `960px`",
    ],
    syntax: [
      { code: "@media (min-width: 640px) { … }", kind: "Mobile-first", description: "Adds layout only once there is room for it." },
      { code: "font-size: clamp(1.5rem, 1rem + 1.6vw, 2.25rem);", kind: "Fluid type", description: "Scales with the viewport but never past its bounds." },
      { code: "padding: clamp(20px, 4vw, 36px);", kind: "Fluid space", description: "Keeps gutters proportional without media queries." },
      { code: "grid-template-columns: 1fr;", kind: "Default", description: "The small-screen layout, written first." },
    ],
    starter: {
      html: `<section class="responsive">
  <header class="intro">
    <p class="eyebrow">Responsive strategy</p>
    <h2>Start narrow, add room as it appears</h2>
    <p>Mobile-first CSS writes the small layout first, then widens it at breakpoints.</p>
  </header>

  <div class="cards">
    <article class="card"><h3>Plan</h3><p>Decide the smallest useful layout.</p></article>
    <article class="card"><h3>Build</h3><p>Add columns when space allows it.</p></article>
    <article class="card"><h3>Verify</h3><p>Resize until the layout breaks, then fix it.</p></article>
  </div>
</section>`,
      css: `body {
  margin: 0;
  padding: 28px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
  background-color: #FCF8FF;
}

.responsive {
  max-width: 960px;
}

.eyebrow {
  margin: 0 0 6px;
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #757682;
}

h2 {
  margin: 0 0 10px;
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 32px;
  color: #233A87;
}

.intro p {
  margin: 0;
  color: #444651;
  line-height: 1.6;
}

.cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin-top: 20px;
}

.card {
  padding: 16px;
  border-radius: 14px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
}

.card h3 {
  margin: 0 0 6px;
  font-size: 15px;
  color: #385BAC;
}

.card p {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: #444651;
}

@media (max-width: 720px) {
  .cards {
    grid-template-columns: repeat(2, 1fr);
  }
}`,
    },
    solution: {
      html: `<section class="responsive">
  <header class="intro">
    <p class="eyebrow">Responsive strategy</p>
    <h2>Start narrow, add room as it appears</h2>
    <p>Mobile-first CSS writes the small layout first, then widens it at breakpoints.</p>
  </header>

  <div class="cards">
    <article class="card"><h3>Plan</h3><p>Decide the smallest useful layout.</p></article>
    <article class="card"><h3>Build</h3><p>Add columns when space allows it.</p></article>
    <article class="card"><h3>Verify</h3><p>Resize until the layout breaks, then fix it.</p></article>
  </div>
</section>`,
      css: `body {
  margin: 0;
  padding: clamp(20px, 4vw, 36px);
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
  background-color: #FCF8FF;
}

.responsive {
  max-width: 960px;
}

.eyebrow {
  margin: 0 0 6px;
  font-size: 0.75rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #757682;
}

h2 {
  margin: 0 0 10px;
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: clamp(1.5rem, 1rem + 1.6vw, 2.25rem);
  line-height: 1.15;
  color: #233A87;
}

.intro p {
  margin: 0;
  color: #444651;
  line-height: 1.6;
  max-width: 60ch;
}

.cards {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
  margin-top: 24px;
}

.card {
  padding: 18px;
  border-radius: 14px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
}

.card h3 {
  margin: 0 0 6px;
  font-size: 15px;
  color: #385BAC;
}

.card p {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: #444651;
}

@media (min-width: 640px) {
  .cards {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 960px) {
  .cards {
    grid-template-columns: repeat(3, 1fr);
  }
}`,
    },
    assertions: [
      test("mobile-first", "Breakpoints only add space", (ctx) =>
        /@media\s*\(min-width:\s*640px\)/.test(ctx.css) &&
        /@media\s*\(min-width:\s*960px\)/.test(ctx.css) &&
        !/@media\s*\(max-width:\s*\d+px\)/.test(ctx.css),
      ),
      test("fluid-type", "Headline uses clamp() with bounded growth", (ctx) => {
        const size = ctx.px("h2", "font-size");
        return /clamp\(/.test(ctx.css) && size >= 24 && size <= 36;
      }),
      test("base-grid", "Default grid is one column with a 16px gap", (ctx) =>
        ctx.style(".cards", "display") === "grid" && ctx.px(".cards", "gap") === 16,
      ),
      test("wide-grid", "Wide container resolves to three tracks", (ctx) => {
        const columns = ctx.style(".cards", "grid-template-columns").trim().split(/\s+/);
        return columns.length === 3;
      }),
      test("measure", "Section is capped at 960px", (ctx) => ctx.px(".responsive", "max-width") === 960),
    ],
  },
  {
    id: "css-modern-5",
    title: "Modern CSS & Capstone",
    objective:
      "Bring the modern toolkit together: `:is()` and `:has()` for context-aware rules, logical properties for writing-mode safety, `clamp()` for fluid headlines, and a container query so the panel grid responds to its own width rather than the viewport.",
    bullets: [
      "Panels use logical `padding-block`/`padding-inline`",
      "The headline scales with `clamp()`",
      "`:is()` and `:has()` both appear in the stylesheet",
      "A `@container` query switches the grid to three columns",
      "Every panel has a border radius and a white surface",
    ],
    syntax: [
      { code: ".panel:is(.panel--accent) { … }", kind: ":is()", description: "Groups alternatives without repeating the whole selector." },
      { code: ".panel:has(.stat) { background: #F7F1FE; }", kind: ":has()", description: "Styles a parent based on what it contains." },
      { code: "padding-inline: 18px; padding-block: 16px;", kind: "Logical", description: "Respects left-to-right and right-to-left writing modes." },
      { code: "@container (min-width: 560px) { … }", kind: "Container", description: "Responds to the component's own width." },
    ],
    starter: {
      html: `<section class="capstone">
  <header class="capstone-head">
    <p class="eyebrow">Release dashboard</p>
    <h2>Ship with a layout that adapts to itself</h2>
    <p>Container queries let a component respond to its own width, not the viewport.</p>
  </header>

  <div class="panel-grid">
    <article class="panel">
      <h3>Build</h3>
      <p>Every pull request runs the assertion suite.</p>
      <span class="stat">98%</span>
    </article>
    <article class="panel panel--accent">
      <h3>Verify</h3>
      <p>Reference solutions pass before a lesson ships.</p>
    </article>
    <article class="panel">
      <h3>Publish</h3>
      <p>Progress syncs even when the network drops.</p>
    </article>
  </div>
</section>`,
      css: `${base}

.capstone {
  max-width: 720px;
}

.eyebrow {
  margin: 0 0 6px;
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #757682;
}

h2 {
  margin: 0 0 8px;
  font-size: 28px;
  line-height: 1.2;
}

.capstone-head p {
  margin: 0;
  color: #444651;
  line-height: 1.6;
}

.panel-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
  margin-top: 22px;
}

.panel {
  padding: 16px 18px;
  border: 1px solid #E5E0ED;
  border-radius: 14px;
  background-color: #FFFFFF;
}

.panel h3 {
  margin: 0 0 6px;
  font-size: 16px;
  color: #233A87;
}

.panel p {
  margin: 0;
  color: #444651;
  line-height: 1.6;
}

.panel--accent {
  border-color: #3D52A0;
}

.stat {
  display: inline-block;
  margin-top: 10px;
  padding: 2px 10px;
  border-radius: 9999px;
  background-color: #EDE8F5;
  color: #233A87;
  font-size: 12px;
  font-weight: 700;
}`,
    },
    solution: {
      html: `<section class="capstone">
  <header class="capstone-head">
    <p class="eyebrow">Release dashboard</p>
    <h2>Ship with a layout that adapts to itself</h2>
    <p>Container queries let a component respond to its own width, not the viewport.</p>
  </header>

  <div class="panel-grid">
    <article class="panel">
      <h3>Build</h3>
      <p>Every pull request runs the assertion suite.</p>
      <span class="stat">98%</span>
    </article>
    <article class="panel panel--accent">
      <h3>Verify</h3>
      <p>Reference solutions pass before a lesson ships.</p>
    </article>
    <article class="panel">
      <h3>Publish</h3>
      <p>Progress syncs even when the network drops.</p>
    </article>
  </div>
</section>`,
      css: `${base}

.capstone {
  container-type: inline-size;
  max-width: 720px;
}

.capstone-head {
  padding-block: 4px 8px;
  margin-inline: auto;
}

.eyebrow {
  margin: 0 0 6px;
  font-size: 0.75rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #757682;
}

h2 {
  margin: 0 0 8px;
  font-size: clamp(1.5rem, 1rem + 1.6vw, 2.25rem);
  line-height: 1.2;
}

.capstone-head p {
  margin: 0;
  color: #444651;
  line-height: 1.6;
}

.panel-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
  margin-top: 22px;
}

.panel {
  padding-block: 16px;
  padding-inline: 18px;
  border: 1px solid #E5E0ED;
  border-radius: 14px;
  background-color: #FFFFFF;
}

.panel:is(.panel--accent) {
  border-color: #3D52A0;
}

.panel:has(.stat) {
  background-color: #F7F1FE;
}

.panel h3 {
  margin: 0 0 6px;
  font-size: 16px;
  color: #233A87;
}

.panel p {
  margin: 0;
  color: #444651;
  line-height: 1.6;
}

.panel--accent {
  border-color: #3D52A0;
}

.stat {
  display: inline-block;
  margin-top: 10px;
  padding: 2px 10px;
  border-radius: 9999px;
  background-color: #EDE8F5;
  color: #233A87;
  font-size: 12px;
  font-weight: 700;
}

@container (min-width: 560px) {
  .panel-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}`,
    },
    assertions: [
      test("logical-properties", "Panels use logical padding", (ctx) =>
        /padding-block:\s*\d+px/.test(ctx.css) && /padding-inline:\s*\d+px/.test(ctx.css),
      ),
      test("fluid-headline", "Headline uses clamp()", (ctx) => {
        const size = ctx.px("h2", "font-size");
        return /clamp\(/.test(ctx.css) && size >= 24 && size <= 36;
      }),
      test("modern-selectors", ":is() and :has() style context", (ctx) =>
        /:is\(/.test(ctx.css) &&
        /:has\(/.test(ctx.css) &&
        ctx.hasRule(".panel:has(.stat)", "background-color"),
      ),
      test("container-query", "Container query responds to the panel grid", (ctx) =>
        ctx.hasAtRule("container") && /@container\s*\(min-width:\s*560px\)/.test(ctx.css),
      ),
      test("container-grid", "Wide container resolves to three tracks", (ctx) => {
        const columns = ctx.style(".panel-grid", "grid-template-columns").trim().split(/\s+/);
        return ctx.style(".panel-grid", "display") === "grid" && columns.length === 3;
      }),
      test("surfaces", "Panels keep their radius and base surface", (ctx) =>
        ctx.px(".panel", "border-top-left-radius") === 14 &&
        ctx.sameColor(ctx.style(".panel--accent", "background-color"), "#FFFFFF"),
      ),
    ],
  },
];
