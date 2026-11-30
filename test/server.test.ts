import { readFileSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { describe, expect, it } from "vitest";
import { createServer, parseToolsets, type ServerOptions } from "../src/server.js";
import { joinList, toUnixSeconds } from "../src/params.js";
import { slim } from "../src/tooling.js";
import { VERSION } from "../src/version.js";

type Call = { url: URL; method: string; body?: unknown; headers: Record<string, string> };

function mockFetch(responder: (call: Call) => unknown) {
  const calls: Call[] = [];
  const fetchImpl = (async (input: string | URL, init?: RequestInit) => {
    const call: Call = {
      url: new URL(String(input)),
      method: init?.method ?? "GET",
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
      headers: init?.headers as Record<string, string>,
    };
    calls.push(call);
    return new Response(JSON.stringify(responder(call)), { status: 200 });
  }) as typeof fetch;
  return { calls, fetchImpl };
}

async function connect(opts: ServerOptions) {
  const server = createServer(opts);
  const client = new Client({ name: "test", version: "0.0.0" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a), client.connect(b)]);
  return client;
}

const ok = (data: unknown, credits?: object) => ({ code: 200, message: "success", data, credits });
const text = (r: Awaited<ReturnType<Client["callTool"]>>) => (r.content as { text: string }[])[0].text;

describe("params", () => {
  it("converts dates and timestamps to unix seconds", () => {
    expect(toUnixSeconds("2026-11-01")).toBe(Date.UTC(2026, 10, 1) / 1000);
    expect(toUnixSeconds("2026-11-02", 8)).toBe(Date.UTC(2026, 10, 2) / 1000 - 8 * 3600);
    expect(toUnixSeconds(1767225600)).toBe(1767225600);
    expect(toUnixSeconds(1767225600000)).toBe(1767225600);
    expect(toUnixSeconds("1767225600")).toBe(1767225600);
    expect(() => toUnixSeconds("next tuesday")).toThrow();
  });

  it("joins lists", () => {
    expect(joinList(["a", " b "])).toBe("a,b");
    expect(joinList("a, b,,")).toBe("a,b");
    expect(joinList([])).toBeUndefined();
  });

  it("strips image and pagination-link fields deeply", () => {
    const v = { id: 1, image: "x", next_page_url: "u", best: [{ id: 2, images: ["y"] }] };
    expect(slim(v)).toEqual({ id: 1, best: [{ id: 2 }] });
    expect(slim(v, true)).toEqual({ id: 1, image: "x", best: [{ id: 2, images: ["y"] }] });
  });

  it("parses toolsets", () => {
    expect(parseToolsets(undefined)).toHaveLength(5);
    expect(parseToolsets("keyword")).toEqual(["account", "keyword"]);
    expect(() => parseToolsets("nope")).toThrow(/Unknown/);
  });

  it("version matches package.json", () => {
    expect(VERSION).toBe(JSON.parse(readFileSync("package.json", "utf8")).version);
  });
});

