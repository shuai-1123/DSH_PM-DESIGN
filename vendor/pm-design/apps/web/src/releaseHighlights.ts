export type ReleaseHighlight = { id: string; category: string; title: string; description: string; imageUrl: string };
export const newReleaseHighlight = (): ReleaseHighlight => ({ id: crypto.randomUUID(), category: '新增', title: '', description: '', imageUrl: '' });
export function legacyReleaseHighlights(notes: string): ReleaseHighlight[] {
  return notes.trim() ? [{ id: 'legacy-notes', category: '更新', title: '本次更新内容', description: notes.trim(), imageUrl: '' }] : [];
}
export function safeReleaseImage(url: string): string {
  return /^https:\/\/[^\s]+$|^data:image\/(png|jpeg|webp|gif);base64,[a-zA-Z0-9+/=]+$/.test(url) ? url : '';
}
