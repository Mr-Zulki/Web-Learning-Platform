import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { CURRICULUM, findChallenge } from "../src/content";
import { PAGES, normalizeInternalPath } from "../src/lib/navigation";

interface ParsedAnchor {
  tag: string;
  href: string | null;
  target: string | null;
  rel: string | null;
}

interface ParsedDoc {
  label: string;
  anchors: ParsedAnchor[];
  ids: string[];
}

function parseTags(html: string): string[] {
  return html.match(/<[a-zA-Z][^>]*>/gi) ?? [];
}

function parseAttr(tag: string, attr: string): string | null {
  const re = new RegExp(`\\b${attr}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i");
  const match = re.exec(tag);
  if (!match) return null;
  return (match[1] ?? match[2] ?? match[3] ?? "").trim();
}

function parseAnchors(html: string): ParsedAnchor[] {
  return parseTags(html)
    .filter((tag) => /^<a[\s>]/i.test(tag))
    .map((tag) => ({
      tag,
      href: parseAttr(tag, "href"),
      target: parseAttr(tag, "target"),
      rel: parseAttr(tag, "rel"),
    }));
}

function parseIds(html: string): string[] {
  const ids: string[] = [];
  for (const tag of parseTags(html)) {
    const id = parseAttr(tag, "id");
    if (id) ids.push(id);
  }
  return ids;
}

function curriculumDocuments(): ParsedDoc[] {
  const docs: ParsedDoc[] = [];
  for (const module of CURRICULUM) {
    for (const challenge of module.challenges) {
      for (const kind of ["starter", "solution"] as const) {
        const html = challenge[kind].html;
        docs.push({
          label: `${module.id}/${challenge.id} ${kind}`,
          anchors: parseAnchors(html),
          ids: parseIds(html),
        });
      }
    }
  }
  return docs;
}

function anchorProblems(docs: ParsedDoc[]): string[] {
  const problems: string[] = [];
  for (const doc of docs) {
    const knownIds = new Set(doc.ids);
    for (const anchor of doc.anchors) {
      if (anchor.href === null) {
        problems.push(`${doc.label}: missing href attribute on ${anchor.tag}`);
        continue;
      }
      if (anchor.href === "") {
        problems.push(`${doc.label}: empty href`);
        continue;
      }
      if (anchor.href === "#") {
        problems.push(`${doc.label}: hash-only placeholder`);
        continue;
      }
      if (anchor.target === "_blank" && (!anchor.rel || !/(noopener|noreferrer)/i.test(anchor.rel))) {
        problems.push(`${doc.label}: target="_blank" missing rel protection on ${anchor.href}`);
      }
      if (!anchor.href.startsWith("#")) continue;
      const id = anchor.href.slice(1);
      if (id === "") problems.push(`${doc.label}: hash-only anchor`);
      else if (!knownIds.has(id)) problems.push(`${doc.label}: missing anchor target ${anchor.href}`);
    }
  }
  return problems;
}

describe("Curriculum content anchors", () => {
  it("has no missing, empty, or placeholder anchors in starter or solution HTML", () => {
    const problems = anchorProblems(curriculumDocuments()).filter(
      (problem) => problem.includes("missing href") || problem.includes("empty") || problem.includes("placeholder"),
    );
    assert.deepEqual(problems, []);
  });

  it("resolves every in-page anchor to an id in the same starter or solution document", () => {
    const problems = anchorProblems(curriculumDocuments()).filter((problem) => problem.includes("anchor target"));
    assert.deepEqual(problems, []);
  });

  it("protects every target=_blank anchor with rel=noopener/noreferrer", () => {
    const problems = anchorProblems(curriculumDocuments()).filter((problem) => problem.includes("rel protection"));
    assert.deepEqual(problems, []);
  });

  it("keeps challenge ids unique and resolvable", () => {
    const ids = new Set<string>();
    for (const module of CURRICULUM) {
      for (const challenge of module.challenges) {
        assert.equal(ids.has(challenge.id), false, `duplicate challenge id ${challenge.id}`);
        ids.add(challenge.id);
        const entry = findChallenge(challenge.id);
        assert.equal(entry?.challenge.id, challenge.id);
      }
    }
    assert.ok(ids.size > 0);
  });
});

describe("Internal navigation destinations", () => {
  it("lists every top-level route", () => {
    const paths = PAGES.map(normalizeInternalPath);
    assert.deepEqual(paths, ["/", "/auth", "/pricing", "/dashboard", "/roadmap", "/workspace"]);
  });

  it("normalizes trailing slashes and query strings", () => {
    assert.equal(normalizeInternalPath("/dashboard/"), "/dashboard");
    assert.equal(normalizeInternalPath("/roadmap?step=2"), "/roadmap");
    assert.equal(normalizeInternalPath("/"), "/");
  });
});
