import Database from "../server/node_modules/better-sqlite3/lib/index.js";
import {
  canonicalizePrototypeBuilderBlocks,
  builderBlocksLookCanonical,
  purgePrototypeChromeNoise,
  stripRedundantQueryActionButtonsFromHtml,
  repairComponentsPrototypeHtml,
} from "../src/scopeBuilder.ts";
import { sanitizePrototypeContent } from "../../server/src/prototypeSanitize.ts";

const db = new Database(
  "/Users/apple/Library/Application Support/PM-Design/data/pm-design.sqlite",
  { readonly: true },
);

function diff(a: string, b: string) {
  if (a === b) return "SAME";
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return {
    i,
    A: JSON.stringify(a.slice(Math.max(0, i - 20), i + 40)),
    B: JSON.stringify(b.slice(Math.max(0, i - 20), i + 40)),
    dA: a.length,
    dB: b.length,
  };
}

for (const pid of ["XmX7ybbe0ijPIJSMmJUAM", "l3KncazgQg116AAIDOwSM"]) {
  let html = (
    db
      .prepare(
        "select content from documents where project_id=? and type='prototype'",
      )
      .get(pid) as { content: string }
  ).content;
  console.log("\n===", pid, "start", html.length);
  for (let i = 0; i < 8; i++) {
    const purged = purgePrototypeChromeNoise(html);
    const repaired = repairComponentsPrototypeHtml(
      stripRedundantQueryActionButtonsFromHtml(purged),
    );
    const looks = builderBlocksLookCanonical(repaired);
    const canon = looks
      ? repaired
      : canonicalizePrototypeBuilderBlocks(repaired);
    const saved = sanitizePrototypeContent(canon);
    console.log({
      i,
      purge: purged !== html,
      repair: repaired !== purged,
      looks,
      didCanon: !looks,
      canonChanged: canon !== repaired,
      save: saved !== html,
      lens: [html.length, repaired.length, canon.length, saved.length],
    });
    if (saved !== html) console.log("diff", diff(html, saved));
    if (saved === html) {
      console.log("stable at", i);
      break;
    }
    html = saved;
  }
}
