import { describe, expect, it, vi } from "vitest";
import { PhoenixClient, PhoenixError } from "./client";
import { discoverAccounts } from "./discovery";

const authority = "AaqAY9zbiWeAzM8YrEcjeQkbXDHUHGSb3ziinJbf2Bfg";
const json = (body: unknown, status = 200, headers?: HeadersInit) =>
  new Response(JSON.stringify(body), { status, headers });
const client = (
  fetchImpl: typeof fetch,
  sleep?: (ms: number) => Promise<void>,
) => new PhoenixClient({ fetchImpl, sleep, retryBaseMs: 1 });

describe("Phoenix read-only client", () => {
  it("distinguishes empty, unavailable and HTTP errors", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json([]))
      .mockResolvedValueOnce(json({}, 404))
      .mockResolvedValueOnce(json({}, 400));
    const c = client(fetchImpl);
    expect((await c.markets()).kind).toBe("empty");
    expect((await c.traderByPda(authority)).kind).toBe("unavailable");
    await expect(c.traderState(authority)).rejects.toMatchObject({
      code: "HTTP",
      status: 400,
    });
    expect(
      fetchImpl.mock.calls.every((args) => args[1]?.method === "GET"),
    ).toBe(true);
  });
  it("retries 429 with bounded Retry-After and validates schema", async () => {
    const waits: number[] = [];
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json({}, 429, { "retry-after": "2" }))
      .mockResolvedValueOnce(
        json([{ symbol: "SOL", marketPubkey: authority }]),
      );
    const result = await client(fetchImpl, async (ms) => {
      waits.push(ms);
    }).markets();
    expect(result.kind).toBe("data");
    expect(waits).toEqual([2000]);
    await expect(
      client(
        vi.fn<typeof fetch>().mockResolvedValue(json([{ symbol: 3 }])),
      ).markets(),
    ).rejects.toMatchObject({ code: "SCHEMA" });
  });
  it("paginates, deduplicates, detects cursor loops and obeys caps", async () => {
    const c = client(vi.fn<typeof fetch>());
    const first = {
      kind: "data" as const,
      value: {
        data: [{ id: "1" }, { id: "2" }],
        hasMore: true,
        nextCursor: "older",
      },
      source: "fixture",
      observedAt: "synthetic",
    };
    const second = {
      kind: "data" as const,
      value: { data: [{ id: "2" }, { id: "3" }], hasMore: false },
      source: "fixture",
      observedAt: "synthetic",
    };
    const load = vi
      .fn()
      .mockResolvedValueOnce(first)
      .mockResolvedValueOnce(second);
    expect(await c.allPages(load, (x: { id: string }) => x.id)).toMatchObject({
      items: [{ id: "1" }, { id: "2" }, { id: "3" }],
      complete: true,
      duplicates: 1,
      pages: 2,
    });
    expect(load.mock.calls[1][0]).toBe("older");
    await expect(
      c.allPages(
        async () => first,
        (x) => x.id,
      ),
    ).rejects.toMatchObject({ code: "PAGINATION" });
    expect(
      await c.allPages(
        async () => first,
        (x) => x.id,
        1,
      ),
    ).toMatchObject({ complete: false, nextCursor: "older" });
  });
  it("does not log keys or payloads", async () => {
    const events: unknown[] = [];
    const c = new PhoenixClient({
      fetchImpl: vi.fn<typeof fetch>().mockResolvedValue(json([])),
      log: (event) => events.push(event),
    });
    await c.pnl(authority);
    expect(JSON.stringify(events)).not.toContain(authority);
  });
});

describe("account discovery with synthetic fixtures", () => {
  it("keeps authority, portfolio, PDA and subaccounts distinct", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockImplementation(async (input) => {
        const path = new URL(String(input)).pathname;
        if (path.includes("/trader/state/"))
          return json({
            authority,
            traderPdaIndex: 0,
            slot: 1,
            snapshot: {
              subaccounts: [
                { subaccountIndex: 0, collateral: "0" },
                {
                  subaccountIndex: 2,
                  collateral: "4",
                  positions: [{ symbol: "SOL" }],
                },
              ],
            },
          });
        if (path.includes("/positions"))
          return json({
            data: [
              {
                positionId: "old",
                traderPdaIndex: 0,
                subaccountIndex: 1,
                marketSymbol: "BTC",
                status: "closed",
              },
            ],
            hasMore: false,
          });
        return json({
          authority,
          traderKey: authority,
          traderPdaIndex: 0,
          traderSubaccountIndex: 0,
        });
      });
    const result = await discoverAccounts(client(fetchImpl), authority, {
      derive: async (_a, p, s) => `synthetic-${p}-${s}`,
    });
    expect(result.complete).toBe(false);
    expect(
      result.accounts.map((x) => [x.subaccountIndex, x.current, x.margin]),
    ).toEqual([
      [0, true, "cross"],
      [1, false, "isolated"],
      [2, true, "isolated"],
    ]);
    expect(result.accounts[2].markets).toEqual(["SOL"]);
  });
  it("rejects invalid identifiers before network calls", async () => {
    const fetchImpl = vi.fn<typeof fetch>();
    await expect(
      discoverAccounts(client(fetchImpl), "human name"),
    ).rejects.toBeInstanceOf(PhoenixError);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
