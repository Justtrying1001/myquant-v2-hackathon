import { z } from "zod";
import * as s from "./schemas";

export type Observation<T> =
  | { kind: "data"; value: T; source: string; observedAt: string }
  | { kind: "empty"; value: T; source: string; observedAt: string }
  | { kind: "unavailable"; status: 404; source: string; observedAt: string };
export type LogEvent = {
  operation: string;
  status?: number;
  attempt: number;
  outcome: "ok" | "retry" | "error";
};
export type Config = {
  baseUrl?: string;
  timeoutMs?: number;
  maxRetries?: number;
  retryBaseMs?: number;
  fetchImpl?: typeof fetch;
  log?: (event: LogEvent) => void;
  sleep?: (ms: number) => Promise<void>;
};
export class PhoenixError extends Error {
  constructor(
    public readonly code:
      | "HTTP"
      | "TIMEOUT"
      | "NETWORK"
      | "SCHEMA"
      | "PAGINATION"
      | "INVALID_INPUT",
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "PhoenixError";
  }
}
const delay = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));
const validIndex = (n: number) => {
  if (!Number.isSafeInteger(n) || n < 0)
    throw new PhoenixError("INVALID_INPUT", "Invalid account index");
  return n;
};
const validKey = (v: string) => {
  if (!s.pubkey.safeParse(v).success)
    throw new PhoenixError("INVALID_INPUT", "Invalid public key");
  return v;
};
const validSymbol = (v: string) => {
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(v))
    throw new PhoenixError("INVALID_INPUT", "Invalid market symbol");
  return v;
};
const validLimit = (n: number, max: number) => {
  if (!Number.isInteger(n) || n < 1 || n > max)
    throw new PhoenixError("INVALID_INPUT", "Invalid page limit");
  return n;
};
type Query = Record<string, string | number | undefined>;
type Paged<T> = {
  data: T[];
  hasMore: boolean;
  nextCursor?: string | null;
  prevCursor?: string | null;
};

