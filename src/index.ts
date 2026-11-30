#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createServer, parseToolsets } from "./server.js";
import { VERSION } from "./version.js";

async function main(): Promise<void> {
  if (process.argv.includes("--version") || process.argv.includes("-v")) {
    console.log(VERSION);
    return;
  }
  const env = process.env;
  const server = createServer({
    apiKey: env.ETSHOP_API_KEY,
    baseUrl: env.ETSHOP_API_BASE_URL,
    timeoutMs: env.ETSHOP_TIMEOUT_MS ? Number(env.ETSHOP_TIMEOUT_MS) : undefined,
    toolsets: parseToolsets(env.ETSHOP_TOOLSETS),
    includeImages: env.ETSHOP_INCLUDE_IMAGES === "1" || env.ETSHOP_INCLUDE_IMAGES === "true",
  });
  await server.connect(new StdioServerTransport());
  if (!env.ETSHOP_API_KEY) {
    // stdout is the MCP channel; diagnostics go to stderr. Keep running so clients/directories can list tools.
    console.error("[etshop-mcp] ETSHOP_API_KEY is not set; tool calls will fail until it is configured.");
  }
}

main().catch((err) => {
  console.error("[etshop-mcp] fatal:", err instanceof Error ? err.message : err);
  process.exit(1);
});
