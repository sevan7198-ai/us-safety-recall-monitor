# US Safety Recall Monitor (FDA, CPSC & NHTSA)

Unified, zero-browser U.S. government recall monitor querying official **CPSC (`saferproducts.gov`)**, **openFDA (Food, Drug, Medical Device)**, and **NHTSA (Motor Vehicle)** APIs into one clean normalized JSON schema.

Ideal for **e-commerce & secondhand resale compliance (eBay/Amazon/Poshmark/Mercari sellers), retail QA alerts, legal/insurance monitoring, and AI agents (Apify MCP)**.

## Features
- Queries up to 5 official `.gov` feeds simultaneously in under 2 seconds on `128MB` RAM.
- Unified fields: `agency`, `category`, `recallNumber`, `recallDate`, `brandOrManufacturer`, `productTitle`, `severity`, `hazardSummary`, `remedy`, `sourceUrl`.
- Optional keyword/brand filter and date range filter.

## Pricing (Pay-Per-Event)
- `recall-record`: Charged once per normalized recall record returned.
