import { z } from "zod";
import { defineTool } from "../tooling.js";
import { direction, id, joinList, page, pageSize, stringList, DEFAULT_CHARGED_PAGE_SIZE } from "../params.js";

const KEYWORD_403002 =
  "This keyword has not been searched in the last 30 days. Call search_keyword with it first (1 Keyword Credit), " +
  "then retry this free call.";

const country = z
  .string()
  .optional()
  .describe("Country/region (ISO 3166-1 alpha-2, e.g. US) for the Google search volume / CPC data. Omit or ALL for global.");

export const keywordTools = [
  defineTool({
    name: "search_keyword",
    title: "Etsy Keyword Search",
    toolset: "keyword",
    description:
      "Core metrics for one Etsy search keyword / tag: competition (number of listings using it), shop competition, " +
      "real sales, total reviews and favorites of those listings, and Google monthly search volume, CPC and paid " +
      "difficulty. COST: 1 Keyword Credit per keyword; repeating the same keyword within 30 days is free " +
      "(`is_deductions=false`); unknown keywords return {} and are free. A charged search unlocks the keyword for 30 " +
      "days in get_keyword_analytics, get_related_keywords and get_keyword_products (all free). Case-insensitive.",
    input: {
      keyword: z.string().min(1).describe('The keyword, e.g. "wall art".'),
      country,
    },
    readOnly: true,
    run: (a, { client }) => client.get("/v1/keyword/search", a),
  }),

  defineTool({
    name: "get_keyword_analytics",
    title: "Etsy Keyword Analytics",
    toolset: "keyword",
    description:
      "Deep market analysis of an Etsy keyword: average real sales, average price, favorites and reviews per listing, " +
      "up to 80 most popular co-occurring tags, top categories, price distribution of top listings and processing-time " +
      "distribution. Free, but the keyword must have been searched with search_keyword in the last 30 days.",
    input: { keyword: z.string().min(1).describe("The keyword (case-insensitive).") },
    readOnly: true,
    on403002: KEYWORD_403002,
    run: (a, { client }) => client.get("/v1/keyword/analytics", a),
  }),

  defineTool({
    name: "get_related_keywords",
    title: "Etsy Related Keywords",
    toolset: "keyword",
    description:
      "Keyword ideas with metrics (competition, shop competition, real sales, reviews, favorites, Google volume/CPC). " +
      "mode `related` = other tags used by top listings for the keyword; `similar` = keywords with similar wording; " +
      "`all` = both; `shop` = all tags used by a shop's listings (needs shop_id); `product` = tags of one listing " +
      "(needs product_id). Free. For related/similar/all the keyword must have been searched with search_keyword in the " +
      "last 30 days; for shop/product the shop or product must have been returned by a shop/product tool in the last 3 days.",
    input: {
      mode: z.enum(["related", "similar", "all", "shop", "product"]).describe("What to look up (see description)."),
      keyword: z.string().optional().describe("Required for related / similar / all."),
      shop_id: id("Required for mode=shop.").optional(),
      product_id: id("Required for mode=product.").optional(),
      country,
      limit: z.coerce
        .number()
        .int()
        .min(1)
        .max(1000)
        .optional()
        .describe("Max keywords to return (sorted by competition, highest first). Default 50; shop mode can return thousands."),
    },
    readOnly: true,
    on403002:
      "Not unlocked. For keyword modes call search_keyword first; for mode=shop call get_shop_details (or a shop list) " +
      "first; for mode=product call search_products first. Then retry.",
    run: async (a, { client }) => {
      const type = { related: 1, similar: 2, all: 3, shop: 4, product: 5 }[a.mode];
      const res = await client.get("/v1/keyword/keyword-list", {
        type,
        keyword: type <= 3 ? a.keyword : undefined,
        shop_id: type === 4 ? a.shop_id : undefined,
        product_id: type === 5 ? a.product_id : undefined,
        country: type <= 3 ? a.country : undefined,
      });
      const list = (res.data as { list?: unknown[] } | undefined)?.list;
      const limit = a.limit ?? 50;
      if (Number(res.code) !== 200 || !Array.isArray(list) || list.length <= limit) return res;
      return { ...res, data: { list: list.slice(0, limit), returned: limit, total: list.length } };
    },
  }),

  defineTool({
    name: "get_keyword_products",
    title: "Etsy Listings for a Keyword",
    toolset: "keyword",
    description:
      "Etsy listings whose tags exactly match a keyword: the actual competitors for that search term, with sales, " +
      "reviews and favorites growth. Sort by 7-day review/favorite growth, totals or listing date. Free, but the " +
      "keyword must have been searched with search_keyword in the last 30 days. Returned products and their shops are " +
      "unlocked for 3 days for the free product/shop detail, stats, trend and review tools.",
    input: {
      tags: z.string().min(1).describe("The keyword, exactly matched against listing tags (case-insensitive)."),
      name: stringList("Further require these words in the listing tags or title."),
      order_by: z
        .enum(["review_growth", "collection_growth", "total_collection", "total_review", "create_date"])
        .optional()
        .describe("Sort field. Default review_growth (7-day review growth)."),
      direction,
      current_page: page,
      page_size: pageSize(DEFAULT_CHARGED_PAGE_SIZE, false),
    },
    readOnly: true,
    on403002: KEYWORD_403002,
    run: (a, { client }) =>
      client.get("/v1/keyword/keyword-product-list", {
        ...a,
        name: joinList(a.name),
        page_size: a.page_size ?? DEFAULT_CHARGED_PAGE_SIZE,
      }),
  }),
];
