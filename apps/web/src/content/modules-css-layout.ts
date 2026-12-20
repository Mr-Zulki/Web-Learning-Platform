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

export const cssLayoutChallenges: Challenge[] = [
  {
    id: "css-layout-1",
    title: "Grid Areas & Layout Patterns",
    objective:
      "Named grid areas turn a layout sketch into code you can read. Draw a two-column page with `grid-template-areas`, place each region by name, then redefine the map at a breakpoint so the page stacks cleanly.",
    bullets: [
      "`.page` declares a named `grid-template-areas` map",
      "Header and footer span both columns",
      "Main and aside sit by name, not by source order",
      "Tracks are `220px 1fr` with a `16px` gap",
      "A `700px` breakpoint collapses to a single column",
    ],
    syntax: [
      { code: 'grid-template-areas: "header header" "nav main";', kind: "Map", description: "Each quoted row names the areas in that row." },
      { code: "grid-area: main;", kind: "Placement", description: "Drops an item into every cell carrying that name." },
      { code: "grid-template-columns: 220px 1fr;", kind: "Tracks", description: "One fixed sidebar and one flexible column." },
      { code: '@media (max-width: 700px) { … }', kind: "Breakpoint", description: "Replace the map with a single stacked column." },
    ],
    starter: {
      html: `<div class="page">
  <header class="site-header">CodeCraft</header>
  <nav class="site-nav">
    <a href="#docs">Docs</a>
    <a href="#blog">Blog</a>
  </nav>
  <main id="docs" class="site-main">
    <h2>Named areas</h2>
    <p>Place each region by name instead of chasing source order.</p>
  </main>
  <aside id="blog" class="site-aside">
    <h2>Tip</h2>
    <p>Start with the sketch, then name the cells.</p>
  </aside>
  <footer class="site-footer">© 2026 CodeCraft</footer>
</div>`,
      css: `${base}

.page {
  max-width: 720px;
}

.site-header,
.site-footer {
  padding: 14px 18px;
  border-radius: 12px;
  background-color: #233A87;
  color: #FFFFFF;
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-weight: 700;
}

.site-nav {
  display: flex;
  gap: 12px;
  padding: 12px 0;
}

.site-nav a {
  color: #385BAC;
  font-weight: 600;
  text-decoration: none;
}

.site-main,
.site-aside {
  padding: 16px;
  border: 1px solid #E5E0ED;
  border-radius: 12px;
  background-color: #FFFFFF;
}

.site-main h2,
.site-aside h2 {
  margin: 0 0 6px;
  font-size: 18px;
}

.site-main p,
.site-aside p {
  margin: 0;
  line-height: 1.6;
  color: #444651;
}`,
    },
    solution: {
      html: `<div class="page">
  <header class="site-header">CodeCraft</header>
  <nav class="site-nav">
    <a href="#docs">Docs</a>
    <a href="#blog">Blog</a>
  </nav>
  <main id="docs" class="site-main">
    <h2>Named areas</h2>
    <p>Place each region by name instead of chasing source order.</p>
  </main>
  <aside id="blog" class="site-aside">
    <h2>Tip</h2>
    <p>Start with the sketch, then name the cells.</p>
  </aside>
  <footer class="site-footer">© 2026 CodeCraft</footer>
</div>`,
      css: `${base}

.page {
  display: grid;
  grid-template-columns: 220px 1fr;
  grid-template-rows: auto auto 1fr auto;
  grid-template-areas:
    "header header"
    "nav main"
    "aside main"
    "footer footer";
  gap: 16px;
  max-width: 720px;
}

.site-header {
  grid-area: header;
}

.site-nav {
  grid-area: nav;
  display: flex;
  gap: 12px;
  padding: 12px 0;
}

.site-main {
  grid-area: main;
}

.site-aside {
  grid-area: aside;
}

.site-footer {
  grid-area: footer;
}

.site-header,
.site-footer {
  padding: 14px 18px;
  border-radius: 12px;
  background-color: #233A87;
  color: #FFFFFF;
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-weight: 700;
}

.site-nav a {
  color: #385BAC;
  font-weight: 600;
  text-decoration: none;
}

.site-main,
.site-aside {
  padding: 16px;
  border: 1px solid #E5E0ED;
  border-radius: 12px;
  background-color: #FFFFFF;
}

.site-main h2,
.site-aside h2 {
  margin: 0 0 6px;
  font-size: 18px;
}

.site-main p,
.site-aside p {
  margin: 0;
  line-height: 1.6;
  color: #444651;
}

@media (max-width: 700px) {
  .page {
    grid-template-columns: 1fr;
    grid-template-areas:
      "header"
      "nav"
      "main"
      "aside"
      "footer";
  }
}`,
    },
    assertions: [
      test("areas", "Page declares a named area map", (ctx) => {
        const areas = ctx.style(".page", "grid-template-areas");
        return areas.includes("header") && areas.includes("main") && areas.includes("footer");
      }),
      test("placement", "Main and aside are placed by name", (ctx) =>
        ctx.style(".site-main", "grid-column-start").includes("main") &&
        ctx.style(".site-aside", "grid-column-start").includes("aside"),
      ),
      test("tracks", "Two tracks and a 16px gap", (ctx) => {
        const columns = ctx.style(".page", "grid-template-columns").trim().split(/\s+/);
        return columns.length === 2 && ctx.px(".page", "gap") === 16;
      }),
      test("header-spans", "Header spans both columns", (ctx) => {
        const header = ctx.query(".site-header");
        const page = ctx.query(".page");
        if (!header || !page) return false;
        return ctx.near(header.getBoundingClientRect().width, page.getBoundingClientRect().width, 2);
      }),
      test("responsive", "A 700px breakpoint stacks the layout", (ctx) =>
        ctx.hasAtRule("media") && /@media\s*\(max-width:\s*700px\)/.test(ctx.css),
      ),
    ],
  },
  {
    id: "css-layout-2",
    title: "Positioning & z-index",
    objective:
      "Normal flow is the default, but some elements need to escape it: a sticky bar, a badge pinned to its card, and a floating note. Choose the right positioning context and control overlap with `z-index` instead of source order.",
    bullets: [
      "The header is `position: sticky` at `top: 0`",
      "Cards establish a `relative` positioning context",
      "The flag is absolute, pinned above the card corner",
      "The raised card sits above its sibling with `z-index: 2`",
      "The corner note is fixed with a higher `z-index`",
    ],
    syntax: [
      { code: "position: sticky; top: 0;", kind: "Sticky", description: "Scrolls normally, then pins once it reaches the offset." },
      { code: "position: relative;", kind: "Context", description: "Keeps the element in flow while anchoring absolute children." },
      { code: "position: absolute; top: -10px; right: 12px;", kind: "Absolute", description: "Removed from flow and placed against the nearest positioned ancestor." },
      { code: "z-index: 2;", kind: "Stacking", description: "Orders positioned elements inside the same stacking context." },
    ],
    starter: {
      html: `<header class="sticky-bar">
  <span class="brand">CodeCraft</span>
  <span class="version">v2.0</span>
</header>

<main class="cards">
  <article class="card">
    <span class="flag">New</span>
    <h2>Positioning</h2>
    <p>Absolute children need a positioned ancestor.</p>
  </article>
  <article class="card card--raised">
    <h2>Stacking</h2>
    <p>z-index only orders positioned boxes.</p>
  </article>
</main>

<p class="corner-note">Fixed footer note</p>`,
      css: `${base}

body {
  padding: 0 28px 72px;
}

.sticky-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 18px;
  background-color: #FFFFFF;
  border-bottom: 1px solid #E5E0ED;
}

.brand {
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-weight: 700;
  color: #233A87;
}

.version {
  padding: 2px 10px;
  border-radius: 9999px;
  background-color: #EDE8F5;
  color: #385BAC;
  font-size: 12px;
  font-weight: 600;
}

.cards {
  display: grid;
  gap: 16px;
  margin-top: 24px;
  max-width: 560px;
}

.card {
  padding: 20px;
  border-radius: 12px;
  background-color: #F7F1FE;
  border: 1px solid #E5E0ED;
}

.card--raised {
  background-color: #FFFFFF;
  box-shadow: 0 12px 24px -14px rgba(35, 58, 135, 0.45);
}

.card h2 {
  margin: 0 0 6px;
  font-size: 18px;
}

.card p {
  margin: 0;
  line-height: 1.6;
  color: #444651;
}

.flag {
  padding: 2px 10px;
  border-radius: 9999px;
  background-color: #3D52A0;
  color: #FFFFFF;
  font-size: 11px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.corner-note {
  margin: 0;
  padding: 8px 14px;
  border-radius: 8px;
  background-color: #233A87;
  color: #FFFFFF;
  font-size: 12px;
}`,
    },
    solution: {
      html: `<header class="sticky-bar">
  <span class="brand">CodeCraft</span>
  <span class="version">v2.0</span>
</header>

<main class="cards">
  <article class="card">
    <span class="flag">New</span>
    <h2>Positioning</h2>
    <p>Absolute children need a positioned ancestor.</p>
  </article>
  <article class="card card--raised">
    <h2>Stacking</h2>
    <p>z-index only orders positioned boxes.</p>
  </article>
</main>

<p class="corner-note">Fixed footer note</p>`,
      css: `${base}

body {
  padding: 0 28px 72px;
}

.sticky-bar {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 18px;
  background-color: #FFFFFF;
  border-bottom: 1px solid #E5E0ED;
}

.brand {
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-weight: 700;
  color: #233A87;
}

.version {
  padding: 2px 10px;
  border-radius: 9999px;
  background-color: #EDE8F5;
  color: #385BAC;
  font-size: 12px;
  font-weight: 600;
}

.cards {
  display: grid;
  gap: 16px;
  margin-top: 24px;
  max-width: 560px;
}

.card {
  position: relative;
  padding: 20px;
  border-radius: 12px;
  background-color: #F7F1FE;
  border: 1px solid #E5E0ED;
}

.card--raised {
  position: relative;
  z-index: 2;
  background-color: #FFFFFF;
  box-shadow: 0 12px 24px -14px rgba(35, 58, 135, 0.45);
}

.card h2 {
  margin: 0 0 6px;
  font-size: 18px;
}

.card p {
  margin: 0;
  line-height: 1.6;
  color: #444651;
}

.flag {
  position: absolute;
  top: -10px;
  right: 12px;
  padding: 2px 10px;
  border-radius: 9999px;
  background-color: #3D52A0;
  color: #FFFFFF;
  font-size: 11px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.corner-note {
  position: fixed;
  right: 16px;
  bottom: 16px;
  z-index: 30;
  margin: 0;
  padding: 8px 14px;
  border-radius: 8px;
  background-color: #233A87;
  color: #FFFFFF;
  font-size: 12px;
}`,
    },
    assertions: [
      test("sticky", "Header is sticky at the top edge", (ctx) =>
        ctx.style(".sticky-bar", "position") === "sticky" && ctx.px(".sticky-bar", "top") === 0,
      ),
      test("context", "Cards establish a positioning context", (ctx) =>
        ctx.style(".card", "position") === "relative",
      ),
      test("absolute", "Flag is pinned above the card corner", (ctx) =>
        ctx.style(".flag", "position") === "absolute" &&
        ctx.px(".flag", "top") < 0 &&
        ctx.px(".flag", "right") > 0,
      ),
      test("stacking", "Raised card and note control their stack order", (ctx) =>
        Number(ctx.style(".card--raised", "z-index")) >= 2 &&
        ctx.style(".corner-note", "position") === "fixed" &&
        Number(ctx.style(".corner-note", "z-index")) > Number(ctx.style(".card--raised", "z-index")),
      ),
      test("containment", "Absolute flag is contained by its card", (ctx) => {
        const flag = ctx.query(".flag");
        const card = ctx.query(".card");
        return !!flag && !!card && (flag as HTMLElement).offsetParent === card;
      }),
    ],
  },
  {
    id: "css-layout-3",
    title: "Pseudo-elements & Structural Selectors",
    objective:
      "Not every decoration deserves an element. Add check marks and badges with `::before`/`::after`, then style a repeated card by position with `:nth-child` and exclude the featured card with `:not()`.",
    bullets: [
      "List items draw a check mark with `::before`",
      "The featured card appends a star with `::after`",
      "The second card is selected with `:nth-child(2)`",
      "Non-featured cards are toned with `:not(.is-featured)`",
      "Cards lay out as three equal columns",
    ],
    syntax: [
      { code: '.checklist li::before { content: "✓"; }', kind: "Generated", description: "Paints a mark before the element without extra markup." },
      { code: '.is-featured::after { content: " ★"; }', kind: "Generated", description: "Appends decorative content after the element." },
      { code: ".card:nth-child(2)", kind: "Structural", description: "Matches an element by its position among siblings." },
      { code: ".card:not(.is-featured)", kind: "Negation", description: "Matches cards that lack the featured class." },
    ],
    starter: {
      html: `<section class="patterns">
  <h2>Release checklist</h2>
  <ul class="checklist">
    <li>Run the assertion suite</li>
    <li>Regenerate the social card</li>
    <li>Publish the changelog</li>
  </ul>

  <div class="cards">
    <article class="card">Starter</article>
    <article class="card">Team</article>
    <article class="card">Ops</article>
  </div>
</section>`,
      css: `${base}

.patterns {
  max-width: 560px;
}

.checklist {
  padding-left: 20px;
  line-height: 1.9;
  color: #444651;
}

.cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin-top: 20px;
}

.card {
  padding: 16px;
  border-radius: 12px;
  background-color: #F1ECF9;
  color: #385BAC;
  text-align: center;
  font-size: 14px;
}`,
    },
    solution: {
      html: `<section class="patterns">
  <h2>Release checklist</h2>
  <ul class="checklist">
    <li>Run the assertion suite</li>
    <li>Regenerate the social card</li>
    <li>Publish the changelog</li>
  </ul>

  <div class="cards">
    <article class="card">Starter</article>
    <article class="card is-featured">Featured</article>
    <article class="card">Team</article>
  </div>
</section>`,
      css: `${base}

.patterns {
  max-width: 560px;
}

.checklist {
  list-style: none;
  padding-left: 0;
  line-height: 1.9;
  color: #444651;
}

.checklist li {
  position: relative;
  padding-left: 26px;
}

.checklist li::before {
  content: "✓";
  position: absolute;
  left: 0;
  color: #3D52A0;
  font-weight: 700;
}

.cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin-top: 20px;
}

.card {
  padding: 16px;
  border-radius: 12px;
  background-color: #F1ECF9;
  color: #385BAC;
  text-align: center;
  font-size: 14px;
}

.card:nth-child(2) {
  background-color: #EDE8F5;
  border: 2px solid #3D52A0;
  color: #233A87;
  font-weight: 600;
}

.card:not(.is-featured) {
  color: #385BAC;
}

.is-featured::after {
  content: " ★";
  color: #3D52A0;
}`,
    },
    assertions: [
      test("before", "Check marks are generated before list items", (ctx) =>
        ctx.hasRule(".checklist li::before", "content") &&
        ctx.doc.querySelectorAll(".checklist li").length === 3,
      ),
      test("after", "Featured badge is generated after the card", (ctx) =>
        ctx.hasRule(".is-featured::after", "content"),
      ),
      test("nth-child", "Second card is styled by position", (ctx) =>
        ctx.sameColor(ctx.style(".card:nth-child(2)", "background-color"), "#EDE8F5") &&
        ctx.px(".card:nth-child(2)", "border-top-width") === 2,
      ),
      test("not", "Non-featured cards use the base tone", (ctx) =>
        ctx.count(".card:not(.is-featured)") === 2 &&
        ctx.sameColor(ctx.style(".card:not(.is-featured)", "color"), "#385BAC"),
      ),
      test("grid", "Cards form three equal columns", (ctx) => {
        const columns = ctx.style(".cards", "grid-template-columns").trim().split(/\s+/);
        return ctx.style(".cards", "display") === "grid" && columns.length === 3 && ctx.px(".cards", "gap") === 12;
      }),
    ],
  },
];
