import {preferSourceTypescriptVite} from "../../scripts/source-resolution.mjs";
import path from "node:path";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * 分享预览页：与工作室共用 ShareStudioView。
 * 必须 production + define NODE_ENV，否则 IIFE 里会残留 process.env 导致白屏。
 */
export default defineConfig({
  plugins: [preferSourceTypescriptVite(), react(), {
    name: "share-viewer-content-version",
    apply: "build",
    closeBundle() {
      const publicDir = path.join(__dirname, "public");
      const templatePath = path.join(publicDir, "share.html");
      let template = fs.readFileSync(templatePath, "utf8");
      for (const file of ["share-app.js", "share-app.css"]) {
        const hash = createHash("sha256").update(fs.readFileSync(path.join(publicDir, file))).digest("hex").slice(0, 12);
        template = template.replace(new RegExp(`/${file.replace(".", "\\.")}(?:\\?v=[^"']*)?`, "g"), `/${file}?v=${hash}`);
      }
      fs.writeFileSync(templatePath, template);
    },
  }],
  // Shared web sources have historical emitted JS siblings; always use current TS.
  resolve: { extensions: [".ts", ".tsx", ".mjs", ".js", ".mts", ".jsx", ".json"] },
  publicDir: false,
  mode: "production",
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
  build: {
    emptyOutDir: false,
    outDir: path.join(__dirname, "public"),
    lib: {
      entry: path.join(__dirname, "viewer/main.tsx"),
      name: "PmShareViewer",
      formats: ["iife"],
      fileName: () => "share-app.js",
    },
    cssCodeSplit: false,
    minify: "esbuild",
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
        assetFileNames: "share-app.[ext]",
      },
    },
    target: "es2020",
  },
});
