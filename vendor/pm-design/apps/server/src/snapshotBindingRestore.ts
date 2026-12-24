import type {ScopeBinding} from './scopeBindings.js';

/** Older snapshot writers omitted manual-page payload fields. Absence is not
 * an intentional blank; retain the matching current payload by stable scope ID. */
export function restoreSnapshotBindings(snapshot: ScopeBinding[], current: ScopeBinding[]): ScopeBinding[] {
  const byId = new Map(current.map(binding => [binding.scopeId, binding]));
  return snapshot.map(binding => {
    const previous = byId.get(binding.scopeId);
    const omitted = !Object.prototype.hasOwnProperty.call(binding, 'pageKind') &&
      !Object.prototype.hasOwnProperty.call(binding, 'pageContent');
    if (!omitted) return binding;
    const manual = /^page-manual-(?:background|flowchart|mindmap|board)-/.test(binding.scopeId) ||
      ['background', 'flowchart', 'mindmap', 'board'].includes(previous?.pageKind || '');
    if (!manual) return binding;
    if (!previous?.pageKind || typeof previous.pageContent !== 'string') {
      throw new Error('该旧快照未包含「' + binding.title + '」的页面资料，请选择完整快照恢复；当前数据未更改');
    }
    return {...binding, pageKind: previous.pageKind, pageContent: previous.pageContent, assetKey: previous.assetKey};
  });
}
