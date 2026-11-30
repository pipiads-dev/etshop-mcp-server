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
  "The product must have been returned in the last 3 days by search_products or get_keyword_products. Free.";

const PRODUCT_403002 =
  "This product was not returned by search_products or get_keyword_products in the last 3 days. Find it again " +
  "with search_products (e.g. shop_id=<its shop> or name=<title words>, small page_size), then retry this free call.";

export const productTools = [
  defineTool({
    name: "search_products",
    title: "Search Etsy Products",
    toolset: "product",
    description:
      "Search and filter Etsy listings (products) by title/tag keywords, category, shop, price, sales, real sales, " +
      "reviews, favorites, views, listing date, Bestseller / Etsy's Pick badges, video and product type, sorted by " +
      "growth over a period (e.g. trending products with the fastest sales growth in the last 7 days) or totals. " +
      "Use shop_id to list a specific shop's products. COST: 1 Credit per returned product (empty results are " +
      "free). Returned products and their shops are unlocked for 3 days for the free product/shop detail, stats, " +
      "trend and review tools.",
    input: {
      times: intChoice([5, 2, 3, 4], "Growth period for *_growth fields and growth sorting: 5 last 3 days, 2 last 7 days, 3 last 30 days, 4 last 90 days. Default 2.").default(2),
      name: stringList("Keywords that must all appear in the listing title or tags."),
      exclude_name: stringList("Exclude listings whose title contains any of these keywords."),
      categories: id("Category ID from list_categories (any level; subcategories included).").optional(),
      shop_id: id("Only products of this shop (closed shops included).").optional(),
      price_start: z.coerce.number().min(0).optional().describe("Minimum price (USD)."),
      price_end: z.coerce.number().min(0).optional().describe("Maximum price (USD)."),
      created_time_start: ymd("Listed on or after this date."),
      created_time_end: ymd("Listed on or before this date."),
      bestseller: z.boolean().optional().describe("true = only listings with the Bestseller badge."),
      etsy_pick: z.boolean().optional().describe("true = only Etsy's Pick listings."),
      with_video: z.boolean().optional().describe("true = only listings with a video."),
      ...range("sale", "total sales"),
      ...range("real_sale", "real (verified) sales"),
      ...range("review", "total reviews"),
      ...range("collection", "total favorites"),
      ...range("view", "total views"),
      product_type: z
        .array(productTypeEnum)
        .optional()
        .describe("Filter by product type(s): Handmade, Digital, Vintage, Customizable, Others."),
      is_real_sale: z.boolean().optional().describe("true = only listings with real (verified) sales."),
      order_by: z
        .enum([
          "sale_growth",
          "view_growth",
          "collection_growth",
          "review_growth",
          "real_sale_growth",
          "total_sale",
          "total_view",
          "total_collection",
          "total_review",
          "real_sale",
          "create_date",
        ])
        .optional()
        .describe("Sort field. Default review_growth."),
      direction,
      current_page: page,
      page_size: pageSize(DEFAULT_CHARGED_PAGE_SIZE, true),
    },
    readOnly: true,
    run: (a, { client }) =>
      client.get("/v1/product", {
        ...a,
        name: joinList(a.name),
        exclude_name: joinList(a.exclude_name),
        product_type: joinList(a.product_type),
        // The API only accepts `1` for these switches; omit when false.
        bestseller: a.bestseller ? 1 : undefined,
        etsy_pick: a.etsy_pick ? 1 : undefined,
        with_video: a.with_video ? 1 : undefined,
        is_real_sale: a.is_real_sale ? 1 : undefined,
        page_size: a.page_size ?? DEFAULT_CHARGED_PAGE_SIZE,
      }),
  }),

  defineTool({
    name: "get_product_details",
    title: "Get Etsy Product Details",
    toolset: "product",
    description:
      "Full details of one Etsy listing: price, sales, real sales, reviews, favorites, views, all tags, category " +
      "path, product type, shop rating and sales, plus Bestseller / Etsy's Pick badge history (periods and monthly " +
      `distribution). ${REQUESTED_RULE}`,
    input: { product_id: id("Etsy listing (product) ID.") },
    readOnly: true,
    on403002: PRODUCT_403002,
    run: (a, { client }) => client.get(`/v1/product/${a.product_id}`),
  }),

  defineTool({
    name: "get_product_daily_stats",
    title: "Etsy Product Daily Stats",
    toolset: "product",
    description:
      "Day-by-day data of one Etsy listing (newest first, last 90 days max, paginated). " +
      `${REQUESTED_RULE} For a compact growth series use get_product_trend.`,
    input: {
      product_id: id("Etsy listing (product) ID."),
      start_time: timeInput("Start date (inclusive)."),
      end_time: timeInput("End date (exclusive)."),
      current_page: page,
      page_size: pageSize(20, false),
    },
    readOnly: true,
    on403002: PRODUCT_403002,
    run: (a, { client }) =>
      client.get("/v1/product/data-analysis-list", {
        ...a,
        start_time: toUnixSeconds(a.start_time),
        end_time: toUnixSeconds(a.end_time),
      }),
  }),

  defineTool({
    name: "get_product_trend",
    title: "Etsy Product Growth Trend",
    toolset: "product",
    description:
      "Daily growth series of one Etsy listing (oldest first, last 90 days max, no pagination) plus totals over " +
      `the range. Good for charts and spotting when a product took off. ${REQUESTED_RULE}`,
    input: {
      product_id: id("Etsy listing (product) ID."),
      start_time: timeInput("Start date (inclusive)."),
      end_time: timeInput("End date (exclusive)."),
    },
    readOnly: true,
    on403002: PRODUCT_403002,
    run: (a, { client }) =>
      client.get("/v1/product/data-analysis-tread", {
        product_id: a.product_id,
        start_time: toUnixSeconds(a.start_time),
        end_time: toUnixSeconds(a.end_time),
      }),
  }),

  defineTool({
    name: "get_product_reviews",
    title: "Etsy Product Reviews",
    toolset: "product",
    description:
      "Buyer reviews of one Etsy listing, filterable by star rating, variation (SKU) and photo reviews. Use low-star " +
      `reviews to find customer pain points and product improvement ideas. ${REQUESTED_RULE}`,
    input: {
      product_id: id("Etsy listing (product) ID."),
      review_star: intChoice([1, 2, 3, 4, 5], "Only reviews with this star rating (1-5).").optional(),
      sku: id("SKU image ID: only reviews for this variation.").optional(),
      with_photo: z.boolean().optional().describe("true = only reviews with buyer photos."),
      order_by: z.enum(["date", "rating"]).optional().describe("Sort by review date or rating. Default: most recently collected first."),
      direction,
      current_page: page,
      page_size: pageSize(20, false),
    },
    readOnly: true,
    on403002: PRODUCT_403002,
    run: (a, { client }) =>
      client.get("/v1/product/comment-analysis-list", { ...a, with_photo: flag(a.with_photo) }),
  }),
];
