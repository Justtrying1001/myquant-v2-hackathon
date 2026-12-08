// Bounded, read-only research probe. Prints metadata only; does not persist responses.
const base = "https://perp-api.phoenix.trade";
const authorities = [
  "AaqAY9zbiWeAzM8YrEcjeQkbXDHUHGSb3ziinJbf2Bfg",
  "CRfzYcGqbZc8ZB2kzerYAgUXB9U4NWyL2D9tUPHDbQrC",
  "1imt7zeK3mE17dvdfztuEDhfoCUwnK8RVcjRzxnXLba",
];
const end = Date.UTC(2026, 11, 6);
const windows = [1, 6, 7, 30, 42, 90];
const pause = () => new Promise((resolve) => setTimeout(resolve, 180));
async function get(path) {
  await pause();
  const response = await fetch(base + path, {
    signal: AbortSignal.timeout(10000),
  });
  if (response.status === 429)
    throw new Error(
      "Phoenix rate limit reached; stop the probe and retry another day",
    );
  const body = await response.json().catch(() => null);
  return { status: response.status, body };
}
function dates(points) {
  if (!Array.isArray(points) || !points.length) return { count: 0 };
  return {
    count: points.length,
    first: new Date(
      Math.min(...points.map((p) => p.timestamp)) * 1000,
    ).toISOString(),
    last: new Date(
      Math.max(...points.map((p) => p.timestamp)) * 1000,
    ).toISOString(),
  };
}
for (const authority of authorities) {
  const tag = authority.slice(0, 6);
  const state = await get(`/v1/trader/state/${authority}?traderPdaIndex=0`);
  console.log(
    JSON.stringify({
      tag,
      kind: "state",
      status: state.status,
      subaccounts: state.body?.snapshot?.subaccounts?.map(
        (s) => s.subaccountIndex,
      ),
    }),
  );
  for (const days of windows) {
    const start = end - days * 86400000;
    const query = `startTime=${start}&endTime=${end}&limit=2000`;
    const equity = await get(
      `/v1/users/${authority}/portfolio-values?resolution=1h&${query}`,
    );
    const pnl = await get(
      `/v1/users/${authority}/pnl?resolution=1d&startTime=${start}&endTime=${end}&limit=1440`,
    );
    console.log(
      JSON.stringify({
        tag,
        kind: "window",
        days,
        equity: { status: equity.status, ...dates(equity.body) },
        pnl: { status: pnl.status, ...dates(pnl.body) },
      }),
    );
  }
  for (const [kind, path, field] of [
    [
      "collateral",
      `/v1/users/${authority}/collateral-history-v2?limit=2`,
      "nextCursor",
    ],
    [
      "trades",
      `/v1/users/${authority}/trades_v2?trader_pda_index=0&limit=2`,
      "nextCursor",
    ],
    [
      "positions",
      `/v1/users/${authority}/positions?traderPdaIndex=0&limit=2`,
      "nextCursor",
    ],
    [
      "liquidations",
      `/v1/users/${authority}/liquidation-history?limit=2`,
      "nextCursor",
    ],
  ]) {
    const first = await get(path);
    const cursor = first.body?.[field];
    const second = cursor
      ? await get(
          path +
            `&${kind === "collateral" ? "nextCursor" : "cursor"}=${encodeURIComponent(cursor)}`,
        )
      : null;
    console.log(
      JSON.stringify({
        tag,
        kind,
        status: first.status,
        count: first.body?.data?.length,
        hasMore: first.body?.hasMore,
        secondStatus: second?.status,
        secondCount: second?.body?.data?.length,
        secondSameFirst:
          first.body?.data?.[0]?.slot !== undefined &&
          second?.body?.data?.[0]?.slot === first.body.data[0].slot &&
          second?.body?.data?.[0]?.eventIndex === first.body.data[0].eventIndex,
      }),
    );
  }
}
