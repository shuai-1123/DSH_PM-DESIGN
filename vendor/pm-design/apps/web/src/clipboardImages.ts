/**
 * 从粘贴事件里取出图片文件（截图 / 复制的图）。
 * 剪贴板里的文件常没有文件名，会补成「粘贴截图-….png」。
 */
export function collectClipboardImageFiles(
  e: Pick<ClipboardEvent, "clipboardData">,
): File[] {
  const cd = e.clipboardData;
  if (!cd) return [];

  const out: File[] = [];
  const stamp = Date.now();
  let idx = 0;

  const push = (file: File | null) => {
    if (!file) return;
    const isImage =
      /^image\//i.test(file.type) ||
      /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(file.name || "");
    if (!isImage) return;
    const name = String(file.name || "").trim();
    if (name) {
      out.push(file);
      return;
    }
    const ext = mimeToExt(file.type);
    idx += 1;
    out.push(
      new File([file], `粘贴截图-${stamp}-${idx}.${ext}`, {
        type: file.type || "image/png",
        lastModified: file.lastModified || stamp,
      }),
    );
  };

  const items = cd.items;
  if (items?.length) {
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      if (!item || item.kind !== "file") continue;
      if (item.type && !/^image\//i.test(item.type)) continue;
      push(item.getAsFile());
    }
  }

  if (!out.length && cd.files?.length) {
    for (const f of Array.from(cd.files)) {
      push(f);
    }
  }

  // Rich message copies can carry several embedded images without file items.
  // Never fetch arbitrary clipboard URLs or expose private attachment links.
  if (!out.length && typeof DOMParser !== "undefined") {
    const html = cd.getData?.("text/html") || "";
    if (html.length <= 32 * 1024 * 1024 && html.includes("data:image/")) {
      const document = new DOMParser().parseFromString(html, "text/html");
      for (const img of Array.from(document.querySelectorAll("img"))) {
        const match = /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(img.getAttribute("src") || "");
        if (!match || match[2].length > 28 * 1024 * 1024) continue;
        try {
          const bytes = Uint8Array.from(atob(match[2]), char => char.charCodeAt(0));
          push(new File([bytes], img.getAttribute("alt") || `粘贴截图-${stamp}-${out.length + 1}.${mimeToExt(match[1])}`, { type: match[1] }));
        } catch { /* Skip malformed embedded images. */ }
      }
    }
  }

  return out;
}

function mimeToExt(mime: string): string {
  const m = String(mime || "").toLowerCase();
  if (m.includes("jpeg") || m.includes("jpg")) return "jpg";
  if (m.includes("webp")) return "webp";
  if (m.includes("gif")) return "gif";
  if (m.includes("bmp")) return "bmp";
  if (m.includes("svg")) return "svg";
  return "png";
}
