#!/usr/bin/env node
// Build WorkBuddy upload packages into dist-workbuddy/:
//   etshop-etsy-connector.zip  connector (connector-meta.json, mcp.json, token-schema.json, icon, skills/)
//   skills/<name>.zip          one zip per skill for the Skill market, with WorkBuddy frontmatter injected
// The SKILL.md files in skills/ stay spec-clean; WorkBuddy-only fields live in workbuddy/skills-meta.json.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "dist-workbuddy");
const meta = JSON.parse(readFileSync(join(root, "workbuddy/skills-meta.json"), "utf8"));
const skillNames = readdirSync(join(root, "skills"), { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);

const missing = skillNames.filter((n) => !meta.skills[n]);
if (missing.length) throw new Error(`workbuddy/skills-meta.json is missing: ${missing.join(", ")}`);

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "skills"), { recursive: true });

const zip = (cwd, target, entry) => execFileSync("zip", ["-qrX", target, entry, "-x", "*.DS_Store"], { cwd });
const yamlList = (items) => items.map((s) => `  - ${JSON.stringify(s)}`).join("\n");

// 1. Connector package
const conn = join(out, "etshop-etsy-connector");
cpSync(join(root, "workbuddy/connector"), conn, { recursive: true });
cpSync(join(root, "skills"), join(conn, "skills"), { recursive: true });
const connMeta = JSON.parse(readFileSync(join(conn, "connector-meta.json"), "utf8"));
const pkgVersion = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version;
if (connMeta.version !== pkgVersion) throw new Error(`connector-meta.json version ${connMeta.version} != package.json ${pkgVersion}`);
const mcpArgs = Object.values(JSON.parse(readFileSync(join(conn, "mcp.json"), "utf8")).mcpServers)[0].args;
if (!mcpArgs.includes(`@etshop/mcp-server@${pkgVersion}`)) throw new Error(`mcp.json must pin @etshop/mcp-server@${pkgVersion} (WorkBuddy rejects unpinned versions)`);
zip(out, "etshop-etsy-connector.zip", "etshop-etsy-connector");

// 2. Skill market packages
const staging = join(out, "skills-staging");
for (const name of skillNames) {
  const m = meta.skills[name];
  const dir = join(staging, name);
  cpSync(join(root, "skills", name), dir, { recursive: true });
  const file = join(dir, "SKILL.md");
  const src = readFileSync(file, "utf8");
  const match = src.match(/^---\n([\s\S]*?)\n---\n/);
  if (!match) throw new Error(`${name}: SKILL.md has no frontmatter`);
  const extra = [
    `display_name: ${JSON.stringify(m.display_name)}`,
    `display_name_en: ${JSON.stringify(m.display_name_en)}`,
    `description_zh: ${JSON.stringify(m.description_zh)}`,
    `description_en: ${JSON.stringify(m.description_en)}`,
    `examples_zh:\n${yamlList(m.examples_zh)}`,
    `examples_en:\n${yamlList(m.examples_en)}`,
    `version: ${JSON.stringify(meta.version)}`,
    `author: ${JSON.stringify(meta.author)}`,
  ].join("\n");
  writeFileSync(file, `---\n${match[1]}\n${extra}\n---\n${src.slice(match[0].length)}`);
  zip(staging, join(out, "skills", `${name}.zip`), name);
}
rmSync(staging, { recursive: true, force: true });

console.log(`Built ${join("dist-workbuddy", "etshop-etsy-connector.zip")} and ${skillNames.length} skill zips in dist-workbuddy/skills/`);
if (!existsSync(join(conn, "icon.png")) && !existsSync(join(conn, "icon.svg"))) throw new Error("connector icon missing");
