import { decodeKnowledgeImage } from './knowledgeImages.js';

export function validateNotionImageUrl(value: unknown): URL {
  if (typeof value !== 'string' || value.length > 16000) throw new Error('图片链接无效');
  const url = new URL(value);
  const host = url.hostname.toLowerCase();
  const allowed = ['notion.so', 'notion.site', 'notion-static.com', 'notionusercontent.com']
    .some(domain => host === domain || host.endsWith('.' + domain)) ||
    host === 'prod-files-secure.s3.us-west-2.amazonaws.com';
  if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443') || !allowed) {
    throw new Error('此图片链接不支持直接导入，请在 Notion 中复制图片本身，或下载后上传');
  }
  return url;
}

export async function downloadNotionImage(value: unknown) {
  let url = validateNotionImageUrl(value);
  const signal = AbortSignal.timeout(15000);
  for (let redirects = 0; redirects <= 4; redirects++) {
    const response = await fetch(url, { redirect: 'manual', signal, headers: { Accept: 'image/png,image/jpeg,image/gif,image/webp' } });
    if ([301,302,303,307,308].includes(response.status)) {
      await response.body?.cancel();
      const location = response.headers.get('location');
      if (!location) break;
      url = validateNotionImageUrl(new URL(location, url).href);
      continue;
    }
    if (!response.ok || !response.body) {
      await response.body?.cancel();
      throw new Error('Notion 图片链接已过期或需要登录，请重新复制图片，或下载后上传');
    }
    const max = 8 * 1024 * 1024;
    if (Number(response.headers.get('content-length')) > max) {
      await response.body.cancel();
      throw new Error('图片不能超过 8MB');
    }
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = []; let size = 0;
    try {
      while (true) {
        const {done, value: chunk} = await reader.read();
        if (done) break;
        size += chunk.length;
        if (size > max) throw new Error('图片不能超过 8MB');
        chunks.push(chunk);
      }
    } finally { await reader.cancel(); }
    const bytes = Buffer.concat(chunks);
    // Notion storage can serve application/octet-stream; validate the bytes.
    for (const mime of ['png','jpeg','gif','webp']) {
      try { return decodeKnowledgeImage(`data:image/${mime};base64,${bytes.toString('base64')}`); } catch { /* Try next signature. */ }
    }
    throw new Error('链接未返回有效图片，请复制图片本身或下载后上传');
  }
  throw new Error('图片链接跳转过多，请下载后上传');
}
