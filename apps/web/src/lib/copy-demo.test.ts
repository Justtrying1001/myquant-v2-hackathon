import { describe, expect, it } from "vitest";
import { applyDemoAction, type Allocation } from "./copy-demo";

const start: Allocation = {
  quantId: "quant-1",
  amount: 250,
  status: "Active",
  createdAt: "2026-12-07T00:00:00.000Z",
};

describe("local Copy concept ledger", () => {
  it("conserves the balance across add and withdrawal", () => {
    const added = applyDemoAction(start, "Add", 100)!;
    expect(added.amount).toBe(350);
    expect(applyDemoAction(added, "Withdraw", 75)?.amount).toBe(275);
    expect(applyDemoAction(start, "Withdraw", 251)).toBeNull();
    expect(applyDemoAction(start, "Add", -1)).toBeNull();
  });
  it("pauses, resumes and stops without erasing capital", () => {
    const paused = applyDemoAction(start, "Pause")!;
    expect(applyDemoAction(paused, "Pause")).toBeNull();
    const resumed = applyDemoAction(paused, "Resume")!;
    const stopped = applyDemoAction(resumed, "Stop")!;
    expect(stopped.amount).toBe(250);
    expect(applyDemoAction(stopped, "Add", 10)).toBeNull();
    expect(applyDemoAction(stopped, "Withdraw", 250)?.amount).toBe(0);
  });
});
