export type Allocation = {
  quantId: string;
  amount: number;
  status: "Active" | "Paused" | "Stopped";
  createdAt: string;
};
export type DemoAction = "Add" | "Withdraw" | "Pause" | "Resume" | "Stop";

/** Local concept ledger only. Amounts represent demo units, never real funds. */
export function applyDemoAction(
  allocation: Allocation,
  action: DemoAction,
  amount = 0,
): Allocation | null {
  if (allocation.amount <= 0) return null;
  if (allocation.status === "Stopped" && action !== "Withdraw") return null;
  if (action === "Add" || action === "Withdraw") {
    if (!Number.isFinite(amount) || amount <= 0) return null;
    if (action === "Withdraw" && amount > allocation.amount) return null;
    return {
      ...allocation,
      amount:
        action === "Add"
          ? allocation.amount + amount
          : allocation.amount - amount,
    };
  }
  if (action === "Pause" && allocation.status !== "Active") return null;
  if (action === "Resume" && allocation.status !== "Paused") return null;
  if (action === "Stop" && allocation.status === "Stopped") return null;
  return {
    ...allocation,
    status:
      action === "Pause"
        ? "Paused"
        : action === "Resume"
          ? "Active"
          : "Stopped",
  };
}
