import { test } from "../lib/test-utils";
import type { Challenge } from "../lib/types";

const docStyle = `body {
  margin: 0;
  padding: 28px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
  background-color: #FCF8FF;
}

h1,
h2 {
  font-family: 'Plus Jakarta Sans', sans-serif;
  color: #233A87;
}`;

export const metadataChallenges: Challenge[] = [
  {
    id: "html-meta-1",
    title: "Details, Summary & Dialog",
    objective:
      "Not every answer needs a page of its own. Native `details`/`summary` folds long copy behind a question, and `dialog` gives you a real modal without writing a focus-trapping JavaScript widget.",
    bullets: [
      "Two `<details>` disclosures, each opened by a `<summary>`",
      "Each disclosure contains a paragraph of supporting copy",
      "One disclosure starts expanded with the `open` attribute",
      "The `<dialog>` is named by `aria-labelledby` and has a close form",
    ],
    syntax: [
      { code: "<details><summary>Question</summary><p>Answer</p></details>", kind: "Disclosure", description: "The browser handles open and close state." },
      { code: "<details open>…</details>", kind: "Default", description: "Starts expanded so the first answer is visible." },
      { code: '<dialog aria-labelledby="title">…</dialog>', kind: "Dialog", description: "A native modal layer, inert until opened." },
      { code: "<form method=\"dialog\"><button>Close</button></form>", kind: "Close", description: "Submitting this form dismisses the dialog." },
    ],
    starter: {
      html: `<section class="faq">
  <h2>Release FAQ</h2>

  <h3>When does v2 ship?</h3>
  <p>v2 rolls out to every workspace on 14 March.</p>

  <h3>Will my drafts survive the upgrade?</h3>
  <p>Yes — drafts are stored per account and migrate automatically.</p>

  <div class="modal">
    <h3>What changes in v2</h3>
    <p>The runner is sandboxed and progress syncs offline.</p>
  </div>
</section>`,
      css: `${docStyle}

.faq {
  display: grid;
  gap: 14px;
  max-width: 560px;
}

.faq p {
  margin: 0;
  line-height: 1.6;
  color: #444651;
}

.modal {
  padding: 18px;
  border-radius: 14px;
  background-color: #FFFFFF;
  box-shadow: 0 12px 28px -16px rgba(35, 58, 135, 0.4);
}`,
    },
    solution: {
      html: `<section class="faq">
  <h2>Release FAQ</h2>

  <details open>
    <summary>When does v2 ship?</summary>
    <p>v2 rolls out to every workspace on 14 March, starting with Pro accounts.</p>
  </details>

  <details>
    <summary>Will my drafts survive the upgrade?</summary>
    <p>Yes — drafts are stored per account and migrate automatically with the rest of your progress.</p>
  </details>

  <button type="button" aria-controls="upgrade-dialog">What changes in v2</button>

  <dialog id="upgrade-dialog" aria-labelledby="upgrade-title">
    <h2 id="upgrade-title">What changes in v2</h2>
    <p>The runner is sandboxed, lessons load faster, and progress syncs offline.</p>
    <form method="dialog">
      <button type="submit">Close</button>
    </form>
  </dialog>
</section>`,
      css: `${docStyle}

.faq {
  display: grid;
  gap: 14px;
  max-width: 560px;
}

.faq p {
  margin: 0;
  line-height: 1.6;
  color: #444651;
}

details {
  padding: 14px 18px;
  border: 1px solid #E5E0ED;
  border-radius: 14px;
  background-color: #FFFFFF;
}

summary {
  cursor: pointer;
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-weight: 700;
  color: #385BAC;
}

summary::marker {
  color: #3D52A0;
}

details[open] summary {
  margin-bottom: 8px;
}

.faq > button {
  justify-self: start;
  padding: 9px 16px;
  border: none;
  border-radius: 8px;
  background-color: #3D52A0;
  color: #FFFFFF;
  font-family: inherit;
  font-weight: 600;
  cursor: pointer;
}

dialog {
  max-width: 420px;
  padding: 22px;
  border: none;
  border-radius: 16px;
  background-color: #FFFFFF;
  box-shadow: 0 24px 48px -20px rgba(35, 58, 135, 0.45);
}

dialog::backdrop {
  background-color: rgba(15, 23, 42, 0.35);
}`,
    },
    assertions: [
      test("details-pairs", "Two disclosures have readable summaries", (ctx) => {
        const details = Array.from(ctx.doc.querySelectorAll("details"));
        return (
          details.length >= 2 &&
          details.every((item) => (item.querySelector("summary")?.textContent ?? "").trim().length >= 8)
        );
      }),
      test("open-default", "One disclosure starts expanded", (ctx) => ctx.count("details[open]") === 1),
      test("detail-prose", "Each disclosure explains the answer", (ctx) => {
        const details = Array.from(ctx.doc.querySelectorAll("details"));
        return details.length >= 2 && details.every((item) => (item.querySelector("p")?.textContent ?? "").trim().length > 20);
      }),
      test("dialog-labelled", "Dialog is named by a real heading", (ctx) => {
        const dialog = ctx.query("dialog[aria-labelledby]");
        if (!dialog) return false;
        const id = (dialog.getAttribute("aria-labelledby") ?? "").trim();
        const label = ctx.doc.getElementById(id);
        return !!label && /^h[1-3]$/i.test(label.tagName);
      }),
      test("dialog-close", "Dialog closes through a dialog form", (ctx) => {
        const dialog = ctx.query("dialog");
        return !!dialog && !!dialog.querySelector("form[method='dialog'] button");
      }),
    ],
  },
  {
    id: "html-meta-2",
    title: "Meta Tags, SEO & Open Graph",
    objective:
      "Search engines and social previews read the head before they read your page. Write a descriptive title and description, publish a canonical URL, and describe the share card with Open Graph and Twitter metadata.",
    bullets: [
      "`<title>` is descriptive and 20–70 characters",
      "`meta[name=\"description\"]` is 50–160 characters",
      "`link[rel=\"canonical\"]` points at the live HTTPS URL",
      "`og:title`, `og:description`, and `og:image` are present",
      "`twitter:card` declares a large summary card",
    ],
    syntax: [
      { code: '<meta name="description" content="…" />', kind: "Meta", description: "The snippet search engines show under the title." },
      { code: '<link rel="canonical" href="https://…" />', kind: "Canonical", description: "The one authoritative URL for this page." },
      { code: '<meta property="og:image" content="https://…" />', kind: "Open Graph", description: "The preview image used by social platforms." },
      { code: '<meta name="twitter:card" content="summary_large_image" />', kind: "Twitter", description: "Selects the wide share-card layout." },
    ],
    starter: {
      html: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>CodeCraft</title>
  </head>
  <body>
    <h1>Learn HTML &amp; CSS by building</h1>
    <p>Short, focused lessons with a live editor and instant assertions.</p>
  </body>
</html>`,
      css: docStyle,
    },
    solution: {
      html: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>CodeCraft — Learn HTML &amp; CSS by building</title>
    <meta
      name="description"
      content="Interactive HTML and CSS lessons with a live editor, instant assertions, and a sandboxed browser preview."
    />
    <link rel="canonical" href="https://codecraft.dev/learn" />
    <meta property="og:title" content="CodeCraft — Learn HTML &amp; CSS by building" />
    <meta property="og:description" content="Interactive lessons, a live editor, and instant feedback." />
    <meta property="og:type" content="website" />
    <meta property="og:image" content="https://codecraft.dev/social-card.png" />
    <meta name="twitter:card" content="summary_large_image" />
  </head>
  <body>
    <h1>Learn HTML &amp; CSS by building</h1>
    <p>Short, focused lessons with a live editor and instant assertions.</p>
  </body>
</html>`,
      css: docStyle,
    },
    assertions: [
      test("title", "Title is descriptive but concise", (ctx) => {
        const title = (ctx.doc.title ?? "").trim();
        return title.length >= 20 && title.length <= 70;
      }),
      test("description", "Meta description sits in the useful range", (ctx) => {
        const meta = ctx.query("head meta[name='description']");
        const content = (meta?.getAttribute("content") ?? "").trim();
        return content.length >= 50 && content.length <= 160;
      }),
      test("canonical", "Canonical URL is absolute and secure", (ctx) => {
        const link = ctx.query("head link[rel='canonical']");
        const href = (link?.getAttribute("href") ?? "").trim();
        return href.startsWith("https://") && href.length > 12;
      }),
      test("open-graph", "Open Graph title, description and image are set", (ctx) => {
        const read = (property: string) =>
          (ctx.doc.querySelector(`meta[property='${property}']`)?.getAttribute("content") ?? "").trim();
        return read("og:title").length > 0 && read("og:description").length > 0 && read("og:image").length > 0;
      }),
      test("twitter-card", "Twitter card is declared", (ctx) => {
        const meta = ctx.doc.querySelector("meta[name='twitter:card']");
        return (meta?.getAttribute("content") ?? "").trim().length > 0;
      }),
    ],
  },
  {
    id: "html-meta-3",
    title: "ARIA & Accessible Patterns",
    objective:
      "ARIA repairs what native HTML cannot express — but every role is a promise. Build a progress bar and a tab set whose roles, states, and relationships match the behaviour a keyboard user will actually experience.",
    bullets: [
      "Progress bar exposes `role=\"progressbar\"` with min, max, and now",
      "Two tabs use `role=\"tab\"`, with exactly one `aria-selected=\"true\"`",
      "Each tab's `aria-controls` resolves to a `tabpanel`",
      "Each panel's `aria-labelledby` resolves back to its tab",
      "The inactive panel is hidden from assistive tech",
    ],
    syntax: [
      { code: '<div role="progressbar" aria-valuenow="60" aria-valuemin="0" aria-valuemax="100">', kind: "Role", description: "Tells assistive tech that this is a progress indicator." },
      { code: '<button role="tab" aria-selected="true" aria-controls="panel">', kind: "State", description: "One tab is selected and owns one panel." },
      { code: '<div role="tabpanel" id="panel" aria-labelledby="tab">', kind: "Relationship", description: "The panel points back at the tab that labels it." },
      { code: "<div … hidden>", kind: "Hidden", description: "Removes the inactive panel from the accessibility tree." },
    ],
    starter: {
      html: `<section class="a11y-lab">
  <h2>Course progress</h2>
  <div class="bar">60% complete</div>

  <div class="tabs">
    <button type="button" class="tab active">Brief</button>
    <button type="button" class="tab">Notes</button>
  </div>

  <div class="panel">
    <p>The sandbox runs learner code in an opaque origin.</p>
  </div>
  <div class="panel">
    <p>Assertions never execute learner JavaScript outside the sandbox.</p>
  </div>
</section>`,
      css: `${docStyle}

.a11y-lab {
  display: grid;
  gap: 16px;
  max-width: 520px;
}

.bar {
  padding: 10px 14px;
  border-radius: 8px;
  background-color: #EDE8F5;
  color: #233A87;
  font-weight: 600;
}

.tabs {
  display: flex;
  gap: 8px;
}

.tab {
  padding: 8px 16px;
  border: 1px solid #D8D3E2;
  border-radius: 8px;
  background-color: #FFFFFF;
  color: #385BAC;
  font-family: inherit;
  cursor: pointer;
}

.tab.active {
  background-color: #3D52A0;
  color: #FFFFFF;
}

.panel {
  padding: 16px;
  border-radius: 12px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
}

.panel p {
  margin: 0;
  line-height: 1.6;
  color: #444651;
}`,
    },
    solution: {
      html: `<section class="a11y-lab">
  <h2>Course progress</h2>
  <div
    class="bar"
    role="progressbar"
    aria-label="Course completion"
    aria-valuenow="60"
    aria-valuemin="0"
    aria-valuemax="100"
  >
    60% complete
  </div>

  <div class="tabs" role="tablist" aria-label="Lesson views">
    <button type="button" role="tab" id="tab-brief" aria-selected="true" aria-controls="panel-brief">
      Brief
    </button>
    <button type="button" role="tab" id="tab-notes" aria-selected="false" aria-controls="panel-notes">
      Notes
    </button>
  </div>

  <div role="tabpanel" id="panel-brief" aria-labelledby="tab-brief" tabindex="0">
    <p>The sandbox runs learner code in an opaque origin.</p>
  </div>
  <div role="tabpanel" id="panel-notes" aria-labelledby="tab-notes" tabindex="0" hidden>
    <p>Assertions never execute learner JavaScript outside the sandbox.</p>
  </div>
</section>`,
      css: `${docStyle}

.a11y-lab {
  display: grid;
  gap: 16px;
  max-width: 520px;
}

.bar {
  padding: 10px 14px;
  border-radius: 8px;
  background-color: #EDE8F5;
  color: #233A87;
  font-weight: 600;
}

.tabs {
  display: flex;
  gap: 8px;
}

.tab,
[role='tab'] {
  padding: 8px 16px;
  border: 1px solid #D8D3E2;
  border-radius: 8px;
  background-color: #FFFFFF;
  color: #385BAC;
  font-family: inherit;
  cursor: pointer;
}

[role='tab'][aria-selected='true'] {
  background-color: #3D52A0;
  border-color: #3D52A0;
  color: #FFFFFF;
}

[role='tabpanel'] {
  padding: 16px;
  border-radius: 12px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
}

[role='tabpanel'] p {
  margin: 0;
  line-height: 1.6;
  color: #444651;
}`,
    },
    assertions: [
      test("progressbar", "Progress bar exposes its value range", (ctx) => {
        const bar = ctx.query("[role='progressbar']");
        if (!bar) return false;
        const now = Number(bar.getAttribute("aria-valuenow"));
        const min = Number(bar.getAttribute("aria-valuemin"));
        const max = Number(bar.getAttribute("aria-valuemax"));
        const named = (bar.getAttribute("aria-label") ?? "").trim().length > 0 || !!bar.getAttribute("aria-labelledby");
        return named && Number.isFinite(now) && Number.isFinite(min) && Number.isFinite(max) && now >= min && now <= max;
      }),
      test("tabs-selected", "Exactly one tab is selected", (ctx) => {
        const tabs = Array.from(ctx.doc.querySelectorAll("[role='tab']"));
        return (
          tabs.length === 2 &&
          tabs.filter((tab) => tab.getAttribute("aria-selected") === "true").length === 1 &&
          tabs.some((tab) => tab.getAttribute("aria-selected") === "false")
        );
      }),
      test("tab-controls", "Every tab controls a real panel", (ctx) => {
        const tabs = Array.from(ctx.doc.querySelectorAll("[role='tab'][aria-controls]"));
        return (
          tabs.length === 2 &&
          tabs.every((tab) => {
            const id = (tab.getAttribute("aria-controls") ?? "").trim();
            const panel = ctx.doc.getElementById(id);
            return !!panel && panel.getAttribute("role") === "tabpanel";
          })
        );
      }),
      test("panel-labels", "Every panel is labelled by its tab", (ctx) => {
        const panels = Array.from(ctx.doc.querySelectorAll("[role='tabpanel'][aria-labelledby]"));
        return (
          panels.length === 2 &&
          panels.every((panel) => {
            const id = (panel.getAttribute("aria-labelledby") ?? "").trim();
            const label = ctx.doc.getElementById(id);
            return !!label && label.getAttribute("role") === "tab";
          })
        );
      }),
      test("inactive-hidden", "Inactive panel is hidden", (ctx) => {
        const panels = Array.from(ctx.doc.querySelectorAll("[role='tabpanel']"));
        return panels.length === 2 && panels.filter((panel) => panel.hasAttribute("hidden")).length === 1;
      }),
    ],
  },
  {
    id: "html-meta-4",
    title: "Art Direction & Responsive Sources",
    objective:
      "One image rarely fits a phone and a widescreen. Use `picture` and `source` to swap crops per breakpoint, and `srcset`/`sizes` to let the browser download the smallest file that still looks sharp.",
    bullets: [
      "`<picture>` wraps the `<img>` fallback",
      "At least two `<source>` elements declare `media` and `srcset`",
      "Sources include both a wide and a narrow art direction",
      "The `<img>` offers two `srcset` candidates and a `sizes` hint",
      "Alt text describes the image content, not the file name",
    ],
    syntax: [
      { code: '<source media="(min-width: 900px)" srcset="wide-1600.jpg 1600w" />', kind: "Source", description: "Browsers pick the first matching source." },
      { code: 'srcset="photo-800.jpg 800w, photo-1600.jpg 1600w"', kind: "Resolution", description: "Candidate files with their intrinsic widths." },
      { code: 'sizes="(min-width: 900px) 60vw, 100vw"', kind: "Sizes", description: "Tells the browser how wide the image will render." },
      { code: '<img src="fallback.jpg" alt="A developer workspace…" />', kind: "Fallback", description: "Used when no source matches or picture is unsupported." },
    ],
    starter: {
      html: `<figure class="hero">
  <img src="https://images.unsplash.com/photo-1517180102446-f3ece451e9d8?w=800" alt="workspace photo" />
  <figcaption>The evening build session.</figcaption>
</figure>`,
      css: `${docStyle}

.hero {
  margin: 0;
  max-width: 640px;
}

.hero img {
  display: block;
  width: 100%;
  border-radius: 16px;
}

figcaption {
  margin-top: 8px;
  font-size: 12px;
  color: #757682;
}`,
    },
    solution: {
      html: `<figure class="hero">
  <picture>
    <source
      media="(min-width: 900px)"
      srcset="
        https://images.unsplash.com/photo-1517180102446-f3ece451e9d8?w=1600 1600w,
        https://images.unsplash.com/photo-1517180102446-f3ece451e9d8?w=2400 2400w
      "
      sizes="60vw"
    />
    <source
      media="(max-width: 480px)"
      srcset="
        https://images.unsplash.com/photo-1517180102446-f3ece451e9d8?w=480 480w,
        https://images.unsplash.com/photo-1517180102446-f3ece451e9d8?w=720 720w
      "
      sizes="100vw"
    />
    <img
      src="https://images.unsplash.com/photo-1517180102446-f3ece451e9d8?w=800"
      srcset="
        https://images.unsplash.com/photo-1517180102446-f3ece451e9d8?w=800 800w,
        https://images.unsplash.com/photo-1517180102446-f3ece451e9d8?w=1200 1200w
      "
      sizes="(min-width: 900px) 60vw, 100vw"
      alt="A developer workspace with a laptop, notebook and coffee on a wooden desk"
      width="640"
      height="420"
      loading="lazy"
      decoding="async"
    />
  </picture>
  <figcaption>The evening build session: editor on the left, docs on the right.</figcaption>
</figure>`,
      css: `${docStyle}

.hero {
  margin: 0;
  max-width: 640px;
}

.hero img {
  display: block;
  width: 100%;
  border-radius: 16px;
}

figcaption {
  margin-top: 8px;
  font-size: 12px;
  color: #757682;
}`,
    },
    assertions: [
      test("picture", "Picture wraps the image fallback", (ctx) => ctx.count("picture img") === 1),
      test("sources", "Two art-directed sources declare media and srcset", (ctx) => {
        const sources = Array.from(ctx.doc.querySelectorAll("picture source"));
        return (
          sources.length >= 2 &&
          sources.every(
            (source) =>
              (source.getAttribute("media") ?? "").trim().length > 0 &&
              (source.getAttribute("srcset") ?? "").trim().length > 0,
          )
        );
      }),
      test("art-direction", "Sources cover wide and narrow viewports", (ctx) => {
        const media = Array.from(ctx.doc.querySelectorAll("picture source")).map(
          (source) => source.getAttribute("media") ?? "",
        );
        return media.some((value) => /min-width/.test(value)) && media.some((value) => /max-width/.test(value));
      }),
      test("resolution", "Image offers two candidates and a sizes hint", (ctx) => {
        const img = ctx.query("picture img");
        if (!img) return false;
        const candidates = (img.getAttribute("srcset") ?? "")
          .split(",")
          .map((candidate) => candidate.trim())
          .filter(Boolean);
        return candidates.length >= 2 && (img.getAttribute("sizes") ?? "").trim().length > 0;
      }),
      test("alt-fallback", "Image has descriptive alt text and a fallback src", (ctx) => {
        const img = ctx.query("picture img");
        return (
          !!img &&
          (img.getAttribute("alt") ?? "").trim().length >= 20 &&
          (img.getAttribute("src") ?? "").trim().length > 0
        );
      }),
    ],
  },
  {
    id: "html-meta-5",
    title: "HTML Capstone: Landing Page",
    objective:
      "Assemble everything from the HTML track: landmarks, a single outline, working in-page navigation, real media with a caption, and a labelled, validated signup form — with no decorative divs standing in for structure.",
    bullets: [
      "`header`, `nav`, `main#main`, and `footer` landmarks are present",
      "Exactly one `<h1>`, and section headings step down without gaps",
      "A skip link jumps to `#main`",
      "Navigation has three links, one marked `aria-current=\"page\"`",
      "The signup form groups labelled fields and validates email",
      "A captioned figure carries accessible media",
    ],
    syntax: [
      { code: '<a class="skip-link" href="#main">Skip to content</a>', kind: "Skip link", description: "The first tab stop moves keyboard users past the nav." },
      { code: '<main id="main">', kind: "Landmark", description: "The single primary content region." },
      { code: '<a href="#pricing" aria-current="page">', kind: "Nav state", description: "Announces the current page or section." },
      { code: '<figure><img alt="…" /><figcaption>…</figcaption></figure>', kind: "Media", description: "Image plus a visible description." },
    ],
    starter: {
      html: `<div class="page">
  <div class="top">
    <span class="brand">CodeCraft</span>
    <div class="links">
      <span>Curriculum</span>
      <span>Pricing</span>
      <span>Join</span>
    </div>
  </div>

  <div class="hero">
    <h1>Learn HTML and CSS by shipping real pages</h1>
    <p>Ten focused modules, a live editor, and instant assertions.</p>
    <span class="cta">Start the free track</span>
  </div>

  <div class="section">
    <h2>What you will build</h2>
    <p>Semantic skeletons, accessible forms, and responsive layouts.</p>
  </div>

  <div class="section">
    <h2>Join the next cohort</h2>
    <p>Full name</p>
    <input type="text" />
    <p>Email</p>
    <input type="text" />
    <span class="cta">Request a seat</span>
  </div>

  <div class="foot">© 2026 CodeCraft. Built for learners.</div>
</div>`,
      css: `${docStyle}

.page {
  max-width: 640px;
  margin: 0 auto;
  display: grid;
  gap: 24px;
}

.top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 12px;
  border-bottom: 1px solid #E5E0ED;
}

.brand {
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-weight: 700;
  color: #233A87;
}

.links {
  display: flex;
  gap: 14px;
  color: #385BAC;
  font-size: 14px;
}

.hero {
  padding: 24px;
  border-radius: 16px;
  background-color: #EDE8F5;
}

.hero h1 {
  margin: 0 0 8px;
  font-size: 30px;
  line-height: 1.2;
}

.hero p {
  margin: 0 0 14px;
  color: #444651;
}

.cta {
  display: inline-block;
  padding: 9px 16px;
  border-radius: 8px;
  background-color: #3D52A0;
  color: #FFFFFF;
  font-weight: 600;
}

.section p {
  margin: 0 0 8px;
  color: #444651;
}

input {
  display: block;
  width: 100%;
  margin-bottom: 10px;
  padding: 10px 12px;
  border: 1px solid #D8D3E2;
  border-radius: 8px;
  font: inherit;
  box-sizing: border-box;
}

.foot {
  padding-top: 12px;
  border-top: 1px solid #E5E0ED;
  font-size: 12px;
  color: #757682;
}`,
    },
    solution: {
      html: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>CodeCraft — Learn HTML and CSS by shipping real pages</title>
    <meta
      name="description"
      content="Ten focused modules, a live editor, and instant assertions. Build semantic, accessible pages from your first lesson."
    />
  </head>
  <body>
    <a class="skip-link" href="#main">Skip to content</a>

    <header class="site-header">
      <p class="brand">CodeCraft</p>
      <nav aria-label="Primary">
        <a href="#curriculum" aria-current="page">Curriculum</a>
        <a href="#pricing">Pricing</a>
        <a href="#join">Join</a>
      </nav>
    </header>

    <main id="main">
      <section class="hero" aria-labelledby="hero-title">
        <h1 id="hero-title">Learn HTML and CSS by shipping real pages</h1>
        <p>Ten focused modules, a live editor, and instant assertions on every lesson.</p>
        <a class="cta" href="#join">Start the free track</a>
      </section>

      <section id="curriculum" aria-labelledby="curriculum-title">
        <h2 id="curriculum-title">What you will build</h2>
        <ul>
          <li>Semantic skeletons with landmarks and a clean heading outline.</li>
          <li>Accessible forms with native validation and labelled controls.</li>
          <li>Responsive layouts that hold up from phone to widescreen.</li>
        </ul>
        <figure>
          <img
            src="https://images.unsplash.com/photo-1517180102446-f3ece451e9d8?w=800"
            alt="A developer workspace with a laptop, notebook and coffee on a wooden desk"
            width="640"
            height="420"
            loading="lazy"
          />
          <figcaption>The lesson workspace: editor, preview and assertion console.</figcaption>
        </figure>
      </section>

      <section id="pricing" aria-labelledby="pricing-title">
        <h2 id="pricing-title">Simple pricing</h2>
        <p>The core track is free. Pro adds review sessions and a verified credential.</p>
      </section>

      <section id="join" aria-labelledby="join-title">
        <h2 id="join-title">Join the next cohort</h2>
        <form action="/join" method="post">
          <fieldset>
            <legend>Your details</legend>
            <label for="cap-name">Full name</label>
            <input id="cap-name" name="name" type="text" autocomplete="name" required />
            <label for="cap-email">Email address</label>
            <input id="cap-email" name="email" type="email" autocomplete="email" required />
          </fieldset>
          <button type="submit">Request a seat</button>
        </form>
      </section>
    </main>

    <footer>
      <p>© 2026 CodeCraft. Built for learners.</p>
    </footer>
  </body>
</html>`,
      css: `${docStyle}

body {
  padding: 0;
}

.skip-link {
  position: absolute;
  left: 16px;
  top: -48px;
  padding: 8px 14px;
  border-radius: 8px;
  background-color: #233A87;
  color: #FFFFFF;
  font-weight: 600;
  text-decoration: none;
  transition: top 150ms ease;
}

.skip-link:focus {
  top: 16px;
}

.site-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 18px 28px;
  border-bottom: 1px solid #E5E0ED;
  background-color: #FFFFFF;
}

.brand {
  margin: 0;
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-weight: 700;
  color: #233A87;
}

.site-header nav {
  display: flex;
  gap: 16px;
}

.site-header nav a {
  color: #385BAC;
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
}

.site-header nav a[aria-current='page'] {
  color: #233A87;
  text-decoration: underline;
  text-underline-offset: 4px;
}

main {
  display: grid;
  gap: 28px;
  max-width: 640px;
  margin: 0 auto;
  padding: 28px;
}

.hero {
  padding: 24px;
  border-radius: 16px;
  background-color: #EDE8F5;
}

.hero h1 {
  margin: 0 0 8px;
  font-size: 30px;
  line-height: 1.2;
}

.hero p {
  margin: 0 0 16px;
  color: #444651;
  line-height: 1.6;
}

.cta {
  display: inline-block;
  padding: 9px 16px;
  border-radius: 8px;
  background-color: #3D52A0;
  color: #FFFFFF;
  font-weight: 600;
  text-decoration: none;
}

h2 {
  margin: 0 0 10px;
  font-size: 22px;
}

ul {
  margin: 0 0 16px;
  padding-left: 20px;
  line-height: 1.7;
  color: #444651;
}

figure {
  margin: 0;
}

figure img {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 14px;
}

figcaption {
  margin-top: 8px;
  font-size: 12px;
  color: #757682;
}

fieldset {
  display: grid;
  gap: 8px;
  margin: 0 0 14px;
  padding: 16px;
  border: 1px solid #E5E0ED;
  border-radius: 12px;
  background-color: #FFFFFF;
}

legend {
  padding: 0 6px;
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-weight: 700;
  font-size: 13px;
  color: #3D52A0;
}

label {
  font-size: 13px;
  font-weight: 600;
  color: #444651;
}

input {
  padding: 10px 12px;
  border: 1px solid #D8D3E2;
  border-radius: 8px;
  font: inherit;
}

input:focus-visible {
  outline: 2px solid #7091E6;
  outline-offset: 2px;
}

button {
  padding: 10px 18px;
  border: none;
  border-radius: 8px;
  background-color: #3D52A0;
  color: #FFFFFF;
  font-family: inherit;
  font-weight: 600;
  cursor: pointer;
}

footer {
  padding: 20px 28px;
  border-top: 1px solid #E5E0ED;
  font-size: 12px;
  color: #757682;
}

footer p {
  margin: 0;
}`,
    },
    assertions: [
      test("landmarks", "Landmarks and a single top-level heading exist", (ctx) =>
        ctx.count("header") >= 1 &&
        ctx.count("nav") >= 1 &&
        ctx.count("main#main") === 1 &&
        ctx.count("footer") >= 1 &&
        ctx.count("h1") === 1,
      ),
      test("outline", "Section headings step down without gaps", (ctx) => {
        const levels = Array.from(ctx.doc.querySelectorAll("main h1, main h2, main h3")).map((heading) =>
          Number(heading.tagName.slice(1)),
        );
        if (levels.length < 3) return false;
        return levels.every((level, index) => index === 0 || level <= levels[index - 1] + 1);
      }),
      test("skip-link", "Skip link jumps to the main landmark", (ctx) => {
        const link = ctx.query("body > a[href='#main'], a.skip-link");
        return !!link && /skip/i.test(link.textContent ?? "") && !!ctx.doc.getElementById("main");
      }),
      test("navigation", "Navigation links resolve and mark the current page", (ctx) => {
        const links = Array.from(ctx.doc.querySelectorAll("nav a[href]"));
        return (
          links.length >= 3 &&
          links.filter((link) => link.getAttribute("aria-current") === "page").length === 1 &&
          links.every((link) => {
            const href = (link.getAttribute("href") ?? "").trim();
            if (!href.startsWith("#")) return href.length > 1;
            return !!ctx.doc.getElementById(href.slice(1));
          })
        );
      }),
      test("media", "Figure carries captioned, accessible media", (ctx) => {
        const figure = ctx.query("figure");
        if (!figure) return false;
        const img = figure.querySelector("img");
        const caption = figure.querySelector("figcaption");
        return (
          !!img &&
          (img.getAttribute("alt") ?? "").trim().length >= 20 &&
          !!caption &&
          (caption.textContent ?? "").trim().length > 20
        );
      }),
      test("signup", "Signup form groups, labels and validates its fields", (ctx) => {
        const form = ctx.query("main form[method='post']");
        if (!form) return false;
        const labels = Array.from(form.querySelectorAll("label[for]"));
        const resolves = labels.every((label) => {
          const id = (label.getAttribute("for") ?? "").trim();
          return id.length > 0 && !!ctx.doc.getElementById(id);
        });
        return (
          !!form.querySelector("fieldset legend") &&
          labels.length >= 2 &&
          resolves &&
          !!form.querySelector("input[type='email'][required]") &&
          !!form.querySelector("button[type='submit']")
        );
      }),
    ],
  },
];
