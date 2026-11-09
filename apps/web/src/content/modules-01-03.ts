import { has, test } from "../lib/test-utils";
import type { LessonModule } from "../lib/types";

export const module1: LessonModule = {
  id: "html-structure",
  label: "Module 01",
  order: 1,
  focus: "HTML CORE",
  title: "HTML Structure & Boilerplate",
  summary:
    "Learn how browsers parse HTML documents, doctype declarations, head metadata, and essential semantic body structures.",
  level: "Beginner",
  minutes: 12,
  xp: 150,
  tags: ["<!DOCTYPE html>", "<head>", "<meta>"],
  challenges: [
    {
      id: "m1c1",
      title: "Document Skeleton",
      objective:
        "Build the boilerplate every browser expects. Declare the document type, identify the document language, name the page, and give it a single top-level headline.",
      bullets: [
        "Start the file with `<!DOCTYPE html>`",
        'Set `lang="en"` on the `<html>` element',
        "Add a descriptive `<title>` inside `<head>`",
        "Keep exactly one `<h1>` in the body",
      ],
      syntax: [
        { code: "<!DOCTYPE html>", kind: "Doctype", description: "Puts the browser into standards mode." },
        { code: '<html lang="en">', kind: "Root", description: "Declares the human language of the document." },
        { code: "<title>Page name</title>", kind: "Metadata", description: "Shown in tabs and search results." },
      ],
      starter: {
        html: `<!DOCTYPE html>
<html>
  <head>
  </head>
  <body>
    <h1>My first page</h1>
  </body>
</html>`,
        css: `body {
  font-family: 'Inter', sans-serif;
}`,
      },
      solution: {
        html: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>My first page — CodeCraft</title>
  </head>
  <body>
    <h1>My first page</h1>
  </body>
</html>`,
        css: `body {
  font-family: 'Inter', sans-serif;
}`,
      },
      assertions: [
        test("doctype", "Doctype declared as HTML5", (ctx) => /^\s*<!doctype html>/i.test(ctx.html)),
        test("lang", "Root element declares a language", (ctx) =>
          /^[a-z]{2}(-[a-z0-9]+)?$/i.test(ctx.doc.documentElement.getAttribute("lang") ?? ""),
        ),
        test("title", "Document has a non-empty <title>", (ctx) => ctx.doc.title.trim().length > 0),
        test("h1", "Exactly one <h1> in the body", (ctx) => ctx.count("body h1") === 1),
      ],
    },
    {
      id: "m1c2",
      title: "Semantic Landmarks",
      objective:
        "Replace generic containers with the landmark elements assistive technology relies on. Wrap the masthead, build a navigation bar, mark the primary content, and close the page with a footer.",
      bullets: [
        "`<header>` contains the page headline",
        "`<nav>` holds at least two links",
        "`<main>` wraps a `<section>` or `<article>`",
        "`<footer>` closes the document",
      ],
      syntax: [
        { code: "<header> <nav> <main> <footer>", kind: "Landmarks", description: "Structural regions announced by screen readers." },
        { code: '<a href="/docs">Docs</a>', kind: "Anchor", description: "A navigable hyperlink." },
      ],
      starter: {
        html: `<header>
  <h1>CodeCraft Journal</h1>
</header>

<main>
  <p>Notes from the frontend trenches.</p>
</main>`,
        css: `body {
  margin: 0;
  padding: 24px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}`,
      },
      solution: {
        html: `<header>
  <h1>CodeCraft Journal</h1>
  <nav>
    <a href="#notes">Notes</a>
    <a href="#about">About</a>
  </nav>
</header>

<main>
  <section>
    <h2>Latest notes</h2>
    <p>Notes from the frontend trenches.</p>
  </section>
</main>

<footer>
  <p>&copy; 2025 CodeCraft Journal</p>
</footer>`,
        css: `body {
  margin: 0;
  padding: 24px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}`,
      },
      assertions: [
        test("header", "<header> wraps the page headline", (ctx) => !!ctx.query("header h1")),
        test("nav", "<nav> contains at least two links", (ctx) => ctx.count("nav a") >= 2),
        test("main", "<main> contains a section or article", (ctx) => ctx.count("main section, main article") > 0),
        test("footer", "<footer> closes the document", (ctx) => ctx.count("footer") > 0),
      ],
    },
    {
      id: "m1c3",
      title: "Sections & Heading Order",
      objective:
        "Break a long page into scannable sections, and give each section a heading so the outline stays navigable for both readers and assistive tech.",
      bullets: [
        "Keep a single `<h1>` page title",
        "Add at least two `<section>` elements",
        "Every section opens with an `<h2>`",
        "No heading level skips (h1 → h2 → h3)",
      ],
      syntax: [
        { code: "<section>", kind: "Region", description: "A thematically grouped block of content." },
        { code: "<h2>Subheading</h2>", kind: "Heading", description: "Second-level outline entry." },
      ],
      starter: {
        html: `<h1>Frontend Handbook</h1>
<p>Everything you need to start building for the web.</p>`,
        css: `body {
  margin: 0;
  padding: 32px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}

h1 {
  color: #233A87;
}`,
      },
      solution: {
        html: `<h1>Frontend Handbook</h1>
<p>Everything you need to start building for the web.</p>

<section>
  <h2>Markup</h2>
  <p>Structure content with semantic elements.</p>
</section>

<section>
  <h2>Styling</h2>
  <p>Apply the cascade with confidence.</p>
  <h3>Layer order</h3>
</section>`,
        css: `body {
  margin: 0;
  padding: 32px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}

h1 {
  color: #233A87;
}`,
      },
      assertions: [
        test("single-h1", "Exactly one page-level <h1>", (ctx) => ctx.count("h1") === 1),
        test("sections", "At least two <section> elements", (ctx) => ctx.count("section") >= 2),
        test("section-headings", "Every section opens with an <h2>", (ctx) => {
          const sections = Array.from(ctx.doc.querySelectorAll("section"));
          return sections.length >= 2 && sections.every((section) => !!section.querySelector("h2"));
        }),
        test("no-skips", "No heading levels are skipped", (ctx) => {
          const levels = Array.from(ctx.doc.querySelectorAll("h1,h2,h3,h4,h5,h6")).map((h) =>
            Number(h.tagName.slice(1)),
          );
          if (levels.length < 2) return false;
          return levels.every((level, i) => i === 0 || level <= levels[i - 1] + 1);
        }),
      ],
    },
  ],
};

export const module2: LessonModule = {
  id: "text-semantics",
  label: "Module 02",
  order: 2,
  focus: "CONTENT SEMANTICS",
  title: "Text Tags, Typography & Lists",
  summary:
    "Structure content using semantic headings (h1-h6), paragraphs, blockquotes, ordered/unordered lists, and strong emphasis.",
  level: "Beginner",
  minutes: 15,
  xp: 200,
  tags: ["<h1>..<h6>", "<p>", "<ul> & <ol>"],
  challenges: [
    {
      id: "m2c1",
      title: "Typography Hierarchy",
      objective:
        "A page without a heading order reads like a wall of text. Build an outline that steps down exactly one level at a time, and support each subheading with copy.",
      bullets: [
        "One `<h1>` and at least two `<h2>` subheadings",
        "Step down by one level — never `<h1>` to `<h3>`",
        "Every `<h2>` is followed by supporting copy",
      ],
      syntax: [
        { code: "<h2>Scale</h2>", kind: "Heading", description: "A second-level outline entry." },
        { code: "<p>Body copy</p>", kind: "Paragraph", description: "A block of prose." },
      ],
      starter: {
        html: `<h1>Designing with Type</h1>
<p>Type carries the voice of an interface.</p>

<h3>Scale</h3>
<p>A consistent scale keeps hierarchy legible.</p>`,
        css: `body {
  margin: 0;
  padding: 32px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
  line-height: 1.6;
}

h1 {
  color: #233A87;
  letter-spacing: -0.02em;
}`,
      },
      solution: {
        html: `<h1>Designing with Type</h1>
<p>Type carries the voice of an interface.</p>

<h2>Scale</h2>
<p>A consistent scale keeps hierarchy legible.</p>

<h2>Rhythm</h2>
<p>Line height controls how quickly the eye moves down the page.</p>`,
        css: `body {
  margin: 0;
  padding: 32px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
  line-height: 1.6;
}

h1 {
  color: #233A87;
  letter-spacing: -0.02em;
}`,
      },
      assertions: [
        test("h1", "Exactly one <h1> headline", (ctx) => ctx.count("h1") === 1),
        test("h2-count", "At least two <h2> subsections", (ctx) => ctx.count("h2") >= 2),
        test("no-skips", "Heading levels never skip", (ctx) => {
          const levels = Array.from(ctx.doc.querySelectorAll("h1,h2,h3,h4,h5,h6")).map((h) =>
            Number(h.tagName.slice(1)),
          );
          return levels.length >= 3 && levels.every((level, i) => i === 0 || level <= levels[i - 1] + 1);
        }),
        test("supporting-copy", "Each <h2> is followed by copy", (ctx) =>
          Array.from(ctx.doc.querySelectorAll("h2")).every((h2) => {
            const next = h2.nextElementSibling;
            return !!next && ["P", "UL", "OL", "BLOCKQUOTE"].includes(next.tagName);
          }),
        ),
      ],
    },
    {
      id: "m2c2",
      title: "Inline Semantics & Quotes",
      objective:
        "Inline elements carry meaning, not just italics. Mark importance and emphasis correctly, quote a source, and tag code tokens inline.",
      bullets: [
        "At least two paragraphs of copy",
        "Use `<strong>` for importance and `<em>` for emphasis",
        "Quote a source inside `<blockquote>` with a `<cite>`",
        "Mark one inline token with `<code>`",
      ],
      syntax: [
        { code: "<strong>Important</strong>", kind: "Importance", description: "Serious, urgent or otherwise important text." },
        { code: "<cite>Source</cite>", kind: "Citation", description: "The title of a referenced work." },
        { code: "<blockquote>", kind: "Quote", description: "An extended quotation from another source." },
      ],
      starter: {
        html: `<h1>Release Notes</h1>
<p>The new editor is fast. Really fast.</p>`,
        css: `body {
  margin: 0;
  padding: 32px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
  line-height: 1.7;
}

blockquote {
  margin: 24px 0;
  padding: 16px 20px;
  border-left: 3px solid #7091E6;
  background: #F7F1FE;
  color: #444651;
}

code {
  background: #EBE6F3;
  padding: 2px 6px;
  border-radius: 4px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 13px;
}`,
      },
      solution: {
        html: `<h1>Release Notes</h1>
<p>The new editor is <strong>fast</strong>. Really fast.</p>
<p>It also renders <em>every</em> frame at 60fps and ships with a <code>.code-textarea</code> helper.</p>

<blockquote>
  <p>Latency is a feature.</p>
  <cite>— Engineering weekly</cite>
</blockquote>`,
        css: `body {
  margin: 0;
  padding: 32px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
  line-height: 1.7;
}

blockquote {
  margin: 24px 0;
  padding: 16px 20px;
  border-left: 3px solid #7091E6;
  background: #F7F1FE;
  color: #444651;
}

code {
  background: #EBE6F3;
  padding: 2px 6px;
  border-radius: 4px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 13px;
}`,
      },
      assertions: [
        test("paragraphs", "At least two paragraphs", (ctx) => ctx.count("p") >= 2),
        test("strong", "Importance marked with <strong>", has("strong")),
        test("em", "Emphasis marked with <em>", has("em")),
        test("blockquote", "<blockquote> contains a <cite>", (ctx) => ctx.count("blockquote cite") > 0),
        test("code", "Inline token marked with <code>", has("code")),
      ],
    },
    {
      id: "m2c3",
      title: "Lists & Ordering",
      objective:
        "Lists are the workhorse of technical writing. Build an unordered checklist with a nested sub-list, then an ordered sequence where the sequence matters.",
      bullets: [
        "Unordered list with at least three items",
        "Ordered list with at least three steps",
        "One list nested inside a list item",
      ],
      syntax: [
        { code: "<ul><li>Item</li></ul>", kind: "Unordered", description: "A list where order does not matter." },
        { code: "<ol><li>Step</li></ol>", kind: "Ordered", description: "A sequence where order is meaningful." },
      ],
      starter: {
        html: `<h2>Setup checklist</h2>
<ul>
  <li>Install the editor</li>
</ul>`,
        css: `body {
  margin: 0;
  padding: 32px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}

ul, ol {
  padding-left: 22px;
  line-height: 1.9;
}

li::marker {
  color: #385BAC;
}`,
      },
      solution: {
        html: `<h2>Setup checklist</h2>
<ul>
  <li>Install the editor</li>
  <li>Create your workspace
    <ul>
      <li>Pick a starter template</li>
    </ul>
  </li>
  <li>Run your first test</li>
</ul>

<h2>Build order</h2>
<ol>
  <li>Write the markup</li>
  <li>Add the styles</li>
  <li>Verify with tests</li>
</ol>`,
        css: `body {
  margin: 0;
  padding: 32px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}

ul, ol {
  padding-left: 22px;
  line-height: 1.9;
}

li::marker {
  color: #385BAC;
}`,
      },
      assertions: [
        test("ul", "Unordered list has 3+ items", (ctx) => ctx.count("ul > li") >= 3),
        test("ol", "Ordered list has 3+ steps", (ctx) => ctx.count("ol > li") >= 3),
        test("nested", "A list is nested inside a list item", (ctx) => ctx.count("li ul, li ol") > 0),
      ],
    },
    {
      id: "m2c4",
      title: "Description Lists & Abbreviations",
      objective:
        "When content is a set of terms and definitions, `<dl>` describes the relationship instead of faking it with paragraphs. Pair it with `<abbr>` to expand unfamiliar acronyms.",
      bullets: [
        "`<dl>` with three `<dt>` terms and three `<dd>` definitions",
        "A `<blockquote>` that cites its source",
        "An `<abbr>` carrying a `title` expansion",
      ],
      syntax: [
        { code: "<dl><dt>Term</dt><dd>Meaning</dd></dl>", kind: "Description", description: "Pairs a term with its definition." },
        { code: '<abbr title="Cascading Style Sheets">CSS</abbr>', kind: "Abbreviation", description: "Expands an acronym on hover." },
      ],
      starter: {
        html: `<h2>Glossary</h2>
<p>Definitions will land here.</p>`,
        css: `body {
  margin: 0;
  padding: 32px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}

dt {
  font-weight: 700;
  color: #233A87;
  margin-top: 12px;
}

dd {
  margin: 0 0 0 16px;
  color: #444651;
}`,
      },
      solution: {
        html: `<h2>Glossary</h2>
<dl>
  <dt>Selector</dt>
  <dd>The pattern that decides which elements a rule applies to.</dd>
  <dt>Specificity</dt>
  <dd>The weight used to resolve conflicting declarations.</dd>
  <dt>Cascade</dt>
  <dd>The algorithm that orders every stylesheet in the document.</dd>
</dl>

<blockquote>
  <p>Specificity is a tie-breaker, not a design tool.</p>
  <cite>— <abbr title="Cascading Style Sheets">CSS</abbr> Working Group</cite>
</blockquote>`,
        css: `body {
  margin: 0;
  padding: 32px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}

dt {
  font-weight: 700;
  color: #233A87;
  margin-top: 12px;
}

dd {
  margin: 0 0 0 16px;
  color: #444651;
}`,
      },
      assertions: [
        test("dl", "Description list has 3 terms and definitions", (ctx) => ctx.count("dl dt") >= 3 && ctx.count("dl dd") >= 3),
        test("cite", "A quotation cites its source", (ctx) => ctx.count("blockquote cite") > 0),
        test("abbr", "<abbr> expands with a title attribute", (ctx) => {
          const abbr = ctx.doc.querySelector("abbr[title]");
          return !!abbr && (abbr.getAttribute("title") ?? "").length > 3;
        }),
      ],
    },
  ],
};

export const module3: LessonModule = {
  id: "links-media",
  label: "Module 03",
  order: 3,
  focus: "MEDIA & ANCHORS",
  title: "Links, Navigation & Images",
  summary:
    "Connect the web with hyperlinks, internal anchors, responsive image embedding, alt text, and semantic figure captions.",
  level: "Core",
  minutes: 14,
  xp: 150,
  tags: ["<a href>", "<img alt>", 'target="_blank"'],
  challenges: [
    {
      id: "m3c1",
      title: "Navigation & Anchor Rules",
      objective:
        "Build a navigation bar whose links behave safely. Every anchor needs a destination, and new-tab links need `rel` protection so the destination cannot hijack the opener.",
      bullets: [
        "`<nav>` holds at least three anchors",
        "Every anchor declares an `href`",
        'One external link uses `target="_blank"` with `rel="noopener"`',
      ],
      syntax: [
        { code: '<a href="/docs">Docs</a>', kind: "Anchor", description: "Navigate to another resource." },
        { code: 'rel="noopener noreferrer"', kind: "Security", description: "Stops the new tab from controlling this page." },
      ],
      starter: {
        html: `<header>
  <nav>
    <a href="#">Home</a>
  </nav>
</header>

<main>
  <p>Docs site.</p>
</main>`,
        css: `body {
  margin: 0;
  padding: 24px;
  font-family: 'Inter', sans-serif;
}

nav {
  display: flex;
  gap: 16px;
}

a {
  color: #233A87;
  text-decoration: none;
  font-weight: 600;
}`,
      },
      solution: {
        html: `<header>
  <nav>
    <a href="#home">Home</a>
    <a href="#docs">Docs</a>
    <a href="https://developer.mozilla.org" target="_blank" rel="noopener noreferrer">MDN</a>
  </nav>
</header>

<main>
  <p>Docs site.</p>
</main>`,
        css: `body {
  margin: 0;
  padding: 24px;
  font-family: 'Inter', sans-serif;
}

nav {
  display: flex;
  gap: 16px;
}

a {
  color: #233A87;
  text-decoration: none;
  font-weight: 600;
}`,
      },
      assertions: [
        test("nav-links", "Navigation holds three or more links", (ctx) => ctx.count("nav a") >= 3),
        test("href", "Every anchor declares an href", (ctx) =>
          Array.from(ctx.doc.querySelectorAll("a")).every((a) => (a.getAttribute("href") ?? "").trim().length > 0),
        ),
        test("blank-safe", "New-tab link is protected with noopener", (ctx) =>
          Array.from(ctx.doc.querySelectorAll('a[target="_blank"]')).some((a) =>
            (a.getAttribute("rel") ?? "").toLowerCase().includes("noopener"),
          ),
        ),
      ],
    },
    {
      id: "m3c2",
      title: "Deep Links & Section IDs",
      objective:
        "Internal anchors turn a long page into a navigable one. Give each section an id and point a table of contents at it — every target must resolve.",
      bullets: [
        "At least two anchors using `href=\"#...\"`",
        "Every internal target exists in the document",
        "Each target section opens with a heading",
      ],
      syntax: [
        { code: '<section id="pricing">', kind: "Target", description: "An addressable fragment in the page." },
        { code: '<a href="#pricing">Pricing</a>', kind: "Jump link", description: "Scrolls to the matching id." },
      ],
      starter: {
        html: `<nav>
  <a href="#intro">Intro</a>
</nav>

<section>
  <h2>Introduction</h2>
  <p>Start here.</p>
</section>`,
        css: `body {
  margin: 0;
  padding: 24px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}

nav {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
}

a {
  color: #385BAC;
  font-weight: 600;
}`,
      },
      solution: {
        html: `<nav>
  <a href="#intro">Intro</a>
  <a href="#workflow">Workflow</a>
</nav>

<section id="intro">
  <h2>Introduction</h2>
  <p>Start here.</p>
</section>

<section id="workflow">
  <h2>Workflow</h2>
  <p>Write, run, repeat.</p>
</section>`,
        css: `body {
  margin: 0;
  padding: 24px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}

nav {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
}

a {
  color: #385BAC;
  font-weight: 600;
}`,
      },
      assertions: [
        test("internal-links", "Two or more internal anchors", (ctx) => ctx.count('a[href^="#"]') >= 2),
        test("resolve", "Every internal anchor resolves to an id", (ctx) => {
          const links = Array.from(ctx.doc.querySelectorAll('a[href^="#"]'));
          return links.length >= 2 && links.every((a) => {
            const id = (a.getAttribute("href") ?? "").slice(1);
            return id.length > 0 && !!ctx.doc.getElementById(id);
          });
        }),
        test("headings", "Each target section opens with a heading", (ctx) => {
          const ids = Array.from(ctx.doc.querySelectorAll('a[href^="#"]')).map((a) => (a.getAttribute("href") ?? "").slice(1));
          return ids.length >= 2 && ids.every((id) => {
            const target = ctx.doc.getElementById(id);
            return !!target && !!target.querySelector("h1, h2, h3");
          });
        }),
      ],
    },
    {
      id: "m3c3",
      title: "Responsive Images & Figures",
      objective:
        "Images need meaning, not just pixels. Wrap the media in a `<figure>` with a caption, write alt text that describes the content, and defer offscreen loading.",
      bullets: [
        "`<img>` with descriptive `alt` text",
        "`<figure>` wraps the image and a `<figcaption>`",
        'Image uses `loading="lazy"`',
        "Caption is a readable sentence",
      ],
      syntax: [
        { code: '<figure><img src="…" alt="…"><figcaption>…</figcaption></figure>', kind: "Media", description: "Image plus its caption." },
        { code: 'loading="lazy"', kind: "Performance", description: "Defers decoding until the image nears the viewport." },
      ],
      starter: {
        html: `<h2>Workspace preview</h2>
<img src="https://images.unsplash.com/photo-1517180102446-f3ece451e9d8?w=800" alt="Developer workspace">`,
        css: `body {
  margin: 0;
  padding: 28px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}

img {
  max-width: 100%;
  border-radius: 12px;
  display: block;
}

figcaption {
  margin-top: 8px;
  font-size: 12px;
  color: #757682;
}`,
      },
      solution: {
        html: `<h2>Workspace preview</h2>
<figure>
  <img
    src="https://images.unsplash.com/photo-1517180102446-f3ece451e9d8?w=800"
    alt="A developer workspace with a laptop, notebook and coffee on a wooden desk"
    loading="lazy"
    width="640"
    height="420"
  />
  <figcaption>The evening build session: editor on the left, docs on the right.</figcaption>
</figure>`,
        css: `body {
  margin: 0;
  padding: 28px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}

img {
  max-width: 100%;
  border-radius: 12px;
  display: block;
}

figcaption {
  margin-top: 8px;
  font-size: 12px;
  color: #757682;
}`,
      },
      assertions: [
        test("alt", "Image has descriptive alt text", (ctx) => {
          const img = ctx.doc.querySelector("img");
          return !!img && (img.getAttribute("alt") ?? "").trim().length >= 8;
        }),
        test("figure", "<figure> wraps the image and caption", (ctx) => ctx.count("figure img") > 0 && ctx.count("figure figcaption") > 0),
        test("lazy", "Image defers loading", (ctx) => {
          const img = ctx.doc.querySelector("img");
          return !!img && img.getAttribute("loading") === "lazy";
        }),
        test("caption", "Caption reads as a sentence", (ctx) => {
          const caption = ctx.doc.querySelector("figcaption");
          return !!caption && (caption.textContent ?? "").trim().length > 15;
        }),
      ],
    },
  ],
};
