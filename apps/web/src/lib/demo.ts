export const rarities = [
  "Common",
  "Uncommon",
  "Rare",
  "Epic",
  "Mythic",
  "Legendary",
] as const;
export type Rarity = (typeof rarities)[number];
export const rarityMultiplier: Record<Rarity, number> = {
  Common: 1,
  Uncommon: 1.05,
  Rare: 1.12,
  Epic: 1.22,
  Mythic: 1.35,
  Legendary: 1.5,
};
export type Quant = {
  id: string;
  name: string;
  handle: string;
  style: string;
  market: string;
  bio: string;
  roi: number;
  active: boolean;
  color: string;
};
const seeds: [string, string, string, string, number, boolean, string][] = [
  ["Nova", "nova.signal", "Momentum", "SOL", 0.184, true, "#a674ff"],
  ["Orbit", "orbit.arb", "Mean reversion", "BTC", 0.072, true, "#6cd7e4"],
  ["Kite", "kite.macro", "Event driven", "ETH", -0.048, true, "#f39ab8"],
  ["Delta", "delta.factor", "Systematic", "SOL", 0.116, true, "#89aaff"],
  ["Vesper", "vesper.vol", "Volatility", "BTC", -0.132, true, "#ffa866"],
  ["Flux", "flux.perps", "Breakout", "ETH", 0.238, true, "#70dfaa"],
  ["Astra", "astra.labs", "Trend following", "SOL", 0.031, true, "#c2a8ff"],
  ["Echo", "echo.order", "Order flow", "BTC", 0, false, "#70b8ea"],
  ["Sable", "sable.risk", "Hedged", "ETH", 0.054, true, "#e4be8a"],
  ["Cipher", "cipher.alpha", "Stat arb", "SOL", -0.083, true, "#b0e477"],
  ["Rune", "rune.market", "Swing", "BTC", 0.164, true, "#d4a0ed"],
  ["Pulse", "pulse.trade", "Scalping", "SOL", 0.089, true, "#f09090"],
  ["Helix", "helix.quant", "Momentum", "ETH", 0.141, true, "#a2d4d7"],
  ["Mica", "mica.wave", "Mean reversion", "SOL", -0.021, true, "#f2c578"],
  ["Arc", "arc.delta", "Breakout", "BTC", 0.195, true, "#a18df4"],
  ["Horizon", "horizon.pm", "Macro", "ETH", 0.062, true, "#86dbbd"],
  ["Talon", "talon.risk", "Hedged", "SOL", -0.104, true, "#e5aabc"],
  ["Lumen", "lumen.flow", "Order flow", "BTC", 0.107, true, "#e8e181"],
  ["Vector", "vector.sys", "Systematic", "ETH", 0.044, true, "#8ab5ef"],
  ["Rift", "rift.vol", "Volatility", "SOL", 0.271, true, "#c1a0e9"],
  ["Atlas", "atlas.macro", "Event driven", "BTC", -0.062, true, "#edac83"],
  ["Dusk", "dusk.signal", "Trend following", "ETH", 0.128, true, "#9aa7d9"],
  ["Wisp", "wisp.arb", "Stat arb", "SOL", 0.037, true, "#a0e0cb"],
  ["Solace", "solace.perp", "Swing", "BTC", -0.014, true, "#dcbd9b"],
  ["Zenith", "zenith.trade", "Scalping", "ETH", 0.218, true, "#b5ea9a"],
];
export const quants: Quant[] = seeds.map(
  ([name, handle, style, market, roi, active, color], i) => ({
    id: `quant-${i + 1}`,
    name,
    handle,
    style,
    market,
    roi,
    active,
    color,
    bio: `${style} specialist focused on ${market} perpetuals. This fictional profile is part of a fixed demo scenario, not a real Phoenix trader.`,
  }),
);
export type Card = {
  id: string;
  quantId: string;
  rarity: Rarity;
  pack: number;
};
export const demoNote =
  "Fictional Quant · simulated competition data · no monetary value";
export function drawRarity(random: () => number): Rarity {
  const n = random();
  if (n < 0.6) return "Common";
  if (n < 0.85) return "Uncommon";
  if (n < 0.94) return "Rare";
  if (n < 0.98) return "Epic";
  if (n < 0.995) return "Mythic";
  return "Legendary";
}
export function openGenesisPack(
  existing: Card[],
  random: () => number = Math.random,
): Card[] {
  const pack = Math.max(0, ...existing.map((c) => c.pack)) + 1;
  const owned = new Set(existing.map((c) => c.quantId));
  const pool = quants.filter((q) => !owned.has(q.id));
  const candidates = pool.length >= 5 ? pool : quants;
  const indices = candidates.map((_, i) => i);
  const drawn: Card[] = [];
  for (let i = 0; i < 5; i++) {
    const at = Math.floor(random() * indices.length);
    const [index] = indices.splice(Math.min(at, indices.length - 1), 1);
    drawn.push({
      id: `demo-${pack}-${i}-${Math.floor(random() * 1e9)}`,
      quantId: candidates[index].id,
      rarity: drawRarity(random),
      pack,
    });
  }
  return drawn;
}
export function baseScore(roi: number, active: boolean): number {
  if (!active) return 0;
  return roi >= 0 ? 50 + 100 * roi ** 1.1 : Math.max(0, 50 * (1 + roi));
}
export function contribution(card: Card, captain: boolean): number {
  const q = quants.find((x) => x.id === card.quantId);
  if (!q) return 0;
  return (
    baseScore(q.roi, q.active) *
    rarityMultiplier[card.rarity] *
    (captain ? 1.5 : 1)
  );
}
export function validLineup(
  ids: string[],
  cards: Card[],
  captainId: string | null,
): boolean {
  if (
    ids.length !== 5 ||
    !captainId ||
    !ids.includes(captainId) ||
    new Set(ids).size !== 5
  )
    return false;
  const selected = ids.map((id) => cards.find((c) => c.id === id));
  return (
    selected.every(Boolean) &&
    new Set(selected.map((c) => c?.quantId)).size === 5
  );
}
