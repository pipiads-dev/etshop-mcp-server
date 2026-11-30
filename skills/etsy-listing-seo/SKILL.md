---
name: etsy-listing-seo
description: Write or optimise an Etsy listing's title and 13 tags using real keyword data (search volume, competition, real sales, tags used by top listings). Use when the user wants Etsy SEO help, Etsy tags, a better Etsy title, keyword ideas for a listing, or asks why a listing gets no views.
license: MIT
compatibility: Needs the Etshop MCP server (npx -y @etshop/mcp-server with ETSHOP_API_KEY) or direct HTTPS access to api.etshop.ai with an API key.
metadata:
  author: etshop
  homepage: https://api.etshop.ai
---

# Etsy listing SEO (title + 13 tags)

## Tools

`search_keyword`, `get_related_keywords`, `get_keyword_analytics`, `get_keyword_products`, and optionally `search_products` / `get_product_details` to audit an existing listing.

## Etsy constraints

- Exactly **13 tags**, each **max 20 characters**. Multi-word phrases are allowed and preferred.
- Title: up to 140 characters. Put the most important phrase first and keep it readable for humans.
- Don't repeat the same word excessively. Avoid trademarked terms (brands, characters) unless the user owns them.
- Category and attributes also count as keywords, so don't waste tags duplicating them exactly.

## Cost rules

- `search_keyword`: **1 Keyword Credit per new keyword**, free again for 30 days. Shortlist before you search.
- `get_related_keywords` (related/similar/all), `get_keyword_analytics` and `get_keyword_products` are free for keywords searched in the last 30 days.
- Auditing an existing listing: `search_products(name=<title words>, page_size=3)` costs 1 Credit per result. After that, `get_product_details` (current tags) and `get_related_keywords(mode="product")` are free.

## Workflow

1. **Understand the item**: what it is, material, style, recipient, occasion, personalization, and the main buyer intent. If the user has an existing listing, fetch its current tags (see cost rules).
2. **Seed keywords**: 2-4 core phrases describing the item. `search_keyword` each.
3. **Expand**:
   - `get_related_keywords(mode="related", keyword)`: tags that top listings pair with it.
   - `get_related_keywords(mode="similar", keyword)`: wording variants.
   - `get_keyword_analytics(keyword)`: `most_popular_tags` (up to 80) for long-tail modifiers.
4. **Score candidates.** Prefer phrases with real buyer demand (`real_sales`, `google_monthly_search`) and manageable `competition`. Mix them:
   - 3-4 high-volume head terms (relevance matters more than competition)
   - 6-7 mid/long-tail phrases with a good sales-to-competition ratio
   - 2-3 specific long-tail phrases (occasion, recipient, style)
   Only `search_keyword` a candidate if you need its exact numbers (it costs credits). Related-keyword results already include metrics.
5. **Check the competition** for the main phrase with `get_keyword_products(tags=..., page_size=10)`. How do winning titles open? Which modifiers recur?
6. **Write** the title and 13 tags. Validate the 20-character limit and count exactly 13.

## Output format

```
Title (≤140 chars):
<title>

Tags (13):
1. <tag> | competition | real sales | Google vol | why
...
```

Then add:

- Keywords considered but dropped, and why.
- 2-3 notes on the description's first sentence, attributes and category choice.
- Credits used.

## Without the MCP server

Base `https://api.etshop.ai/open-api`, header `Authorization: $ETSHOP_API_KEY`.

| Tool | Endpoint |
|---|---|
| search_keyword | `GET /v1/keyword/search?keyword=...` |
| related / similar | `GET /v1/keyword/keyword-list?type=1&keyword=...` (2 = similar) |
| listing tags | `GET /v1/keyword/keyword-list?type=5&product_id=...` |
| analytics | `GET /v1/keyword/analytics?keyword=...` |
| keyword products | `GET /v1/keyword/keyword-product-list?tags=...&page_size=10` |
