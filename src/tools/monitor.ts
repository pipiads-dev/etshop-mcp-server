import { z } from "zod";
import { defineTool } from "../tooling.js";
import { direction, page, pageSize, timeInput, toUnixSeconds, InputError } from "../params.js";

const shopUrls = z
  .array(z.string().min(1))
  .min(1)
  .max(50)
  .describe('Etsy shop names or shop URLs, e.g. "PrintPalaceStudio" or "https://www.etsy.com/shop/PrintPalaceStudio". Max 50.');

const groupId = z.string().length(32).describe("Monitor group ID (32 characters) from list_monitor_groups.");

const shopName = z.string().min(1).describe("Exact shop name as returned in `name` by list_shop_monitors.");

const MONITOR_404 = "If you get 404, the shop is not currently monitored; check list_shop_monitors.";

const growthSort = [
  "sold_count",
  "sold_count_1",
  "sold_count_7",
  "sold_count_total",
  "product_count",
  "product_count_1",
  "product_count_7",
  "product_count_total",
  "favorites_count",
  "favorites_count_1",
  "favorites_count_7",
  "favorites_count_total",
  "total_rating_count",
  "total_rating_count_1",
  "total_rating_count_7",
  "total_rating_count_total",
] as const;

export const monitorTools = [
  defineTool({
    name: "check_shops_monitorable",
    title: "Check Shops Can Be Monitored",
    toolset: "monitor",
    description:
      "Pre-check up to 50 Etsy shops before monitoring: tells which can be monitored and why others can't (already " +
      "monitored, URL not parseable, shop closed...). Creates nothing and costs nothing. Run this before add_shop_monitors.",
    input: { urls: shopUrls },
    readOnly: true,
    run: (a, { client }) => client.post("/v1/monitor/check-monitor-site", { urls: a.urls }),
  }),

  defineTool({
    name: "add_shop_monitors",
    title: "Start Monitoring Etsy Shops",
    toolset: "monitor",
    description:
      "Start monitoring up to 50 competitor Etsy shops (by name or URL). Monitored shops get hourly-updated sales, " +
      "revenue, new listings, reviews and favorites tracking, incl. per-listing real sales. COST: 1 Monitor Credit per " +
      "shop successfully added; each monitor runs a fixed 30 days then stops; stopping early does NOT refund. The whole " +
      "request fails with 403001 if Monitor Credits < number of shops submitted; shops that fail to add are refunded. " +
      "Confirm with the user before calling, and run check_shops_monitorable first.",
    input: {
      urls: shopUrls,
      group_id: groupId.optional().describe("Optional group to put the shops in (from list_monitor_groups)."),
    },
    readOnly: false,
    destructive: false,
    idempotent: false,
    run: (a, { client }) => client.post("/v1/monitor/add-monitor-site", { urls: a.urls, group_id: a.group_id }),
  }),

  defineTool({
    name: "list_shop_monitors",
    title: "List Monitored Shops",
    toolset: "monitor",
    description:
      "List shops currently being monitored with their growth today, yesterday, last 7 days and since monitoring " +
      "started (sales, new listings, reviews, favorites). Sort by any of these, filter by name or group. Returns the " +
      "monitor `id` (for stop/move) and shop `name` (for the detail tools). Free.",
    input: {
      shop_name: z.string().optional().describe("Shop name or URL (fuzzy)."),
      group_id: groupId.optional(),
      order_by: z.enum(growthSort).optional().describe("Sort field. Suffix _1 = yesterday, _7 = last 7 days, _total = since monitoring started, none = today. Default sold_count."),
      direction,
      page,
      per_page: pageSize(10, false),
    },
    readOnly: true,
    run: (a, { client }) => client.get("/v1/monitor/list", a),
  }),

  defineTool({
    name: "get_monitor_overview",
    title: "Monitored Shops Overview",
    toolset: "monitor",
    description:
      "Aggregate growth across all currently monitored shops (or one group): total sales, new listings, reviews and " +
      "favorites within a time range, plus the same totals since monitoring started. Free. (Per-shop revenue is in " +
      "get_monitored_shop.)",
    input: {
      start_time: timeInput("Range start.").unwrap().describe("Range start: Unix seconds or YYYY-MM-DD (UTC)."),
      end_time: timeInput("Range end.").unwrap().describe("Range end: Unix seconds or YYYY-MM-DD (UTC)."),
      group_id: groupId.optional(),
    },
    readOnly: true,
    run: (a, { client }) =>
      client.get("/v1/monitor/overview", {
        start_time: toUnixSeconds(a.start_time),
        end_time: toUnixSeconds(a.end_time),
        group_id: a.group_id,
      }),
  }),

  defineTool({
    name: "get_monitored_shop",
    title: "Monitored Shop Details",
    toolset: "monitor",
    description:
      "Everything about one monitored shop in one call: its monitoring detail plus growth today / yesterday / 7 days / " +
      `30 days / whole period for sales, revenue (USD), new listings, reviews and favorites. Free. ${MONITOR_404}`,
    input: { shop_name: shopName },
    readOnly: true,
    run: async (a, { client }) => {
      const [detail, growth] = await Promise.all([
        client.get("/v1/monitor/detail", { shop_name: a.shop_name }),
        client.get("/v1/monitor/detail-overview", { shop_name: a.shop_name }),
      ]);
      if (Number(detail.code) !== 200) return detail;
      if (Number(growth.code) !== 200) return growth;
      return { code: 200, message: "success", data: { detail: detail.data, growth: growth.data }, credits: growth.credits };
    },
  }),

  defineTool({
    name: "get_monitored_shop_sales",
    title: "Monitored Shop Listing Sales",
    toolset: "monitor",
    description:
      "Per-listing real sales and revenue of a monitored shop during its current monitoring period: shows exactly " +
      "which products are selling. Only for shops with a public sold page (have_sold_page = 1 in list_shop_monitors). " +
      `Free. ${MONITOR_404}`,
    input: {
      shop_name: shopName,
      order_by: z.enum(["real_sale", "real_revenue", "product_created_at"]).optional().describe("Sort field."),
      direction,
      page,
      per_page: pageSize(10, false),
    },
    readOnly: true,
    run: (a, { client }) => client.get("/v1/monitor/real-sale-list", a),
  }),

  defineTool({
    name: "list_monitor_history",
    title: "Stopped Monitors History",
    toolset: "monitor",
    description:
      "Monitors that have stopped (expired after 30 days or stopped manually) and not been deleted, newest first. " +
      "Their `id` is used by delete_monitor_records. Free.",
    input: { page, per_page: pageSize(10, false) },
    readOnly: true,
    run: (a, { client }) => client.get("/v1/monitor/history-list", a),
  }),

  defineTool({
    name: "stop_shop_monitors",
    title: "Stop Monitoring Shops",
    toolset: "monitor",
    description:
      "Stop running monitors by monitor id (from list_shop_monitors). Consumed Monitor Credits are NOT refunded; data " +
      "is kept in list_monitor_history; restarting is charged again. Confirm with the user before calling.",
    input: { ids: z.array(z.coerce.number().int().positive()).min(1).describe("Monitor IDs from list_shop_monitors.") },
    readOnly: false,
    destructive: true,
    idempotent: true,
    run: (a, { client }) => client.post("/v1/monitor/stop", { ids: a.ids }),
  }),

  defineTool({
    name: "delete_monitor_records",
    title: "Delete Stopped Monitors",
    toolset: "monitor",
    description:
      "Permanently delete stopped monitor records (ids from list_monitor_history). Running monitors are not affected " +
      "(stop them first). Free. Confirm with the user before calling.",
    input: { ids: z.array(z.coerce.number().int().positive()).min(1).describe("Monitor IDs from list_monitor_history.") },
    readOnly: false,
    destructive: true,
    idempotent: true,
    run: (a, { client }) => client.post("/v1/monitor/delete-monitor-site", { ids: a.ids }),
  }),

  defineTool({
    name: "list_monitor_groups",
    title: "List Monitor Groups",
    toolset: "monitor",
    description: "List your shop-monitor groups (id and name). Free.",
    input: {},
    readOnly: true,
    run: (_a, { client }) => client.get("/v1/monitor/group-list"),
  }),

  defineTool({
    name: "manage_monitor_groups",
    title: "Manage Monitor Groups",
    toolset: "monitor",
    description:
      "Organize monitored shops into groups. action=create (group_name) creates a group (max 200); action=rename " +
      "(group_id, group_name); action=move (monitor_id, group_id or omit to ungroup) moves one monitor; action=delete " +
      "(group_id) deletes a group AND STOPS every shop monitored in it without refund (move shops out first to keep " +
      "them). Free. Confirm with the user before deleting.",
    input: {
      action: z.enum(["create", "rename", "move", "delete"]),
      group_name: z.string().max(100).optional().describe("Group name (create / rename)."),
      group_id: groupId.optional().describe("Target group ID (rename / delete / move; omit on move to ungroup)."),
      monitor_id: z.coerce.number().int().positive().optional().describe("Monitor ID from list_shop_monitors (move)."),
    },
    readOnly: false,
    destructive: true,
    idempotent: false,
    run: (a, { client }) => {
      const need = (v: unknown, field: string) => {
        if (v === undefined || v === "") throw new InputError(`action=${a.action} requires ${field}.`);
      };
      switch (a.action) {
        case "create":
          need(a.group_name, "group_name");
          return client.post("/v1/monitor/create-group", { group_name: a.group_name });
        case "rename":
          need(a.group_id, "group_id");
          need(a.group_name, "group_name");
          return client.post("/v1/monitor/change-group", { id: a.group_id, group_name: a.group_name });
        case "move":
          need(a.monitor_id, "monitor_id");
          return client.post("/v1/monitor/move-group", { id: a.monitor_id, move_id: a.group_id ?? null });
        case "delete":
          need(a.group_id, "group_id");
          return client.post("/v1/monitor/delete-group", { id: a.group_id });
      }
    },
  }),
];
