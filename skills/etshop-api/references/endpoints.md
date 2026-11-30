# Etshop Open API endpoint reference

Base URL: `https://api.etshop.ai/open-api` · Header: `Authorization: <API key>` · All responses are HTTP 200 with `{code, message, data, credits}`; `code` 200 means success.

Generated from the official docs at https://api.etshop.ai/doc. Response field descriptions are in the online docs.

## Current Credits

`GET /v1/credits`

**Cost**: `Free`

**Usage Limit**: Returns the balance of all 3 Credits types in one call: `default` (Credits, used by shop and product endpoints), `keyword_credits` (Keyword Credits, used by Keyword Search) and `monitor_credits` (Monitor Credits, used by Shop Monitor). See [Billing Rules](https://api.etshop.ai/doc/billing-rules) for how each type is charged.

No parameters.

## Category List

`GET /v1/category`

**Cost**: `Free`

**Usage Limit**: Returns the Etsy product category tree (up to 3 levels). Category `id` values can be used in the `categories` parameter of [Product List](https://api.etshop.ai/doc/product-list).

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| shop_id | query | integer | No | Shop ID. If provided, only categories in which this shop has products are returned; otherwise all categories are returned. |

## Shop List

`GET /v1/shop`

**Cost**: `1 Credit` per returned record. If your balance is insufficient, only as many records as your remaining Credits cover are returned (partial deduction); with a zero balance, [403001](https://api.etshop.ai/doc/response-status-code) is returned. Empty results are free.

**Usage Limit**: Only open shops are returned. Returned shops are marked as "requested" (valid for 3 days), so you can call [Shop Daily Data](https://api.etshop.ai/doc/shop-data-analysis-list) and [Shop Data Trend](https://api.etshop.ai/doc/shop-data-analysis-trend) for them free of charge during that period. Results are available up to the 10,000th record.

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| times | query | integer | Yes | Statistics period for the `*_growth` fields and growth-based sorting: `1` yesterday, `2` last 7 days, `3` last 30 days, `4` last 90 days. |
| name | query | string | No | Keywords matched against shop name or headline (fuzzy). Multiple values should be comma-separated; all must match. |
| exclude_name | query | string | No | Exclude shops whose name or headline contains any of these keywords. Multiple values should be comma-separated. |
| star_seller | query | integer | No | Star Seller: `1` yes, `0` no. |
| avg_price_start | query | number | No | Minimum average product price (USD). |
| avg_price_end | query | number | No | Maximum average product price (USD). |
| total_product_num_start | query | integer | No | Minimum number of products. |
| total_product_num_end | query | integer | No | Maximum number of products. |
| created_time_start | query | string | No | Shop opening date (from). Format: `Y-m-d`, e.g. `2024-01-01`. |
| created_time_end | query | string | No | Shop opening date (to). Format: `Y-m-d`, e.g. `2024-12-31`. |
| average_rating_start | query | number | No | Minimum shop rating (0–5). |
| average_rating_end | query | number | No | Maximum shop rating (0–5). |
| country_code | query | string | No | Shop [country/region code(s)](https://api.etshop.ai/doc/country-list). Multiple values should be comma-separated. |
| sold_count_start | query | integer | No | Minimum total sales. |
| sold_count_end | query | integer | No | Maximum total sales. |
| total_rating_count_start | query | integer | No | Minimum total reviews. |
| total_rating_count_end | query | integer | No | Maximum total reviews. |
| favorites_count_start | query | integer | No | Minimum total favorites. |
| favorites_count_end | query | integer | No | Maximum total favorites. |
| views_start | query | integer | No | Minimum total views. |
| views_end | query | integer | No | Maximum total views. |
| product_type | query | string | No | Product type(s). Multiple values should be comma-separated. Valid options: `Handmade`, `Digital`, `Vintage`, `Customizable`, `Others`. |
| is_real_sale | query | integer | No | Whether the shop has real sales data: `1` yes, `0` no. |
| current_page | query | integer | No | Page number (min: `1`, default: `1`). |
| page_size | query | integer | No | Items per page (range: `1-100`, default: `20`). |
| order_by | query | string | No | Sort field. Valid options: `sale_growth` (sales growth in the period), `view_growth` (view growth in the period), `collection_growth` (favorite growth in the period), `review_growth` (review growth in the period), `total_sale` (total sales), `total_view` (total views), `total_collection` (total favorites), `total_review` (total reviews). Defaults to `sale_growth`. |
| direction | query | string | No | Sort direction. Valid options: `desc` (descending, default), `asc` (ascending). |

## Top Selling Shops

`GET /v1/shop/top-sell-list`

**Cost**: `1 Credit` per returned record. If your balance is insufficient, only as many records as your remaining Credits cover are returned (partial deduction); with a zero balance, [403001](https://api.etshop.ai/doc/response-status-code) is returned. Empty results are free.

**Usage Limit**: Shops are ranked by sales within the ranking period, highest first. Returned shops are marked as "requested" (valid for 3 days), so you can call [Shop Daily Data](https://api.etshop.ai/doc/shop-data-analysis-list) and [Shop Data Trend](https://api.etshop.ai/doc/shop-data-analysis-trend) for them free of charge during that period.

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| times | query | integer | Yes | Ranking type: `1` daily, `2` weekly (Monday to Sunday), `3` monthly (calendar month). |
| start_time | query | integer | No | Start of the ranking period (Unix timestamp in seconds, UTC+8): 00:00 of the day for daily, 00:00 Monday for weekly, 00:00 on the 1st for monthly. Defaults to the start of the latest period of the selected ranking type (`times`). |
| avg_price_start | query | number | No | Minimum average product price (USD). |
| avg_price_end | query | number | No | Maximum average product price (USD). |
| total_product_num_start | query | integer | No | Minimum number of products. |
| total_product_num_end | query | integer | No | Maximum number of products. |
| create_date_start | query | string | No | Shop opening date (from). Format: `Y-m-d`, e.g. `2024-01-01`. |
| create_date_end | query | string | No | Shop opening date (to). Format: `Y-m-d`, e.g. `2024-12-31`. |
| current_page | query | integer | No | Page number (min: `1`, default: `1`). |
| page_size | query | integer | No | Items per page (range: `1-100`, default: `20`). |

## Closed Shop List

`GET /v1/shop/close-shop-list`

**Cost**: `1 Credit` per returned record. If your balance is insufficient, only as many records as your remaining Credits cover are returned (partial deduction); with a zero balance, [403001](https://api.etshop.ai/doc/response-status-code) is returned. Empty results are free.

**Usage Limit**: Only closed shops are returned. Returned shops are marked as "requested" (valid for 3 days), so you can call [Shop Daily Data](https://api.etshop.ai/doc/shop-data-analysis-list) and [Shop Data Trend](https://api.etshop.ai/doc/shop-data-analysis-trend) for them free of charge during that period. Results are available up to the 10,000th record.

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| name | query | string | No | Keywords matched against shop name or headline (fuzzy). Multiple values should be comma-separated; all must match. |
| sold_count_start | query | integer | No | Minimum total sales. |
| sold_count_end | query | integer | No | Maximum total sales. |
| sold_count_30_start | query | integer | No | Minimum sales in the 30 days before closing. |
| sold_count_30_end | query | integer | No | Maximum sales in the 30 days before closing. |
| total_rating_count_start | query | integer | No | Minimum total reviews. |
| total_rating_count_end | query | integer | No | Maximum total reviews. |
| favorites_count_start | query | integer | No | Minimum total favorites. |
| favorites_count_end | query | integer | No | Maximum total favorites. |
| avg_price_start | query | number | No | Minimum average product price (USD). |
| avg_price_end | query | number | No | Maximum average product price (USD). |
| total_product_num_start | query | integer | No | Minimum number of products in the shop. |
| total_product_num_end | query | integer | No | Maximum number of products in the shop. |
| mysql_product_num_start | query | integer | No | Minimum number of indexed products. |
| mysql_product_num_end | query | integer | No | Maximum number of indexed products. |
| average_rating_start | query | number | No | Minimum shop rating (0–5). |
| average_rating_end | query | number | No | Maximum shop rating (0–5). |
| country_code | query | string | No | Shop [country/region code(s)](https://api.etshop.ai/doc/country-list). Multiple values should be comma-separated. |
| product_type | query | string | No | Product type(s). Multiple values should be comma-separated. Valid options: `Handmade`, `Digital`, `Vintage`, `Customizable`, `Others`. |
| create_date_start | query | string | No | Shop opening date (from). Format: `Y-m-d`, e.g. `2023-01-01`. |
| create_date_end | query | string | No | Shop opening date (to). Format: `Y-m-d`, e.g. `2023-12-31`. |
| close_time_start | query | string | No | Shop closing date (from). Format: `Y-m-d`, e.g. `2026-08-01`. |
| close_time_end | query | string | No | Shop closing date (to). Format: `Y-m-d`, e.g. `2026-10-31`. |
| is_real_sale | query | integer | No | Whether the shop has real sales data: `1` yes, `0` no. |
| current_page | query | integer | No | Page number (min: `1`, default: `1`). |
| page_size | query | integer | No | Items per page (range: `1-100`, default: `20`). |
| order_by | query | string | No | Sort field. Valid options: `sold_count_30` (sales in the 30 days before closing), `close_time` (closing time), `total_sale` (total sales), `total_collection` (total favorites), `total_review` (total reviews), `create_date` (opening time), `total_product_num` (products in the shop), `mysql_product_num` (indexed products). Defaults to `sold_count_30`. |
| direction | query | string | No | Sort direction. Valid options: `desc` (descending, default), `asc` (ascending). |

## Shop Details

`GET /v1/shop/{id}`

**Cost**: `2 Credits` per call. If the shop does not exist, [404](https://api.etshop.ai/doc/response-status-code) is returned and nothing is charged.

**Usage Limit**: The shop does not need to be fetched from a list endpoint first. After a successful call, the shop is marked as "requested" (valid for 3 days), so you can call [Shop Daily Data](https://api.etshop.ai/doc/shop-data-analysis-list) and [Shop Data Trend](https://api.etshop.ai/doc/shop-data-analysis-trend) for it free of charge during that period.

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| id | path | integer | Yes | Shop ID |

## Shop Daily Data

`GET /v1/shop/data-analysis-list`

**Cost**: `Free`

**Usage Limit**: The `shop_id` must have been returned within the last 3 days by [Shop List](https://api.etshop.ai/doc/shop-list), [Top Selling Shops](https://api.etshop.ai/doc/shop-top-sell-list), [Closed Shop List](https://api.etshop.ai/doc/shop-close-list), [Shop Details](https://api.etshop.ai/doc/shop-details) or [Product List](https://api.etshop.ai/doc/product-list) (as the shop of a returned product); otherwise [403002](https://api.etshop.ai/doc/response-status-code) is returned. Only the last 90 days of data are available, sorted from newest to oldest.

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| shop_id | query | integer | Yes | Shop ID |
| start_time | query | integer | No | Start time (Unix timestamp, seconds), inclusive. |
| end_time | query | integer | No | End time (Unix timestamp, seconds), exclusive. Only days where `start_time` ≤ date < `end_time` are returned. |
| current_page | query | integer | No | Page number (min: `1`, default: `1`). |
| page_size | query | integer | No | Items per page (range: `1-100`, default: `20`). |

## Shop Data Trend

`GET /v1/shop/data-analysis-tread`

**Cost**: `Free`

**Usage Limit**: The `shop_id` must have been returned within the last 3 days by [Shop List](https://api.etshop.ai/doc/shop-list), [Top Selling Shops](https://api.etshop.ai/doc/shop-top-sell-list), [Closed Shop List](https://api.etshop.ai/doc/shop-close-list), [Shop Details](https://api.etshop.ai/doc/shop-details) or [Product List](https://api.etshop.ai/doc/product-list) (as the shop of a returned product); otherwise [403002](https://api.etshop.ai/doc/response-status-code) is returned. Only the last 90 days of data are available, sorted from oldest to newest, without pagination.

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| shop_id | query | integer | Yes | Shop ID |
| start_time | query | integer | No | Start time (Unix timestamp, seconds), inclusive. |
| end_time | query | integer | No | End time (Unix timestamp, seconds), exclusive. Only days where `start_time` ≤ date < `end_time` are returned. |

## Product List

`GET /v1/product`

**Cost**: `1 Credit` per returned record. If your balance is insufficient, only as many records as your remaining Credits cover are returned (partial deduction); with a zero balance, [403001](https://api.etshop.ai/doc/response-status-code) is returned. Empty results are free.

**Usage Limit**: Without `shop_id`, only products from open shops are returned. Returned products and their shops are marked as "requested" (valid for 3 days), so during that period you can call [Product Details](https://api.etshop.ai/doc/product-details), [Product Daily Data](https://api.etshop.ai/doc/product-data-analysis-list), [Product Data Trend](https://api.etshop.ai/doc/product-data-analysis-trend) and [Product Reviews](https://api.etshop.ai/doc/product-review-list) for them, as well as [Shop Daily Data](https://api.etshop.ai/doc/shop-data-analysis-list) and [Shop Data Trend](https://api.etshop.ai/doc/shop-data-analysis-trend) for their shops, free of charge. Results are available up to the 10,000th record.

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| times | query | integer | Yes | Statistics period for the `*_growth` fields and growth-based sorting: `5` last 3 days, `2` last 7 days, `3` last 30 days, `4` last 90 days. |
| categories | query | integer | No | Category ID from [Category List](https://api.etshop.ai/doc/category-list). Any level is accepted; all subcategories are included. |
| name | query | string | No | Product keywords, matched against listing tags or title. Multiple values should be comma-separated; all must match. |
| exclude_name | query | string | No | Exclude products whose title contains any of these keywords. Multiple values should be comma-separated. |
| shop_id | query | integer | No | Shop ID. Only products from this shop are returned (closed shops included). |
| price_start | query | number | No | Minimum price (USD). |
| price_end | query | number | No | Maximum price (USD). |
| created_time_start | query | string | No | Listing date (from). Format: `Y-m-d`, e.g. `2026-01-01`. |
| created_time_end | query | string | No | Listing date (to). Format: `Y-m-d`, e.g. `2026-10-31`. |
| bestseller | query | integer | No | Pass `1` to return Bestseller products only. |
| etsy_pick | query | integer | No | Pass `1` to return Etsy's Pick products only. |
| with_video | query | integer | No | Pass `1` to return products with a video only. |
| sale_start | query | integer | No | Minimum total sales. |
| sale_end | query | integer | No | Maximum total sales. |
| review_start | query | integer | No | Minimum total reviews. |
| review_end | query | integer | No | Maximum total reviews. |
| collection_start | query | integer | No | Minimum total favorites. |
| collection_end | query | integer | No | Maximum total favorites. |
| view_start | query | integer | No | Minimum total views. |
| view_end | query | integer | No | Maximum total views. |
| product_type | query | string | No | Product type(s). Multiple values should be comma-separated. Valid options: `Handmade`, `Digital`, `Vintage`, `Customizable`, `Others`. |
| is_real_sale | query | integer | No | Pass `1` to return products with real sales only. |
| real_sale_start | query | integer | No | Minimum real sales. |
| real_sale_end | query | integer | No | Maximum real sales. |
| current_page | query | integer | No | Page number (min: `1`, default: `1`). |
| page_size | query | integer | No | Items per page (range: `1-100`, default: `20`). |
| order_by | query | string | No | Sort field. Valid options: `sale_growth` (sales growth in the period), `view_growth` (view growth in the period), `collection_growth` (favorite growth in the period), `review_growth` (review growth in the period), `real_sale_growth` (real sales growth in the period), `total_sale` (total sales), `total_view` (total views), `total_collection` (total favorites), `total_review` (total reviews), `real_sale` (real sales), `create_date` (listing date). Defaults to `review_growth`. |
| direction | query | string | No | Sort direction. Valid options: `desc` (descending, default), `asc` (ascending). |

## Product Details

`GET /v1/product/{id}`

**Cost**: `Free`

**Usage Limit**: The product must have been returned by [Product List](https://api.etshop.ai/doc/product-list) or [Keyword Product List](https://api.etshop.ai/doc/keyword-product-list) within the last 3 days; otherwise [403002](https://api.etshop.ai/doc/response-status-code) is returned.

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| id | path | integer | Yes | Product ID |

## Product Daily Data

`GET /v1/product/data-analysis-list`

**Cost**: `Free`

**Usage Limit**: The `product_id` must have been returned by [Product List](https://api.etshop.ai/doc/product-list) or [Keyword Product List](https://api.etshop.ai/doc/keyword-product-list) within the last 3 days; otherwise [403002](https://api.etshop.ai/doc/response-status-code) is returned. Only the last 90 days of data are available, sorted from newest to oldest.

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| product_id | query | integer | Yes | Product ID |
| start_time | query | integer | No | Start time (Unix timestamp, seconds), inclusive. |
| end_time | query | integer | No | End time (Unix timestamp, seconds), exclusive. Only days where `start_time` ≤ date < `end_time` are returned. |
| current_page | query | integer | No | Page number (min: `1`, default: `1`). |
| page_size | query | integer | No | Items per page (range: `1-100`, default: `20`). |

## Product Data Trend

`GET /v1/product/data-analysis-tread`

**Cost**: `Free`

**Usage Limit**: The `product_id` must have been returned by [Product List](https://api.etshop.ai/doc/product-list) or [Keyword Product List](https://api.etshop.ai/doc/keyword-product-list) within the last 3 days; otherwise [403002](https://api.etshop.ai/doc/response-status-code) is returned. Only the last 90 days of data are available, sorted from oldest to newest, without pagination.

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| product_id | query | integer | Yes | Product ID |
| start_time | query | integer | No | Start time (Unix timestamp, seconds), inclusive. |
| end_time | query | integer | No | End time (Unix timestamp, seconds), exclusive. Only days where `start_time` ≤ date < `end_time` are returned. |

## Product Reviews

`GET /v1/product/comment-analysis-list`

**Cost**: `Free`

**Usage Limit**: The `product_id` must have been returned by [Product List](https://api.etshop.ai/doc/product-list) or [Keyword Product List](https://api.etshop.ai/doc/keyword-product-list) within the last 3 days; otherwise [403002](https://api.etshop.ai/doc/response-status-code) is returned.

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| product_id | query | integer | Yes | Product ID |
| review_star | query | integer | No | Filter by rating (rounded down). Valid options: `5`, `4`, `3`, `2`, `1`. |
| sku | query | integer | No | SKU image ID. Only reviews for purchases of this variation are returned. |
| with_photo | query | integer | No | Pass `1` to return only reviews with buyer photos; `0` for no restriction. |
| current_page | query | integer | No | Page number (min: `1`, default: `1`). |
| page_size | query | integer | No | Items per page (range: `1-100`, default: `20`). |
| order_by | query | string | No | Sort field. Valid options: `date` (review time), `rating` (rating). If omitted, the most recently collected reviews come first. |
| direction | query | string | No | Sort direction. Valid options: `desc` (descending, default), `asc` (ascending). |

## Keyword Search

`GET /v1/keyword/search`

**Cost**: Each keyword deducts `1 Keyword Credit`. Searching the same keyword again within 30 days is free (the response returns `is_deductions = false`). If the keyword is not indexed, empty data is returned and nothing is deducted.

**Usage Limit**: Keywords are case-insensitive. For 30 days after a successful (charged) search, you can call [Keyword Analytics](https://api.etshop.ai/doc/keyword-analytics), [Related Keywords](https://api.etshop.ai/doc/keyword-related-list) and [Keyword Product List](https://api.etshop.ai/doc/keyword-product-list) for that keyword for free. See [Billing Rules](https://api.etshop.ai/doc/billing-rules).

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| keyword | query | string | Yes | Keyword, e.g. `wall art`. Must be URL-encoded. |
| country | query | string | No | [Country/region code](https://api.etshop.ai/doc/country-list) for Google keyword data, e.g. `US` (case-insensitive). Omit it or pass `ALL` for global data. Only affects `google_monthly_search`, `google_cpc` and `google_pd`; returns `0` when there is no data for that country/region. |

## Keyword Analytics

`GET /v1/keyword/analytics`

**Cost**: `Free`

**Usage Limit**: The keyword must have been searched via [Keyword Search](https://api.etshop.ai/doc/keyword-search) within the last 30 days; otherwise [403002](https://api.etshop.ai/doc/response-status-code) is returned.

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| keyword | query | string | Yes | Keyword, case-insensitive. Must be URL-encoded. |

## Related Keywords

`GET /v1/keyword/keyword-list`

**Cost**: `Free`

**Usage Limit**: When `type` is `1`, `2` or `3`, the `keyword` must have been searched via [Keyword Search](https://api.etshop.ai/doc/keyword-search) within the last 30 days. When `type` is `4`, the `shop_id` must have been returned by a shop or product endpoint (e.g. [Shop List](https://api.etshop.ai/doc/shop-list), [Product List](https://api.etshop.ai/doc/product-list), [Keyword Product List](https://api.etshop.ai/doc/keyword-product-list)) within the last 3 days. When `type` is `5`, the `product_id` must have been returned by a product list endpoint within the last 3 days. Otherwise [403002](https://api.etshop.ai/doc/response-status-code) is returned.

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| type | query | integer | Yes | Query type: `1` = product-related keywords (other tags used by top listings with this keyword); `2` = similar keywords (keywords with similar names); `3` = all keywords (union of `1` and `2`); `4` = shop keywords (tags used by the shop's listings); `5` = product keywords (tags used by the listing) |
| keyword | query | string | No | Keyword, case-insensitive. Required when `type` is `1`, `2` or `3`. |
| shop_id | query | integer | No | Shop ID. Required when `type` is `4`. |
| product_id | query | integer | No | Product ID. Required when `type` is `5`. |
| country | query | string | No | [Country/region code](https://api.etshop.ai/doc/country-list) for Google keyword data, e.g. `US`. Only applies when `type` is `1`, `2` or `3`; case-insensitive; omit it or pass `ALL` for global data. Google fields are `null` when there is no data for that country/region. |

## Keyword Product List

`GET /v1/keyword/keyword-product-list`

**Cost**: `Free`

**Usage Limit**: The keyword in `tags` must have been searched via [Keyword Search](https://api.etshop.ai/doc/keyword-search) within the last 30 days; otherwise [403002](https://api.etshop.ai/doc/response-status-code) is returned. Returned products and their shops are marked as "requested" (valid for 3 days) and can be used directly with endpoints that require it, such as [Product Details](https://api.etshop.ai/doc/product-details) and [Related Keywords](https://api.etshop.ai/doc/keyword-related-list). Results are available up to the 10,000th record.

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| tags | query | string | Yes | Keyword, exactly matched against listing tags, case-insensitive. Must be URL-encoded. |
| name | query | string | No | Further filter the results: listing tags or titles containing these words. Multiple values should be comma-separated. |
| current_page | query | integer | No | Page number (min: `1`, default: `1`). |
| page_size | query | integer | No | Items per page (range: `1-100`, default: `20`). |
| order_by | query | string | No | Sort field. Valid options: `review_growth` (review growth in the last 7 days), `collection_growth` (favorite growth in the last 7 days), `total_collection` (total favorites), `total_review` (total reviews), `create_date` (listing date). Defaults to `review_growth`. |
| direction | query | string | No | Sort direction. Valid options: `desc` (descending, default), `asc` (ascending). |

## Check Shops

`POST /v1/monitor/check-monitor-site`

**Cost**: `Free`

**Usage Limit**: Pre-check only: no monitor is created and no Monitor Credits are deducted. Up to 50 shops per request. Use it to filter out shops that cannot be monitored before calling [Add Shop Monitors](https://api.etshop.ai/doc/monitor-add-site).

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| body | body | object | Yes | Request body (JSON) |
| » urls | body | [string] | Yes | Shop names or shop URLs, e.g. `PrintPalaceStudio` or `https://www.etsy.com/shop/PrintPalaceStudio`. Up to 50. |

## Add Shop Monitors

`POST /v1/monitor/add-monitor-site`

**Cost**: Each successfully added shop deducts `1 Monitor Credit` and is monitored for 30 days

**Usage Limit**: Up to 50 shops per request. Your Monitor Credits balance must be at least the number of submitted shops, otherwise the whole request returns [403001](https://api.etshop.ai/doc/response-status-code) and no shop is added. Credits are pre-deducted by the number of submitted shops, and shops that fail to be added are refunded automatically within the same request, so `credits.consumed_credits` equals the number of shops actually added. Each monitor runs for a fixed 30 days and stops automatically when it expires; [stopping it early](https://api.etshop.ai/doc/monitor-stop) does not refund Monitor Credits. A stopped shop can be added again, which starts a new 30-day period and is charged again. Monitoring data is updated about once an hour.

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| body | body | object | Yes | Request body (JSON) |
| » urls | body | [string] | Yes | Shop names or shop URLs, e.g. `PrintPalaceStudio` or `https://www.etsy.com/shop/PrintPalaceStudio`. Up to 50. |
| » group_id | body | string \| null | No |

## Monitor List

`GET /v1/monitor/list`

**Cost**: `Free`

**Usage Limit**: Only shops currently being monitored are returned; stopped and expired ones are in [Monitor History](https://api.etshop.ai/doc/monitor-history-list). Growth data is counted by UTC calendar day.

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| shop_name | query | string | No | Shop name or shop URL (fuzzy match) |
| group_id | query | string | No | Group ID (32-character string). See [Group List](https://api.etshop.ai/doc/monitor-group-list). Omit it to return all. [400](https://api.etshop.ai/doc/response-status-code) is returned if the group does not exist. |
| page | query | integer | No | Page number (min: `1`, default: `1`). |
| per_page | query | integer | No | Items per page (range: `1-100`, default: `10`). |
| order_by | query | string | No | Sort field. Valid options: `sold_count`, `sold_count_1`, `sold_count_7`, `sold_count_total`, `product_count`, `product_count_1`, `product_count_7`, `product_count_total`, `favorites_count`, `favorites_count_1`, `favorites_count_7`, `favorites_count_total`, `total_rating_count`, `total_rating_count_1`, `total_rating_count_7`, `total_rating_count_total`. Default: `sold_count`. |
| direction | query | string | No | Sort direction. Valid options: `desc` (descending, default), `asc` (ascending). |

## Monitor Overview

`GET /v1/monitor/overview`

**Cost**: `Free`

**Usage Limit**: Only shops currently being monitored are counted.

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| start_time | query | integer | Yes | Start time (Unix timestamp, seconds) |
| end_time | query | integer | Yes | End time (Unix timestamp, seconds) |
| group_id | query | string | No | Group ID (32-character string). See [Group List](https://api.etshop.ai/doc/monitor-group-list). Omit it to count all monitors. [400](https://api.etshop.ai/doc/response-status-code) is returned if the group does not exist. |

## Monitor Details

`GET /v1/monitor/detail`

**Cost**: `Free`

**Usage Limit**: Only shops currently being monitored can be queried; [404](https://api.etshop.ai/doc/response-status-code) is returned if the shop is not being monitored.

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| shop_name | query | string | Yes | Shop name (exact match), i.e. the `name` returned by [Monitor List](https://api.etshop.ai/doc/monitor-list) |

## Monitor Detail Trend

`GET /v1/monitor/detail-overview`

**Cost**: `Free`

**Usage Limit**: Only shops currently being monitored can be queried; [404](https://api.etshop.ai/doc/response-status-code) is returned if the shop is not being monitored. Data is counted by UTC calendar day; "today" means the current UTC day so far.

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| shop_name | query | string | Yes | Shop name (exact match), i.e. the `name` returned by [Monitor List](https://api.etshop.ai/doc/monitor-list) |

## Monitored Product Real Sales

`GET /v1/monitor/real-sale-list`

**Cost**: `Free`

**Usage Limit**: Only shops currently being monitored can be queried; [404](https://api.etshop.ai/doc/response-status-code) is returned if the shop is not being monitored. Returns the real sales of each listing during the current monitoring period. Data is only available for shops with a public sold page (`have_sold_page = 1`).

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| shop_name | query | string | Yes | Shop name (exact match), i.e. the `name` returned by [Monitor List](https://api.etshop.ai/doc/monitor-list) |
| page | query | integer | No | Page number (min: `1`, default: `1`). |
| per_page | query | integer | No | Items per page (range: `1-100`, default: `10`). |
| order_by | query | string | No | Sort field. Valid options: `real_sale` (real sales), `real_revenue` (real revenue), `product_created_at` (listing date). Records are sorted by creation order if omitted. |
| direction | query | string | No | Sort direction. Valid options: `desc` (descending, default), `asc` (ascending). |

## Monitor History

`GET /v1/monitor/history-list`

**Cost**: `Free`

**Usage Limit**: Returns monitors that have stopped (stopped manually or expired) and have not been deleted, sorted by stop time (descending). Remove them with [Delete Monitors](https://api.etshop.ai/doc/monitor-delete-site), or start monitoring again with [Add Shop Monitors](https://api.etshop.ai/doc/monitor-add-site).

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| page | query | integer | No | Page number (min: `1`, default: `1`). |
| per_page | query | integer | No | Items per page (range: `1-100`, default: `10`). |

## Stop Monitors

`POST /v1/monitor/stop`

**Cost**: `Free`

**Usage Limit**: Consumed Monitor Credits are not refunded after stopping. Only monitors that are currently running are processed; other IDs are ignored. Stopped monitors are moved to [Monitor History](https://api.etshop.ai/doc/monitor-history-list) with their data kept, and can be restarted with [Add Shop Monitors](https://api.etshop.ai/doc/monitor-add-site) (charged again).

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| body | body | object | Yes | Request body (JSON) |
| » ids | body | [integer] | Yes | Monitor IDs, i.e. the `id` returned by [Monitor List](https://api.etshop.ai/doc/monitor-list) |

## Delete Monitors

`POST /v1/monitor/delete-monitor-site`

**Cost**: `Free`

**Usage Limit**: Only stopped monitors can be deleted (i.e. records in [Monitor History](https://api.etshop.ai/doc/monitor-history-list)). Running monitors are not deleted; call [Stop Monitors](https://api.etshop.ai/doc/monitor-stop) first. Deleted monitors no longer appear in Monitor History.

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| body | body | object | Yes | Request body (JSON) |
| » ids | body | [integer] | Yes | Monitor IDs, i.e. the `id` returned by [Monitor History](https://api.etshop.ai/doc/monitor-history-list) |

## Group List

`GET /v1/monitor/group-list`

**Cost**: `Free`

No parameters.

## Create Group

`POST /v1/monitor/create-group`

**Cost**: `Free`

**Usage Limit**: Each account can create up to 200 groups; [400](https://api.etshop.ai/doc/response-status-code) is returned beyond that. The new group ID is returned on success; it is also available from [Group List](https://api.etshop.ai/doc/monitor-group-list).

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| body | body | object | Yes | Request body (JSON) |
| » group_name | body | string | Yes | Group name, up to 100 characters |

## Rename Group

`POST /v1/monitor/change-group`

**Cost**: `Free`

**Usage Limit**: [404](https://api.etshop.ai/doc/response-status-code) is returned if the group does not exist.

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| body | body | object | Yes | Request body (JSON) |
| » id | body | string | Yes | Group ID (32-character string). See [Group List](https://api.etshop.ai/doc/monitor-group-list). |
| » group_name | body | string | Yes | New group name, up to 100 characters |

## Move to Group

`POST /v1/monitor/move-group`

**Cost**: `Free`

**Usage Limit**: [400](https://api.etshop.ai/doc/response-status-code) is returned if the group specified by `move_id` does not exist; [404](https://api.etshop.ai/doc/response-status-code) is returned if the monitor specified by `id` does not exist. One monitor is moved per request.

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| body | body | object | Yes | Request body (JSON) |
| » id | body | integer | Yes | Monitor ID, i.e. the `id` returned by [Monitor List](https://api.etshop.ai/doc/monitor-list) |
| » move_id | body | string \| null | No |

## Delete Group

`POST /v1/monitor/delete-group`

**Cost**: `Free`

**Usage Limit**: After a group is deleted, all shops currently monitored in it are stopped (consumed Monitor Credits are not refunded) and moved to [Monitor History](https://api.etshop.ai/doc/monitor-history-list). To keep them running, first move them out of the group with [Move to Group](https://api.etshop.ai/doc/monitor-move-group). [404](https://api.etshop.ai/doc/response-status-code) is returned if the group does not exist.

| Name | In | Type | Required | Description |
|---|---|---|---|---|
| body | body | object | Yes | Request body (JSON) |
| » id | body | string | Yes | Group ID (32-character string). See [Group List](https://api.etshop.ai/doc/monitor-group-list). |

## Status codes


| Code | Description |
|---------|-----------------------------------------------|
| `200` | Success |
| `400` | Bad request: invalid parameters or business error. See `message` for details. |
| `401` | Unauthorized: the API key is missing or invalid, or the account is disabled. A disabled or deleted API key stops working within 60 seconds. |
| `404` | Resource not found, e.g. the shop/product does not exist or the queried shop is not being monitored |
| `409` | Duplicate operation, e.g. the shop is already being monitored |
| `429` | Too many requests: the per-minute request limit is exceeded (200 requests per minute per account by default). Please try again later. |
| `403001` | Access denied: insufficient credits of the required type (Credits, Keyword Credits or Monitor Credits; see `credits.type` in the response) |
| `403002` | Access denied: no permission to view. Shops/products must have been returned by a list or details endpoint within `3 days`; keywords must have been searched via [Keyword Search](https://api.etshop.ai/doc/keyword-search) within `30 days`. |
| `500` | Internal server error. Credits deducted by this request are refunded automatically. |

