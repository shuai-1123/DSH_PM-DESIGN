import {shareExpiry,shareHasPassword} from './shareAccess.js';
import cors from "cors";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import {
  PORT,
  PUBLIC_DIR,
  PUBLIC_SHARE_BASE_URL,
  SHARE_PUBLISH_SECRET,
  logEnvDiagnostics,
} from "./config.js";
import { getDb, initDb } from "./db.js";
import { mediaRouter } from "./media.js";
import { shareRouter } from "./routes.js";

initDb();

const app = express();
app.use(cors());
app.use(express.json({ limit: "64mb" }));

app.use("/api/share", shareRouter);
app.use("/api/media", mediaRouter);

app.use(express.static(PUBLIC_DIR));

function escapeHtmlAttr(s: string) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function publicBaseFromReq(req: express.Request): string {
  if (PUBLIC_SHARE_BASE_URL) return PUBLIC_SHARE_BASE_URL.replace(/\/$/, "");
  const host = req.get("x-forwarded-host") || req.get("host") || "localhost";
  const proto =
    req.get("x-forwarded-proto") ||
    (String(host).includes("localhost") ? "http" : "https");
  return `${proto}://${host}`.replace(/\/$/, "");
}

/** 按需求名注入标题 / OG / 图标，方便微信等链接卡片展示 */
function renderShareHtml(req: express.Request, token: string): string {
  const templatePath = path.join(PUBLIC_DIR, "share.html");
  let html = fs.readFileSync(templatePath, "utf8");
  let projectName = "";
  let projectDescription = "";
  try {
    const row = getDb()
      .prepare(
        `SELECT project_name as projectName,
                project_description as projectDescription,
                enabled
         FROM share_snapshots WHERE token = ?`,
      )
      .get(token) as
      | {
          projectName?: string;
          projectDescription?: string;
          enabled?: number;
        }
      | undefined;
    if (row?.enabled && !shareHasPassword(getDb(),token) && (!shareExpiry(getDb(),token) || Date.parse(shareExpiry(getDb(),token)!) > Date.now())) {
      projectName = String(row.projectName || "").trim();
      projectDescription = String(row.projectDescription || "").trim();
    }
  } catch {
    /* 库异常时仍返回默认页 */
  }
  const title = projectName
    ? `${projectName} · PM Design`
    : "分享预览 · PM Design";
  const description =
    projectDescription ||
    (projectName
      ? `查看「${projectName}」的产品设计分享`
      : "PM Design 产品设计分享");
  const base = publicBaseFromReq(req);
  const ogImage = `${base}/icon-192.png`;
  return html
    .replaceAll("__SHARE_TITLE__", escapeHtmlAttr(title))
    .replaceAll("__SHARE_DESCRIPTION__", escapeHtmlAttr(description))
    .replaceAll("__SHARE_OG_IMAGE__", escapeHtmlAttr(ogImage));
}

app.get("/share/:token", (req, res) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  const token = String(req.params.token || "").trim();
  try {
    res.send(renderShareHtml(req, token));
  } catch {
    // 模板异常时仍尽量不要把占位符原样吐给浏览器
    try {
      const raw = fs.readFileSync(path.join(PUBLIC_DIR, "share.html"), "utf8");
      res.send(
        raw
          .replaceAll("__SHARE_TITLE__", "分享预览 · PM Design")
          .replaceAll("__SHARE_DESCRIPTION__", "PM Design 产品设计分享")
          .replaceAll(
            "__SHARE_OG_IMAGE__",
            `${publicBaseFromReq(req)}/icon-192.png`,
          ),
      );
    } catch {
      res.status(500).send("分享页不可用");
    }
  }
});

app.get("/", (_req, res) => {
  res.type("html").send(`<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>PM Design 分享主机</title>
  <link rel="stylesheet" href="/share.css" />
</head>
<body class="home">
  <main>
    <h1>PM Design 分享主机</h1>
    <p>本服务只负责接收分享快照，并提供只读查看页。</p>
    <p>发布接口：<code>POST /api/share/publish</code></p>
    <p>查看页面：<code>/share/&lt;token&gt;</code></p>
    <p class="meta">发布功能：${SHARE_PUBLISH_SECRET ? "已启用" : "未配置 SHARE_PUBLISH_SECRET"}</p>
  </main>
</body>
</html>`);
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`[share-host] http://0.0.0.0:${PORT} （本机可用 http://127.0.0.1:${PORT}）`);
  logEnvDiagnostics();
  console.log(
    `[share-host] 发布密钥：${SHARE_PUBLISH_SECRET ? "已配置" : "未配置（无法上传）"}`,
  );
});
