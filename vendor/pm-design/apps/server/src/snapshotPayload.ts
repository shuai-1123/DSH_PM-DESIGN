/** Snapshot persistence must not use UI binding normalization: it is a lossless archive. */
export function readSnapshotBindings(json: string): {bindings: Record<string, any>[]; navOrder: string[]} {
  const value = JSON.parse(json);
  const bindings = Array.isArray(value) ? value :
    (value && typeof value === 'object' && !('bindings' in value) ? [] : value?.bindings);
  const navOrder = Array.isArray(value) ? [] : (value?.navOrder ?? []);
  if (!Array.isArray(bindings) || bindings.some(item => !item || typeof item !== 'object' || Array.isArray(item)) ||
      !Array.isArray(navOrder) || navOrder.some(item => typeof item !== 'string')) {
    throw new Error('无法记录快照：页面数据格式无效，未写入不完整快照');
  }
  return {bindings, navOrder};
}

/** Persisted guard also protects a shared database from an already-running old binary.
 * Only reject fields dropped from the exact current binding revision; do not invent
 * content for legacy source records that were already incomplete. */
export function installSnapshotWriteGuard(db: {exec(sql: string): unknown}): void {
  db.exec(`CREATE TRIGGER IF NOT EXISTS snapshot_binding_fields_insert_v1
    BEFORE INSERT ON project_snapshots
    WHEN EXISTS (
      SELECT 1 FROM scope_bindings s,
        json_each(CASE WHEN json_type(s.bindings_json) = 'array' THEN s.bindings_json
          ELSE json_extract(s.bindings_json, '$.bindings') END) original,
        json_each(NEW.snapshot_json, '$.bindings') captured
      WHERE s.project_id = NEW.project_id
        AND s.revision = json_extract(NEW.snapshot_json, '$.bindingsRevision')
        AND json_extract(original.value, '$.scopeId') = json_extract(captured.value, '$.scopeId')
        AND (
          (json_type(original.value, '$.pageKind') IS NOT NULL AND json_type(captured.value, '$.pageKind') IS NULL)
          OR (json_type(original.value, '$.pageContent') IS NOT NULL AND json_type(captured.value, '$.pageContent') IS NULL)
          OR (json_type(original.value, '$.assetKey') IS NOT NULL AND json_type(captured.value, '$.assetKey') IS NULL)
        )
    ) BEGIN SELECT RAISE(ABORT, 'Snapshot writer omitted page payload fields; update the writer'); END;`);
}

const pageFields = ['pageKind', 'pageContent', 'assetKey'] as const;
const own = (value: object, key: string) => Object.prototype.hasOwnProperty.call(value, key);
const stable = (value: any): string => JSON.stringify(value, (_key, item) =>
  item && typeof item === 'object' && !Array.isArray(item)
    ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]])) : item);
const core = (binding: Record<string, any>) => stable(Object.fromEntries(
  Object.entries(binding).filter(([key]) => !pageFields.includes(key as any))));

/** Caller must supply snapshots from the same project. No current-data fallback:
 * only a complete, unambiguous copy of the identical binding revision is evidence. */
export function repairSnapshotPageFields(target: any, candidates: any[]): any | null {
  if (!Array.isArray(target?.bindings) || !Number.isInteger(target.bindingsRevision)) return null;
  const donors = candidates.filter(item => item?.bindingsRevision === target.bindingsRevision && Array.isArray(item.bindings));
  let changed = false;
  const bindings = target.bindings.map((binding: Record<string, any>) => {
    if (pageFields.every(key => own(binding, key))) return binding;
    const matches = donors.flatMap(item => item.bindings).filter((item: Record<string, any>) =>
      item.scopeId === binding.scopeId && core(item) === core(binding) &&
      ['background', 'flowchart', 'mindmap', 'board'].includes(item.pageKind) && typeof item.pageContent === 'string' &&
      pageFields.every(key => own(item, key)) &&
      pageFields.every(key => !own(binding, key) || stable(binding[key]) === stable(item[key])));
    if (!matches.length || new Set(matches.map((item: Record<string, any>) => stable(pageFields.map(key => item[key])))).size !== 1) return binding;
    changed = true;
    return {...binding, ...Object.fromEntries(pageFields.filter(key => !own(binding, key)).map(key => [key, matches[0][key]]))};
  });
  return changed ? {...target, bindings} : null;
}
