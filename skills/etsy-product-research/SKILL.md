---
name: etsy-product-research
description: Find trending and best-selling Etsy products (fast sales growth, new breakout listings, Bestsellers) in a category or keyword space, analyse why they sell and mine reviews for improvement ideas. Use when the user asks for trending Etsy products, winning products, what's selling on Etsy right now, product ideas, or wants to analyse a specific Etsy listing.
license: MIT
compatibility: Needs the Etshop MCP server (npx -y @etshop/mcp-server with ETSHOP_API_KEY) or direct HTTPS access to api.etshop.ai with an API key.
metadata:
  author: etshop
  homepage: https://api.etshop.ai
---

# Etsy product research

## Tools

`search_products`, `get_product_details`, `get_product_trend`, `get_product_reviews`, `list_categories`, `get_credits_balance`.

## Cost rules

- `search_products` costs **1 Credit per returned product**. Default to `page_size` 10-20; only go higher if the user asks.
- Products returned by `search_products` (or `get_keyword_products`) are **unlocked for 3 days**. During that time `get_product_details`, `get_product_trend`, `get_product_daily_stats` and `get_product_reviews` are free. A 403002 error means the product was not returned recently: re-find it with `search_products`.
- Use filters to make every paid record count.

## Workflow

1. **Scope**: category, keywords, price range, product type (Handmade / Digital / Vintage...), period. Defaults: last 7 days (`times=2`) and the whole marketplace.
   - For a category, call `list_categories(search="<word>")` to get the ID, then pass it as `categories`.
2. **Pick a lens** and run `search_products`:
   - Trending now: `order_by="sale_growth"` (or `real_sale_growth`), `times=2`.
   - New breakouts: add `created_time_start` about 90 days ago, `order_by="sale_growth"`.
   - Proven winners: `order_by="total_sale"`, optionally `bestseller=true`.
   - Under-the-radar: `review_end=200` plus `order_by="sale_growth"`.
   - Combine with `price_start` / `price_end`, `product_type`, `name` (keywords), `exclude_name`.
3. **Shortlist** 3-5 listings with the best growth relative to their size.
4. **Drill down (free)** for each:
   - `get_product_details`: tags, category, Bestseller / Etsy's Pick history (`bestseller_day`, `bestseller_analysis`), shop rating and sales.
   - `get_product_trend` (last 30-90 days): steady growth or a one-off spike? Seasonal?
   - `get_product_reviews(review_star=1..3)`: pain points; `with_photo=true` shows how buyers use it.
5. **Synthesize** the patterns across the winners: price points, styles, personalization, digital vs physical, tags they share.

## Report format

1. **Summary**: what is selling and why, in 3 bullets.
2. **Product table**: title (shortened) | shop | price | sales growth (period) | total sales | reviews | listed | badges.
3. **Deep dives**: per shortlisted product, covering trend shape, key tags, badge history, top complaints, and a "how to do it better" idea.
4. **Opportunities**: 3-5 concrete product ideas grounded in the data (gaps from low-star reviews, under-served price bands, variations).
5. **Credits used**.

Avoid recommending copying a listing's designs or photos. Focus on market gaps and original variations.

## Without the MCP server

Base `https://api.etshop.ai/open-api`, header `Authorization: $ETSHOP_API_KEY`. Success is `code == 200`.

| Tool | Endpoint |
|---|---|
| search_products | `GET /v1/product?times=2&order_by=sale_growth&page_size=10&...` (booleans as `1`, lists comma-separated) |
| get_product_details | `GET /v1/product/{id}` |
| get_product_trend | `GET /v1/product/data-analysis-tread?product_id=...&start_time=<unix>&end_time=<unix>` |
| get_product_reviews | `GET /v1/product/comment-analysis-list?product_id=...&review_star=1` |
| list_categories | `GET /v1/category` |
