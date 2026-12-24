import {prepareHostPlatformWrite,platformBindingsFromJson} from './prototypeHostPlatform';
import {assertAcceptedPrototype,hasAcceptedPrototypeSeal,prototypeContentDigest,preparePrototypeForPersistence} from './prototypeAcceptedContent.js';
import { listPrototypeSurfacesDeep } from "./prototypeSafety.js";
import type Database from "better-sqlite3";
import { getCloudBridge } from "./cloudDataBridge.js";
import { getDb, nowIso, type DocType } from "./db.js";
import {
  assertNoCatastrophicPrototypeSurfaceLoss,
  writeProjectDocumentMirror,
} from "./documents.js";

export type PreparedDocumentWrite = {
  acceptedPrototypeDigest?: string;
  type: DocType;
  content: string;
  expectedRevision: number;
};

export type PreparedBindingWrite = {
  bindingsJson: string;
  expectedRevision: number;
};

export type CommittedDocument = {
  type: DocType;
  content: string;
  revision: number;
  updatedAt: string;
  unchanged: boolean;
};

/** Surface deletion authorization is limited to one bound root and its owned descendants. */
export function collectOwnedPrototypeSurfaceIds(html: string, rootIds: string[]): string[] {
  const surfaces = listPrototypeSurfacesDeep(html);
  const owned = new Set(rootIds.map(String).map(id => id.trim()).filter(Boolean));
  let changed = true;
  while (changed) {
    changed = false;
    for (const surface of surfaces) {
      if (!surface.id || owned.has(surface.id)) continue;
      const parentOwned = Boolean(surface.parentScreenId && owned.has(surface.parentScreenId));
      const nestedInOwned = surfaces.some(parent =>
        Boolean(parent.id && owned.has(parent.id) && parent.html.includes(surface.html)),
      );
      if (parentOwned || nestedInOwned) {
        owned.add(surface.id);
        changed = true;
      }
    }
  }
  return [...owned];
}

/** data-scope names of roots authorized for this deletion (used for id-less same-scope overlays). */
export function collectOwnedPrototypeScopes(html: string, ownedSurfaceIds: string[]): string[] {
  const owned = new Set(ownedSurfaceIds.map(String).map((id) => id.trim()).filter(Boolean));
  return [
    ...new Set(
      listPrototypeSurfacesDeep(html)
        .filter((surface) => surface.id && owned.has(surface.id) && surface.scope)
        .map((surface) => String(surface.scope || "").trim())
        .filter(Boolean),
    ),
  ];
}

function surfaceRootNodeId(html: string): string {
  const open = String(html || "").match(/^<[^>]+>/)?.[0] || "";
  return open.match(/\bdata-pm-node-id=["']([^"']+)["']/i)?.[1] || "";
}

/** Id-less overlays still count as owned when they share the deleted page's data-scope. */
export function isOwnedPrototypeSurfaceForDeletion(
  surface: { id?: string | null; scope?: string | null; parentScreenId?: string | null; html?: string },
  ownedSurfaceIds: Set<string>,
  ownedScopes: Set<string>,
): boolean {
  const id = String(surface.id || "").trim();
  if (id && ownedSurfaceIds.has(id)) return true;
  if (surface.parentScreenId && ownedSurfaceIds.has(surface.parentScreenId)) return true;
  const scope = String(surface.scope || "").trim();
  if (scope && ownedScopes.has(scope) && (!id || !surface.parentScreenId)) return true;
  return false;
}

/**
 * After deleting a screen, normalizePrototypeNodeIds may renumber nested data-pm-node-id
 * paths. Id-less surfaces must not be compared by exact HTML.
 */
export function isPrototypeSurfacePreserved(
  before: { id?: string | null; scope?: string | null; kind?: string; html: string },
  afterSurfaces: Array<{ id?: string | null; scope?: string | null; kind?: string; html: string }>,
  remainingIds: Set<string>,
): boolean {
  const id = String(before.id || "").trim();
  if (id) return remainingIds.has(id);
  const nodeId = surfaceRootNodeId(before.html);
  return afterSurfaces.some((item) => {
    if (item.kind !== before.kind) return false;
    if (String(item.scope || "") !== String(before.scope || "")) return false;
    if (nodeId) {
      const afterNodeId = surfaceRootNodeId(item.html);
      if (afterNodeId && afterNodeId === nodeId) return true;
    }
    return item.html === before.html;
  });
}

export type PrototypeSurfaceBinding = {
  scopeId?: string | null;
  title?: string | null;
  surfaceId?: string | null;
};

