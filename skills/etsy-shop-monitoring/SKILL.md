---
name: etsy-shop-monitoring
description: Set up and report on 30-day monitoring of competitor Etsy shops (hourly sales, revenue, new listings, reviews, favorites, per-listing real sales). Use when the user wants to track/watch/spy on Etsy competitors, get a daily or weekly competitor report, or see which products a monitored shop is selling right now.
license: MIT
compatibility: Needs the Etshop MCP server (npx -y @etshop/mcp-server with ETSHOP_API_KEY) or direct HTTPS access to api.etshop.ai with an API key. Requires Monitor Credits to add shops.
metadata:
  author: etshop
  homepage: https://api.etshop.ai
---

# Etsy shop monitoring

## Tools

Setup: `check_shops_monitorable`, `add_shop_monitors`, `list_monitor_groups`, `manage_monitor_groups`.
Reporting: `list_shop_monitors`, `get_monitor_overview`, `get_monitored_shop`, `get_monitored_shop_sales`, `list_monitor_history`.
Cleanup: `stop_shop_monitors`, `delete_monitor_records`.

## Cost rules (important)

- `add_shop_monitors` costs **1 Monitor Credit per shop** and runs for a **fixed 30 days**. **Stopping early does not refund.** Re-adding a stopped shop is charged again.
- The whole add request fails (403001) if the Monitor Credits balance is lower than the number of shops submitted.
- Everything else is free. Data refreshes about hourly and is counted by UTC day.
- **Always confirm with the user** before `add_shop_monitors`, `stop_shop_monitors`, `delete_monitor_records` or `manage_monitor_groups(action="delete")`. Deleting a group stops every shop in it.

## Setup workflow

1. Collect shop names or URLs (max 50 per call). If the user only has a niche, find candidates first with `search_shops` or the `etsy-competitor-analysis` skill.
2. `get_credits_balance` → check `monitor_credits`.
3. `check_shops_monitorable(urls)` (free). Report which shops can't be monitored and why (already monitored, closed, unparseable).
4. Optional grouping: `list_monitor_groups`, or `manage_monitor_groups(action="create", group_name=...)` (e.g. one group per niche).
5. Tell the user: "This will use N Monitor Credits for 30 days of monitoring (no refund if stopped early). Proceed?" Then call `add_shop_monitors(urls, group_id)`.
6. Report `added_count` and per-shop results.

## Reporting workflow

1. **Portfolio view**: `get_monitor_overview(start_time, end_time, group_id?)` for totals of sales, new listings, reviews and favorites (e.g. last 7 days), plus `list_shop_monitors(order_by="sold_count_7")` for the ranking.
2. **Movers**: compare `sold_count_7` with `sold_count_total` to see who is accelerating. Note `product_count_*` (new listings launched) and `favorites_count_*`.
3. **Per-shop drill-down** for the top 3 movers:
   - `get_monitored_shop(shop_name)`: growth today / yesterday / 7 / 30 days / period, including revenue.
   - `get_monitored_shop_sales(shop_name, order_by="real_sale")`: exactly which listings are selling (only when `have_sold_page = 1`).
4. **Expiring soon**: monitors last 30 days, so mention any that are close to the end and ask whether to renew.

## Report format

1. Period covered and the number of shops monitored.
2. Totals: sales, new listings, reviews, favorites (sum per-shop revenue from `get_monitored_shop` if needed).
3. Leaderboard table: shop | sales (7d) | revenue (7d) | new listings (7d) | reviews (7d) | trend arrow.
4. Top-selling listings across monitored shops: shop | listing | real sales | revenue.
5. Notable changes: launches, spikes, shops that closed (`is_open = 0`).
6. Suggested actions.

For recurring reports, the user can schedule this skill (e.g. daily) in their agent. Each run is free once the monitors exist.

## Without the MCP server

Base `https://api.etshop.ai/open-api`, header `Authorization: $ETSHOP_API_KEY`. POST bodies are JSON.

| Tool | Endpoint |
|---|---|
| check | `POST /v1/monitor/check-monitor-site` `{"urls":[...]}` |
| add | `POST /v1/monitor/add-monitor-site` `{"urls":[...],"group_id":null}` |
| list | `GET /v1/monitor/list?order_by=sold_count_7&per_page=20` |
| overview | `GET /v1/monitor/overview?start_time=<unix>&end_time=<unix>` |
| shop detail | `GET /v1/monitor/detail?shop_name=...` and `GET /v1/monitor/detail-overview?shop_name=...` |
| listing sales | `GET /v1/monitor/real-sale-list?shop_name=...&order_by=real_sale` |
| stop | `POST /v1/monitor/stop` `{"ids":[...]}` |
