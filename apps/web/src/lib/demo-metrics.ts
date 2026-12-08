import { quants, type Quant } from "./demo";

/** Fixed fictional scenario for the hackathon UI; never derived from Phoenix accounts. */
export function demoMetrics(quant: Quant) {
  const index = quants.findIndex((entry) => entry.id === quant.id);
  const equity = 5000 + index * 480;
  const pnl = quant.active ? Math.round(equity * quant.roi) : 0;
  const volume = equity * (4 + (index % 5));
  const winRate = 43 + ((index * 7) % 25);
  const maxDrawdown = 5 + ((index * 3) % 14);
  return { equity, pnl, volume, winRate, maxDrawdown };
}

export function demoSparkline(quant: Quant) {
  const index = quants.findIndex((entry) => entry.id === quant.id);
  return Array.from({ length: 12 }, (_, step) => {
    const trend = quant.roi * step * 11;
    const variation = Math.sin(step * 1.8 + index) * 5;
    return `${step * 12},${Math.max(3, Math.min(37, 22 - trend + variation)).toFixed(1)}`;
  }).join(" ");
}