describe("server", () => {
  it("lists all tools with complete annotations", async () => {
    const client = await connect({ apiKey: "k" });
    const { tools } = await client.listTools();
    expect(tools.length).toBe(28);
    for (const t of tools) {
      expect(t.description!.length).toBeGreaterThan(40);
      const a = t.annotations!;
      expect(a.title).toBeTruthy();
      for (const k of ["readOnlyHint", "destructiveHint", "idempotentHint", "openWorldHint"] as const) {
        expect(typeof a[k], `${t.name}.${k}`).toBe("boolean");
      }
    }
    const byName = Object.fromEntries(tools.map((t) => [t.name, t]));
    expect(byName.add_shop_monitors.annotations!.readOnlyHint).toBe(false);
    expect(byName.stop_shop_monitors.annotations!.destructiveHint).toBe(true);
    expect(byName.search_shops.annotations!.readOnlyHint).toBe(true);
  });

  it("filters toolsets", async () => {
    const client = await connect({ apiKey: "k", toolsets: ["account", "keyword"] });
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual(
      ["get_credits_balance", "list_categories", "search_keyword", "get_keyword_analytics", "get_related_keywords", "get_keyword_products"].sort(),
    );
  });

  it("search_shops builds the query, defaults page_size to 10 and reports credits", async () => {
    const { calls, fetchImpl } = mockFetch(() =>
      ok({ data: [{ id: 1, name: "S", image: "img" }], page: { total_count: 1 } }, {
        type: "default",
        remaining_credits: 99,
        consumed_credits: 1,
        total_credits: 100,
      }),
    );
    const client = await connect({ apiKey: "secret", fetchImpl, baseUrl: "https://example.test/open-api/" });
    const r = await client.callTool({
      name: "search_shops",
      arguments: { name: ["linen", "bedding"], star_seller: true, product_type: ["Handmade"], country_code: "US,GB" },
    });
    expect(r.isError).toBeFalsy();
    const c = calls[0];
    expect(c.url.origin + c.url.pathname).toBe("https://example.test/open-api/v1/shop");
    expect(Object.fromEntries(c.url.searchParams)).toEqual({
      times: "2",
      name: "linen,bedding",
      star_seller: "1",
      product_type: "Handmade",
      country_code: "US,GB",
      page_size: "10",
    });
    expect(c.headers.Authorization).toBe("secret");
    expect(text(r)).toContain('"name":"S"');
    expect(text(r)).not.toContain("img");
    expect(text(r)).toContain("[Credits] consumed 1, remaining 99");
  });

  it("maps 403002 to an actionable hint", async () => {
    const { fetchImpl } = mockFetch(() => ({ code: 403002, message: "no permission" }));
    const client = await connect({ apiKey: "k", fetchImpl });
    const r = await client.callTool({ name: "get_keyword_analytics", arguments: { keyword: "wall art" } });
    expect(r.isError).toBe(true);
    expect(text(r)).toMatch(/search_keyword/);
  });

  it("returns a helpful error without an API key (but still lists tools)", async () => {
    const client = await connect({});
    const r = await client.callTool({ name: "get_credits_balance", arguments: {} });
    expect(r.isError).toBe(true);
    expect(text(r)).toMatch(/ETSHOP_API_KEY/);
  });

  it("get_related_keywords maps mode to type and drops irrelevant params", async () => {
    const { calls, fetchImpl } = mockFetch(() => ok({ list: [] }));
    const client = await connect({ apiKey: "k", fetchImpl });
    await client.callTool({ name: "get_related_keywords", arguments: { mode: "shop", shop_id: 42, keyword: "x", country: "US" } });
    expect(Object.fromEntries(calls[0].url.searchParams)).toEqual({ type: "4", shop_id: "42" });
  });

  it("get_related_keywords truncates long lists", async () => {
    const list = Array.from({ length: 120 }, (_, i) => ({ tag: "t" + i }));
    const { fetchImpl } = mockFetch(() => ok({ list }));
    const client = await connect({ apiKey: "k", fetchImpl });
    const r = await client.callTool({ name: "get_related_keywords", arguments: { mode: "shop", shop_id: 1 } });
    const data = JSON.parse(text(r));
    expect(data.list).toHaveLength(50);
    expect(data.total).toBe(120);
  });

  it("list_categories prunes depth and searches by name", async () => {
    const tree = [{ id: 1, name: "Home & Living", children: [{ id: 2, name: "Kitchen", children: [{ id: 3, name: "Cloth Napkins", children: null }] }] }];
    const { fetchImpl } = mockFetch(() => ok({ data: tree }));
    const client = await connect({ apiKey: "k", fetchImpl });
    const pruned = JSON.parse(text(await client.callTool({ name: "list_categories", arguments: { max_depth: 2 } })));
    expect(pruned).toEqual({ data: [{ id: 1, name: "Home & Living", children: [{ id: 2, name: "Kitchen" }] }] });
    const found = JSON.parse(text(await client.callTool({ name: "list_categories", arguments: { search: "napkin" } })));
    expect(found).toEqual({ matches: [{ id: 3, category_path: "Home & Living > Kitchen > Cloth Napkins" }] });
  });

  it("converts date inputs for trend tools and top sellers (UTC+8)", async () => {
    const { calls, fetchImpl } = mockFetch(() => ok({ data: [] }));
    const client = await connect({ apiKey: "k", fetchImpl });
    await client.callTool({ name: "get_shop_trend", arguments: { shop_id: 7, start_time: "2026-11-01", end_time: "2026-11-08" } });
    expect(calls[0].url.searchParams.get("start_time")).toBe(String(Date.UTC(2026, 10, 1) / 1000));
    await client.callTool({ name: "get_top_selling_shops", arguments: { times: 1, start_time: "2026-11-02" } });
    expect(calls[1].url.searchParams.get("start_time")).toBe(String(Date.UTC(2026, 10, 2) / 1000 - 8 * 3600));
  });

  it("manage_monitor_groups validates per-action fields and posts JSON", async () => {
    const { calls, fetchImpl } = mockFetch(() => ok({}));
    const client = await connect({ apiKey: "k", fetchImpl });
    const bad = await client.callTool({ name: "manage_monitor_groups", arguments: { action: "rename", group_name: "x" } });
    expect(bad.isError).toBe(true);
    expect(text(bad)).toMatch(/group_id/);
    await client.callTool({ name: "manage_monitor_groups", arguments: { action: "move", monitor_id: 5 } });
    expect(calls[0].method).toBe("POST");
    expect(calls[0].url.pathname).toBe("/open-api/v1/monitor/move-group");
    expect(calls[0].body).toEqual({ id: 5, move_id: null });
  });

  it("get_monitored_shop merges detail and growth", async () => {
    const { fetchImpl } = mockFetch((c) => ok(c.url.pathname.endsWith("detail") ? { name: "S" } : { sold_count_rate: 3 }));
    const client = await connect({ apiKey: "k", fetchImpl });
    const r = await client.callTool({ name: "get_monitored_shop", arguments: { shop_name: "S" } });
    expect(JSON.parse(text(r))).toEqual({ detail: { name: "S" }, growth: { sold_count_rate: 3 } });
  });
});
