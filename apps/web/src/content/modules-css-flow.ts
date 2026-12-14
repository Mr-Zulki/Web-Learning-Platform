import { test } from "../lib/test-utils";
import type { Challenge } from "../lib/types";

const base = `body {
  margin: 0;
  padding: 28px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}

h2 {
  font-family: 'Plus Jakarta Sans', sans-serif;
  color: #233A87;
}`;

export const cssFlowChallenges: Challenge[] = [
  {
    id: "css-flow-1",
    title: "Display & Normal Flow",
    objective:
      "Before flexbox or grid, elements lay themselves out in normal flow. Learn what `block`, `inline`, `inline-block`, and `none` actually do, then predict which elements stack and which share a line.",
    bullets: [
      "The `.panel` is a block box that fills the available width",
      "`.pill` stays inline, so it sits inside the sentence",
      "`.chip` is `inline-block` and accepts vertical padding",
      "`.hidden-sample` is removed with `display: none`",
      "The panel starts below the paragraph in normal flow",
    ],
    syntax: [
      { code: "display: block;", kind: "Block", description: "Starts on a new line and fills the width it is given." },
      { code: "display: inline;", kind: "Inline", description: "Shares a line; width and vertical padding do not push neighbours." },
      { code: "display: inline-block;", kind: "Hybrid", description: "Sits in the line but keeps its box dimensions." },
      { code: "display: none;", kind: "Removed", description: "Takes the element out of layout and the accessibility tree." },
    ],
    starter: {
      html: `<section class="flow">
  <h2>Normal flow</h2>
  <p class="note">
    Blocks stack. Inline elements share a line.
    <span class="pill">inline</span>
    and
    <span class="chip">inline-block</span>
    behave differently when you add padding.
  </p>
  <div class="panel">Block panel</div>
  <span class="hidden-sample">This should not render.</span>
</section>`,
      css: `${base}

.flow {
  max-width: 560px;
}

.note {
  margin: 0 0 14px;
  line-height: 1.7;
  color: #444651;
}

.panel {
  padding: 16px;
  border-radius: 12px;
  background-color: #DCE1FF;
  color: #233A87;
  font-weight: 600;
}

.pill {
  padding: 4px 10px;
  border-radius: 9999px;
  background-color: #EDE8F5;
}

.chip {
  display: inline;
  padding: 4px 10px;
  border-radius: 8px;
  background-color: #3D52A0;
  color: #FFFFFF;
}

.hidden-sample {
  display: inline;
  padding: 2px 8px;
  background-color: #FFE1E1;
}`,
    },
    solution: {
      html: `<section class="flow">
  <h2>Normal flow</h2>
  <p class="note">
    Blocks stack. Inline elements share a line.
    <span class="pill">inline</span>
    and
    <span class="chip">inline-block</span>
    behave differently when you add padding.
  </p>
  <div class="panel">Block panel</div>
  <span class="hidden-sample">This should not render.</span>
</section>`,
      css: `${base}

.flow {
  max-width: 560px;
}

.note {
  margin: 0 0 14px;
  line-height: 1.7;
  color: #444651;
}

.panel {
  display: block;
  padding: 16px;
  border-radius: 12px;
  background-color: #DCE1FF;
  color: #233A87;
  font-weight: 600;
}

.pill {
  display: inline;
  padding: 4px 10px;
  border-radius: 9999px;
  background-color: #EDE8F5;
}

.chip {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 8px;
  background-color: #3D52A0;
  color: #FFFFFF;
}

.hidden-sample {
  display: none;
}`,
    },
    assertions: [
      test("block", "Panel is a full-width block box", (ctx) => {
        const panel = ctx.query(".panel");
        return (
          !!panel &&
          ctx.style(".panel", "display") === "block" &&
          panel.getBoundingClientRect().width > 300
        );
      }),
      test("inline", "Pill stays inline", (ctx) => ctx.count(".pill") > 0 && ctx.style(".pill", "display") === "inline"),
      test("inline-block", "Chip is inline-block with padding", (ctx) =>
        ctx.count(".chip") > 0 &&
        ctx.style(".chip", "display") === "inline-block" &&
        ctx.px(".chip", "padding-top") === 4,
      ),
      test("removed", "Hidden sample is removed from layout", (ctx) => {
        const sample = ctx.query(".hidden-sample");
        return (
          !!sample &&
          ctx.style(".hidden-sample", "display") === "none" &&
          sample.getBoundingClientRect().width === 0
        );
      }),
      test("flow-order", "Panel follows the paragraph in normal flow", (ctx) => {
        const note = ctx.query(".note");
        const panel = ctx.query(".panel");
        if (!note || !panel) return false;
        return panel.getBoundingClientRect().top >= note.getBoundingClientRect().bottom - 1;
      }),
    ],
  },
  {
    id: "css-flow-2",
    title: "Colors, Units & Typography",
    objective:
      "A readable page is a system: a modular type scale, a measure that does not run too wide, and colors that carry meaning. Use `rem` for type, unitless `line-height`, and letter spacing to separate labels from body copy.",
    bullets: [
      "The headline is `2rem` and the lede is `1.125rem`",
      "Body copy is `1rem` and captions are `0.8125rem`",
      "Body line-height resolves to `1.65`",
      "The eyebrow label uses `0.12em` letter spacing",
      "Caption text is muted with `#757682`",
    ],
    syntax: [
      { code: "font-size: 1.125rem;", kind: "Relative", description: "Scales with the user's root font size." },
      { code: "line-height: 1.65;", kind: "Leading", description: "Unitless values scale with each element's font size." },
      { code: "letter-spacing: 0.12em;", kind: "Tracking", description: "Spacing relative to the current font size." },
      { code: "color: rgb(117, 118, 130);", kind: "Color", description: "One muted tone for secondary text." },
    ],
    starter: {
      html: `<article class="type-lab">
  <p class="eyebrow">Design fundamentals</p>
  <h2>Readable type is a system, not a font choice</h2>
  <p class="lede">A modular scale keeps headings distinct without shouting.</p>
  <p class="body">
    Body copy should sit at a comfortable measure with generous leading, so the eye can find the
    next line without effort.
  </p>
  <p class="caption">Captions carry secondary detail at a smaller size.</p>
</article>`,
      css: `body {
  margin: 0;
  padding: 28px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}

.type-lab {
  max-width: 540px;
}

.eyebrow {
  margin: 0 0 8px;
  font-size: 12px;
  text-transform: uppercase;
}

h2 {
  margin: 0 0 12px;
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 28px;
  color: #233A87;
}

.lede {
  margin: 0 0 16px;
  font-size: 17px;
}

.body {
  margin: 0 0 16px;
  font-size: 15px;
}

.caption {
  margin: 0;
  font-size: 12px;
}`,
    },
    solution: {
      html: `<article class="type-lab">
  <p class="eyebrow">Design fundamentals</p>
  <h2>Readable type is a system, not a font choice</h2>
  <p class="lede">A modular scale keeps headings distinct without shouting.</p>
  <p class="body">
    Body copy should sit at a comfortable measure with generous leading, so the eye can find the
    next line without effort.
  </p>
  <p class="caption">Captions carry secondary detail at a smaller size.</p>
</article>`,
      css: `body {
  margin: 0;
  padding: 28px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}

.type-lab {
  max-width: 540px;
}

.eyebrow {
  margin: 0 0 8px;
  font-size: 0.75rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: hsl(226, 31%, 45%);
}

h2 {
  margin: 0 0 12px;
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 2rem;
  line-height: 1.2;
  letter-spacing: -0.02em;
  color: #233A87;
}

.lede {
  margin: 0 0 16px;
  font-size: 1.125rem;
  line-height: 1.5;
  color: #444651;
}

.body {
  margin: 0 0 16px;
  font-size: 1rem;
  line-height: 1.65;
}

.caption {
  margin: 0;
  font-size: 0.8125rem;
  color: rgb(117, 118, 130);
}`,
    },
    assertions: [
      test("scale", "Headline and lede follow a rem scale", (ctx) =>
        ctx.px("h2", "font-size") === 32 && ctx.px(".lede", "font-size") === 18,
      ),
      test("body-units", "Body copy is 1rem and captions are smaller", (ctx) =>
        ctx.px(".body", "font-size") === 16 && ctx.px(".caption", "font-size") === 13,
      ),
      test("leading", "Body line-height is 1.65", (ctx) => ctx.near(ctx.px(".body", "line-height"), 26.4, 1.5)),
      test("tracking", "Eyebrow uses em-based letter spacing", (ctx) =>
        ctx.near(ctx.px(".eyebrow", "letter-spacing"), 1.44, 0.2),
      ),
      test("muted-color", "Caption uses the muted tone", (ctx) => ctx.sameColor(ctx.style(".caption", "color"), "#757682")),
    ],
  },
  {
    id: "css-flow-3",
    title: "Backgrounds, Borders & Shadows",
    objective:
      "Surfaces communicate hierarchy. Layer a subtle background wash under a border and a soft shadow for resting cards, then raise an accent surface with a gradient and a stronger elevation — all without images or extra markup.",
    bullets: [
      "Resting cards have a `1px solid #E5E0ED` border",
      "Both panels use a `16px` radius",
      "The accent panel paints a linear gradient",
      "Resting cards carry a layered box shadow",
      "Accent text is white for contrast against the gradient",
    ],
    syntax: [
      { code: "border: 1px solid #E5E0ED;", kind: "Border", description: "Width, style, and color in one shorthand." },
      { code: "border-radius: 16px;", kind: "Radius", description: "Softens the corners of the box." },
      { code: "background-image: linear-gradient(135deg, #233A87, #7091E6);", kind: "Gradient", description: "A gradient painted above the background color." },
      { code: "box-shadow: 0 1px 2px rgba(0,0,0,0.06), 0 12px 24px -12px rgba(35,58,135,0.35);", kind: "Elevation", description: "Layer a tight contact shadow with a soft ambient one." },
    ],
    starter: {
      html: `<section class="surfaces">
  <h2>Surface tokens</h2>
  <article class="panel">Resting card with a quiet surface.</article>
  <article class="panel panel--accent">Accent card with a gradient wash.</article>
</section>`,
      css: `${base}

body {
  background-color: #F7F1FE;
}

.surfaces {
  display: grid;
  gap: 16px;
  max-width: 520px;
}

.panel {
  padding: 24px;
  background-color: #FFFFFF;
  color: #444651;
  line-height: 1.6;
}

.panel--accent {
  background-color: #3D52A0;
  color: #FFFFFF;
}`,
    },
    solution: {
      html: `<section class="surfaces">
  <h2>Surface tokens</h2>
  <article class="panel">Resting card with a quiet surface.</article>
  <article class="panel panel--accent">Accent card with a gradient wash.</article>
</section>`,
      css: `${base}

body {
  background-color: #F7F1FE;
}

.surfaces {
  display: grid;
  gap: 16px;
  max-width: 520px;
}

.panel {
  padding: 24px;
  border: 1px solid #E5E0ED;
  border-radius: 16px;
  background-color: #FFFFFF;
  background-image: linear-gradient(180deg, rgba(255, 255, 255, 0) 0%, rgba(237, 232, 245, 0.6) 100%);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06), 0 12px 24px -12px rgba(35, 58, 135, 0.25);
  color: #444651;
  line-height: 1.6;
}

.panel--accent {
  border: 2px solid #233A87;
  background-color: #233A87;
  background-image: linear-gradient(135deg, #233A87 0%, #7091E6 100%);
  box-shadow: 0 2px 4px rgba(15, 23, 42, 0.12), 0 18px 36px -14px rgba(35, 58, 135, 0.55);
  color: #FFFFFF;
  font-weight: 600;
}`,
    },
    assertions: [
      test("border", "Resting card has the hairline border", (ctx) =>
        ctx.px(".panel", "border-top-width") === 1 &&
        ctx.style(".panel", "border-top-style") === "solid" &&
        ctx.sameColor(ctx.style(".panel", "border-top-color"), "#E5E0ED"),
      ),
      test("radius", "Both surfaces share a 16px radius", (ctx) =>
        ctx.px(".panel", "border-top-left-radius") >= 16 &&
        ctx.px(".panel--accent", "border-top-left-radius") >= 16,
      ),
      test("gradient", "Accent surface paints a gradient", (ctx) =>
        /gradient/.test(ctx.style(".panel--accent", "background-image")),
      ),
      test("shadow", "Resting card carries a layered shadow", (ctx) => {
        const shadow = ctx.style(".panel", "box-shadow");
        return shadow !== "none" && shadow.length > 20;
      }),
      test("contrast", "Accent copy is white", (ctx) => ctx.sameColor(ctx.style(".panel--accent", "color"), "#FFFFFF")),
    ],
  },
];
