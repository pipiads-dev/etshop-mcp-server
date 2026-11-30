import type { ToolDef } from "../tooling.js";
import { accountTools } from "./account.js";
import { keywordTools } from "./keyword.js";
import { monitorTools } from "./monitor.js";
import { productTools } from "./product.js";
import { shopTools } from "./shop.js";

export const allTools = [...accountTools, ...shopTools, ...productTools, ...keywordTools, ...monitorTools] as unknown as ToolDef[];