/** Finds remaining impact scopes whose bound page/modal would be removed with a scope. */
export function findBoundPrototypeSurfaceConflicts(
  ownedSurfaceIds: string[],
  bindings: PrototypeSurfaceBinding[],
  deletedScopeId = "",
): PrototypeSurfaceBinding[] {
  const owned = new Set(ownedSurfaceIds.map(String).map(id => id.trim()).filter(Boolean));
  const seen = new Set<string>();
  return bindings.filter(binding => {
    const scopeId = String(binding.scopeId || "").trim();
    const surfaceId = String(binding.surfaceId || "").trim();
    if (!surfaceId || scopeId === deletedScopeId || !owned.has(surfaceId)) return false;
    const identity = scopeId || `${String(binding.title || "").trim()}\u0000${surfaceId}`;
    if (seen.has(identity)) return false;
    seen.add(identity);
    return true;
  });
}

/** A scope deletion must not remove a surface that is outside that scope's owned tree. */
export function findUnrelatedPrototypeSurfaceLoss(
  beforeHtml: string,
  afterHtml: string,
  ownedSurfaceIds: string[],
): string[] {
  const owned = new Set(ownedSurfaceIds.map(String).map((id) => id.trim()).filter(Boolean));
  const ownedScopes = new Set(collectOwnedPrototypeScopes(beforeHtml, [...owned]));
  const after = listPrototypeSurfacesDeep(afterHtml);
  const remainingIds = new Set(
    after.map((surface) => surface.id).filter((id): id is string => Boolean(id)),
  );
  return listPrototypeSurfacesDeep(beforeHtml)
    .filter((surface) => !isOwnedPrototypeSurfaceForDeletion(surface, owned, ownedScopes))
    .filter((surface) => !isPrototypeSurfacePreserved(surface, after, remainingIds))
    .map((surface) => surface.scope || surface.id || "未命名");
}

/**
 * 本地唯一正式提交入口：所有文档和 scope_bindings 共享一个 SQLite 事务。
 * 校验、版本 CAS、正文和绑定要么全部成功，要么全部不变；镜像文件仅在提交后
 * 在事务后原子提交受管源码文件与逐次版本；SQLite 负责 revision/CAS 和云端索引。
 */
