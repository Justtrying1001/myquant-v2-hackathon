import { z } from "zod";

const obj = z.looseObject;
export const index = z.number().int().nonnegative();
export const pubkey = z.string().regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/);
export const exchangeKeys = obj({ globalConfig: pubkey });
export const market = obj({ symbol: z.string(), marketPubkey: pubkey });
export const mark = obj({
  slot: index,
  symbol: z.string(),
  markPrice: obj({ price: z.number(), slot: index }).nullable(),
});
export const traderView = obj({
  authority: pubkey,
  traderKey: pubkey,
  traderPdaIndex: index,
  traderSubaccountIndex: index,
});
export const subaccount = obj({
  subaccountIndex: index,
  collateral: z.string(),
  margin: z.unknown().optional(),
  positions: z
    .union([
      z.array(z.looseObject({ symbol: z.string() })),
      z.record(z.string(), z.unknown()),
    ])
    .optional(),
});
export const traderState = obj({
  authority: pubkey,
  traderPdaIndex: index,
  slot: index,
  snapshot: obj({ subaccounts: z.array(subaccount) }),
});
export const portfolioPoint = obj({
  timestamp: z.number().int(),
  startTime: z.number().int(),
  endTime: z.number().int(),
  value: z.number(),
});
export const pnlPoint = obj({
  timestamp: z.number().int(),
  startTime: z.number().int(),
  endTime: z.number().int(),
  cumulativePnl: z.number(),
  unrealizedPnl: z.number(),
});
export const collateralEvent = obj({
  slot: index,
  slotIndex: index,
  eventIndex: index,
  traderPdaIndex: index,
  traderSubaccountIndex: index,
  symbol: z.string(),
  category: z.string(),
  amount: z.number().int().refine(Number.isSafeInteger),
  timestamp: z.iso.datetime(),
});
export const trade = obj({
  traderPdaIndex: index,
  subaccountIndex: index,
  marketSymbol: z.string(),
  signature: z.string().nullable().optional(),
  fillId: z.string().nullable().optional(),
  slot: index,
  slotIndex: index,
  eventIndex: index,
  timestamp: z.iso.datetime(),
});
export const position = obj({
  positionId: z.string(),
  traderPdaIndex: index,
  subaccountIndex: index,
  marketSymbol: z.string(),
  status: z.string(),
});
export const liquidation = obj({
  slot: index,
  slotIndex: index,
  eventIndex: index,
  timestamp: z.iso.datetime(),
  signature: z.string().nullable().optional(),
});
export const fundingEvent = obj({
  timestamp: z.iso.datetime(),
  symbol: z.string(),
  fundingPayment: z.string(),
});
export const page = <T extends z.ZodType>(item: T) =>
  obj({
    data: z.array(item),
    hasMore: z.boolean(),
    nextCursor: z.string().nullable().optional(),
    prevCursor: z.string().nullable().optional(),
  });
