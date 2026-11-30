import { z } from "zod";
import { defineTool } from "../tooling.js";
import { id } from "../params.js";

interface Category {
  id: number;
  name: string;
  children?: Category[] | null;
}

function prune(nodes: Category[], depth: number): Category[] {
  return nodes.map((n) => ({
    id: n.id,
    name: n.name,
    ...(depth > 1 && n.children?.length ? { children: prune(n.children, depth - 1) } : {}),
  }));
}

function findByName(nodes: Category[], q: string, path: string[] = [], out: { id: number; category_path: string }[] = []) {
  for (const n of nodes) {
    const p = [...path, n.name];
    if (n.name.toLowerCase().includes(q)) out.push({ id: n.id, category_path: p.join(" > ") });
    if (n.children?.length) findByName(n.children, q, p, out);
  }
  return out;
}

export const accountTools = [
  defineTool({
    name: "get_credits_balance",
    title: "Get Credits Balance",
    toolset: "account",
    description:
      "Get the remaining balance of all three Etshop credit types in one call: Credits (shop & product data), " +
      "Keyword Credits (keyword search) and Monitor Credits (shop monitoring). Free. Call this before large " +
      "research tasks to plan spending.",
    input: {},
    readOnly: true,
    run: (_args, { client }) => client.get("/v1/credits"),
  }),

  defineTool({
    name: "list_categories",
    title: "List Etsy Categories",
    toolset: "account",
    description:
      "Find Etsy category IDs to use as `categories` in search_products. Use `search` (e.g. \"linens\" or \"necklace\") to get " +
      "matching categories with their full path. That is the cheapest way to find an ID. Without `search` it returns " +
      "the category tree down to `max_depth` levels (default 2; the full 3-level tree is very large). Pass `shop_id` to " +
      "limit it to the categories a shop sells in. Free.",
    input: {
      search: z.string().optional().describe("Case-insensitive substring of a category name; returns flat {id, path} matches."),
      max_depth: z.coerce.number().int().min(1).max(3).optional().describe("Tree depth when not searching (1-3). Default 2."),
      shop_id: id("Optional Etsy shop ID; return only categories this shop has products in.").optional(),
    },
    readOnly: true,
    run: async (args, { client }) => {
      const res = await client.get("/v1/category", { shop_id: args.shop_id });
      const tree = (res.data as { data?: Category[] } | undefined)?.data;
      if (Number(res.code) !== 200 || !Array.isArray(tree)) return res;
      const q = args.search?.trim().toLowerCase();
      const data = q ? { matches: findByName(tree, q) } : { data: prune(tree, args.max_depth ?? 2) };
      return { ...res, data };
    },
  }),
];
