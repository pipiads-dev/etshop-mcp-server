import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { EtshopClient, type ClientOptions } from "./client.js";
import { allTools } from "./tools/index.js";
import { ALL_TOOLSETS, registerTools, type Toolset } from "./tooling.js";
import { VERSION } from "./version.js";

export const SERVER_INSTRUCTIONS = `Etshop gives you Etsy market data: shops, products (listings), keywords and competitor shop monitoring.

Billing (tell the user before large spends):
- Credits: search_shops / get_top_selling_shops / search_closed_shops / search_products cost 1 per returned record; get_shop_details costs 2. Keep page_size small.
- Keyword Credits: search_keyword costs 1 per keyword; the same keyword is free again for 30 days.
- Monitor Credits: add_shop_monitors costs 1 per shop for a fixed 30-day monitor (no refund on early stop).
- Everything else is free. get_credits_balance shows all balances.

Unlock rules (otherwise error 403002):
- Product detail/stats/trend/reviews need the product to have been returned by search_products or get_keyword_products in the last 3 days.
- Shop stats/trend need the shop to have been returned by any shop list, get_shop_details or search_products in the last 3 days.
- get_keyword_analytics, get_related_keywords (keyword modes) and get_keyword_products need search_keyword on that keyword in the last 30 days.
So always start from a charged search/list tool, then drill down with the free tools.

Rate limit: 200 requests/minute per account. Prices are USD; times are Unix seconds unless a tool says otherwise.`;

export interface ServerOptions extends ClientOptions {
  toolsets?: Toolset[];
  includeImages?: boolean;
}

export function parseToolsets(raw: string | undefined): Toolset[] {
  if (!raw || raw.trim() === "" || raw.trim() === "all") return ALL_TOOLSETS;
  const wanted = raw.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const unknown = wanted.filter((s) => !ALL_TOOLSETS.includes(s as Toolset));
  if (unknown.length) {
    throw new Error(`Unknown ETSHOP_TOOLSETS value(s): ${unknown.join(", ")}. Valid: ${ALL_TOOLSETS.join(", ")}, all.`);
  }
  // The account toolset (balance, categories) is always useful and tiny; always include it.
  return Array.from(new Set<Toolset>(["account", ...(wanted as Toolset[])]));
}

export function createServer(opts: ServerOptions = {}): McpServer {
  const client = new EtshopClient({ userAgent: `etshop-mcp-server/${VERSION}`, ...opts });
  const toolsets = new Set(opts.toolsets ?? ALL_TOOLSETS);
  const server = new McpServer(
    { name: "etshop", title: "Etshop: Etsy Market Research", version: VERSION, websiteUrl: "https://api.etshop.ai" },
    { instructions: SERVER_INSTRUCTIONS },
  );
  registerTools(
    server,
    allTools.filter((t) => toolsets.has(t.toolset)),
    { client, includeImages: opts.includeImages ?? false },
  );
  return server;
}
