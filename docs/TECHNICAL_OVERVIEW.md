# Technical overview

- Next.js 16 / React 19 application, deployed on Vercel.
- Pure TypeScript card, lineup, rarity multiplier and score rules. Local browser storage persists demo cards, lineup, follows and hypothetical Copy allocations per browser.
- `@myquant/phoenix` is a read-only TypeScript client with runtime validation and error handling. Server routes query public Phoenix market and account data. API availability, rate limits and data rights remain external constraints.
- Quant personas, financial statistics where shown, card outcomes and competition scenario are synthetic and labeled. Historical Phoenix ROI is **Under review**, not published as a final metric. A wallet address does not establish a person's identity.
- Copy Trading is a concept preview. Allocation state is a local simulation; no wallet connection, delegation, real funds, trades or positions are executed.
- The development design-system route returns 404 in production.

The public source snapshot is linked in `SUBMISSION_LINKS.md`. This hackathon work extends a pre-existing MyQuant product vision and design references; the implemented client, demo and Phoenix exploration were built for the hackathon. Future protocol integrations, real copy trading, reconciled analytics, on-chain collectibles and production security/regulatory gates remain outside this build.
