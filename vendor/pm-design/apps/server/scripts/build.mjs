import './generate-message-triage-skill.mjs';
import './generate-official-skills.mjs';
import {preferSourceTypescriptEsbuild} from '../../../scripts/source-resolution.mjs';
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const here = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(here, "..");
const outDir = path.join(serverRoot, "dist");

fs.rmSync(outDir, { recursive: true, force: true });

await build({plugins:[preferSourceTypescriptEsbuild()],
  entryPoints: [path.join(serverRoot, "src/index.ts")],
  outfile: path.join(outDir, "index.js"),
  bundle: true,
  platform: "node",
  target: "node20",
  format: "esm",
  packages: "external",
  sourcemap: true,
  logLevel: "info",
});