export class PhoenixClient {
  private readonly base: URL;
  private readonly fetcher: typeof fetch;
  private readonly timeout: number;
  private readonly retries: number;
  private readonly retryBase: number;
  private readonly log?: Config["log"];
  private readonly sleep: (ms: number) => Promise<void>;
  constructor(config: Config = {}) {
    this.base = new URL(config.baseUrl ?? "https://perp-api.phoenix.trade");
    if (
      this.base.protocol !== "https:" &&
      this.base.hostname !== "localhost" &&
      this.base.hostname !== "127.0.0.1"
    )
      throw new PhoenixError("INVALID_INPUT", "HTTPS required");
    this.fetcher = config.fetchImpl ?? fetch;
    this.timeout = config.timeoutMs ?? 8000;
    this.retries = config.maxRetries ?? 2;
    this.retryBase = config.retryBaseMs ?? 500;
    if (
      this.timeout <= 0 ||
      this.retries < 0 ||
      this.retries > 5 ||
      this.retryBase < 0
    )
      throw new PhoenixError("INVALID_INPUT", "Invalid client configuration");
    this.log = config.log;
    this.sleep = config.sleep ?? delay;
  }
  private async get<T>(
    operation: string,
    path: string,
    schema: z.ZodType<T>,
    query: Query = {},
  ): Promise<Observation<T>> {
    const url = new URL(path, this.base);
    for (const [k, v] of Object.entries(query))
      if (v !== undefined) url.searchParams.set(k, String(v));
    for (let attempt = 0; attempt <= this.retries; attempt++) {
      let response: Response;
      try {
        response = await this.fetcher(url, {
          method: "GET",
          signal: AbortSignal.timeout(this.timeout),
          headers: { Accept: "application/json" },
        });
      } catch (error) {
        const timeout =
          error instanceof Error &&
          (error.name === "TimeoutError" || error.name === "AbortError");
        if (attempt < this.retries) {
          this.log?.({ operation, attempt, outcome: "retry" });
          await this.sleep(this.retryBase * 2 ** attempt);
          continue;
        }
        throw new PhoenixError(
          timeout ? "TIMEOUT" : "NETWORK",
          `${operation} request failed`,
        );
      }
      if (response.status === 404)
        return {
          kind: "unavailable",
          status: 404,
          source: url.origin + url.pathname,
          observedAt: new Date().toISOString(),
        };
      if (
        response.status === 429 ||
        [502, 503, 504].includes(response.status)
      ) {
        if (attempt < this.retries) {
          const retryAfter = response.headers.get("retry-after");
          const parsed =
            retryAfter && /^\d+$/.test(retryAfter)
              ? Number(retryAfter) * 1000
              : undefined;
          this.log?.({
            operation,
            status: response.status,
            attempt,
            outcome: "retry",
          });
          await this.sleep(
            Math.min(30000, parsed ?? this.retryBase * 2 ** attempt),
          );
          continue;
        }
      }
      if (!response.ok) {
        this.log?.({
          operation,
          status: response.status,
          attempt,
          outcome: "error",
        });
        throw new PhoenixError(
          "HTTP",
          `${operation} HTTP ${response.status}`,
          response.status,
        );
      }
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        throw new PhoenixError(
          "SCHEMA",
          `${operation} invalid JSON`,
          response.status,
        );
      }
      const parsed = schema.safeParse(body);
      if (!parsed.success)
        throw new PhoenixError(
          "SCHEMA",
          `${operation} response schema mismatch`,
          response.status,
        );
      const value = parsed.data;
      this.log?.({
        operation,
        status: response.status,
        attempt,
        outcome: "ok",
      });
      const empty = Array.isArray(value)
        ? value.length === 0
        : !!value &&
          typeof value === "object" &&
          "hasMore" in value &&
          value.hasMore === false &&
          (("data" in value &&
            Array.isArray(value.data) &&
            value.data.length === 0) ||
            ("events" in value &&
              Array.isArray(value.events) &&
              value.events.length === 0));
      return {
        kind: empty ? "empty" : "data",
        value,
        source: url.origin + url.pathname,
        observedAt: new Date().toISOString(),
      };
    }
    throw new PhoenixError("NETWORK", `${operation} retry exhausted`);
  }
  exchange() {
    return this.get(
      "exchange",
      "/v1/view/exchange",
      z.record(z.string(), z.unknown()),
    );
  }
  exchangeKeys() {
    return this.get("exchangeKeys", "/v1/view/exchange/keys", s.exchangeKeys);
  }
  markets() {
    return this.get("markets", "/v1/view/exchange/markets", z.array(s.market));
  }
  markPrice(symbol: string) {
    return this.get(
      "markPrice",
      `/v1/market/${validSymbol(symbol)}/mark-price`,
      s.mark,
    );
  }
  traderState(authority: string, traderPdaIndex = 0) {
    return this.get(
      "traderState",
      `/v1/trader/state/${validKey(authority)}`,
      s.traderState,
      { traderPdaIndex: validIndex(traderPdaIndex) },
    );
  }
  traderByPda(pda: string) {
    return this.get(
      "traderByPda",
      `/v1/view/trader/${validKey(pda)}`,
      s.traderView,
    );
  }
  portfolioValues(
    authority: string,
    q: {
      resolution: "5m" | "15m" | "1h" | "4h" | "1d" | "1w" | "1M";
      startTime?: number;
      endTime?: number;
      limit?: number;
    },
  ) {
    return this.get(
      "portfolioValues",
      `/v1/users/${validKey(authority)}/portfolio-values`,
      z.array(s.portfolioPoint),
      {
        ...q,
        limit: q.limit === undefined ? undefined : validLimit(q.limit, 2000),
      },
    );
  }
  pnl(
    authority: string,
    q: {
      resolution?: "1m" | "1d";
      startTime?: number;
      endTime?: number;
      limit?: number;
    } = {},
  ) {
    return this.get(
      "pnl",
      `/v1/users/${validKey(authority)}/pnl`,
      z.array(s.pnlPoint),
      {
        ...q,
        limit: q.limit === undefined ? undefined : validLimit(q.limit, 1440),
      },
    );
  }
  collateralPage(authority: string, limit = 100, nextCursor?: string) {
    return this.get(
      "collateralPage",
      `/v1/users/${validKey(authority)}/collateral-history-v2`,
      s.page(s.collateralEvent),
      { limit: validLimit(limit, 1000), nextCursor },
    );
  }
  tradePage(
    authority: string,
    traderPdaIndex: number,
    limit = 100,
    cursor?: string,
    subaccountIndex?: number,
  ) {
    return this.get(
      "tradePage",
      `/v1/users/${validKey(authority)}/trades_v2`,
      s.page(s.trade),
      {
        trader_pda_index: validIndex(traderPdaIndex),
        subaccount_index:
          subaccountIndex === undefined
            ? undefined
            : validIndex(subaccountIndex),
        limit: validLimit(limit, 1000),
        cursor,
      },
    );
  }
  positionPage(
    authority: string,
    traderPdaIndex: number,
    limit = 100,
    cursor?: string,
  ) {
    return this.get(
      "positionPage",
      `/v1/users/${validKey(authority)}/positions`,
      s.page(s.position),
      {
        traderPdaIndex: validIndex(traderPdaIndex),
        limit: validLimit(limit, 1000),
        cursor,
      },
    );
  }
  fundingPage(
    authority: string,
    traderPdaIndex: number,
    limit = 100,
    cursor?: string,
  ) {
    return this.get(
      "fundingPage",
      `/v1/users/${validKey(authority)}/funding-hourly`,
      z.looseObject({
        events: z.array(s.fundingEvent),
        hasMore: z.boolean(),
        nextCursor: z.string().nullable().optional(),
      }),
      {
        traderPdaIndex: validIndex(traderPdaIndex),
        limit: validLimit(limit, 1000),
        cursor,
      },
    );
  }
  liquidationPage(
    authority: string,
    traderPdaIndex: number,
    limit = 100,
    cursor?: string,
    subaccountIndex?: number,
  ) {
    return this.get(
      "liquidationPage",
      `/v1/users/${validKey(authority)}/liquidation-history`,
      s.page(s.liquidation),
      {
        pdaIndex: validIndex(traderPdaIndex),
        subaccountIndex:
          subaccountIndex === undefined
            ? undefined
            : validIndex(subaccountIndex),
        limit: validLimit(limit, 100),
        cursor,
      },
    );
  }
  async allPages<T>(
    load: (cursor?: string) => Promise<Observation<Paged<T>>>,
    key: (item: T) => string,
    maxPages = 20,
    initialCursor?: string,
  ): Promise<{
    items: T[];
    complete: boolean;
    pages: number;
    duplicates: number;
    nextCursor?: string;
  }> {
    if (!Number.isInteger(maxPages) || maxPages < 1 || maxPages > 100)
      throw new PhoenixError("INVALID_INPUT", "Invalid page cap");
    const items: T[] = [];
    const keys = new Set<string>();
    const cursors = new Set<string>();
    let cursor: string | undefined = initialCursor;
    let duplicates = 0;
    for (let pages = 1; pages <= maxPages; pages++) {
      const result = await load(cursor);
      if (result.kind === "unavailable")
        throw new PhoenixError("PAGINATION", "Page unavailable", 404);
      const page = result.value;
      for (const item of page.data) {
        const id = key(item);
        if (keys.has(id)) duplicates++;
        else {
          keys.add(id);
          items.push(item);
        }
      }
      if (!page.hasMore) return { items, complete: true, pages, duplicates };
      const next = page.nextCursor ?? undefined;
      if (!next || cursors.has(next))
        throw new PhoenixError("PAGINATION", "Missing or repeated cursor");
      cursors.add(next);
      cursor = next;
    }
    return {
      items,
      complete: false,
      pages: maxPages,
      duplicates,
      nextCursor: cursor,
    };
  }
}
