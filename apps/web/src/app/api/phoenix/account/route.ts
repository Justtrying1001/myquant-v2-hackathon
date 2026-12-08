import { NextRequest, NextResponse } from "next/server";
import {
  PhoenixClient,
  PhoenixError,
  discoverAccounts,
} from "@myquant/phoenix";

export const dynamic = "force-dynamic";
export async function POST(request: NextRequest) {
  let authority: unknown;
  try {
    authority = (await request.json()).authority;
  } catch {
    return NextResponse.json(
      { error: "Enter a valid public authority." },
      { status: 400 },
    );
  }
  if (
    typeof authority !== "string" ||
    !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(authority)
  )
    return NextResponse.json(
      { error: "Enter a valid Solana public authority." },
      { status: 400 },
    );
  try {
    const client = new PhoenixClient({
      timeoutMs: 5000,
      maxRetries: 1,
      retryBaseMs: 1500,
    });
    const result = await discoverAccounts(client, authority, {
      historicalPages: 0,
    });
    if (!result.accounts.length)
      return NextResponse.json(
        { error: "No current Phoenix accounts were found for this authority." },
        { status: 404 },
      );
    return NextResponse.json(
      {
        slot: result.snapshotSlot,
        complete: false,
        subaccounts: result.accounts.map((a) => ({
          index: a.subaccountIndex,
          pda: a.pda,
          markets: a.markets,
        })),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    const limited = error instanceof PhoenixError && error.status === 429;
    return NextResponse.json(
      {
        error: limited
          ? "Phoenix rate limit reached. Try again later."
          : "Account snapshot is temporarily unavailable.",
      },
      { status: limited ? 429 : 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
