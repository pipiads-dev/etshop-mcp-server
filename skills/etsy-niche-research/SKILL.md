---
name: etsy-niche-research
description: Research and validate an Etsy niche or product idea with real market data (search volume, competition, real sales, prices, top sellers) and produce a go/no-go opportunity report. Use when the user asks "is X a good niche on Etsy", "what should I sell on Etsy", "find low-competition Etsy keywords", or wants to compare several product ideas.
license: MIT
compatibility: Needs the Etshop MCP server (npx -y @etshop/mcp-server with ETSHOP_API_KEY) or direct HTTPS access to api.etshop.ai with an API key.
metadata:
  author: etshop
  homepage: https://api.etshop.ai
---

# Etsy niche research

Turn a seed idea (e.g. "linen napkins", "digital wedding planner") into a data-backed opportunity report.

## Tools

Use the Etshop MCP tools (`search_keyword`, `get_keyword_analytics`, `get_related_keywords`, `get_keyword_products`, `search_shops`, `get_credits_balance`). If they are not available, see "Without the MCP server" at the bottom.

## Cost rules you must respect

- `search_keyword` costs **1 Keyword Credit per new keyword**; the same keyword is free for 30 days. It unlocks that keyword for the next three tools.
- `get_keyword_analytics`, `get_related_keywords` (modes related/similar/all) and `get_keyword_products` are **free**, but only for keywords searched in the last 30 days (otherwise error 403002).
- `search_shops` / `search_products` cost **1 Credit per returned record**, so keep `page_size` at 5-10.
- For more than ~10 seed keywords, call `get_credits_balance` first and tell the user the expected spend.

## Workflow

1. **Clarify** the seed idea, target market (country, default US) and product type (physical / digital / handmade) if unclear. Don't over-ask; assume sensible defaults.
2. **Core metrics**: `search_keyword(keyword, country)` for the seed. Note `google_monthly_search`, `competition` (listings), `shop_competition`, `real_sales`, `favorites`.
   - Empty `{}` means Etsy has no data for that wording; try a more common phrasing.
3. **Expand**: `get_related_keywords(mode="all", keyword)`. Pick 3-8 promising variants: decent demand (`real_sales`, Google volume) with lower `competition`. Run `search_keyword` on each shortlisted variant only (each costs 1 Keyword Credit).
4. **Market shape**: `get_keyword_analytics(keyword)` for the best 1-3 keywords. Read:
   - `avg_real_sales`: sales per listing (demand spread).
   - `avg_price_total` and `price_range`: price band to compete in.
   - `most_popular_categories`: where buyers find it.
   - `most_popular_tags`: sub-niches and modifiers.
   - `processing_times`: whether fast shipping is a differentiator.
5. **Who wins today**: `get_keyword_products(tags=keyword, order_by="review_growth", page_size=10)` (free). Look at review/favorite growth (momentum), listing age (`create_date`: are new listings breaking in?), price spread and how concentrated the top shops are.
6. **Optional, shops**: `search_shops(name=keyword, times=3, order_by="sale_growth", page_size=5)` to see shops built around this niche (costs 1 Credit per shop).

## Scoring

For each keyword compute, and show:

- **Demand**: real_sales, Google monthly search, avg_real_sales.
- **Competition**: competition (listings) and shop_competition.
- **Opportunity ratio** = real_sales / competition (higher is better), and Google volume / competition.
- **Entry signal**: share of top listings created in the last 12 months.
- **Price headroom**: median price vs. the user's likely cost.

Rough guide, to be explained rather than applied blindly:

- Strong: ratio clearly above the other candidates, new listings present in the top 10, growing reviews.
- Weak: huge competition, top 10 dominated by a few old listings, low avg_real_sales.

## Report format

1. **Verdict** (Go / Test small / Avoid) with one-sentence reason.
2. **Keyword table**: keyword | Google vol | competition | shop comp. | real sales | ratio.
3. **Market snapshot**: price band, top categories, processing times.
4. **Top competitors**: 5 listings with price, reviews, growth, age, and what they do well.
5. **Angles to win**: 3-5 concrete ideas (sub-niche modifiers from popular tags, price gaps, faster processing, personalization).
6. **Next steps**: e.g. run `etsy-listing-seo` for tags, or `etsy-competitor-analysis` on the leading shop.
7. **Credits used** (sum the `consumed` lines).

State that numbers are Etshop estimates of Etsy data, not official Etsy figures.

## Without the MCP server

Call the REST API directly (base `https://api.etshop.ai/open-api`, header `Authorization: $ETSHOP_API_KEY`). The response envelope is `{code, message, data, credits}`; check `code == 200`.

| Step | Endpoint |
|---|---|
| search_keyword | `GET /v1/keyword/search?keyword=...&country=US` |
| related keywords | `GET /v1/keyword/keyword-list?type=3&keyword=...` (1 related, 2 similar, 3 all) |
| analytics | `GET /v1/keyword/analytics?keyword=...` |
| keyword products | `GET /v1/keyword/keyword-product-list?tags=...&order_by=review_growth&page_size=10` |
| shops | `GET /v1/shop?times=3&name=...&order_by=sale_growth&page_size=5` |

URL-encode keywords. Example:

```bash
curl -s "https://api.etshop.ai/open-api/v1/keyword/search?keyword=wall%20art&country=US" -H "Authorization: $ETSHOP_API_KEY"
```
