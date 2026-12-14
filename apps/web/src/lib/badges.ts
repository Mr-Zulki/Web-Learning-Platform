export interface AchievementBadge {
  readonly module: string;
  readonly name: string;
  readonly icon: string;
}

export const BADGES: readonly AchievementBadge[] = [
  { module: "html-foundations", name: "HTML Architect", icon: "architecture" },
  { module: "html-content", name: "Semantic Master", icon: "verified" },
  { module: "html-forms", name: "Form Builder", icon: "fact_check" },
  { module: "html-metadata", name: "Metadata Pro", icon: "travel_explore" },
  { module: "css-selectors", name: "CSS Stylist", icon: "palette" },
  { module: "box-model", name: "Pixel Perfect", icon: "view_in_ar" },
  { module: "css-layout", name: "Layout Engineer", icon: "dashboard" },
  { module: "css-modern", name: "Motion Master", icon: "animation" },
  { module: "js-fundamentals", name: "Script Starter", icon: "code" },
  { module: "js-functions", name: "Function Alchemist", icon: "functions" },
  { module: "js-dom", name: "DOM Pilot", icon: "desktop_windows" },
  { module: "js-modern", name: "Async Architect", icon: "bolt" },
];

export function getBadgeForModule(moduleId: string): AchievementBadge {
  return (
    BADGES.find((badge) => badge.module === moduleId) ?? {
      module: moduleId,
      name: "Chapter Master",
      icon: "workspace_premium",
    }
  );
}
