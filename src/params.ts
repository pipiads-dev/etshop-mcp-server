import { z } from "zod";

/** Default page size for charged list endpoints. Lower than the API default (20) so agents don't burn credits by accident. */
export const DEFAULT_CHARGED_PAGE_SIZE = 10;

export const productTypeEnum = z.enum(["Handmade", "Digital", "Vintage", "Customizable", "Others"]);
export const direction = z.enum(["desc", "asc"]).optional().describe("Sort direction. Default `desc`.");

export const page = z.coerce.number().int().min(1).optional().describe("Page number, starting at 1. Default 1.");

export const pageSize = (defaultSize: number, charged: boolean) =>
  z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .optional()
    .describe(
      charged
        ? `Records per page (1-100). Default ${defaultSize}. Each returned record costs 1 Credit, so request only what you need.`
        : `Records per page (1-100). Default ${defaultSize}.`,
    );

/** Integer restricted to a set of values. Emitted as a plain integer in JSON Schema (widest client compatibility). */
export const intChoice = (values: number[], desc: string) =>
  z.coerce
    .number()
    .int()
    .refine((v) => values.includes(v), { message: `Must be one of ${values.join(", ")}` })
    .describe(desc);

export const id = (what: string) => z.coerce.number().int().positive().describe(what);

/** A list of strings accepted either as an array or a comma-separated string; sent to the API comma-separated. */
export const stringList = (desc: string) =>
  z.union([z.array(z.string()), z.string()]).optional().describe(`${desc} Pass an array or a comma-separated string.`);

export const ymd = (desc: string) =>
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the format YYYY-MM-DD")
    .optional()
    .describe(`${desc} Format YYYY-MM-DD.`);

/** Unix-seconds timestamp; also accepts a date string so the model doesn't have to compute timestamps. */
export const timeInput = (desc: string, tz = "UTC") =>
  z
    .union([z.number().int(), z.string()])
    .optional()
    .describe(`${desc} Accepts a Unix timestamp in seconds, or a date like "2026-11-01" (interpreted as 00:00 ${tz}).`);

export function joinList(v: string[] | string | undefined): string | undefined {
  if (v === undefined) return undefined;
  const parts = (Array.isArray(v) ? v : v.split(",")).map((s) => s.trim()).filter(Boolean);
  return parts.length ? parts.join(",") : undefined;
}

export function flag(v: boolean | undefined): number | undefined {
  return v === undefined ? undefined : v ? 1 : 0;
}

/** Convert a time input to Unix seconds. `offsetHours` is the timezone a bare date is interpreted in (e.g. 8 for UTC+8). */
export function toUnixSeconds(v: number | string | undefined, offsetHours = 0): number | undefined {
  if (v === undefined || v === "") return undefined;
  if (typeof v === "number") return v > 1e12 ? Math.floor(v / 1000) : v;
  const s = v.trim();
  if (/^\d+$/.test(s)) return toUnixSeconds(Number(s), offsetHours);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (m) {
    return Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 1000) - offsetHours * 3600;
  }
  const ms = Date.parse(s);
  if (Number.isNaN(ms)) throw new InputError(`Invalid time value "${v}". Use Unix seconds or YYYY-MM-DD.`);
  return Math.floor(ms / 1000);
}

/** Builds `{prefix}_start` / `{prefix}_end` numeric range filters. */
export function range(prefix: string, label: string, integer = true) {
  const num = integer ? z.coerce.number().int().min(0) : z.coerce.number().min(0);
  return {
    [`${prefix}_start`]: num.optional().describe(`Minimum ${label}.`),
    [`${prefix}_end`]: num.optional().describe(`Maximum ${label}.`),
  } as Record<string, z.ZodOptional<z.ZodNumber>>;
}

export class InputError extends Error {}
