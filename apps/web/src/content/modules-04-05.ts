import { test } from "../lib/test-utils";
import type { Challenge } from "../lib/types";

export const selectorsChallenges: Challenge[] = [
    {
      id: "m4c1",
      title: "Element Selectors",
      objective:
        "Start from the bare elements. Reset the page margin, set a brand color on the headline, and give prose a comfortable line height before touching a single class.",
      bullets: ["`body` resets its margin to `0`", "`h1` uses `#233A87`", "`p` line-height measures `1.6`"],
      syntax: [
        { code: "h1 { color: #233A87; }", kind: "Element", description: "Matches every h1 on the page." },
        { code: "p { line-height: 1.6; }", kind: "Element", description: "Unitless line height scales with font size." },
      ],
      starter: {
        html: `<article>
  <h1>Element selectors</h1>
  <p>Style the page without adding a single class attribute.</p>
</article>`,
        css: `/* Target bare elements with element selectors */`,
      },
      solution: {
        html: `<article>
  <h1>Element selectors</h1>
  <p>Style the page without adding a single class attribute.</p>
</article>`,
        css: `body {
  margin: 0;
  padding: 28px;
  font-family: 'Inter', sans-serif;
}

h1 {
  color: #233A87;
  font-size: 32px;
  letter-spacing: -0.02em;
}

p {
  line-height: 1.6;
  color: #444651;
}`,
      },
      assertions: [
        test("margin", "body margin is reset to 0", (ctx) => ctx.px("body", "margin-top") === 0),
        test("h1-color", "h1 uses the brand color", (ctx) => ctx.sameColor(ctx.style("h1", "color"), "#233A87")),
        test("line-height", "p line-height is 1.6", (ctx) => ctx.near(ctx.px("p", "line-height"), 25.6, 1.5)),
        test("h1-size", "h1 is set to 32px", (ctx) => ctx.px("h1", "font-size") === 32),
      ],
    },
    {
      id: "m4c2",
      title: "Class Selectors & Highlight Cards",
      objective:
        "Target `.card-highlight` with a class selector. Style the highlight card with a custom background, a distinct border, generous padding, and headline typography.",
      bullets: [
        "Background: `#EDE8F5`",
        "Border: `2px solid #3D52A0`",
        "Heading weight: `700` in `#233A87`",
        "Padding `24px`, radius `16px`",
      ],
      syntax: [
        { code: ".card-highlight", kind: "Class", description: "Selects elements whose class attribute matches the name." },
        { code: ".card-highlight h2", kind: "Descendant", description: "Applies rules to h2 tags nested inside the card." },
      ],
      starter: {
        html: `<article class="card-highlight">
  <span class="badge">Target result</span>
  <h2>Learn HTML &amp; CSS</h2>
  <p>Interactive web development made intuitive. Hands-on feedback loops ensure principles translate cleanly into mastery.</p>
  <button type="button">Explore</button>
</article>`,
        css: `/* Lesson 04: CSS Selectors & Specificity */
body {
  margin: 0;
  padding: 24px;
  font-family: 'Plus Jakarta Sans', sans-serif;
  background-color: #FCF8FF;
}

/* Challenge: apply class-selector rules */
.card-highlight {
}`,
      },
      solution: {
        html: `<article class="card-highlight">
  <span class="badge">Target result</span>
  <h2>Learn HTML &amp; CSS</h2>
  <p>Interactive web development made intuitive. Hands-on feedback loops ensure principles translate cleanly into mastery.</p>
  <button type="button">Explore</button>
</article>`,
        css: `/* Lesson 04: CSS Selectors & Specificity */
body {
  margin: 0;
  padding: 24px;
  font-family: 'Plus Jakarta Sans', sans-serif;
  background-color: #FCF8FF;
}

.badge {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 9999px;
  background: #3D52A0;
  color: #FFFFFF;
  font-size: 11px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

/* Challenge: apply class-selector rules */
.card-highlight {
  background-color: #EDE8F5;
  border: 2px solid #3D52A0;
  border-radius: 16px;
  padding: 24px;
}

.card-highlight h2 {
  color: #233A87;
  font-weight: 700;
}

.card-highlight button {
  padding: 8px 18px;
  border: none;
  border-radius: 8px;
  background: #3D52A0;
  color: #FFFFFF;
  font-family: inherit;
  cursor: pointer;
}`,
      },
      assertions: [
        test("bg", "Card background is #EDE8F5", (ctx) =>
          ctx.count(".card-highlight") > 0 && ctx.sameColor(ctx.style(".card-highlight", "background-color"), "#EDE8F5"),
        ),
        test("border", "Border is 2px solid #3D52A0", (ctx) =>
          ctx.px(".card-highlight", "border-top-width") === 2 &&
          ctx.style(".card-highlight", "border-top-style") === "solid" &&
          ctx.sameColor(ctx.style(".card-highlight", "border-top-color"), "#3D52A0"),
        ),
        test("heading", "h2 is 700 weight and brand colored", (ctx) =>
          Number(ctx.style(".card-highlight h2", "font-weight")) >= 700 &&
          ctx.sameColor(ctx.style(".card-highlight h2", "color"), "#233A87"),
        ),
        test("spacing", "Padding 24px and radius 16px", (ctx) =>
          ctx.px(".card-highlight", "padding-top") === 24 && ctx.px(".card-highlight", "border-top-left-radius") === 16,
        ),
      ],
    },
    {
      id: "m4c3",
      title: "Compound Selectors",
      objective:
        "One card is active, the rest are idle. Style only `.card.is-active` so the active treatment never leaks into sibling cards.",
      bullets: [
        "Active card is selected with `.card.is-active`",
        "Active background `#EDE8F5` with a `2px` cobalt border",
        "Idle `.card` elements stay white",
      ],
      syntax: [
        { code: ".card.is-active", kind: "Compound", description: "Matches only elements carrying both classes." },
        { code: ".card:not(.is-active)", kind: "Negation", description: "Matches cards that are not active." },
      ],
      starter: {
        html: `<article class="card is-active">
  <h2>Active card</h2>
  <p>This card carries both classes.</p>
</article>

<article class="card">
  <h2>Idle card</h2>
  <p>This one should stay neutral.</p>
</article>`,
        css: `.card {
  background-color: #FFFFFF;
  border: 2px solid #E5E0ED;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 16px;
}

/* Challenge: style only the active card */`,
      },
      solution: {
        html: `<article class="card is-active">
  <h2>Active card</h2>
  <p>This card carries both classes.</p>
</article>

<article class="card">
  <h2>Idle card</h2>
  <p>This one should stay neutral.</p>
</article>`,
        css: `.card {
  background-color: #FFFFFF;
  border: 2px solid #E5E0ED;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 16px;
}

/* Challenge: style only the active card */
.card.is-active {
  background-color: #EDE8F5;
  border: 2px solid #3D52A0;
  border-radius: 16px;
}

.card.is-active h2 {
  color: #233A87;
}`,
      },
      assertions: [
        test("target", "One active and one idle card exist", (ctx) => ctx.count(".card.is-active") === 1 && ctx.count(".card:not(.is-active)") >= 1),
        test("active-bg", "Active card background is #EDE8F5", (ctx) =>
          ctx.count(".card.is-active") > 0 && ctx.sameColor(ctx.style(".card.is-active", "background-color"), "#EDE8F5"),
        ),
        test("idle-bg", "Idle card stays white", (ctx) =>
          ctx.count(".card:not(.is-active)") > 0 && ctx.sameColor(ctx.style(".card:not(.is-active)", "background-color"), "#FFFFFF"),
        ),
        test("active-border", "Active border is 2px solid #3D52A0", (ctx) =>
          ctx.px(".card.is-active", "border-top-width") === 2 && ctx.sameColor(ctx.style(".card.is-active", "border-top-color"), "#3D52A0"),
        ),
      ],
    },
    {
      id: "m4c4",
      title: "Specificity & IDs",
      objective:
        "A class rule already colors the headline. Add an ID rule that outranks it without `!important`, then confirm the computed color flips.",
      bullets: ["Add a `#hero-title` rule", "Color resolves to `#0E3A8B`", "Font size is `40px`"],
      syntax: [
        { code: "#hero-title { color: #0E3A8B; }", kind: "ID", description: "One per page, highest selector weight." },
        { code: "0, 1, 0  vs  1, 0, 0", kind: "Specificity", description: "Class vs ID weight comparison." },
      ],
      starter: {
        html: `<header>
  <p class="eyebrow">Cascade deep dive</p>
  <h1 id="hero-title" class="title">Specificity wins the tie</h1>
</header>`,
        css: `.title {
  color: #7091E6;
  font-size: 28px;
  font-family: 'Plus Jakarta Sans', sans-serif;
  letter-spacing: -0.02em;
}

/* Challenge: outrank .title with an ID selector */`,
      },
      solution: {
        html: `<header>
  <p class="eyebrow">Cascade deep dive</p>
  <h1 id="hero-title" class="title">Specificity wins the tie</h1>
</header>`,
        css: `.title {
  color: #7091E6;
  font-size: 28px;
  font-family: 'Plus Jakarta Sans', sans-serif;
  letter-spacing: -0.02em;
}

/* Challenge: outrank .title with an ID selector */
#hero-title {
  color: #0E3A8B;
  font-size: 40px;
}`,
      },
      assertions: [
        test("rule", "A #hero-title rule is declared", (ctx) => ctx.hasRule("#hero-title", "color")),
        test("color", "Computed color resolves to #0E3A8B", (ctx) =>
          ctx.count("#hero-title") > 0 && ctx.sameColor(ctx.style("#hero-title", "color"), "#0E3A8B"),
        ),
        test("size", "Computed size resolves to 40px", (ctx) => ctx.px("#hero-title", "font-size") === 40),
      ],
    },
    {
      id: "m4c5",
      title: "Pseudo-classes & Media Queries",
      objective:
        "Static rules only get you so far. Add an interactive hover state, a visible keyboard focus ring, and a media query that tightens spacing on small screens.",
      bullets: [
        "`.pill:hover` changes the background to `#DCE1FF`",
        "`:focus-visible` declares an outline",
        "A `@media` block adapts the layout",
      ],
      syntax: [
        { code: ".pill:hover { … }", kind: "Pseudo-class", description: "Applies while the pointer is over the element." },
        { code: "@media (max-width: 640px) { … }", kind: "Media query", description: "Conditional rules for a viewport range." },
      ],
      starter: {
        html: `<div id="docs"></div>
<a class="pill" href="#docs">Read the docs</a>`,
        css: `.pill {
  display: inline-block;
  padding: 10px 20px;
  border-radius: 9999px;
  background-color: #F1ECF9;
  color: #233A87;
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-weight: 700;
  text-decoration: none;
}

/* Challenge: add hover, focus-visible and a media query */`,
      },
      solution: {
        html: `<div id="docs"></div>
<a class="pill" href="#docs">Read the docs</a>`,
        css: `.pill {
  display: inline-block;
  padding: 10px 20px;
  border-radius: 9999px;
  background-color: #F1ECF9;
  color: #233A87;
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-weight: 700;
  text-decoration: none;
}

/* Challenge: add hover, focus-visible and a media query */
.pill:hover {
  background-color: #DCE1FF;
}

.pill:focus-visible {
  outline: 2px solid #7091E6;
  outline-offset: 2px;
}

@media (max-width: 640px) {
  .pill {
    padding: 8px 14px;
    font-size: 13px;
  }
}`,
      },
      assertions: [
        test("anchor", "The link declares a real destination", (ctx) => {
          const anchor = ctx.query("a[href]");
          return !!anchor && (anchor.getAttribute("href") ?? "").trim().length > 1;
        }),
        test("hover", "Hover state sets a background", (ctx) => ctx.hasRule(".pill:hover", "background-color")),
        test("focus", "Focus-visible declares an outline", (ctx) => ctx.hasRule(":focus-visible", "outline")),
        test("media", "A media query adapts the layout", (ctx) => ctx.hasAtRule("media")),
      ],
    },
];

