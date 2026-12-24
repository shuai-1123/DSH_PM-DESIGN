import { newReleaseHighlight, safeReleaseImage, type ReleaseHighlight } from '../releaseHighlights';

export function ReleaseItemsEditor({ items, onChange, disabled, onError }: {
  items: ReleaseHighlight[]; onChange: (change: (previous: ReleaseHighlight[]) => ReleaseHighlight[]) => void;
  disabled: boolean; onError: (message: string) => void;
}) {
  function update(id: string, patch: Partial<ReleaseHighlight>) { onChange(previous => previous.map(item => item.id === id ? { ...item, ...patch } : item)); }
  function move(index: number, offset: number) {
    onChange(previous => {
      const next = [...previous];
      [next[index], next[index + offset]] = [next[index + offset], next[index]];
      return next;
    });
  }
  async function upload(id: string, file?: File) {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) { onError('请选择 PNG、JPG、WebP 或 GIF 图片'); return; }
    if (file.size > 2 * 1024 * 1024) { onError('每张配图不能超过 2MB'); return; }
    try {
      const imageUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(file);
      });
      update(id, { imageUrl }); onError('');
    } catch { onError('图片读取失败，请重新选择'); }
  }
  return <div className="release-items-editor">
    <div className="release-items-heading"><strong>更新内容 · {items.length} 条</strong><span className="meta">用户将按此顺序逐条查看</span></div>
    {items.map((item, index) => <fieldset key={item.id} className="release-item-editor" disabled={disabled}>
      <legend>第 {index + 1} 条</legend>
      <div className="release-item-tools"><button type="button" className="btn btn-ghost" disabled={disabled || index === 0} onClick={() => move(index, -1)} aria-label={`上移第 ${index + 1} 条`}>上移</button><button type="button" className="btn btn-ghost" disabled={disabled || index === items.length - 1} onClick={() => move(index, 1)} aria-label={`下移第 ${index + 1} 条`}>下移</button><button type="button" className="btn btn-ghost" disabled={disabled || items.length === 1} onClick={() => onChange(previous => previous.filter(x => x.id !== item.id))} aria-label={`删除第 ${index + 1} 条`}>删除</button></div>
      <div className="release-item-title-fields"><label className="field"><span>分类</span><input aria-label={`第 ${index + 1} 条分类`} value={item.category} maxLength={20} placeholder="新增 / 优化 / 修复" onChange={e => update(item.id, { category: e.target.value })} /></label>
      <label className="field"><span>标题</span><input aria-label={`第 ${index + 1} 条标题`} value={item.title} maxLength={120} placeholder="例如：原型预览支持多层弹窗" onChange={e => update(item.id, { title: e.target.value })} /></label></div>
      <label className="field"><span>详细说明</span><textarea aria-label={`第 ${index + 1} 条说明`} rows={3} maxLength={5000} value={item.description} placeholder="说明有哪些变化，以及用户如何使用" onChange={e => update(item.id, { description: e.target.value })} /></label>
      <div className="release-item-media"><label className="field"><span>配图（可选，最大 2MB）</span><input aria-label={`第 ${index + 1} 条配图`} type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e => { void upload(item.id, e.target.files?.[0]); e.target.value = ''; }} /></label>
      <label className="field"><span>或使用 HTTPS 图片地址</span><input aria-label={`第 ${index + 1} 条图片地址`} type="url" value={item.imageUrl.startsWith('data:') ? '' : item.imageUrl} placeholder={item.imageUrl.startsWith('data:') ? '已选择本地图片' : 'https://…'} onChange={e => update(item.id, { imageUrl: e.target.value })} /></label></div>
      {safeReleaseImage(item.imageUrl) && <div className="release-item-image-preview"><img src={safeReleaseImage(item.imageUrl)} alt={`第 ${index + 1} 条配图预览`} referrerPolicy="no-referrer" /><button type="button" className="btn" onClick={() => update(item.id, { imageUrl: '' })}>移除配图</button></div>}
    </fieldset>)}
    <button type="button" className="btn" disabled={disabled || items.length >= 30} onClick={() => onChange(previous => [...previous, newReleaseHighlight()])}>＋ 添加一条更新</button>
  </div>;
}
