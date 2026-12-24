#!/usr/bin/env node
/**
 * 打一份可独立部署的分享主机压缩包（不含 node_modules）。
 * 用法：在仓库根目录 node scripts/pack-share-host.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "apps/share-server");
const OUT_DIR = path.join(ROOT, "release");
const NAME = "pm-design-share-host";
const STAGE = path.join(OUT_DIR, NAME);
const ZIP = path.join(OUT_DIR, `${NAME}.zip`);

function rm(p) {
  fs.rmSync(p, { recursive: true, force: true });
}

function copyDir(from, to, filter) {
  fs.mkdirSync(to, { recursive: true });
  for (const name of fs.readdirSync(from)) {
    if (filter && !filter(name)) continue;
    const a = path.join(from, name);
    const b = path.join(to, name);
    const st = fs.statSync(a);
    if (st.isDirectory()) copyDir(a, b, null);
    else fs.copyFileSync(a, b);
  }
}

rm(STAGE);
fs.mkdirSync(STAGE, { recursive: true });

// 完整构建 Viewer + Node 后端。必须把 dist 一并放进部署包，
// 否则直接覆盖目录时只会更新 public，PM2 仍会运行旧的 dist。
console.log("构建分享预览页与 Node 后端 …");
execSync("pnpm --filter @pm-design/share-server run build", {
  cwd: ROOT,
  stdio: "inherit",
});

// 源码与静态页
copyDir(
  path.join(SRC, "src"),
  path.join(STAGE, "src"),
  (name) => !/\.test\.[cm]?[jt]sx?$/i.test(name),
);
copyDir(path.join(SRC, "public"), path.join(STAGE, "public"));
copyDir(
  path.join(SRC, "dist"),
  path.join(STAGE, "dist"),
  (name) => !/\.test\.[cm]?[jt]sx?$/i.test(name),
);
fs.copyFileSync(
  path.join(SRC, "tsconfig.json"),
  path.join(STAGE, "tsconfig.json"),
);
fs.copyFileSync(
  path.join(SRC, ".env.example"),
  path.join(STAGE, ".env.example"),
);

// 独立 package.json（名字更直白；viewer 已预编译进 public，无需 vite）
const pkg = {
  name: "pm-design-share-host",
  version: "0.1.0",
  private: true,
  type: "module",
  description: "PM Design 轻量分享主机：只接收快照并展示只读原型/PRD",
  scripts: {
    dev: "tsx watch src/index.ts",
    build: "tsc",
    start: "node dist/index.js",
  },
  engines: { node: ">=20" },
  dependencies: {
    "better-sqlite3": "^11.8.1",
    cors: "^2.8.5",
    express: "^4.21.2",
    nanoid: "^5.1.0",
  },
  devDependencies: {
    "@types/better-sqlite3": "^7.6.12",
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.21",
    "@types/node": "^22.13.10",
    tsx: "^4.19.3",
    typescript: "^5.8.2",
  },
};
fs.writeFileSync(path.join(STAGE, "package.json"), JSON.stringify(pkg, null, 2) + "\n");

const readme = `# PM Design 分享主机（独立部署包）

本压缩包**只含分享能力**：接收桌面端/本机上传的快照，并提供只读预览页。  
不包含完整工作台、Hermes/Codex。

预览页与工作室使用**同一套影响范围算法**，原型为可点击交互（非静态图）。

## 环境

- Node.js 20+
- 建议用 pnpm（\`npm install -g pnpm\`）

## 部署步骤

1. 解压本目录到服务器
2. 复制配置：
   \`\`\`bash
   cp .env.example .env
   \`\`\`
3. 编辑 \`.env\`：
   \`\`\`bash
   SHARE_PORT=7460
   SHARE_PUBLISH_SECRET=自己定一串密钥
   PUBLIC_SHARE_BASE_URL=https://你的域名.com
   \`\`\`
4. 安装并启动：
   \`\`\`bash
   pnpm install --prod
   pnpm start
   \`\`\`
   压缩包已包含预编译的 \`dist/\` 与 \`public/\`，覆盖旧目录后无需再次编译，
   但必须重启 PM2/systemd，确保 Node 载入新的后端代码。
   开发调试可用：\`pnpm install && pnpm dev\`；修改源码后再执行 \`pnpm build\`。

5. 用 Nginx 把 \`https://你的域名\` 反代到 \`127.0.0.1:7460\`

## 本机 / 桌面端怎么连

打开 PM Design → 设置 → **远程分享服务器**：

- 分享服务器地址：\`https://你的域名.com\`
- 发布密钥：与 \`.env\` 里 \`SHARE_PUBLISH_SECRET\` **完全相同**

之后点「分享」会自动上传，链接为你的域名。

## 接口

- \`POST /api/share/publish\`（Header: \`X-Share-Publish-Key\`）
- \`GET /api/share/:token\`
- \`DELETE /api/share/:token\`
- \`GET /share/:token\` 只读页

## 数据

分享内容保存在本目录下 \`data/share-host.sqlite\`，请定期备份。
`;
fs.writeFileSync(path.join(STAGE, "README.md"), readme);

rm(ZIP);
execSync(`cd "${OUT_DIR}" && zip -r "${NAME}.zip" "${NAME}" -x "*.DS_Store"`, {
  stdio: "inherit",
});

const size = fs.statSync(ZIP).size;
console.log(`\n已生成：${ZIP}`);
console.log(`大小：${(size / 1024).toFixed(1)} KB`);
console.log(`解压目录示例：${STAGE}`);

// 同步到桌面，方便上传到分享服务器
const desktopZip = path.join(
  process.env.HOME || "",
  "Desktop",
  `${NAME}.zip`,
);
try {
  if (process.env.HOME) {
    fs.copyFileSync(ZIP, desktopZip);
    console.log(`已复制到桌面：${desktopZip}`);
  }
} catch (err) {
  console.warn(
    "复制到桌面失败（可忽略）：",
    err instanceof Error ? err.message : err,
  );
}