export const boxModelChallenges: Challenge[] = [
    {
      id: "m5c1",
      title: "The Box Model",
      objective:
        "A rendered box is content + padding + border. Set the box to `border-box` so the declared width is the width you actually get, then verify the maths in the preview.",
      bullets: [
        "`box-sizing: border-box`",
        "Rendered width measures exactly `240px`",
        "Padding `20px`, border `4px solid #3D52A0`",
        "Height `120px`",
      ],
      syntax: [
        { code: "box-sizing: border-box;", kind: "Reset", description: "Padding and border are counted inside the declared width." },
        { code: "width: 240px;", kind: "Dimension", description: "The used content width once border-box applies." },
      ],
      starter: {
        html: `<div class="box">Content</div>`,
        css: `.box {
  background-color: #DCE1FF;
  color: #233A87;
  font-family: 'Inter', sans-serif;
}

/* Challenge: size the box and switch the sizing model */`,
      },
      solution: {
        html: `<div class="box">Content</div>`,
        css: `.box {
  background-color: #DCE1FF;
  color: #233A87;
  font-family: 'Inter', sans-serif;
  box-sizing: border-box;
  width: 240px;
  height: 120px;
  padding: 20px;
  border: 4px solid #3D52A0;
}`,
      },
      assertions: [
        test("sizing", "box-sizing is border-box", (ctx) =>
          ctx.count(".box") > 0 && ctx.style(".box", "box-sizing") === "border-box",
        ),
        test("width", "Rendered width is 240px", (ctx) => {
          const box = ctx.query(".box");
          return !!box && ctx.near(box.getBoundingClientRect().width, 240, 1);
        }),
        test("padding", "Padding is 20px", (ctx) => ctx.px(".box", "padding-top") === 20),
        test("border", "Border is 4px solid cobalt", (ctx) =>
          ctx.px(".box", "border-top-width") === 4 && ctx.sameColor(ctx.style(".box", "border-top-color"), "#3D52A0"),
        ),
      ],
    },
    {
      id: "m5c2",
      title: "Auto Margins & Centering",
      objective:
        "Centering a block needs a bounded width and equal free space on both sides. Constrain the container, then let `margin: auto` distribute the remainder.",
      bullets: ["`max-width: 480px`", "`margin: 0 auto` centers the block", "`padding: 24px` inside the card"],
      syntax: [
        { code: "max-width: 480px;", kind: "Constraint", description: "Caps width without breaking small screens." },
        { code: "margin: 0 auto;", kind: "Centering", description: "Equal left and right margins absorb free space." },
      ],
      starter: {
        html: `<main class="page">
  <div class="container">
    <h2>Centered content</h2>
    <p>Measure the margins on both sides.</p>
  </div>
</main>`,
        css: `.page {
  background-color: #F7F1FE;
  padding: 32px;
}

.container {
  background-color: #FFFFFF;
  border-radius: 16px;
  box-shadow: 0 4px 20px -2px rgba(61, 82, 160, 0.08);
}

/* Challenge: constrain and center the container */`,
      },
      solution: {
        html: `<main class="page">
  <div class="container">
    <h2>Centered content</h2>
    <p>Measure the margins on both sides.</p>
  </div>
</main>`,
        css: `.page {
  background-color: #F7F1FE;
  padding: 32px;
}

.container {
  background-color: #FFFFFF;
  border-radius: 16px;
  box-shadow: 0 4px 20px -2px rgba(61, 82, 160, 0.08);
  max-width: 480px;
  margin: 0 auto;
  padding: 24px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}`,
      },
      assertions: [
        test("max-width", "Container max-width is 480px", (ctx) => ctx.px(".container", "max-width") === 480),
        test("margins", "Left and right margins are equal and positive", (ctx) => {
          const left = ctx.px(".container", "margin-left");
          const right = ctx.px(".container", "margin-right");
          return left > 0 && ctx.near(left, right, 1);
        }),
        test("centered", "Container is horizontally centered", (ctx) => {
          const el = ctx.query(".container");
          const parent = el?.parentElement;
          if (!el || !parent) return false;
          const rect = el.getBoundingClientRect();
          const parentRect = parent.getBoundingClientRect();
          const left = rect.left - parentRect.left;
          const right = parentRect.right - rect.right;
          // Equal free space on both sides, and narrower than its parent.
          return ctx.near(left, right, 2) && rect.width < parentRect.width - 40;
        }),
        test("padding", "Container padding is 24px", (ctx) => ctx.px(".container", "padding-top") === 24),
      ],
    },
    {
      id: "m5c3",
      title: "Flexbox Toolbar",
      objective:
        "Turn a stacked header into a toolbar. Flexbox solves alignment in one declaration instead of floats and magic margins.",
      bullets: [
        "`.toolbar` is `display: flex`",
        "`justify-content: space-between`",
        "`align-items: center`",
        "`gap: 16px` and padding `12px 24px`",
      ],
      syntax: [
        { code: "display: flex;", kind: "Layout", description: "Lays children out on the main axis." },
        { code: "justify-content: space-between;", kind: "Distribution", description: "Pushes the ends apart." },
      ],
      starter: {
        html: `<div id="docs" class="toolbar">
  <span class="brand">CodeCraft</span>
  <nav class="links">
    <a href="#docs">Docs</a>
    <a href="#blog">Blog</a>
  </nav>
</div>

<div id="blog" class="toolbar">
  <span class="brand">Blog</span>
  <nav class="links">
    <a href="#docs">Docs</a>
    <a href="#blog">Blog</a>
  </nav>
</div>`,
        css: `.toolbar {
  background-color: #FFFFFF;
  border-radius: 12px;
  box-shadow: 0 4px 20px -2px rgba(61, 82, 160, 0.08);
}

.brand {
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-weight: 700;
  font-size: 18px;
  color: #233A87;
}

.links a {
  color: #385BAC;
  text-decoration: none;
  font-family: 'Inter', sans-serif;
  font-size: 14px;
}

/* Challenge: lay the toolbar out with flexbox */`,
      },
      solution: {
        html: `<div id="docs" class="toolbar">
  <span class="brand">CodeCraft</span>
  <nav class="links">
    <a href="#docs">Docs</a>
    <a href="#blog">Blog</a>
  </nav>
</div>

<div id="blog" class="toolbar">
  <span class="brand">Blog</span>
  <nav class="links">
    <a href="#docs">Docs</a>
    <a href="#blog">Blog</a>
  </nav>
</div>`,
        css: `.toolbar {
  background-color: #FFFFFF;
  border-radius: 12px;
  box-shadow: 0 4px 20px -2px rgba(61, 82, 160, 0.08);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 12px 24px;
}

.brand {
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-weight: 700;
  font-size: 18px;
  color: #233A87;
}

.links {
  display: flex;
  gap: 12px;
}

.links a {
  color: #385BAC;
  text-decoration: none;
  font-family: 'Inter', sans-serif;
  font-size: 14px;
}`,
      },
      assertions: [
        test("display", "Toolbar is a flex container", (ctx) =>
          ctx.count(".toolbar") > 0 && ctx.style(".toolbar", "display") === "flex",
        ),
        test("justify", "Items are pushed to the edges", (ctx) =>
          ctx.count(".toolbar") > 0 && ctx.style(".toolbar", "justify-content") === "space-between",
        ),
        test("align", "Items are vertically centered", (ctx) =>
          ctx.count(".toolbar") > 0 && ctx.style(".toolbar", "align-items") === "center",
        ),
        test("gap", "Gap and padding match the spec", (ctx) => ctx.px(".toolbar", "gap") === 16 && ctx.px(".toolbar", "padding-top") === 12),
      ],
    },
    {
      id: "m5c4",
      title: "Responsive Grid",
      objective:
        "Three tiles on desktop, one on mobile. Build the grid, then wrap the collapse inside a media query so the layout responds to the viewport.",
      bullets: [
        "`.grid` is `display: grid`",
        "Three equal columns with `repeat(3, 1fr)`",
        "`gap: 16px` between tiles",
        "`@media (max-width: 720px)` collapses to one column",
      ],
      syntax: [
        { code: "grid-template-columns: repeat(3, 1fr);", kind: "Grid", description: "Three equal flexible tracks." },
        { code: "@media (max-width: 720px) { … }", kind: "Media query", description: "Rules for narrow viewports only." },
      ],
      starter: {
        html: `<section class="grid">
  <article class="tile">One</article>
  <article class="tile">Two</article>
  <article class="tile">Three</article>
</section>`,
        css: `.tile {
  padding: 16px;
  background-color: #DCE1FF;
  border-radius: 12px;
  font-family: 'Inter', sans-serif;
  color: #233A87;
  text-align: center;
}

/* Challenge: build a responsive grid */`,
      },
      solution: {
        html: `<section class="grid">
  <article class="tile">One</article>
  <article class="tile">Two</article>
  <article class="tile">Three</article>
</section>`,
        css: `.tile {
  padding: 16px;
  background-color: #DCE1FF;
  border-radius: 12px;
  font-family: 'Inter', sans-serif;
  color: #233A87;
  text-align: center;
}

/* Challenge: build a responsive grid */
.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

@media (max-width: 720px) {
  .grid {
    grid-template-columns: 1fr;
  }
}`,
      },
      assertions: [
        test("display", "Grid is a grid container", (ctx) =>
          ctx.count(".grid") > 0 && ctx.style(".grid", "display") === "grid",
        ),
        test("columns", "Three equal columns are declared", (ctx) => {
          const cols = ctx.style(".grid", "grid-template-columns").trim().split(/\s+/);
          return cols.length === 3;
        }),
        test("gap", "Gap is 16px", (ctx) => ctx.px(".grid", "gap") === 16),
        test("responsive", "A media query collapses the grid", (ctx) => ctx.hasAtRule("media") && /max-width/.test(ctx.css)),
      ],
    },
];
