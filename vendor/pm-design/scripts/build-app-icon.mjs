#!/usr/bin/env node
/**
 * 按 macOS Big Sur+ 图标网格生成应用图标：
 * - 画布 1024×1024
 * - 居中圆角板 824×824（四周各留 100px，避免 Dock/启动台里显得比别的 App 大）
 * - 圆角半径约 185.4
 * - 官方风格投影（模糊 28、下移 12、黑色 50%）
 *
 * 源图：apps/desktop/build/icon-square.png（直角满幅设计稿）
 * 用法：pnpm build:app-icon
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const buildDir = path.join(ROOT, "apps", "desktop", "build");
const squarePath = path.join(buildDir, "icon-square.png");
const pngPath = path.join(buildDir, "icon.png");

const sourcePng = fs.existsSync(squarePath) ? squarePath : pngPath;
if (!fs.existsSync(sourcePng)) {
  console.error("缺少", sourcePng);
  process.exit(1);
}

const py = `
from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path

build = Path(${JSON.stringify(buildDir)})
src = Image.open(${JSON.stringify(sourcePng)}).convert("RGBA").resize((1024, 1024), Image.Resampling.LANCZOS)

SIZE = 1024
PLATE = 824
MARGIN = (SIZE - PLATE) // 2
RADIUS = 185.4
INNER_PAD = 0
SHADOW_BLUR = 28
SHADOW_Y = 12
SHADOW_OPACITY = 0.50

mask = Image.new("L", (PLATE, PLATE), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, PLATE - 1, PLATE - 1], radius=RADIUS, fill=255)

inner = PLATE - INNER_PAD * 2
plate_img = Image.new("RGBA", (PLATE, PLATE), (0, 0, 0, 255))
rgb = src.convert("RGB").resize((inner, inner), Image.Resampling.LANCZOS)
plate_img.paste(rgb, (INNER_PAD, INNER_PAD))

plate_rgba = Image.new("RGBA", (PLATE, PLATE), (0, 0, 0, 0))
plate_rgba.paste(plate_img, (0, 0))
plate_rgba.putalpha(mask)

shadow_mask = Image.new("L", (SIZE, SIZE), 0)
sm = Image.new("L", (PLATE, PLATE), 0)
ImageDraw.Draw(sm).rounded_rectangle([0, 0, PLATE - 1, PLATE - 1], radius=RADIUS, fill=int(255 * SHADOW_OPACITY))
shadow_mask.paste(sm, (MARGIN, MARGIN + SHADOW_Y))
shadow_mask = shadow_mask.filter(ImageFilter.GaussianBlur(radius=SHADOW_BLUR))
shadow_layer = Image.merge(
    "RGBA",
    (
        Image.new("L", (SIZE, SIZE), 0),
        Image.new("L", (SIZE, SIZE), 0),
        Image.new("L", (SIZE, SIZE), 0),
        shadow_mask,
    ),
)

canvas = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
canvas = Image.alpha_composite(canvas, shadow_layer)
canvas.paste(plate_rgba, (MARGIN, MARGIN), plate_rgba)
canvas.save(build / "icon.png")

prev = Image.new("RGBA", (SIZE, SIZE), (40, 50, 70, 255))
prev = Image.alpha_composite(prev, canvas)
prev.resize((256, 256), Image.Resampling.LANCZOS).save(build / "icon-preview-256.png")
print(f"macOS grid ok: plate={PLATE} margin={MARGIN} radius={RADIUS}")
`;

const pr = spawnSync("python3", ["-c", py], { encoding: "utf8" });
if (pr.status !== 0) {
  console.error(pr.stderr || pr.stdout);
  process.exit(pr.status || 1);
}
console.log((pr.stdout || "").trim());

// Standard packaging formats; Pillow preserves the macOS transparent margin.
const formats = spawnSync("python3", ["-c", `
from PIL import Image
from pathlib import Path
import base64
build = Path(${JSON.stringify(buildDir)})
im = Image.open(build / "icon.png").convert("RGBA")
im.save(build / "icon.icns", format="ICNS")
im.save(build / "icon.ico", format="ICO", sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])
b64 = base64.b64encode((build / "icon.png").read_bytes()).decode("ascii")
(build / "icon.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><image width="1024" height="1024" href="data:image/png;base64,' + b64 + '"/></svg>')
`], {encoding:"utf8"});
if (formats.status !== 0) { console.error(formats.stderr || formats.stdout); process.exit(formats.status || 1); }

const sizes = {
  "favicon-16.png": 16,
  "favicon-32.png": 32,
  "icon-192.png": 192,
  "icon-512.png": 512,
  "apple-touch-icon.png": 180,
};

function resize(dest, px) {
  const tmp = path.join(buildDir, `_tmp_${px}.png`);
  const r = spawnSync(
    "sips",
    ["-s", "format", "png", "-z", String(px), String(px), pngPath, "--out", tmp],
    { encoding: "utf8" },
  );
  if (r.status !== 0) throw new Error(r.stderr || "sips failed");
  fs.copyFileSync(tmp, dest);
  fs.unlinkSync(tmp);
}

for (const dir of [
  path.join(ROOT, "apps", "web", "public"),
  path.join(ROOT, "website", "public"),
]) {
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, px] of Object.entries(sizes)) {
    resize(path.join(dir, name), px);
  }
  fs.copyFileSync(path.join(buildDir, "icon.ico"), path.join(dir, "favicon.ico"));
  const svg = path.join(buildDir, "icon.svg");
  if (fs.existsSync(svg)) fs.copyFileSync(svg, path.join(dir, "icon.svg"));
}

console.log("已按 macOS 1024/824 网格生成 icon.icns，并同步 favicon");
