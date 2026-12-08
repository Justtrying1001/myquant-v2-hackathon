export const copyTabs = [
  "Overview",
  "Discover",
  "My Allocations",
  "Positions",
  "Activity",
] as const;
export const competitionTabs = [
  "Overview",
  "Weekly",
  "Championship",
  "Quant",
  "Results",
] as const;
export type AppRoute = {
  path: string;
  section: string;
  tab?: string;
  profileId?: string;
};
const sections: Record<string, string> = {
  "/": "Home",
  "/app": "Dashboard",
  "/app/quants": "Discover",
  "/app/markets": "Phoenix",
  "/app/copy": "Copy",
  "/app/competitions": "Compete",
  "/app/packs": "Packs",
  "/app/collection": "Collection",
  "/app/marketplace": "Marketplace",
};
const copySlugs: Record<string, string> = {
  overview: "Overview",
  discover: "Discover",
  allocations: "My Allocations",
  positions: "Positions",
  activity: "Activity",
};
const competitionSlugs: Record<string, string> = {
  overview: "Overview",
  weekly: "Weekly",
  championship: "Championship",
  quant: "Quant",
  results: "Results",
};
export function resolveRoute(pathname: string): AppRoute | null {
  const path = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  if (sections[path]) return { path, section: sections[path] };
  const quant = /^\/app\/quants\/([a-z0-9-]+)$/.exec(path);
  if (quant) return { path, section: "Discover", profileId: quant[1] };
  const copy = /^\/app\/copy\/([a-z-]+)$/.exec(path);
  if (copy && copySlugs[copy[1]])
    return { path, section: "Copy", tab: copySlugs[copy[1]] };
  const competition = /^\/app\/competitions\/([a-z-]+)$/.exec(path);
  if (competition && competitionSlugs[competition[1]])
    return { path, section: "Compete", tab: competitionSlugs[competition[1]] };
  const weekly = /^\/app\/competitions\/weekly\/(w[1-9][0-9]*)$/.exec(path);
  if (weekly) return { path, section: "Compete", tab: "Weekly" };
  return null;
}
export function tabPath(section: "copy" | "competitions", tab: string) {
  const lookup = section === "copy" ? copySlugs : competitionSlugs;
  const slug = Object.entries(lookup).find(([, label]) => label === tab)?.[0];
  return slug ? `/app/${section}/${slug}` : null;
}
