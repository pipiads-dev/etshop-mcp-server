export const DEFAULT_BASE_URL = "https://api.etshop.ai/open-api";
export const DASHBOARD_URL = "https://api.etshop.ai/dashboard";
export const DOCS_URL = "https://api.etshop.ai/doc";

export type CreditsType = "default" | "keyword_credits" | "monitor_credits";

export interface CreditsInfo {
  type: CreditsType | string;
  remaining_credits: number;
  consumed_credits: number;
  total_credits: number;
}

/** Envelope returned by every Etshop Open API endpoint (HTTP status is always 200; see `code`). */
export interface ApiResult {
  code: number;
  message: string;
  data?: unknown;
  credits?: CreditsInfo;
}

export type QueryValue = string | number | boolean | undefined | null;

export interface ClientOptions {
  apiKey?: string;
  baseUrl?: string;
  timeoutMs?: number;
  userAgent?: string;
  fetchImpl?: typeof fetch;
}

export class EtshopClient {
  readonly apiKey?: string;
  readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly userAgent: string;
  private readonly fetchImpl: typeof fetch;

  constructor(opts: ClientOptions = {}) {
    this.apiKey = opts.apiKey?.trim() || undefined;
    this.baseUrl = (opts.baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, "");
    this.timeoutMs = opts.timeoutMs ?? 30_000;
    this.userAgent = opts.userAgent ?? "etshop-mcp-server";
    this.fetchImpl = opts.fetchImpl ?? fetch;
  }

  get(path: string, query: Record<string, QueryValue> = {}): Promise<ApiResult> {
    const url = new URL(this.baseUrl + path);
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === "") continue;
      url.searchParams.set(key, typeof value === "boolean" ? (value ? "1" : "0") : String(value));
    }
    return this.request(url.toString(), { method: "GET" });
  }

  post(path: string, body: Record<string, unknown>): Promise<ApiResult> {
    const clean = Object.fromEntries(Object.entries(body).filter(([, v]) => v !== undefined));
    return this.request(this.baseUrl + path, { method: "POST", body: JSON.stringify(clean) });
  }

  private async request(url: string, init: RequestInit): Promise<ApiResult> {
    if (!this.apiKey) {
      return {
        code: 401,
        message:
          `ETSHOP_API_KEY is not set. Create an API key at ${DASHBOARD_URL} and pass it to the MCP server ` +
          `as the ETSHOP_API_KEY environment variable.`,
      };
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const res = await this.fetchImpl(url, {
        ...init,
        signal: controller.signal,
        headers: {
          Authorization: this.apiKey,
          Accept: "application/json",
          "Content-Type": "application/json",
          "User-Agent": this.userAgent,
        },
      });
      const text = await res.text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        return {
          code: res.status >= 400 ? res.status : 500,
          message: `Unexpected non-JSON response (HTTP ${res.status}): ${text.slice(0, 200)}`,
        };
      }
      if (parsed && typeof parsed === "object" && "code" in parsed) {
        return parsed as ApiResult;
      }
      return { code: res.ok ? 200 : res.status, message: res.ok ? "success" : `HTTP ${res.status}`, data: parsed };
    } catch (err) {
      const aborted = err instanceof Error && err.name === "AbortError";
      return {
        code: 500,
        message: aborted
          ? `Request timed out after ${this.timeoutMs / 1000}s.`
          : `Network error: ${err instanceof Error ? err.message : String(err)}`,
      };
    } finally {
      clearTimeout(timer);
    }
  }
}
