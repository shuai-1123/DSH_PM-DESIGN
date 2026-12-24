import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import express, { Router } from "express";
import {
  DATA_DIR,
  PUBLIC_SHARE_BASE_URL,
  SHARE_PUBLISH_SECRET,
} from "./config.js";

const imageDir = path.join(DATA_DIR, "article-media");
const mimeExtensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

function authorized(value: string) {
  if (!SHARE_PUBLISH_SECRET || !value) return false;
  const expected = Buffer.from(SHARE_PUBLISH_SECRET);
  const received = Buffer.from(value);
  return expected.length === received.length && crypto.timingSafeEqual(expected, received);
}

function matchesSignature(buffer: Buffer, mime: string) {
  if (mime === "image/jpeg") return buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (mime === "image/png") return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (mime === "image/webp") return buffer.length > 12 && buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP";
  if (mime === "image/gif") return ["GIF87a", "GIF89a"].includes(buffer.subarray(0, 6).toString("ascii"));
  return false;
}

function publicBase(req: express.Request) {
  if (PUBLIC_SHARE_BASE_URL) return PUBLIC_SHARE_BASE_URL.replace(/\/$/, "");
  const host = req.get("x-forwarded-host") || req.get("host") || "localhost";
  const protocol = req.get("x-forwarded-proto") || (host.includes("localhost") ? "http" : "https");
  return `${protocol}://${host}`.replace(/\/$/, "");
}

export const mediaRouter = Router();

mediaRouter.post(
  "/images",
  express.raw({ type: () => true, limit: "10mb" }),
  (req, res) => {
    const key = String(req.get("x-share-publish-key") || "").trim();
    if (!authorized(key)) return res.status(401).json({ error: "上传凭证无效。" });
    const mime = String(req.get("content-type") || "").split(";")[0].trim().toLowerCase();
    const extension = mimeExtensions[mime];
    const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (!extension) return res.status(415).json({ error: "仅支持 JPG、PNG、WebP 和 GIF 图片。" });
    if (!body.length || body.length > 10 * 1024 * 1024) return res.status(413).json({ error: "图片大小需在 10 MB 以内。" });
    if (!matchesSignature(body, mime)) return res.status(415).json({ error: "图片内容与文件格式不匹配。" });

    fs.mkdirSync(imageDir, { recursive: true });
    const articleId = String(req.get("x-article-id") || "article").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48) || "article";
    const filename = `${articleId}-${Date.now()}-${crypto.randomUUID()}.${extension}`;
    fs.writeFileSync(path.join(imageDir, filename), body, { flag: "wx" });
    const url = `${publicBase(req)}/api/media/images/${filename}`;
    return res.status(201).json({ url });
  },
);

mediaRouter.get("/images/:filename", (req, res) => {
  const filename = String(req.params.filename || "");
  if (!/^[a-zA-Z0-9_-]+\.(?:jpg|png|webp|gif)$/.test(filename)) return res.status(404).end();
  const filePath = path.join(imageDir, filename);
  if (!fs.existsSync(filePath)) return res.status(404).end();
  res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  res.setHeader("X-Content-Type-Options", "nosniff");
  return res.sendFile(filePath);
});
