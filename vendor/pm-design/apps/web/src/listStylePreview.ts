import type { StyleTokens } from './styleTokenSchema';

/** Prefer editable structure fields; old templates may only contain prose. */
export function listPreviewStructure(tokens: StyleTokens) {
  const spec = tokens['component.list.spec'] || {};
  const text = [spec.rule0, spec.rule1, spec.rule2, spec.notes].filter(Boolean).join('；');
  function flag(key: string, term: string) {
    if (spec[key] === 'true' || spec[key] === 'false') return spec[key] === 'true';
    const negative = new RegExp(`(?:不显示|不包含|不含|没有|无需|无|隐藏|取消)\\s*(?:${term})|(?:${term})\\s*(?:不显示|隐藏|关闭)`);
    const positive = new RegExp(term);
    return text.split(/[，,。；;\n]/).some(clause => positive.test(clause) && !negative.test(clause));
  }
  const inferred = /(?:列名|列顺序|数据列|表头)(?:依次)?(?:为|包括|包含|[:：])\s*([^。；;\n]+)/.exec(text)?.[1];
  const columns = (spec.columns || inferred || '').split(/[,，、|\n]/).map(s=>s.trim()).filter(s=>s && !/^(选择|选中|复选框|序号|操作)$/.test(s)).slice(0,16);
  const parsedHeight = Number.parseFloat(spec.rowHeight || /行高\s*(?:为|约|[:：])?\s*(\d+)/.exec(text)?.[1] || '');
  return {
    selection: flag('selection', '选择列|选中列|勾选列|复选框|多选框|checkbox'),
    index: flag('index', '序号列|序号|编号列'),
    pagination: flag('pagination', '分页|页码'),
    actions: flag('actions', '操作列|操作栏'),
    columns: columns.length ? columns : ['名称', '状态'],
    rowHeight: Number.isFinite(parsedHeight) ? Math.max(24,Math.min(120,parsedHeight)) : 40,
    inferred: !columns.length,
  };
}
