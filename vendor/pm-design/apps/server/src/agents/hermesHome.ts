import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DATA_DIR } from "../config.js";

/**
 * 为本产品对话单独准备一份 Hermes 家目录：
 * - 复用用户 ~/.hermes 的密钥 / 会话 / 技能（符号链接）
 * - 仅覆盖 config.yaml，强制打开思考过程与流式（不改用户自己的配置）
 */
export function ensureHermesChatHome(mode?: "light" | "full"): string | null {
  const realHome = path.join(os.homedir(), ".hermes");
  const realConfig = path.join(realHome, "config.yaml");
  if (!fs.existsSync(realConfig)) return null;

  const overlay = path.join(path.dirname(DATA_DIR), mode ? "hermes-chat-home-" + mode : "hermes-chat-home");
  try {
    fs.mkdirSync(overlay, { recursive: true });
  } catch {
    return null;
  }

  try {
    for (const ent of fs.readdirSync(realHome, { withFileTypes: true })) {
      if (ent.name === "config.yaml" || ent.name.startsWith("config.yaml.")) {
        continue;
      }
      const src = path.join(realHome, ent.name);
      const dst = path.join(overlay, ent.name);
      try {
        if (fs.existsSync(dst) || fs.lstatSync(dst).isSymbolicLink()) {
          // 已有链接/文件则保留，避免每次重链打断正在跑的会话
          continue;
        }
      } catch {
        /* dst 不存在，继续建链 */
      }
      try {
        fs.symlinkSync(src, dst);
      } catch {
        /* ignore single link failure */
      }
    }
  } catch {
    /* 目录扫描失败仍尽量写 config */
  }

  // 识图目录：保证真实 ~/.hermes/images 存在，且 overlay 能指到它
  // （若首次建 overlay 时还没有 images，之后复制的图 Hermes 会找不到）
  try {
    const imagesSrc = path.join(realHome, "images");
    fs.mkdirSync(imagesSrc, { recursive: true });
    const imagesDst = path.join(overlay, "images");
    let needLink = true;
    try {
      const st = fs.lstatSync(imagesDst);
      if (st.isSymbolicLink() || st.isDirectory()) needLink = false;
    } catch {
      needLink = true;
    }
    if (needLink) {
      try {
        fs.symlinkSync(imagesSrc, imagesDst);
      } catch {
        /* ignore */
      }
    }
  } catch {
    /* ignore */
  }

  try {
    const raw = fs.readFileSync(realConfig, "utf8");
    const patched = patchHermesReasoningForRun(patchHermesDisplayForChat(raw),mode);
    const target = path.join(overlay, "config.yaml");
    if (!fs.existsSync(target) || fs.readFileSync(target,"utf8") !== patched) fs.writeFileSync(target, patched, "utf8");
  } catch {
    return null;
  }

  return overlay;
}

/** 仅改 display 展示项：打开推理过程与流式，其它配置原样保留 */
export function patchHermesDisplayForChat(yamlText: string): string {
  let s = String(yamlText || "");
  if (/show_reasoning:\s*false\b/.test(s)) {
    s = s.replace(/show_reasoning:\s*false\b/g, "show_reasoning: true");
  } else if (!/^\s*show_reasoning:\s*/m.test(s) && /^display:\s*$/m.test(s)) {
    s = s.replace(/^display:\s*$/m, "display:\n  show_reasoning: true");
  }
  // 顶层 display.streaming（平台嵌套项若已是 true/false 一并打开无害）
  s = s.replace(
    /(^display:\n(?:[ \t]+.+\n)*?[ \t]+streaming:\s*)false\b/m,
    "$1true",
  );
  return s;
}

export function patchHermesReasoningForRun(yaml:string,mode?:"light"|"full"):string{
 if(!mode)return yaml;
 const effort=mode==="light"?"low":"high";
 let value=yaml.replace(/^([ \t]*reasoning_effort:[ \t]*).*$/gm,"$1"+effort);
 const agent=value.match(/^agent:[ \t]*\r?$/m);
 if(agent){
  const start=agent.index!+agent[0].length;
  const end=value.slice(start).search(/\n[^\s#]/);
  const section=value.slice(start,end<0?undefined:start+end);
  if(!/^\s+reasoning_effort:/m.test(section))value=value.slice(0,start)+"\n  reasoning_effort: "+effort+value.slice(start);
 }else if(!/^agent:/m.test(value))value+="\nagent:\n  reasoning_effort: "+effort+"\n";
 return value;
}
