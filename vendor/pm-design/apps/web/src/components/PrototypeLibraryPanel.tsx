import {buildPrototypePreviewDocument} from '../prototypePreviewDocument';
import { PROTOTYPE_FRAME_RUNTIME } from "../prototypeFrameRuntime.generated";
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, isPersonalEdition } from "../api";
import { activatePrototypeScope } from "../impactScope";
import { subscribeTeamChanged } from "../teamEvents";

function libraryPreviewDocument(html: string) {
  if (!html || /data-pm-preview-version/.test(html)) return html;
  return buildPrototypePreviewDocument(html,{respectAuthorStyles:true});
}

type LibraryFolder = {
  id: string;
  parentId: string | null;
  name: string;
  sortOrder: number;
};

type LibraryItem = {
  id: string;
  title: string;
  aliases: string[];
  kind: string;
  prototypeMode: "ai" | "manual";
  folderId: string | null;
  sourceProjectId: string;
  sourceProjectName: string;
  sourceSurfaceId: string;
  hasUpdate: boolean;
  createdAt: string;
  updatedAt: string;
};

type ProjectOpt = { id: string; name: string };

type SurfaceCand = {
  surfaceId: string;
  title: string;
  kind: string;
};

type Props = {
  canEdit: boolean;
  onView: () => void;
};

type Selection =
  | { type: "root" }
  | { type: "folder"; id: string }
  | { type: "item"; id: string };

/** 库条目应已是带样式的完整文档；仅对旧碎片做兜底壳 */
function wrapPreviewHtml(fragment: string): string {
  const html = String(fragment || "").trim();
  if (!html) return "";
  if (/<!DOCTYPE|<html[\s>]/i.test(html)) return html;
  return `<!DOCTYPE html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head><body>${html}</body></html>`;
}

/**
 * 对齐工作室预览：补全 builder CSS，并静态激活目标屏/弹窗。
 * 否则多屏原型默认 display:none，看起来像「导入后没样式」。
 */
async function prepareLibraryPreviewHtml(
  raw: string,
  opts?: { surfaceId?: string; kind?: string },
): Promise<string> {
  let html = wrapPreviewHtml(raw);
  if (!html) return "";
  return buildPrototypePreviewDocument(html,{respectAuthorStyles:true,screenId:opts?.kind==='modal'||opts?.kind==='drawer'?undefined:opts?.surfaceId,overlayId:opts?.kind==='modal'||opts?.kind==='drawer'?opts?.surfaceId:undefined});
}

function kindLabel(kind: string) {
  if (kind === "modal") return "弹窗";
  if (kind === "drawer") return "抽屉";
  return "页面";
}

/** 目录自身或其祖先是否名称命中搜索 */
function hasNameMatchedAncestor(
  folderId: string | null | undefined,
  nameMatched: Set<string>,
  byId: Map<string, LibraryFolder>,
): boolean {
  let cur = folderId ? byId.get(folderId) : undefined;
  while (cur) {
    if (nameMatched.has(cur.id)) return true;
    cur = cur.parentId ? byId.get(cur.parentId) : undefined;
  }
  return false;
}

/**
 * 团队级原型库：左侧系统/菜单目录，右侧对应原型 HTML 预览。
 */
