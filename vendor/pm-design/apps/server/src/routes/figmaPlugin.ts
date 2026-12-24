import { Router } from "express";
import fs from "node:fs";
import path from "node:path";
import { authMiddleware } from "../auth.js";
import { ROOT } from "../config.js";
import { buildZipStore } from "../zipStore.js";

export const figmaPluginRouter = Router();
figmaPluginRouter.use(authMiddleware);

const PLUGIN_DIR = path.join(ROOT, "tools/figma-plugin-pm-design");

const PLUGIN_FILES = [
  "manifest.json",
  "code.js",
  "ui.html",
  "README.md",
  "vendor/html-to-figma-browser.js",
];

figmaPluginRouter.get("/info", (_req, res) => {
  const ok = fs.existsSync(path.join(PLUGIN_DIR, "manifest.json"));
  let name = "PM Design → Figma";
  try {
    const man = JSON.parse(
      fs.readFileSync(path.join(PLUGIN_DIR, "manifest.json"), "utf8"),
    ) as { name?: string };
    if (man.name) name = man.name;
  } catch {
    /* ignore */
  }
  res.json({
    available: ok,
    name,
    files: PLUGIN_FILES,
    importHint:
      "Figma → Plugins → Development → Import plugin from manifest… → 选解压后的 manifest.json",
  });
});

figmaPluginRouter.get("/download", (req, res) => {
  if (!fs.existsSync(path.join(PLUGIN_DIR, "manifest.json"))) {
    return res.status(404).json({
      error: "插件文件不存在，请确认仓库内 tools/figma-plugin-pm-design 完整",
    });
  }

  try {
    const entries: Array<{ name: string; data: Buffer }> = [];
    for (const rel of PLUGIN_FILES) {
      const full = path.join(PLUGIN_DIR, rel);
      if (!fs.existsSync(full)) {
        return res.status(404).json({ error: `缺少插件文件：${rel}` });
      }
      entries.push({
        name: `figma-plugin-pm-design/${rel}`,
        data: fs.readFileSync(full),
      });
    }
    const zip = buildZipStore(entries);
    res.setHeader("Content-Type", "application/zip");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="pm-design-figma-plugin.zip"',
    );
    res.send(zip);
  } catch (err) {
    console.error("[figma-plugin] zip failed", err);
    res.status(500).json({ error: "打包下载失败" });
  }
});
