export type ReleaseItem = { id: string; category: string; title: string; description: string; imageUrl: string };

export function validateReleaseItems(value: unknown): ReleaseItem[] {
  if (!Array.isArray(value) || !value.length || value.length > 30) throw new Error('请维护 1–30 条更新内容');
  const seen = new Set<string>();
  const items = value.map((raw, index) => {
    if (!raw || typeof raw !== 'object') throw new Error(`第 ${index + 1} 条更新内容格式错误`);
    const text = (key: string) => typeof raw[key] === 'string' ? raw[key].trim() : '';
    const item = { id: text('id') || `item-${index + 1}`, category: text('category') || '优化', title: text('title'), description: text('description'), imageUrl: text('imageUrl') };
    if (!item.title || item.title.length > 120) throw new Error(`第 ${index + 1} 条标题须为 1–120 字`);
    if (!item.description || item.description.length > 5000) throw new Error(`第 ${index + 1} 条说明须为 1–5000 字`);
    if (item.id.length > 100 || seen.has(item.id)) throw new Error('更新条目标识重复或过长');
    if (item.category.length > 20) throw new Error('分类不能超过 20 字');
    if (item.imageUrl && !/^https:\/\/[^\s]+$|^data:image\/(png|jpeg|webp|gif);base64,[a-zA-Z0-9+/=]+$/.test(item.imageUrl)) throw new Error('配图仅支持 HTTPS 地址或 PNG/JPEG/WebP/GIF 图片');
    if (item.imageUrl.length > 2_800_000) throw new Error('每张配图不能超过 2MB');
    seen.add(item.id);
    return item;
  });
  if (JSON.stringify(items).length > 12_000_000) throw new Error('本版本配图总量过大，请减少图片或压缩后重试');
  return items;
}

export function releaseItemsToNotes(items: ReleaseItem[]): string {
  return items.map((item, i) => `${i + 1}. 【${item.category}】${item.title}\n${item.description}`).join('\n\n');
}

export function readReleaseItems(json: string | undefined): ReleaseItem[] {
  try { return validateReleaseItems(JSON.parse(json || '[]')); } catch { return []; }
}
