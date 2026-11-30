import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { DASHBOARD_URL, type ApiResult, type EtshopClient } from "./client.js";
import { InputError } from "./params.js";

export type Toolset = "account" | "shop" | "product" | "keyword" | "monitor";
export const ALL_TOOLSETS: Toolset[] = ["account", "shop", "product", "keyword", "monitor"];

export interface ToolContext {
  client: EtshopClient;
  includeImages: boolean;
}

export interface ToolDef<S extends z.ZodRawShape = z.ZodRawShape> {
  name: string;
  title: string;
  toolset: Toolset;
  description: string;
  input: S;
  /** read-only = no side effects at all (credits may still be charged; that is stated in the description). */
  readOnly: boolean;
  destructive?: boolean;
  idempotent?: boolean;
  /** Extra guidance appended when the API returns 403002 (record not "requested" yet). */
  on403002?: string;
  run: (args: z.infer<z.ZodObject<S>>, ctx: ToolContext) => Promise<ApiResult>;
}

export function defineTool<S extends z.ZodRawShape>(def: ToolDef<S>): ToolDef<S> {
  return def;
}

const CREDIT_LABEL: Record<string, string> = {
  default: "Credits",
  keyword_credits: "Keyword Credits",
  monitor_credits: "Monitor Credits",
};

const IMAGE_KEYS = new Set(["image", "images"]);
/** Laravel-style pagination links: internal API URLs that only waste tokens. */
const NOISE_KEYS = new Set(["first_page_url", "last_page_url", "next_page_url", "prev_page_url", "path", "links"]);

/** Recursively drop noise fields (and image URLs unless `keepImages`): they cost tokens and rarely help a text model. */
export function slim(value: unknown, keepImages = false): unknown {
  if (Array.isArray(value)) return value.map((v) => slim(v, keepImages));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (NOISE_KEYS.has(k) || (!keepImages && IMAGE_KEYS.has(k))) continue;
      out[k] = slim(v, keepImages);
    }
    return out;
  }
  return value;
}

export function creditsLine(result: ApiResult): string | undefined {
  const c = result.credits;
  if (!c) return undefined;
  const label = CREDIT_LABEL[c.type] ?? c.type;
  return `[${label}] consumed ${c.consumed_credits}, remaining ${c.remaining_credits}`;
}

export function errorHint(result: ApiResult, def: Pick<ToolDef, "on403002">): string {
  switch (String(result.code)) {
    case "401":
      if (result.message.includes("ETSHOP_API_KEY is not set")) return "";
      return `Authentication failed. Check that ETSHOP_API_KEY is a valid, enabled API key (manage keys at ${DASHBOARD_URL}).`;
    case "403001": {
      const label = CREDIT_LABEL[result.credits?.type ?? ""] ?? "credits";
      return `Insufficient ${label}. Tell the user to top up at ${DASHBOARD_URL}; call get_credits_balance to see all balances.`;
    }
    case "403002":
      return (
        def.on403002 ??
        "This record has not been requested recently. Fetch it through a list or details endpoint first, then retry."
      );
    case "429":
      return "Rate limit exceeded (200 requests/minute per account). Wait a bit before retrying, and avoid parallel bursts.";
    case "500":
      return "Server error. Any credits charged by this request were refunded automatically. Retry later.";
    default:
      return "";
  }
}

export function formatResult(result: ApiResult, def: Pick<ToolDef, "on403002">, ctx: ToolContext): CallToolResult {
  const credits = creditsLine(result);
  if (Number(result.code) !== 200) {
    const hint = errorHint(result, def);
    const text = [`Error ${result.code}: ${result.message}`, hint, credits].filter(Boolean).join("\n");
    return { isError: true, content: [{ type: "text", text }] };
  }
  const data = slim(result.data, ctx.includeImages);
  const parts = [JSON.stringify(data ?? null)];
  if (credits) parts.push(credits);
  return { content: [{ type: "text", text: parts.join("\n\n") }] };
}

export function registerTools(server: McpServer, defs: ToolDef[], ctx: ToolContext): void {
  for (const def of defs) {
    server.registerTool(
      def.name,
      {
        title: def.title,
        description: def.description,
        inputSchema: def.input,
        annotations: {
          title: def.title,
          readOnlyHint: def.readOnly,
          destructiveHint: def.readOnly ? false : (def.destructive ?? false),
          idempotentHint: def.readOnly ? true : (def.idempotent ?? false),
          openWorldHint: true,
        },
      },
      (async (args: Record<string, unknown>) => {
        try {
          const result = await def.run(args as never, ctx);
          return formatResult(result, def, ctx);
        } catch (err) {
          const message = err instanceof InputError ? err.message : `Unexpected error: ${String(err)}`;
          return { isError: true, content: [{ type: "text", text: message }] };
        }
      }) as never,
    );
  }
}
