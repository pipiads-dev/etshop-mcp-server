# Etshop MCP Server & Agent Skills: Etsy market research for AI agents

[![npm](https://img.shields.io/npm/v/@etshop/mcp-server)](https://www.npmjs.com/package/@etshop/mcp-server)
[![MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.github.pipiads--dev%2Fetshop-blue)](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.pipiads-dev/etshop)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

Give Claude, ChatGPT, Cursor, VS Code Copilot or any MCP-compatible agent **live Etsy market data**: trending products, shop sales and growth, keyword search volume and competition, and hourly competitor shop monitoring. Powered by the [Etshop API](https://api.etshop.ai).

> Ask your agent: *"Find trending handmade jewelry on Etsy under $40 that started selling in the last 90 days"*, *"Is 'linen napkins' a good niche?"*, *"How much does etsy.com/shop/XYZ sell and what are its best sellers?"*, *"Write 13 Etsy tags for my personalized dog portrait"*.

This repo contains:

- **An MCP server** (`@etshop/mcp-server`) with 28 tools covering shops, products, keywords and shop monitoring.
- **Agent Skills** (`skills/`): ready-made research workflows (niche research, product research, competitor analysis, listing SEO, shop monitoring) that work in Claude Code, Claude.ai, Codex, Cursor and other agents supporting the [Agent Skills](https://agentskills.io) standard.

Unlike Etsy MCP servers that manage *your own* shop through Etsy's seller API, Etshop is about **market intelligence**: what sells across Etsy, who is growing, and which keywords are worth targeting.

## Get an API key

1. Sign up at **https://api.etshop.ai** and buy credits in the developer center ([pricing](https://api.etshop.ai/pricing)).
2. Create an API key under *API Keys*.

## Install the MCP server

Requires Node.js 18+.

### Claude Code

```bash
claude mcp add etshop -e ETSHOP_API_KEY=your_key -- npx -y @etshop/mcp-server
```

### Claude Desktop / Cursor / Windsurf / Cline (JSON config)

Add to `claude_desktop_config.json`, `~/.cursor/mcp.json`, etc.:

```json
{
  "mcpServers": {
    "etshop": {
      "command": "npx",
      "args": ["-y", "@etshop/mcp-server"],
      "env": { "ETSHOP_API_KEY": "your_key" }
    }
  }
}
```

### VS Code (Copilot agent mode)

```bash
code --add-mcp '{"name":"etshop","command":"npx","args":["-y","@etshop/mcp-server"],"env":{"ETSHOP_API_KEY":"your_key"}}'
```

### OpenAI Codex CLI

```bash
codex mcp add etshop --env ETSHOP_API_KEY=your_key -- npx -y @etshop/mcp-server
```

### Configuration

| Env var | Default | Description |
|---|---|---|
| `ETSHOP_API_KEY` | (required) | Your Etshop API key |
| `ETSHOP_TOOLSETS` | `all` | Comma-separated subset: `shop`, `product`, `keyword`, `monitor` (account tools are always on). Fewer tools improves tool selection. |
| `ETSHOP_INCLUDE_IMAGES` | `false` | Include image URLs in results (off to save tokens) |
| `ETSHOP_TIMEOUT_MS` | `30000` | Request timeout |
| `ETSHOP_API_BASE_URL` | `https://api.etshop.ai/open-api` | API endpoint override |

## Install the Agent Skills

```bash
npx skills add pipiads-dev/etshop-mcp-server            # all skills, any supported agent
npx skills add pipiads-dev/etshop-mcp-server --skill etsy-niche-research
```

Or copy a folder from `skills/` into `~/.claude/skills/` (Claude Code) or zip a skill folder and upload it as a custom skill in Claude.ai.

| Skill | What it does |
|---|---|
| [`etsy-niche-research`](skills/etsy-niche-research/SKILL.md) | Validate a niche: demand vs. competition, price band, top competitors, go/no-go report |
| [`etsy-product-research`](skills/etsy-product-research/SKILL.md) | Find trending / breakout / best-selling products and mine their reviews |
| [`etsy-competitor-analysis`](skills/etsy-competitor-analysis/SKILL.md) | Deep-dive a competitor shop: sales trend, best sellers, keywords, weaknesses |
| [`etsy-listing-seo`](skills/etsy-listing-seo/SKILL.md) | Data-driven Etsy title + 13 tags |
| [`etsy-shop-monitoring`](skills/etsy-shop-monitoring/SKILL.md) | Set up 30-day competitor monitoring and generate sales reports |
| [`etshop-api`](skills/etshop-api/SKILL.md) | Call the Etshop REST API directly (no MCP needed) with a full endpoint reference |

The skills use the MCP tools when available, and fall back to direct HTTPS calls otherwise.

## Tools

| Tool | What it returns | Cost |
|---|---|---|
| `get_credits_balance` | Balance of all 3 credit types | free |
| `list_categories` | Etsy category tree | free |
| `search_shops` | Filter/sort open shops by sales growth, sales, reviews, price, country, star seller... | 1 Credit / shop |
| `get_top_selling_shops` | Daily / weekly / monthly best-seller leaderboard | 1 Credit / shop |
| `search_closed_shops` | Shops that closed, with sales before closing | 1 Credit / shop |
| `get_shop_details` | Full shop profile, last-30-day sales, categories | 2 Credits |
| `get_shop_daily_stats`, `get_shop_trend` | 90-day daily sales / reviews / favorites | free* |
| `search_products` | Filter/sort listings by sales growth, real sales, price, category, badges, listing date... | 1 Credit / product |
| `get_product_details` | Tags, category, Bestseller / Etsy's Pick history | free* |
| `get_product_daily_stats`, `get_product_trend` | 90-day daily product data | free* |
| `get_product_reviews` | Reviews filtered by stars / photos / variation | free* |
| `search_keyword` | Competition, real sales, Google volume / CPC for a keyword | 1 Keyword Credit (repeat within 30 days free) |
| `get_keyword_analytics` | Avg sales & price, popular tags, categories, price distribution | free** |
| `get_related_keywords` | Related / similar keywords, or the tags of a shop or listing | free** |
| `get_keyword_products` | Listings ranking for a tag | free** |
| `check_shops_monitorable` | Pre-check shops before monitoring | free |
| `add_shop_monitors` | Start 30-day hourly monitoring of shops | 1 Monitor Credit / shop |
| `list_shop_monitors`, `get_monitor_overview`, `get_monitored_shop`, `get_monitored_shop_sales`, `list_monitor_history` | Monitoring results: sales, revenue, new listings, per-listing real sales | free |
| `stop_shop_monitors`, `delete_monitor_records`, `list_monitor_groups`, `manage_monitor_groups` | Manage monitors and groups | free |

\* The shop/product must have been returned by a paid list/details tool in the last 3 days.
\*\* The keyword must have been searched with `search_keyword` in the last 30 days.
The server explains these rules to the agent and turns `403002` errors into instructions for what to call first. List tools default to 10 records per page to protect your credits.

## Development

```bash
npm install
npm run build
npm test
ETSHOP_API_KEY=your_key npm run inspect   # MCP Inspector
```

## Links

- API docs: https://api.etshop.ai/doc
- Pricing: https://api.etshop.ai/pricing
- Support: service@etshop.ai

Etshop is an independent service and is not affiliated with, endorsed or sponsored by Etsy, Inc. "Etsy" is a trademark of Etsy, Inc. Data are Etshop estimates.

## License

MIT
