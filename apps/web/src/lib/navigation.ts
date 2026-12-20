/**
 * Navigation destinations and their metadata.
 *
 * `pages` is the single source of truth for internal destinations. The link
 * audit test compares every rendered destination with this list, so a link to a
 * page that no route matches fails the build-time style check.
 */
export const PAGES = [
  "/",
  "/auth",
  "/pricing",
  "/dashboard",
  "/roadmap",
  "/workspace",
] as const;

export type PagePath = (typeof PAGES)[number];

export const INVALID_PAGE_PATHS = new Set<string>(
  PAGES.filter((path) => !path.startsWith("/") || path.length === 0)
);

/**
 * Normalizes a destination for comparison.
 *
 * Strips the query string, the hash, trailing slashes, and ignores duplicate
 * slashes. Internal links are always checked with the same origin.
 */
export function normalizeInternalPath(path: string): string {
  const [withoutQuery] = path.split(/[?#]/);
  const trimmed = withoutQuery.replace(/\/{2,}/g, "/").replace(/\/$/, "");
  return trimmed === "" ? "/" : trimmed;
}

export function isInternalLink(href: string): boolean {
  if (!href) return false;
  if (href.startsWith("#")) return false;
  if (href.startsWith("//")) return false;
  if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return false;
  return true;
}

export function samePage(a: string, b: string): boolean {
  return normalizeInternalPath(a) === normalizeInternalPath(b);
}