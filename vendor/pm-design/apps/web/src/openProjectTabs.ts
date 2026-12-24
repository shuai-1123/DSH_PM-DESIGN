/** 多项目 Tab 会话（本机 localStorage，刷新后仍保留） */

const KEY = "pm-design-open-tabs";
const CHANGE = "pm-design-tabs-changed";

export type OpenProjectTab = {
  id: string;
  name: string;
  /** 上次停留的路径，如 /projects/xxx/chat */
  path: string;
};

function read(): OpenProjectTab[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (t): t is OpenProjectTab =>
          Boolean(t) &&
          typeof (t as OpenProjectTab).id === "string" &&
          typeof (t as OpenProjectTab).path === "string",
      )
      .map((t) => ({
        id: t.id,
        name: typeof t.name === "string" && t.name.trim() ? t.name : "未命名",
        path: t.path,
      }));
  } catch {
    return [];
  }
}

function write(tabs: OpenProjectTab[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(tabs));
  } catch {
    /* ignore */
  }
  try {
    window.dispatchEvent(new Event(CHANGE));
  } catch {
    /* ignore */
  }
}

export function listOpenProjectTabs(): OpenProjectTab[] {
  return read();
}

/** 打开或刷新某个项目 Tab（同 id 只保留一个） */
export function upsertOpenProjectTab(tab: OpenProjectTab) {
  const name = tab.name.trim() || "未命名";
  const path = tab.path || `/projects/${tab.id}`;
  const tabs = read();
  const i = tabs.findIndex((t) => t.id === tab.id);
  if (i >= 0) {
    const prev = tabs[i]!;
    if (prev.name === name && prev.path === path) return;
    tabs[i] = { id: tab.id, name, path };
  } else {
    tabs.push({ id: tab.id, name, path });
  }
  write(tabs);
}

export function updateOpenProjectTabName(id: string, name: string) {
  const next = name.trim() || "未命名";
  const tabs = read();
  const t = tabs.find((x) => x.id === id);
  if (!t || t.name === next) return;
  t.name = next;
  write(tabs);
}

/** 关闭 Tab；若关的是当前项，返回应跳转的下一个 Tab，否则返回 null（调用方自行决定是否导航） */
export function closeOpenProjectTab(
  id: string,
): { next: OpenProjectTab | null; wasPresent: boolean } {
  const tabs = read();
  const i = tabs.findIndex((t) => t.id === id);
  if (i < 0) return { next: null, wasPresent: false };
  tabs.splice(i, 1);
  write(tabs);
  if (tabs.length === 0) return { next: null, wasPresent: true };
  return { next: tabs[Math.min(i, tabs.length - 1)]!, wasPresent: true };
}

export function removeOpenProjectTab(id: string) {
  closeOpenProjectTab(id);
}

export function clearAllOpenProjectTabs() {
  write([]);
}

export function subscribeOpenProjectTabs(onChange: () => void): () => void {
  const handler = () => onChange();
  window.addEventListener(CHANGE, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(CHANGE, handler);
    window.removeEventListener("storage", handler);
  };
}
