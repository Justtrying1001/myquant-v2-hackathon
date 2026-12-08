import { describe, expect, it } from "vitest";
import { resolveRoute, tabPath } from "./routes";

describe("demo routes", () => {
  it("resolves the eight navigation destinations", () => {
    for (const path of [
      "/app",
      "/app/quants",
      "/app/markets",
      "/app/copy",
      "/app/competitions",
      "/app/packs",
      "/app/collection",
      "/app/marketplace",
    ])
      expect(resolveRoute(path)).not.toBeNull();
  });
  it("resolves directly addressable tabs and profile routes", () => {
    expect(resolveRoute("/app/copy/allocations")?.tab).toBe("My Allocations");
    expect(resolveRoute("/app/competitions/weekly/w1")?.tab).toBe("Weekly");
    expect(resolveRoute("/app/quants/nova")?.profileId).toBe("nova");
    expect(tabPath("copy", "Positions")).toBe("/app/copy/positions");
  });
  it("rejects unknown routes instead of falling back", () => {
    expect(resolveRoute("/app/unknown")).toBeNull();
    expect(resolveRoute("/app/copy/unknown")).toBeNull();
    expect(resolveRoute("/app/quants/nova/extra")).toBeNull();
  });
});