export function PrototypeLibraryPanel({ canEdit, onView }: Props) {
  const [folders, setFolders] = useState<LibraryFolder[]>([]);
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [libraryPage,setLibraryPage]=useState({page:1,hasMore:false,total:0});
  const listGenerationRef=useRef(0);
  const teamMode=!isPersonalEdition();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [draggingItemId, setDraggingItemId] = useState<string | null>(null);
  const [dropFolderId, setDropFolderId] = useState<string | null>(null);
  const movingItemRef = useRef(false);
  const [selection, setSelection] = useState<Selection>({ type: "root" });
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(["root"]));
  const [previewHtml, setPreviewHtml] = useState("");
  const [previewBusy, setPreviewBusy] = useState(false);

  const [importOpen, setImportOpen] = useState(false);
  const [projectQuery,setProjectQuery]=useState('');
  const [projects, setProjects] = useState<ProjectOpt[]>([]);
  const [projectId, setProjectId] = useState("");
  const [importFolderId, setImportFolderId] = useState("");
  const [surfaces, setSurfaces] = useState<SurfaceCand[]>([]);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [candBusy, setCandBusy] = useState(false);
  const [surfaceQuery, setSurfaceQuery] = useState("");
  const [focusSurfaceId, setFocusSurfaceId] = useState("");
  const [importPreviewHtml, setImportPreviewHtml] = useState("");
  const [importPreviewBusy, setImportPreviewBusy] = useState(false);

  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [menuQuery, setMenuQuery] = useState("");

  const reload = useCallback(async (append=false) => {
    const generation=++listGenerationRef.current;
    const page=append?libraryPage.page+1:1;
    setLoading(true);
    setError("");
    try {
      const r = await api<{ folders: LibraryFolder[]; items: LibraryItem[];pagination?:{page:number;hasMore:boolean;total:number} }>(
        teamMode?`/api/prototype-library?page=${page}&pageSize=50&q=${encodeURIComponent(menuQuery.trim())}`:"/api/prototype-library",
      );
      if(generation!==listGenerationRef.current)return;
      setFolders(r.folders || []);
      setItems(previous=>append?[...previous,...(r.items||[]).filter(item=>!previous.some(old=>old.id===item.id))]:r.items||[]);
      setLibraryPage(r.pagination||{page:1,hasMore:false,total:r.items?.length||0});
    } catch (err) {
      if(generation===listGenerationRef.current)setError(err instanceof Error ? err.message : "加载失败");
    } finally {
      if(generation===listGenerationRef.current)setLoading(false);
    }
  }, [teamMode,menuQuery,libraryPage.page]);
  const reloadRef=useRef(reload);reloadRef.current=reload;

  useEffect(() => {
    onView();
    const timer=setTimeout(()=>void reloadRef.current(),menuQuery.trim()?250:0);
    const unsubscribe=subscribeTeamChanged(()=>{void reloadRef.current();});
    return()=>{clearTimeout(timer);unsubscribe();listGenerationRef.current++;};
  }, [onView,teamMode,menuQuery]);

  const updateCount = useMemo(
    () => items.filter((i) => i.hasUpdate).length,
    [items],
  );

  const libraryOverview = useMemo(() => {
    const recentItems = [...items]
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      )
      .slice(0, 6);
    return {
      aiCount: items.filter((item) => item.prototypeMode === "ai").length,
      manualCount: items.filter((item) => item.prototypeMode === "manual").length,
      recentItems,
    };
  }, [items]);

  const selectedItem = useMemo(() => {
    if (selection.type !== "item") return null;
    return items.find((i) => i.id === selection.id) || null;
  }, [selection, items]);

  const selectedFolderId = useMemo(() => {
    if (selection.type === "folder") return selection.id;
    if (selection.type === "item") {
      return items.find((i) => i.id === selection.id)?.folderId || null;
    }
    return null;
  }, [selection, items]);

  useEffect(() => {
    if (selection.type !== "item") {
      setPreviewHtml("");
      return;
    }
    let cancelled = false;
    setPreviewBusy(true);
    const meta = items.find((i) => i.id === selection.id);
    api<{ item: { html: string; sourceSurfaceId?: string; kind?: string } }>(
      `/api/prototype-library/${selection.id}`,
    )
      .then(async (r) => {
        const html = await prepareLibraryPreviewHtml(r.item?.html || "", {
          surfaceId: r.item?.sourceSurfaceId || meta?.sourceSurfaceId,
          kind: r.item?.kind || meta?.kind,
        });
        if (cancelled) return;
        setPreviewHtml(html);
      })
      .catch((err) => {
        if (!cancelled) {
          setPreviewHtml("");
          setError(err instanceof Error ? err.message : "预览失败");
        }
      })
      .finally(() => {
        if (!cancelled) setPreviewBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selection, items]);

  function toggleExpand(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  /** 左侧目录搜索：匹配菜单名 / 页面名，保留祖先路径 */
  const treeSearch = useMemo(() => {
    const q = menuQuery.trim().toLowerCase();
    if (!q) return null;

    const byId = new Map(folders.map((f) => [f.id, f]));
    const nameMatchedFolders = new Set(
      folders
        .filter((f) => f.name.toLowerCase().includes(q))
        .map((f) => f.id),
    );

    const matchedItemIds = new Set(
      items
        .filter((it) => {
          if (it.title.toLowerCase().includes(q)) return true;
          return (it.aliases || []).some((a) =>
            String(a).toLowerCase().includes(q),
          );
        })
        .map((it) => it.id),
    );

    const visibleFolders = new Set<string>(nameMatchedFolders);
    for (const it of items) {
      if (!matchedItemIds.has(it.id) || !it.folderId) continue;
      visibleFolders.add(it.folderId);
    }

    // 祖先路径
    for (const id of [...visibleFolders]) {
      let cur = byId.get(id);
      while (cur?.parentId) {
        visibleFolders.add(cur.parentId);
        cur = byId.get(cur.parentId);
      }
    }

    // 名称命中的菜单：带上其全部子孙目录
    for (const f of folders) {
      if (hasNameMatchedAncestor(f.id, nameMatchedFolders, byId)) {
        visibleFolders.add(f.id);
      }
    }

    const expandIds = new Set<string>(["root", ...visibleFolders]);
    return {
      q,
      byId,
      visibleFolders,
      nameMatchedFolders,
      matchedItemIds,
      expandIds,
    };
  }, [menuQuery, folders, items]);

  useEffect(() => {
    if (!treeSearch) return;
    setExpanded((prev) => {
      const next = new Set(prev);
      for (const id of treeSearch.expandIds) next.add(id);
      return next;
    });
  }, [treeSearch]);

  function allChildFolders(parentId: string | null) {
    return folders.filter((f) => (f.parentId || null) === parentId);
  }

  function childFolders(parentId: string | null) {
    return allChildFolders(parentId).filter((f) => {
      if (!treeSearch) return true;
      return treeSearch.visibleFolders.has(f.id);
    });
  }

  function childItems(folderId: string | null) {
    return items.filter((i) => {
      if ((i.folderId || null) !== folderId) return false;
      if (!treeSearch) return true;
      // 菜单名命中（含子孙）：展示其下全部页面；否则只展示名称命中的页面
      if (
        hasNameMatchedAncestor(
          folderId,
          treeSearch.nameMatchedFolders,
          treeSearch.byId,
        )
      ) {
        return true;
      }
      return treeSearch.matchedItemIds.has(i.id);
    });
  }

  useEffect(()=>{if(!importOpen||!teamMode)return;let live=true;const controller=new AbortController();const timer=setTimeout(()=>{api<{projects:ProjectOpt[]}>(`/api/projects?page=1&pageSize=50&q=${encodeURIComponent(projectQuery.trim())}`,{signal:controller.signal}).then(value=>{if(live)setProjects(value.projects);}).catch(error=>{if(live&&!controller.signal.aborted)setError(error.message);});},250);return()=>{live=false;clearTimeout(timer);controller.abort();};},[importOpen,teamMode,projectQuery]);
  async function openImport() {
    setImportOpen(true);
    setMsg("");
    setError("");
    setProjectId("");
    setSurfaces([]);
    setPicked(new Set());
    setSurfaceQuery("");
    setFocusSurfaceId("");
    setImportPreviewHtml("");
    setImportFolderId("");
    try {
      const r = await api<{ projects: ProjectOpt[] }>("/api/projects");
      setProjects((r.projects || []).map((p) => ({ id: p.id, name: p.name })));
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载项目失败");
    }
  }

  async function loadCandidates(pid: string) {
    setProjectId(pid);
    setSurfaces([]);
    setPicked(new Set());
    setSurfaceQuery("");
    setFocusSurfaceId("");
    setImportPreviewHtml("");
    if (!pid) return;
    setCandBusy(true);
    setError("");
    try {
      const r = await api<{
        projectName: string;
        surfaces: SurfaceCand[];
      }>(
        `/api/prototype-library/import/candidates?projectId=${encodeURIComponent(pid)}`,
      );
      const list = r.surfaces || [];
      setSurfaces(list);
      setPicked(new Set(list.map((s) => s.surfaceId)));
      if (list[0]) setFocusSurfaceId(list[0].surfaceId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载页面失败");
    } finally {
      setCandBusy(false);
    }
  }

  function toggleSurface(id: string) {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAllFiltered(list: SurfaceCand[]) {
    setPicked((prev) => {
      const next = new Set(prev);
      for (const s of list) next.add(s.surfaceId);
      return next;
    });
  }

  function clearAllFiltered(list: SurfaceCand[]) {
    setPicked((prev) => {
      const next = new Set(prev);
      for (const s of list) next.delete(s.surfaceId);
      return next;
    });
  }

  const filteredSurfaces = useMemo(() => {
    const q = surfaceQuery.trim().toLowerCase();
    if (!q) return surfaces;
    return surfaces.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.surfaceId.toLowerCase().includes(q) ||
        kindLabel(s.kind).includes(surfaceQuery.trim()),
    );
  }, [surfaces, surfaceQuery]);

  const surfacesByKind = useMemo(() => {
    const groups: Array<{ kind: string; label: string; list: SurfaceCand[] }> = [
      { kind: "screen", label: "页面", list: [] },
      { kind: "modal", label: "弹窗", list: [] },
      { kind: "drawer", label: "抽屉", list: [] },
    ];
    for (const s of filteredSurfaces) {
      const g =
        groups.find((x) => x.kind === s.kind) ||
        groups.find((x) => x.kind === "screen")!;
      g.list.push(s);
    }
    return groups.filter((g) => g.list.length > 0);
  }, [filteredSurfaces]);

  useEffect(() => {
    if (!importOpen || !projectId || !focusSurfaceId) {
      setImportPreviewHtml("");
      return;
    }
    let cancelled = false;
    setImportPreviewBusy(true);
    const kind =
      surfaces.find((s) => s.surfaceId === focusSurfaceId)?.kind || "screen";
    api<{ html: string }>(
      `/api/prototype-library/import/preview?projectId=${encodeURIComponent(projectId)}&surfaceId=${encodeURIComponent(focusSurfaceId)}`,
    )
      .then(async (r) => {
        const html = await prepareLibraryPreviewHtml(r.html || "", {
          surfaceId: focusSurfaceId,
          kind,
        });
        if (!cancelled) setImportPreviewHtml(html);
      })
      .catch(() => {
        if (!cancelled) setImportPreviewHtml("");
      })
      .finally(() => {
        if (!cancelled) setImportPreviewBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [importOpen, projectId, focusSurfaceId, surfaces]);

  async function doImport() {
    if (!projectId) {
      setError("请先选择项目");
      return;
    }
    if (!picked.size) {
      setError("请至少勾选一个页面");
      return;
    }
    setBusy(true);
    setError("");
    setMsg("");
    try {
      const r = await api<{ message?: string }>("/api/prototype-library/import", {
        method: "POST",
        body: JSON.stringify({
          projectId,
          surfaceIds: Array.from(picked),
          folderId: importFolderId || null,
        }),
      });
      setMsg(r.message || "导入成功");
      setImportOpen(false);
      if (importFolderId) {
        setExpanded((prev) => new Set(prev).add(importFolderId).add("root"));
        setSelection({ type: "folder", id: importFolderId });
      } else {
        setSelection({ type: "root" });
      }
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "导入失败");
    } finally {
      setBusy(false);
    }
  }

  async function createFolder(e: FormEvent) {
    e.preventDefault();
    const name = newFolderName.trim();
    if (!name) return;
    setBusy(true);
    setError("");
    try {
      const parentId =
        selection.type === "folder"
          ? selection.id
          : selection.type === "item"
            ? selectedFolderId
            : null;
      const r = await api<{ folder: LibraryFolder }>(
        "/api/prototype-library/folders",
        {
          method: "POST",
          body: JSON.stringify({ name, parentId }),
        },
      );
      setNewFolderName("");
      setNewFolderOpen(false);
      setMsg(`已创建目录「${r.folder.name}」`);
      setExpanded((prev) => {
        const next = new Set(prev);
        next.add("root");
        if (parentId) next.add(parentId);
        next.add(r.folder.id);
        return next;
      });
      setSelection({ type: "folder", id: r.folder.id });
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "创建目录失败");
    } finally {
      setBusy(false);
    }
  }

  async function renameFolder(folder: LibraryFolder) {
    const name = window.prompt("目录名称", folder.name);
    if (name == null) return;
    const n = name.trim();
    if (!n || n === folder.name) return;
    setBusy(true);
    setError("");
    try {
      await api(`/api/prototype-library/folders/${folder.id}`, {
        method: "PATCH",
        body: JSON.stringify({ name: n }),
      });
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "改名失败");
    } finally {
      setBusy(false);
    }
  }

  async function removeFolder(folder: LibraryFolder) {
    if (
      !window.confirm(
        `删除目录「${folder.name}」？子目录也会删除，其中的原型页会移到「未分类」。`,
      )
    ) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api(`/api/prototype-library/folders/${folder.id}`, {
        method: "DELETE",
      });
      setSelection({ type: "root" });
      setMsg(`已删除目录「${folder.name}」`);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "删除目录失败");
    } finally {
      setBusy(false);
    }
  }

  async function refreshItem(id: string) {
    setBusy(true);
    setError("");
    setMsg("");
    try {
      const r = await api<{ message?: string }>(
        `/api/prototype-library/${id}/refresh`,
        { method: "POST", body: "{}" },
      );
      setMsg(r.message || "已刷新");
      await reload();
      if (selection.type === "item" && selection.id === id) {
        setSelection({ type: "item", id });
        const full = await api<{ item: { html: string } }>(
          `/api/prototype-library/${id}`,
        );
        setPreviewHtml(wrapPreviewHtml(full.item?.html || ""));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "刷新失败");
    } finally {
      setBusy(false);
    }
  }

  async function removeItem(id: string, title: string) {
    if (!window.confirm(`确定从原型库删除「${title}」？`)) return;
    setBusy(true);
    setError("");
    try {
      await api(`/api/prototype-library/${id}`, { method: "DELETE" });
      setMsg(`已删除「${title}」`);
      if (selection.type === "item" && selection.id === id) {
        setSelection({ type: "root" });
      }
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "删除失败");
    } finally {
      setBusy(false);
    }
  }

  async function moveItemToFolder(itemId: string, folder: LibraryFolder) {
    const item = items.find(item => item.id === itemId);
    if (!canEdit || busy || movingItemRef.current || !item || item.folderId === folder.id) return;
    movingItemRef.current = true;
    setBusy(true);
    setError("");
    try {
      await api(`/api/prototype-library/${encodeURIComponent(itemId)}`, {
        method: "PATCH", body: JSON.stringify({ folderId: folder.id }),
      });
      setItems(previous => previous.map(current => current.id === itemId ? { ...current, folderId: folder.id } : current));
      setExpanded(previous => new Set(previous).add(folder.id));
      setMsg(`已将「${item.title}」移入「${folder.name}」`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "移动分类失败，请重试");
    } finally {
      movingItemRef.current = false;
      setBusy(false);
      setDraggingItemId(null);
      setDropFolderId(null);
    }
  }

  function renderFolderBranch(parentId: string | null, depth: number) {
    const dirs = childFolders(parentId);
    const pages = childItems(parentId);
    return (
      <>
        {dirs.map((folder) => {
          const open = expanded.has(folder.id);
          const active =
            selection.type === "folder" && selection.id === folder.id;
          return (
            <div key={folder.id} className="proto-lib-tree-branch">
              <div
                className={`proto-lib-tree-row${active ? " is-active" : ""}${dropFolderId === folder.id ? " is-drop-target" : ""}`}
                onDragOver={event => {
                  if (!canEdit || busy || !draggingItemId || items.find(item => item.id === draggingItemId)?.folderId === folder.id) return;
                  event.preventDefault();
                  event.stopPropagation();
                  event.dataTransfer.dropEffect = "move";
                  setDropFolderId(folder.id);
                }}
                onDragLeave={event => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropFolderId(null);
                }}
                onDrop={event => {
                  event.preventDefault();
                  event.stopPropagation();
                  setDropFolderId(null);
                  if (draggingItemId && event.dataTransfer.getData("application/x-pm-library-item") === draggingItemId) {
                    void moveItemToFolder(draggingItemId, folder);
                  }
                }}
                style={{ paddingLeft: 8 + depth * 14 }}
              >
                <button
                  type="button"
                  className="proto-lib-tree-twist"
                  aria-label={open ? "收起" : "展开"}
                  onClick={() => toggleExpand(folder.id)}
                >
                  {open ? "▾" : "▸"}
                </button>
                <button
                  type="button"
                  className="proto-lib-tree-label is-folder"
                  onClick={() => {
                    setSelection({ type: "folder", id: folder.id });
                    setExpanded((prev) => new Set(prev).add(folder.id));
                  }}
                >
                  <span className="proto-lib-tree-icon" aria-hidden>
                    ▣
                  </span>
                  <span className="proto-lib-tree-text">{folder.name}</span>
                </button>
                {canEdit ? (
                  <span className="proto-lib-tree-actions">
                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={busy}
                      title="改名"
                      onClick={() => void renameFolder(folder)}
                    >
                      改
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={busy}
                      title="删除目录"
                      onClick={() => void removeFolder(folder)}
                    >
                      删
                    </button>
                  </span>
                ) : null}
              </div>
              {open ? renderFolderBranch(folder.id, depth + 1) : null}
            </div>
          );
        })}
        {pages.map((it) => {
          const active = selection.type === "item" && selection.id === it.id;
          return (
            <div
              key={it.id}
              className={`proto-lib-tree-row${active ? " is-active" : ""}${draggingItemId === it.id ? " is-dragging" : ""}`}
              draggable={canEdit && !busy}
              title={canEdit ? "拖到分类中移动原型" : undefined}
              onDragStart={event => {
                if (!canEdit || busy) { event.preventDefault(); return; }
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("application/x-pm-library-item", it.id);
                setDraggingItemId(it.id);
              }}
              onDragEnd={() => { setDraggingItemId(null); setDropFolderId(null); }}
              style={{ paddingLeft: 8 + depth * 14 + 18 }}
            >
              <button
                type="button"
                className="proto-lib-tree-label is-page"
                onClick={() => setSelection({ type: "item", id: it.id })}
              >
                <span className="proto-lib-tree-icon" aria-hidden>
                  ▦
                </span>
                <span className="proto-lib-tree-text">
                  {it.title}
                  {it.hasUpdate ? (
                    <span className="proto-lib-update-dot" title="源项目有更新">
                      ·
                    </span>
                  ) : null}
                </span>
              </button>
            </div>
          );
        })}
      </>
    );
  }

  const folderOptions = useMemo(() => {
    const out: Array<{ id: string; label: string }> = [
      { id: "", label: "未分类（根）" },
    ];
    const walk = (parentId: string | null, prefix: string) => {
      for (const f of folders.filter((x) => (x.parentId || null) === parentId)) {
        out.push({ id: f.id, label: `${prefix}${f.name}` });
        walk(f.id, `${prefix}${f.name} / `);
      }
    };
    walk(null, "");
    return out;
  }, [folders]);

  const srcDoc = useMemo(() => libraryPreviewDocument(previewHtml), [previewHtml]);
  const importSrcDoc = useMemo(() => libraryPreviewDocument(importPreviewHtml), [importPreviewHtml]);

  return (
    <div className="proto-lib-page">
      {updateCount > 0 ? (
        <div className="proto-lib-toolbar">
          <p className="ok" style={{ margin: 0 }}>
            有 {updateCount} 个原型源项目已变更，可打开对应原型进行刷新。
          </p>
        </div>
      ) : null}

      {error ? <div className="error resource-load-error" role="alert"><span>{error}</span><button type="button" className="btn btn-ghost" disabled={loading} onClick={()=>void reload(false)}>{loading?"刷新中…":"重新加载"}</button></div> : null}
      {msg ? <div className="ok">{msg}</div> : null}

      <div className="proto-lib-layout">
        <aside className="proto-lib-tree">
          <div className="proto-lib-tree-search-wrap">
            <input
              className="proto-lib-tree-search"
              type="search"
              value={menuQuery}
              placeholder="搜索菜单 / 页面…"
              aria-label="搜索菜单"
              onChange={(e) => setMenuQuery(e.target.value)}
            />
          </div>
          <div
            className={`proto-lib-tree-row${selection.type === "root" ? " is-active" : ""}`}
            style={{ paddingLeft: 8 }}
          >
            <button
              type="button"
              className="proto-lib-tree-twist"
              aria-label={expanded.has("root") ? "收起" : "展开"}
              onClick={() => toggleExpand("root")}
            >
              {expanded.has("root") ? "▾" : "▸"}
            </button>
            <button
              type="button"
              className="proto-lib-tree-label is-folder"
              onClick={() => {
                setSelection({ type: "root" });
                setExpanded((prev) => new Set(prev).add("root"));
              }}
            >
              <span className="proto-lib-tree-icon" aria-hidden>
                ⊞
              </span>
              <span className="proto-lib-tree-text">原型库</span>
            </button>
          </div>
          {loading ? (
            <p className="meta" style={{ padding: "8px 12px" }}>
              加载中…
            </p>
          ) : expanded.has("root") ? (
            renderFolderBranch(null, 1)
          ) : null}
          {libraryPage.hasMore&&<button type="button" className="btn btn-ghost" disabled={loading} onClick={()=>void reload(true)}>{loading?'加载中…':`加载更多（已加载 ${items.length} / ${libraryPage.total}）`}</button>}
          {!loading && folders.length === 0 && items.length === 0 ? (
            <p className="meta" style={{ padding: "12px" }}>
              还没有目录和页面。可先「新建目录」，再「导入」。
            </p>
          ) : null}
          {!loading &&
          treeSearch &&
          treeSearch.visibleFolders.size === 0 &&
          treeSearch.matchedItemIds.size === 0 ? (
            <p className="meta" style={{ padding: "12px" }}>
              未找到匹配的菜单或页面
            </p>
          ) : null}
        </aside>

        <section className="proto-lib-preview">
          {selection.type === "item" && selectedItem ? (
            <>
              <header className="proto-lib-preview-head">
                <div>
                  <h2>{selectedItem.title}</h2>
                  <p className="meta">
                    {kindLabel(selectedItem.kind)} · {selectedItem.prototypeMode === "manual" ? "手动拖拽" : "AI 绘制"} · 来自「
                    {selectedItem.sourceProjectName}」
                    {selectedItem.hasUpdate ? " · 源项目有更新" : ""}
                  </p>
                </div>
                {canEdit ? (
                  <div className="toolbar" style={{ gap: 8 }}>
                    {selectedItem.hasUpdate ? (
                      <button
                        type="button"
                        className="btn"
                        disabled={busy}
                        onClick={() => void refreshItem(selectedItem.id)}
                      >
                        刷新
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={busy}
                      onClick={() =>
                        void removeItem(selectedItem.id, selectedItem.title)
                      }
                    >
                      删除
                    </button>
                  </div>
                ) : null}
              </header>
              <div className="proto-lib-preview-frame">
                {previewBusy ? (
                  <p className="meta">加载预览…</p>
                ) : srcDoc ? (
                  <iframe
                    title={selectedItem.title}
                    className="proto-lib-iframe"
                    sandbox="allow-scripts"
                    srcDoc={srcDoc}
                  />
                ) : (
                  <p className="meta">暂无 HTML 内容</p>
                )}
              </div>
            </>
          ) : selection.type === "folder" ? (
            <div className="proto-lib-preview-empty">
              <h2>{folders.find((f) => f.id === selection.id)?.name || "目录"}</h2>
              <p className="meta">
                在左侧点选该目录下的页面，右侧将显示对应原型。
              </p>
              <ul className="proto-lib-folder-pages">
                {childItems(selection.id).map((it) => (
                  <li key={it.id}>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => setSelection({ type: "item", id: it.id })}
                    >
                      {it.title}
                    </button>
                  </li>
                ))}
                {childItems(selection.id).length === 0 ? (
                  <li className="meta">此目录下还没有页面，可点「导入」。</li>
                ) : null}
              </ul>
            </div>
          ) : (
            <div className="proto-lib-home">
                  {canEdit ? (
                    <div className="proto-lib-home-actions">
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={busy}
                        onClick={() => void openImport()}
                      >
                        导入原型
                      </button>
                      <button
                        type="button"
                        className="btn"
                        disabled={busy}
                        onClick={() => {
                          setNewFolderOpen(true);
                          setNewFolderName("");
                        }}
                      >
                        新建目录
                      </button>
                    </div>
                  ) : null}

              <section className="proto-lib-home-stats" aria-label="原型库概览">
                <div>
                  <strong>{items.length}</strong>
                  <span>原型总数</span>
                </div>
                <div>
                  <strong>{folders.length}</strong>
                  <span>分类目录</span>
                </div>
                <div>
                  <strong>{libraryOverview.aiCount}</strong>
                  <span>AI 绘制</span>
                </div>
                <div>
                  <strong>{libraryOverview.manualCount}</strong>
                  <span>手动拖拽</span>
                </div>
                <div className={updateCount > 0 ? "has-update" : undefined}>
                  <strong>{updateCount}</strong>
                  <span>待同步更新</span>
                </div>
              </section>

              <section className="proto-lib-home-recent">
                <div className="proto-lib-home-section-head">
                  <div>
                    <h3>最近更新</h3>
                    <p>继续查看最近使用的原型</p>
                  </div>
                  <span>{items.length} 个原型</span>
                </div>
                {libraryOverview.recentItems.length ? (
                  <div className="proto-lib-home-grid">
                    {libraryOverview.recentItems.map((item) => (
                      <button
                        type="button"
                        className="proto-lib-home-card"
                        key={item.id}
                        onClick={() => setSelection({ type: "item", id: item.id })}
                      >
                        <span className="proto-lib-home-card-icon" aria-hidden>
                          <svg viewBox="0 0 24 24" fill="none">
                            <rect x="3.5" y="4" width="17" height="16" rx="2.5" />
                            <path d="M3.5 8h17M7 6h.01M9.5 6h.01" />
                          </svg>
                        </span>
                        <span className="proto-lib-home-card-copy">
                          <strong>{item.title}</strong>
                          <small>{item.sourceProjectName || "未命名需求"}</small>
                        </span>
                        <span className="proto-lib-home-card-meta">
                          {item.prototypeMode === "manual" ? "手动拖拽" : "AI 绘制"}
                        </span>
                        <span className="proto-lib-home-card-arrow" aria-hidden>→</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="proto-lib-home-zero">
                    <span className="proto-lib-home-zero-icon" aria-hidden>＋</span>
                    <strong>从导入第一个原型开始</strong>
                    <p>项目中的页面和弹窗会完整保留绘制模式。</p>
                    {canEdit ? (
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => void openImport()}
                      >
                        导入原型
                      </button>
                    ) : null}
                  </div>
                )}
              </section>
            </div>
          )}
        </section>
      </div>

      {newFolderOpen ? (
        <div
          className="modal-backdrop proto-lib-modal"
          onClick={() => !busy && setNewFolderOpen(false)}
        >
          <form
            className="panel"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => void createFolder(e)}
          >
            <h3 style={{ marginTop: 0 }}>新建目录</h3>
            <p className="meta">
              将建在
              {selection.type === "folder"
                ? `「${folders.find((f) => f.id === selection.id)?.name || "目录"}」下`
                : selection.type === "item" && selectedFolderId
                  ? `当前页面所在目录下`
                  : "根目录（未分类同级）"}
              。
            </p>
            <div className="field">
              <label>目录名称</label>
              <input
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="例如：OMS / 出库管理"
                autoFocus
                disabled={busy}
              />
            </div>
            <div className="toolbar" style={{ justifyContent: "flex-end" }}>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={busy}
                onClick={() => setNewFolderOpen(false)}
              >
                取消
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={busy || !newFolderName.trim()}
              >
                创建
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {importOpen ? (
        <div
          className="modal-backdrop proto-lib-modal"
          onClick={() => !busy && setImportOpen(false)}
        >
          <div
            className="panel proto-lib-import-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ marginTop: 0 }}>导入到原型库</h3>
            <div className="proto-lib-import-top">
              <div className="field">
                <label>导入到目录</label>
                <select
                  value={importFolderId}
                  onChange={(e) => setImportFolderId(e.target.value)}
                  disabled={busy}
                >
                  {folderOptions.map((o) => (
                    <option key={o.id || "root"} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>选择项目</label>
                {teamMode&&<input type="search" aria-label="搜索源需求" placeholder="搜索源需求名称" value={projectQuery} onChange={event=>setProjectQuery(event.target.value)}/>}
                <select
                  value={projectId}
                  onChange={(e) => void loadCandidates(e.target.value)}
                  disabled={busy || candBusy}
                >
                  <option value="">请选择…</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {candBusy ? <p className="meta">加载影响范围列表…</p> : null}
            {surfaces.length > 0 ? (
              <div className="field proto-lib-import-pages">
                <div className="proto-lib-import-pages-head">
                  <label>选择要导入的影响范围</label>
                  <span className="meta">
                    已选 {picked.size} / {surfaces.length}
                  </span>
                </div>
                <div className="proto-lib-import-tools">
                  <input
                    className="proto-lib-import-search"
                    value={surfaceQuery}
                    onChange={(e) => setSurfaceQuery(e.target.value)}
                    placeholder="搜索影响范围名称…"
                    disabled={busy}
                  />
                  <button
                    type="button"
                    className="btn btn-ghost"
                    disabled={busy || !filteredSurfaces.length}
                    onClick={() => selectAllFiltered(filteredSurfaces)}
                  >
                    全选
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    disabled={busy || !filteredSurfaces.length}
                    onClick={() => clearAllFiltered(filteredSurfaces)}
                  >
                    取消全选
                  </button>
                </div>
                <div className="proto-lib-import-split">
                  <div className="proto-lib-import-list" role="listbox">
                    {surfacesByKind.map((g) => (
                      <div key={g.kind} className="proto-lib-import-group">
                        <div className="proto-lib-import-group-title">
                          {g.label}
                          <span className="meta">（{g.list.length}）</span>
                        </div>
                        {g.list.map((s) => {
                          const focused = focusSurfaceId === s.surfaceId;
                          return (
                            <div
                              key={s.surfaceId}
                              className={`proto-lib-import-row${focused ? " is-focus" : ""}`}
                              role="option"
                              aria-selected={focused}
                            >
                              <label className="proto-lib-import-check">
                                <input
                                  type="checkbox"
                                  checked={picked.has(s.surfaceId)}
                                  onChange={() => toggleSurface(s.surfaceId)}
                                />
                              </label>
                              <button
                                type="button"
                                className="proto-lib-import-name"
                                onClick={() => setFocusSurfaceId(s.surfaceId)}
                              >
                                {s.title}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                    {filteredSurfaces.length === 0 ? (
                      <p className="meta" style={{ padding: 10 }}>
                        没有匹配的页面
                      </p>
                    ) : null}
                  </div>
                  <div className="proto-lib-import-preview">
                    {importPreviewBusy ? (
                      <p className="meta">预览加载中…</p>
                    ) : importPreviewHtml ? (
                      <iframe
                        title="导入预览"
                        className="proto-lib-import-iframe"
                        sandbox="allow-scripts"
                        srcDoc={importSrcDoc}
                      />
                    ) : (
                      <p className="meta">点左侧页面名称可预览</p>
                    )}
                  </div>
                </div>
              </div>
            ) : projectId && !candBusy ? (
              <p className="meta">该项目没有可导入的影响范围</p>
            ) : null}
            <div
              className="toolbar"
              style={{ marginTop: 12, justifyContent: "flex-end" }}
            >
              <button
                type="button"
                className="btn btn-ghost"
                disabled={busy}
                onClick={() => setImportOpen(false)}
              >
                取消
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={busy || !picked.size}
                onClick={() => void doImport()}
              >
                {busy ? "导入中…" : `确认导入（${picked.size}）`}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
