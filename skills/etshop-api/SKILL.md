---
name: etshop-api
description: Query Etsy market data (shops, products/listings, sales, keywords, search volume, competitor monitoring) through the Etshop Open API directly over HTTPS. Use when you need Etsy data but the Etshop MCP tools are not installed, when writing code or scripts that integrate the Etshop API, or when the user asks how to call the Etshop API.
license: MIT
compatibility: Needs network access to api.etshop.ai, curl, and an Etshop API key in ETSHOP_API_KEY.
metadata:
  author: etshop
  homepage: https://api.etshop.ai
---

# Etshop Open API (direct HTTP)

Etshop provides Etsy marketplace data for research: shop and product sales (incl. growth over periods and "real" verified sales), keyword metrics (Etsy competition plus Google search volume and CPC), and 30-day monitoring of competitor shops.

If the Etshop MCP tools (`search_shops`, `search_keyword`...) are available, prefer them. Otherwise use this skill.

## Setup

1. The user needs an API key from https://api.etshop.ai/dashboard (sign up, buy credits, create a key).
2. Expose it as `ETSHOP_API_KEY`. Never print the key or write it into files the user may share.

## Calling

- Base URL: `https://api.etshop.ai/open-api`
- Header: `Authorization: <API key>` (no "Bearer" prefix)
- GET parameters go in the query string. POST bodies are JSON.
- Responses always come back as HTTP 200. Check the JSON `code`: `200` means OK, `400` is a bad parameter, `401` a bad key, `403001` not enough credits, `403002` not unlocked (see below), `404` not found, `409` duplicate, `429` rate limited, `500` server error (credits refunded).
- Every response has `credits: {type, consumed_credits, remaining_credits, total_credits}`. Track spending from it.

Use the bundled script (it handles URL encoding):

```bash
bash scripts/etshop.sh GET /v1/credits
bash scripts/etshop.sh GET /v1/keyword/search keyword="wall art" country=US
bash scripts/etshop.sh GET /v1/product times=2 name="linen napkins" order_by=sale_growth page_size=5
bash scripts/etshop.sh POST /v1/monitor/check-monitor-site '{"urls":["PrintPalaceStudio"]}'
```

Or plain curl:

```bash
curl -s "https://api.etshop.ai/open-api/v1/shop?times=2&page_size=5" -H "Authorization: $ETSHOP_API_KEY"
```

## Billing and unlock rules (read before calling)

| Credits type | Spent by |
|---|---|
| Credits (`default`) | Shop List, Top Selling Shops, Closed Shops, Product List: **1 per returned record**. Shop Details: **2 per call**. |
| Keyword Credits | Keyword Search: **1 per keyword**; repeating the same keyword within 30 days is free. |
| Monitor Credits | Add Shop Monitors: **1 per shop** for a fixed 30 days (no refund on early stop). |

Everything else is free, but gated:

- **3-day rule**: product details, daily data, trend and reviews need the product to have been returned by Product List or Keyword Product List in the last 3 days. Shop daily data and trend need the shop to have been returned by any shop list, Shop Details or Product List in the last 3 days. Otherwise the call returns `403002`.
- **30-day rule**: Keyword Analytics, Related Keywords (types 1-3) and Keyword Product List need the keyword to have been searched with Keyword Search in the last 30 days.

So: **start with a paid list/search call using a small `page_size`, then drill down with the free endpoints.** Empty results are free. The rate limit is 200 requests/minute per account.

## Endpoints at a glance

| Area | Endpoint | Cost |
|---|---|---|
| Account | `GET /v1/credits` · `GET /v1/category` | free |
| Shops | `GET /v1/shop` · `GET /v1/shop/top-sell-list` · `GET /v1/shop/close-shop-list` | 1/record |
| | `GET /v1/shop/{id}` | 2 |
| | `GET /v1/shop/data-analysis-list` · `GET /v1/shop/data-analysis-tread` | free (3-day) |
| Products | `GET /v1/product` | 1/record |
| | `GET /v1/product/{id}` · `/v1/product/data-analysis-list` · `/v1/product/data-analysis-tread` · `/v1/product/comment-analysis-list` | free (3-day) |
| Keywords | `GET /v1/keyword/search` | 1 Keyword Credit |
| | `GET /v1/keyword/analytics` · `/v1/keyword/keyword-list` · `/v1/keyword/keyword-product-list` | free (30-day) |
| Monitoring | `POST /v1/monitor/add-monitor-site` | 1 Monitor Credit/shop |
| | check-monitor-site, list, overview, detail, detail-overview, real-sale-list, history-list, stop, delete-monitor-site, group-list, create-group, change-group, move-group, delete-group | free |

Note: the trend paths really are spelled `data-analysis-tread`.

For every parameter of every endpoint, read [references/endpoints.md](references/endpoints.md). Look up only the section you need. Full docs, including response fields: https://api.etshop.ai/doc

## Tips

- Times are Unix seconds. Dates in filters like `created_time_start` use `YYYY-MM-DD`. Prices are USD.
- `times` on list endpoints sets the growth window used by the `*_growth` fields and sorting. Values differ per endpoint: shops use 1/2/3/4 = yesterday/7d/30d/90d; products use 5/2/3/4 = 3d/7d/30d/90d.
- Multi-value parameters are comma-separated (`country_code=US,GB`).
- To find a shop's ID from its name, call `GET /v1/shop?times=3&name=<ShopName>&page_size=3`.
- Ask the user before calling `add-monitor-site`, `stop`, `delete-monitor-site` or `delete-group`. They spend credits or are irreversible.
