import { getPhoenixTraderSubaccountAddress } from "@ellipsis-labs/rise";
import { PhoenixClient, PhoenixError } from "./client";
import { pubkey } from "./schemas";

export type DiscoveredAccount = {
  authority: string;
  portfolioIndex: number;
  subaccountIndex: number;
  pda: string;
  margin: "cross" | "isolated";
  current: boolean;
  verifiedByTraderView: boolean;
  markets: string[];
  positionAuthority?: string;
};
export type Discovery = {
  authority: string;
  accounts: DiscoveredAccount[];
  complete: false;
  limitations: string[];
  snapshotSlot?: number;
};
type Derive = (
  authority: string,
  portfolio: number,
  subaccount: number,
) => Promise<string>;
const officialDerive: Derive = async (authority, portfolio, subaccount) =>
  getPhoenixTraderSubaccountAddress({
    authority: authority as Parameters<
      typeof getPhoenixTraderSubaccountAddress
    >[0]["authority"],
    traderPdaIndex: portfolio,
    subaccountIndex: subaccount,
  });

export async function discoverAccounts(
  client: PhoenixClient,
  authority: string,
  options: {
    derive?: Derive;
    verifyPdas?: boolean;
    historicalPages?: number;
  } = {},
): Promise<Discovery> {
  if (!pubkey.safeParse(authority).success)
    throw new PhoenixError("INVALID_INPUT", "Invalid authority");
  const state = await client.traderState(authority, 0);
  if (state.kind === "unavailable")
    return {
      authority,
      accounts: [],
      complete: false,
      limitations: [
        "Current trader state unavailable; no historical scan possible",
      ],
    };
  const found = new Map<
    string,
    {
      portfolio: number;
      subaccount: number;
      current: boolean;
      markets: Set<string>;
    }
  >();
  const add = (
    portfolio: number,
    subaccount: number,
    current: boolean,
    symbol?: string,
  ) => {
    const key = `${portfolio}:${subaccount}`;
    let row = found.get(key);
    if (!row) {
      row = { portfolio, subaccount, current, markets: new Set() };
      found.set(key, row);
    }
    if (current) row.current = true;
    if (symbol) row.markets.add(symbol);
  };
  for (const sub of state.value.snapshot.subaccounts) {
    add(state.value.traderPdaIndex, sub.subaccountIndex, true);
    const positions = Array.isArray(sub.positions)
      ? sub.positions
      : Object.values(sub.positions ?? {});
    for (const pos of positions)
      if (
        pos &&
        typeof pos === "object" &&
        "symbol" in pos &&
        typeof pos.symbol === "string"
      )
        add(state.value.traderPdaIndex, sub.subaccountIndex, true, pos.symbol);
  }
  const limitations = [
    "Only current state and bounded position pages were queried",
    "No exhaustive historical/closed account enumeration",
    "Only PDA index 0 is activated under documented current exchange gating",
    "Delegation is observed only when trader view exposes it",
  ];
  const historicalPages = options.historicalPages ?? 1;
  if (historicalPages > 0) {
    const history = await client.allPages(
      (cursor) => client.positionPage(authority, 0, 100, cursor),
      (p) => p.positionId,
      historicalPages,
    );
    for (const pos of history.items)
      add(pos.traderPdaIndex, pos.subaccountIndex, false, pos.marketSymbol);
    if (!history.complete)
      limitations.push(`Position history stopped at ${history.pages} page(s)`);
  }
  const derive = options.derive ?? officialDerive;
  const accounts: DiscoveredAccount[] = [];
  for (const row of found.values()) {
    const pda = await derive(authority, row.portfolio, row.subaccount);
    let verified = false;
    let positionAuthority: string | undefined;
    if (options.verifyPdas) {
      const view = await client.traderByPda(pda);
      if (view.kind !== "unavailable") {
        if (
          view.value.authority !== authority ||
          view.value.traderPdaIndex !== row.portfolio ||
          view.value.traderSubaccountIndex !== row.subaccount
        )
          throw new PhoenixError("SCHEMA", "PDA view identity mismatch");
        verified = true;
        const delegated = view.value.positionAuthority;
        if (typeof delegated === "string") positionAuthority = delegated;
      }
    }
    accounts.push({
      authority,
      portfolioIndex: row.portfolio,
      subaccountIndex: row.subaccount,
      pda,
      margin: row.subaccount === 0 ? "cross" : "isolated",
      current: row.current,
      verifiedByTraderView: verified,
      markets: [...row.markets].sort(),
      positionAuthority,
    });
  }
  return {
    authority,
    accounts: accounts.sort(
      (a, b) =>
        a.portfolioIndex - b.portfolioIndex ||
        a.subaccountIndex - b.subaccountIndex,
    ),
    complete: false,
    limitations,
    snapshotSlot: state.value.slot,
  };
}
