import { describe, expect, it } from "vitest";
import { quants } from "./demo";
import { demoMetrics } from "./demo-metrics";

describe("fictional performance scenario", () => {
  it("keeps sample PnL consistent with the fixed ROI and sample equity", () => {
    for (const quant of quants) {
      const sample = demoMetrics(quant);
      expect(sample.pnl).toBe(
        quant.active ? Math.round(sample.equity * quant.roi) : 0,
      );
      expect(sample.volume).toBeGreaterThan(sample.equity);
    }
  });
});
