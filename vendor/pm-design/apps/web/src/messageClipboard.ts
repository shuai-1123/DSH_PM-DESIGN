import { apiUrl, getToken } from "./api";

export function messageClipboardParts(source: string) {
  const images: Array<{ filename: string; path: string; marker: string }> = [];
  // Accept only our own attachment paths, including escaped/angle-bracket variants.
  const body = source.replace(/\\?!\[((?:\\.|[^\]\\])*)\]\(<?(\/api\/projects\/[A-Za-z0-9_-]+\/attachments\/[A-Za-z0-9_-]+\/file)(?:\?[^\s<>)]*)?>?(?:\s+"[^"\n]*")?>?\)/g,
    (_match, filename: string, path: string) => {
      const marker = `\u0000PM_IMAGE_${images.length}\u0000`;
      images.push({ filename: filename.replace(/\\([\\\]])/g, "$1"), path, marker });
      return marker;
    });
  const text = images.reduce((value, item) => value.replace(item.marker, ""), body)
    .replace(/^【附件】\s*$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
  return { body, text: images.length ? text : source, images };
}

function escapeHtml(text: string) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function messageClipboardHtml(body: string, images: Array<{ marker: string; filename: string; dataUrl: string }>) {
  let html = escapeHtml(body.replace(/^【附件】\s*$/gm, ""));
  for (const image of images) {
    if (!/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(image.dataUrl)) throw new Error("图片格式暂不支持复制");
    html = html.replace(image.marker, `<img src="${image.dataUrl}" alt="${escapeHtml(image.filename)}" style="max-width:100%;height:auto" />`);
  }
  return `<div style="white-space:pre-wrap">${html}</div>`;
}

async function readImage(path: string) {
  const token = getToken();
  const response = await fetch(apiUrl(path), { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!response.ok) throw new Error("图片读取失败，请重新登录或重试");
  const blob = await response.blob();
  if (!/^image\/(png|jpeg|webp|gif)$/.test(blob.type)) throw new Error("图片格式暂不支持复制");
  if (blob.size > 20 * 1024 * 1024) throw new Error("图片过大，请单独下载后粘贴");
  return blob;
}

async function dataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("图片读取失败"));
    reader.readAsDataURL(blob);
  });
}

async function pngBlob(blob: Blob): Promise<Blob> {
  if (blob.type === "image/png") return blob;
  const bitmap = await createImageBitmap(blob);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width; canvas.height = bitmap.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("当前浏览器无法复制图片");
    context.drawImage(bitmap, 0, 0);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error("图片转换失败")), "image/png"));
  } finally { bitmap.close(); }
}

export async function copyMessageContent(text: string): Promise<void> {
  const parts = messageClipboardParts(text);
  if (!parts.images.length) {
    await navigator.clipboard.writeText(text);
    return;
  }
  if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") throw new Error("当前浏览器不支持复制图片，请使用图片下载功能");
  const prepared = Promise.all(parts.images.map(async item => {
    const blob = await readImage(item.path);
    return { ...item, blob, dataUrl: await dataUrl(blob) };
  }));
  const html = prepared.then(images => new Blob([messageClipboardHtml(parts.body, images)], { type: "text/html" }));
  const formats: Record<string, Blob | Promise<Blob>> = {
    "text/plain": new Blob([parts.text], { type: "text/plain" }), "text/html": html,
  };
  // Image-aware chat composers consume PNG; rich editors consume all images in HTML.
  if (parts.images.length === 1) formats["image/png"] = prepared.then(images => pngBlob(images[0].blob));
  // Initiate the write in the click handler, before asynchronous image loading.
  try {
    const write = navigator.clipboard.write([new ClipboardItem(formats)]);
    await Promise.all([write, ...Object.values(formats)]);
  } catch (error) {
    await Promise.allSettled(Object.values(formats));
    throw error;
  }
}
