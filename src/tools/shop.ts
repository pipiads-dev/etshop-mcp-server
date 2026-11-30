import { z } from "zod";
import { defineTool } from "../tooling.js";
import {
  DEFAULT_CHARGED_PAGE_SIZE,
  direction,
  flag,
  id,
  intChoice,
  joinList,
  page,
  pageSize,
  productTypeEnum,
  range,
  stringList,
  timeInput,
  toUnixSeconds,
  ymd,
} from "../params.js";

const REQUESTED_RULE =
  "The shop must have been returned in the last 3 days by search_shops, get_top_selling_shops, " +
  "search_closed_shops, get_shop_details, search_products or get_keyword_products. Free.";

const SHOP_403002 =
  "This shop was not returned by a shop/product endpoint in the last 3 days. Call get_shop_details " +
  "(2 Credits) with this shop_id first, then retry this free call.";

const productTypes = z
  .array(productTypeEnum)
  .optional()
  .describe("Filter by product type(s): Handmade, Digital, Vintage, Customizable, Others.");

const countryCodes = stringList("Shop country/region codes (ISO 3166-1 alpha-2), e.g. US, GB, DE.");

export const shopTools = [
  defineTool({
    name: "search_shops",
    title: "Search Etsy Shops",
    toolset: "shop",
    description:
      "Search and filter open Etsy shops by name/headline keywords, sales, reviews, favorites, views, price, " +
      "country, star seller, product type and opening date, sorted by growth over a period (e.g. fastest-growing " +
      "shops in the last 7 days) or totals. Also the way to find a shop's ID from its name. " +
      "COST: 1 Credit per returned shop (empty results are free). Returned shops are unlocked for 3 days for the " +
      "free get_shop_daily_stats / get_shop_trend. At most the first 10,000 results can be paged.",
    input: {
      times: intChoice([1, 2, 3, 4], "Growth period for *_growth fields and growth sorting: 1 yesterday, 2 last 7 days, 3 last 30 days, 4 last 90 days. Default 2.").default(2),
      name: stringList("Keywords that must all appear in the shop name or headline (fuzzy)."),
      exclude_name: stringList("Exclude shops whose name or headline contains any of these keywords."),
      star_seller: z.boolean().optional().describe("true = Star Sellers only, false = non-Star Sellers only."),
      ...range("avg_price", "average product price (USD)", false),
      ...range("total_product_num", "number of listings"),
      created_time_start: ymd("Shop opened on or after this date."),
      created_time_end: ymd("Shop opened on or before this date."),
      ...range("average_rating", "shop rating (0-5)", false),
      country_code: countryCodes,
      ...range("sold_count", "total sales"),
      ...range("total_rating_count", "total reviews"),
      ...range("favorites_count", "total favorites"),
      ...range("views", "total views"),
      product_type: productTypes,
      is_real_sale: z.boolean().optional().describe("true = only shops that have real (verified) sales data."),
      order_by: z
        .enum(["sale_growth", "view_growth", "collection_growth", "review_growth", "total_sale", "total_view", "total_collection", "total_review"])
        .optional()
        .describe("Sort field. Default sale_growth (sales growth in the `times` period)."),
      direction,
      current_page: page,
      page_size: pageSize(DEFAULT_CHARGED_PAGE_SIZE, true),
    },
    readOnly: true,
    run: (a, { client }) =>
      client.get("/v1/shop", {
        ...a,
        name: joinList(a.name),
        exclude_name: joinList(a.exclude_name),
        country_code: joinList(a.country_code),
        product_type: joinList(a.product_type),
        star_seller: flag(a.star_seller),
        is_real_sale: flag(a.is_real_sale),
        page_size: a.page_size ?? DEFAULT_CHARGED_PAGE_SIZE,
      }),
  }),

  defineTool({
    name: "get_top_selling_shops",
    title: "Top Selling Etsy Shops",
    toolset: "shop",
    description:
      "Etsy best-selling shops leaderboard for a day, week (Mon-Sun) or calendar month, ranked by sales in that " +
      "period. Filters: average price, listing count, opening date. COST: 1 Credit per returned shop. Returned " +
      "shops are unlocked for 3 days for the free get_shop_daily_stats / get_shop_trend.",
    input: {
      times: intChoice([1, 2, 3], "Ranking type: 1 daily, 2 weekly, 3 monthly. Default 2.").default(2),
      start_time: timeInput(
        "Start of the ranking period: the day (daily), the Monday (weekly) or the 1st of the month (monthly). Omit for the latest period.",
        "UTC+8",
      ),
      ...range("avg_price", "average product price (USD)", false),
      ...range("total_product_num", "number of listings"),
      create_date_start: ymd("Shop opened on or after this date."),
      create_date_end: ymd("Shop opened on or before this date."),
      current_page: page,
      page_size: pageSize(DEFAULT_CHARGED_PAGE_SIZE, true),
    },
    readOnly: true,
    run: (a, { client }) =>
      client.get("/v1/shop/top-sell-list", {
        ...a,
        start_time: toUnixSeconds(a.start_time, 8),
        page_size: a.page_size ?? DEFAULT_CHARGED_PAGE_SIZE,
      }),
  }),

  defineTool({
    name: "search_closed_shops",
    title: "Search Closed Etsy Shops",
    toolset: "shop",
    description:
      "Search Etsy shops that have closed, with their sales before closing: useful for finding niches where a " +
      "successful seller left (demand without that supplier). Filters: sales, sales in the 30 days before closing, " +
      "reviews, favorites, price, listing count, rating, country, product type, opening and closing dates. " +
      "COST: 1 Credit per returned shop. Returned shops are unlocked for 3 days for the free shop stats tools.",
    input: {
      name: stringList("Keywords that must all appear in the shop name or headline (fuzzy)."),
      ...range("sold_count", "total sales"),
      ...range("sold_count_30", "sales in the 30 days before closing"),
      ...range("total_rating_count", "total reviews"),
      ...range("favorites_count", "total favorites"),
      ...range("avg_price", "average product price (USD)", false),
      ...range("total_product_num", "number of listings"),
      ...range("average_rating", "shop rating (0-5)", false),
      country_code: countryCodes,
      product_type: productTypes,
      create_date_start: ymd("Shop opened on or after this date."),
      create_date_end: ymd("Shop opened on or before this date."),
      close_time_start: ymd("Shop closed on or after this date."),
      close_time_end: ymd("Shop closed on or before this date."),
      is_real_sale: z.boolean().optional().describe("true = only shops with real (verified) sales data."),
      order_by: z
        .enum(["sold_count_30", "close_time", "total_sale", "total_collection", "total_review", "create_date", "total_product_num"])
        .optional()
        .describe("Sort field. Default sold_count_30 (sales in the 30 days before closing)."),
      direction,
      current_page: page,
      page_size: pageSize(DEFAULT_CHARGED_PAGE_SIZE, true),
    },
    readOnly: true,
    run: (a, { client }) =>
      client.get("/v1/shop/close-shop-list", {
        ...a,
        name: joinList(a.name),
        country_code: joinList(a.country_code),
        product_type: joinList(a.product_type),
        is_real_sale: flag(a.is_real_sale),
        page_size: a.page_size ?? DEFAULT_CHARGED_PAGE_SIZE,
      }),
  }),

  defineTool({
    name: "get_shop_details",
    title: "Get Etsy Shop Details",
    toolset: "shop",
    description:
      "Full profile of one Etsy shop by shop ID: rating, star seller, total sales, sales in the last 30 days, " +
      "reviews, favorites, views, average price, active listings, location, languages, opening/closing time, " +
      "top categories and product-type mix. COST: 2 Credits per call (404 if the shop doesn't exist). Unlocks the " +
      "shop for 3 days for the free get_shop_daily_stats / get_shop_trend. If you only know the shop name, find the " +
      "ID with search_shops(name=..., page_size=1).",
    input: { shop_id: id("Etsy shop ID.") },
    readOnly: true,
    run: (a, { client }) => client.get(`/v1/shop/${a.shop_id}`),
  }),

  defineTool({
    name: "get_shop_daily_stats",
    title: "Etsy Shop Daily Stats",
    toolset: "shop",
    description:
      "Day-by-day data of one Etsy shop (newest first, last 90 days max, paginated): daily sales, reviews and " +
      `favorites. ${REQUESTED_RULE} For a compact growth series use get_shop_trend.`,
    input: {
      shop_id: id("Etsy shop ID."),
      start_time: timeInput("Start date (inclusive)."),
      end_time: timeInput("End date (exclusive)."),
      current_page: page,
      page_size: pageSize(20, false),
    },
    readOnly: true,
    on403002: SHOP_403002,
    run: (a, { client }) =>
      client.get("/v1/shop/data-analysis-list", {
        ...a,
        start_time: toUnixSeconds(a.start_time),
        end_time: toUnixSeconds(a.end_time),
      }),
  }),

  defineTool({
    name: "get_shop_trend",
    title: "Etsy Shop Growth Trend",
    toolset: "shop",
    description:
      "Daily growth series of one Etsy shop (oldest first, last 90 days max, no pagination) plus totals over the " +
      `range: sales, reviews and favorites growth. Good for charts and spotting spikes. ${REQUESTED_RULE}`,
    input: {
      shop_id: id("Etsy shop ID."),
      start_time: timeInput("Start date (inclusive)."),
      end_time: timeInput("End date (exclusive)."),
    },
    readOnly: true,
    on403002: SHOP_403002,
    run: (a, { client }) =>
      client.get("/v1/shop/data-analysis-tread", {
        shop_id: a.shop_id,
        start_time: toUnixSeconds(a.start_time),
        end_time: toUnixSeconds(a.end_time),
      }),
  }),
];