export function commitLocalDocumentMutation(input: {
  projectId: string;
  userId: string;
  writes: PreparedDocumentWrite[];
  binding?: PreparedBindingWrite | null;
  /** 仅供事务级测试注入；生产环境始终使用 getDb()。 */
  database?: Database.Database;
  /** 测试数据库没有项目镜像目录时可关闭；不影响正式提交语义。 */
  writeMirrors?: boolean;
  /** 后台兼容维护保留用户修改时间；实际执行时间记录在迁移审计中。 */
  preserveUserUpdatedAt?: boolean;
  /** 仅供用户显式删除影响范围；普通生成/回填仍必须经过表面丢失保护。 */
  allowPrototypeSurfaceDeletion?: boolean;
  allowedDeletedSurfaceIds?: string[];
}): {
  documents: CommittedDocument[];
  bindingRevision: number | null;
  bindingChanged: boolean;
  updatedAt: string;
} {
  if (getCloudBridge()) {
    throw new Error("云端数据不能使用本地文档事务");
  }
  const db = input.database || getDb();
  const at = nowIso();
  const normalizedWrites = input.writes.map(write=>({...write,acceptedPrototypeDigest:write.acceptedPrototypeDigest||(write.type==='prototype'&&hasAcceptedPrototypeSeal(write.content)?prototypeContentDigest(write.content):undefined)}));

  const result = db.transaction(() => {
    const bindingJson=input.binding?.bindingsJson || (db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='scope_bindings'").get()
      ? (db.prepare('SELECT bindings_json FROM scope_bindings WHERE project_id=?').get(input.projectId) as {bindings_json:string}|undefined)?.bindings_json : '') || '[]';
    const hostPlatforms=platformBindingsFromJson(bindingJson);
    const documents: CommittedDocument[] = [];
    for (const write of normalizedWrites) {
      if(write.type==='prototype')Object.assign(write,prepareHostPlatformWrite(write.content,write.acceptedPrototypeDigest,hostPlatforms));
      const current = db
        .prepare(
          `SELECT content, revision, updated_at as updatedAt
           FROM documents WHERE project_id = ? AND type = ?`,
        )
        .get(input.projectId, write.type) as
        | { content: string; revision: number; updatedAt: string }
        | undefined;
      if (!current) throw new Error(`文档不存在：${write.type}`);
      if (current.revision !== write.expectedRevision) {
        throw new Error(
          `生成期间文档已更新（${write.type} 基础版本 ${write.expectedRevision}，当前版本 ${current.revision}），已阻止旧结果覆盖。请基于最新版本重新生成。`,
        );
      }
      if (
        write.type === "prototype" &&
        !input.allowPrototypeSurfaceDeletion
      ) {
        if (!write.acceptedPrototypeDigest) assertNoCatastrophicPrototypeSurfaceLoss(current.content, write.content);
        write.content = preparePrototypeForPersistence(current.content,write.content,write.acceptedPrototypeDigest);
      }
      if (write.type === "prototype" && input.allowPrototypeSurfaceDeletion) {
        const allowed = new Set(
          (input.allowedDeletedSurfaceIds || [])
            .map((id) => String(id || "").trim())
            .filter(Boolean),
        );
        const allowedScopes = new Set(
          collectOwnedPrototypeScopes(current.content, [...allowed]),
        );
        const after = listPrototypeSurfacesDeep(write.content);
        const remaining = new Set(
          after.map((surface) => surface.id).filter((id): id is string => Boolean(id)),
        );
        for (const surface of listPrototypeSurfacesDeep(current.content)) {
          if (isOwnedPrototypeSurfaceForDeletion(surface, allowed, allowedScopes)) continue;
          if (!isPrototypeSurfacePreserved(surface, after, remaining)) {
            throw new Error(
              `删除影响范围被阻止：其它原型页面或弹窗丢失（${surface.scope || surface.id || "未命名"}）`,
            );
          }
        }
      }
      const unchanged = current.content === write.content;
      const revision = unchanged ? current.revision : current.revision + 1;
      if (!unchanged) {
        const updated = db
          .prepare(
            `UPDATE documents SET content = ?, updated_by = ?, updated_at = ?, revision = ?
             WHERE project_id = ? AND type = ? AND revision = ?`,
          )
          .run(
            write.content,
            input.userId,
            input.preserveUserUpdatedAt ? current.updatedAt : at,
            revision,
            input.projectId,
            write.type,
            current.revision,
          );
        if (updated.changes !== 1) {
          throw new Error(`${write.type} 提交时版本已变化，已阻止过期结果覆盖`);
        }
      }
      documents.push({
        type: write.type,
        content: write.content,
        revision,
        updatedAt: unchanged || input.preserveUserUpdatedAt ? current.updatedAt : at,
        unchanged,
      });
    }

    let bindingRevision: number | null = null;
    let bindingChanged = false;
    if (input.binding) {
      const current = db
        .prepare(
          `SELECT bindings_json as bindingsJson, revision
           FROM scope_bindings WHERE project_id = ?`,
        )
        .get(input.projectId) as
        | { bindingsJson: string; revision: number }
        | undefined;
      const revision = current?.revision || 0;
      if (revision !== input.binding.expectedRevision) {
        throw new Error(
          `生成期间影响范围绑定已更新（基础版本 ${input.binding.expectedRevision}，当前版本 ${revision}），已阻止旧绑定覆盖。`,
        );
      }
      bindingChanged = (current?.bindingsJson || "") !== input.binding.bindingsJson;
      bindingRevision = bindingChanged ? revision + 1 : revision;
      if (bindingChanged) {
        db.prepare(
          `INSERT INTO scope_bindings (project_id, bindings_json, revision, updated_at)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(project_id) DO UPDATE SET
             bindings_json = excluded.bindings_json,
             revision = excluded.revision,
             updated_at = excluded.updated_at`,
        ).run(input.projectId, input.binding.bindingsJson, bindingRevision, at);
      }
    }

    if (!input.preserveUserUpdatedAt && (documents.some((document) => !document.unchanged) || bindingChanged)) {
      db.prepare(`UPDATE projects SET updated_at = ? WHERE id = ?`).run(
        at,
        input.projectId,
      );
    }
    return { documents, bindingRevision, bindingChanged };
  })();

  for (const document of result.documents) {
    if (document.unchanged) continue;
    if (input.writeMirrors === false) continue;
    try {
      writeProjectDocumentMirror(input.projectId, document.type, document.content, {
        revision: document.revision,
        actorId: input.userId,
        reason: "atomic-source-write",
      });
    } catch (error) {
      console.warn("[document-mutation] mirror write failed", error);
    }
  }
  return { ...result, updatedAt: at };
}
