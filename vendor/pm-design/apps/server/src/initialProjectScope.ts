import {buildInitialScope} from "./team-storage/initialScope.js";
import { nanoid } from "nanoid";
import { getDb, nowIso } from "./db.js";
import { serializeBindingsJson } from "./scopeBindings.js";

/** 与编辑器手动新增范围一致：先建立目录，原型与 PRD 保持待编辑。 */
export function seedMiniProjectScope(projectId: string, name: string, db = getDb()) {
  const surfaceId = `scope-${nanoid()}`;
  const initial=buildInitialScope(name,surfaceId);
  const bindingsJson=serializeBindingsJson(initial.bindings,initial.navOrder);
  db.prepare(`INSERT INTO scope_bindings(project_id, bindings_json, revision, updated_at)
    VALUES (?, ?, 1, ?) ON CONFLICT(project_id) DO NOTHING`)
    .run(projectId, bindingsJson, nowIso());
}
