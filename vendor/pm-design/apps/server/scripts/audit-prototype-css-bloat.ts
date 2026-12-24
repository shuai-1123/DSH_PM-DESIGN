import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { dedupeExactPrototypeCssRules } from "../src/prototypeSanitize.js";
import { pruneImpossiblePrototypeCss } from "../src/prototypeCssReachability.js";

const dbPath = process.argv[2];
const outputDir = process.argv[3];
const writeCurrent = process.argv.includes("--write-current");
if (!dbPath || !outputDir) {
  throw new Error("用法：tsx audit-prototype-css-bloat.ts <sqlite> <输出目录>");
}

fs.mkdirSync(outputDir, { recursive: true });
const db = new Database(dbPath, { readonly: true, fileMustExist: true });
const rows = db.prepare(`
  SELECT p.id, p.name, d.revision, d.content
  FROM documents d JOIN projects p ON p.id=d.project_id
  WHERE d.type='prototype' AND length(d.content) >= 256000
  ORDER BY length(d.content) DESC
`).all() as Array<{id:string;name:string;revision:number;content:string}>;

const report = rows.map(row => {
  if (writeCurrent) fs.writeFileSync(path.join(outputDir, `${row.id}.current.html`), row.content);
  const pruned = pruneImpossiblePrototypeCss(row.content);
  const candidate = dedupeExactPrototypeCssRules(pruned);
  const removed = row.content.length - candidate.length;
  const changed = removed > 0;
  let repeated = candidate;
  for (let pass = 0; pass < 20; pass++) {
    repeated = dedupeExactPrototypeCssRules(pruneImpossiblePrototypeCss(repeated));
  }
  const idempotent = repeated === candidate;
  if (changed) {
    fs.writeFileSync(path.join(outputDir, `${row.id}.before.html`), row.content);
    fs.writeFileSync(path.join(outputDir, `${row.id}.candidate.html`), candidate);
  }
  return {
    id: row.id,
    name: row.name,
    revision: row.revision,
    beforeChars: row.content.length,
    afterChars: candidate.length,
    removedChars: removed,
    reductionPercent: Number((removed / row.content.length * 100).toFixed(2)),
    changed,
    idempotent,
  };
});
db.close();
fs.writeFileSync(path.join(outputDir, "audit.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
