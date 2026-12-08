import { NextResponse } from "next/server";
import { PhoenixClient, PhoenixError } from "@myquant/phoenix";

export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const result = await new PhoenixClient({
      timeoutMs: 5000,
      maxRetries: 1,
      retryBaseMs: 1500,
    }).markPrice("SOL");
    if (result.kind === "unavailable")
      return NextResponse.json(
        { error: "Phoenix market snapshot is unavailable." },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    return NextResponse.json(
      {
        price: result.value.markPrice?.price ?? null,
        slot: result.value.slot,
        observedAt: result.observedAt,
        source: result.source,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    const limited = error instanceof PhoenixError && error.status === 429;
    return NextResponse.json(
      {
        error: limited
          ? "Phoenix rate limit reached. Try again later."
          : "Phoenix live data is temporarily unavailable.",
      },
      { status: limited ? 429 : 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
