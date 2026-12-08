import { describe, expect, it } from "vitest";
import {
  baseScore,
  contribution,
  drawRarity,
  openGenesisPack,
  quants,
  validLineup,
} from "./demo";

describe("synthetic demo gameplay", () => {
  it("uses Genesis rarity thresholds and five-card packs", () => {
    expect(
      [0, 0.6, 0.85, 0.94, 0.98, 0.995].map((x) => drawRarity(() => x)),
    ).toEqual(["Common", "Uncommon", "Rare", "Epic", "Mythic", "Legendary"]);
    const cards = openGenesisPack([], () => 0.25);
    expect(cards).toHaveLength(5);
    expect(new Set(cards.map((c) => c.quantId)).size).toBe(5);
    expect(quants).toHaveLength(25);
  });
  it("calculates the validated curve without a cap", () => {
    expect(baseScore(0, true)).toBe(50);
    expect(baseScore(-0.25, true)).toBe(37.5);
    expect(baseScore(-2, true)).toBe(0);
    expect(baseScore(0.5, false)).toBe(0);
    expect(baseScore(10, true)).toBeGreaterThan(baseScore(1, true));
  });
  it("applies rarity and captain after base", () => {
    const card = {
      id: "one",
      quantId: quants[0].id,
      rarity: "Legendary" as const,
      pack: 1,
    };
    expect(contribution(card, true)).toBeCloseTo(
      baseScore(quants[0].roi, true) * 1.5 * 1.5,
    );
  });
  it("requires five distinct Quants and a captain", () => {
    const cards = openGenesisPack([], () => 0.31);
    const ids = cards.map((c) => c.id);
    expect(validLineup(ids, cards, ids[0])).toBe(true);
    expect(validLineup(ids, cards, null)).toBe(false);
    expect(validLineup([ids[0], ids[0], ...ids.slice(2)], cards, ids[0])).toBe(
      false,
    );
    expect(validLineup(ids.slice(0, 4), cards, ids[0])).toBe(false);
  });
});
