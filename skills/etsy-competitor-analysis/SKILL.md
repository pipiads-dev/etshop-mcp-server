---
name: etsy-competitor-analysis
description: Analyse a competitor Etsy shop in depth (sales and growth trend, best-selling listings, pricing, categories, tags/SEO keywords, review complaints) and benchmark it against similar shops. Use when the user gives an Etsy shop name or URL and asks how it is doing, how much it sells, what its best sellers are, or how to compete with it.
license: MIT
compatibility: Needs the Etshop MCP server (npx -y @etshop/mcp-server with ETSHOP_API_KEY) or direct HTTPS access to api.etshop.ai with an API key.
metadata:
  author: etshop
  homepage: https://api.etshop.ai
---

# Etsy competitor analysis

## Tools

`search_shops`, `get_shop_details`, `get_shop_trend`, `search_products`, `get_product_details`, `get_product_reviews`, `get_related_keywords`, plus optional `check_shops_monitorable` / `add_shop_monitors`.

## Cost rules

- `get_shop_details`: **2 Credits**. It unlocks the shop for 3 days, so `get_shop_trend` and `get_shop_daily_stats` become free.
- `search_shops` / `search_products`: **1 Credit per returned record**.
- Products returned by `search_products` are unlocked for 3 days, so `get_product_details`, `get_product_reviews` and `get_related_keywords(mode="product")` are free for them.
- `get_related_keywords(mode="shop", shop_id)` is free once the shop is unlocked.
- `add_shop_monitors` spends **Monitor Credits** (1 per shop for 30 days, no refund). Always ask first.

## Workflow

1. **Resolve the shop ID.** The user usually gives a name or URL (`etsy.com/shop/<Name>`). Extract the name and call `search_shops(name="<Name>", page_size=3, times=3)`, then pick the exact name match. If it isn't found, it may be closed: try `search_closed_shops(name=...)`.
2. **Profile**: `get_shop_details(shop_id)`. Rating, star seller, total sales, `sold_count_30`, reviews, favorites, avg price, active listings, opening date, location, `popular_category_arr`, `product_type_arr`.
3. **Trajectory**: `get_shop_trend(shop_id, start_time=<90 days ago>)` (free). Describe the trend: growing, flat or declining, plus spikes and seasonality. Estimate monthly sales from the daily growth.
4. **Best sellers**: `search_products(shop_id, times=3, order_by="sale_growth", page_size=10)`, and optionally a second call with `order_by="total_sale"`. Note price points, product types and listing ages.
5. **Deep dive the top 2-3 listings (free)**: `get_product_details` (tags, Bestseller history), then `get_product_reviews(review_star=1..3)` for weaknesses.
6. **SEO footprint**: `get_related_keywords(mode="shop", shop_id)` for the keywords this shop targets, with competition and sales.
7. **Benchmark (optional)**: `search_shops` with similar filters (same `product_type`, price band, `name` keywords), `order_by="sale_growth"`, `page_size=5`. This gives the peer set.
8. **Ongoing tracking (optional)**: offer the `etsy-shop-monitoring` workflow, which gives hourly sales and per-listing real revenue for 30 days.

## Report format

1. **Snapshot**: one-paragraph verdict on size, momentum and positioning.
2. **Key metrics table**: total sales, last-30-day sales, est. monthly revenue (sales x avg price, labelled as an estimate), reviews, rating, listings, age.
3. **Trend**: 90-day narrative (include a small table or chart data if helpful).
4. **Best sellers**: table plus why they work.
5. **Keywords they rank for**: top 10 with competition.
6. **Weaknesses / openings**: from reviews, pricing gaps, slow processing, missing variations.
7. **How to compete**: 3-5 specific actions.
8. **Credits used**.

## Without the MCP server

Base `https://api.etshop.ai/open-api`, header `Authorization: $ETSHOP_API_KEY`.

| Tool | Endpoint |
|---|---|
| search_shops | `GET /v1/shop?times=3&name=<Name>&page_size=3` |
| get_shop_details | `GET /v1/shop/{shop_id}` |
| get_shop_trend | `GET /v1/shop/data-analysis-tread?shop_id=...&start_time=<unix>` |
| search_products | `GET /v1/product?times=3&shop_id=...&order_by=sale_growth&page_size=10` |
| get_product_reviews | `GET /v1/product/comment-analysis-list?product_id=...&review_star=2` |
| shop keywords | `GET /v1/keyword/keyword-list?type=4&shop_id=...` |
