import {ensurePrototypeTableActionLayout} from './prototypeTableActions';
import {matchStandalonePrototypeAction} from "./prototypeInlineAction";
import {createPrototypeModalStack} from "./prototypeModalStack";
const MSG_SCREEN="pm-prototype-screen";
export type PrototypeRuntimeWindow = Window & {
  __pmInteractionRuntimeInstalled?: boolean;
  __pmInteractionRuntimeDocument?: Document;
  switchScreen?: (id: string) => void;
  showScreen?: (id: string) => void;
  openModal?: (id: string) => void;
  closeModal?: (id: string) => void;
  pmOpenBoundSurface?: (id: string) => void;
};

/**
 * AI 自定义弹窗函数常通过 element.style.display 切换显隐，不会添加系统约定的
 * `.show`。预览隔离样式为防止弹窗串屏会用 !important 隐藏未 show 的节点，
 * 因此需要把这类真实的 inline 显隐变化同步成统一 class。
 */
export function syncLegacySurfaceVisibility(target: Element): void {
  const node = target as HTMLElement;
  const isSurface =
    node.classList?.contains("modal") ||
    node.classList?.contains("modal-overlay") ||
    node.classList?.contains("drawer") ||
    node.classList?.contains("drawer-overlay") ||
    node.getAttribute?.("role") === "dialog";
  if (!isSurface || !node.style) return;
  const display = node.style.getPropertyValue("display").trim().toLowerCase();
  const customVisible = ["open", "visible", "is-open", "is-visible"].some((name) =>
    node.classList.contains(name),
  );
  const mirrored = node.dataset?.pmRuntimeMirroredShow === "1";
  // No authored visibility signal: leave the standard show/active protocol alone.
  // When a mirrored custom class is removed, however, remove the show class too.
  if (!display && !customVisible && !mirrored) return;
  const visible = customVisible || Boolean(display && display !== "none");
  if (
    visible &&
    display &&
    display !== "none" &&
    node.style.getPropertyValue("--pm-surface-display") !== display
  ) {
    node.style.setProperty("--pm-surface-display", display);
  }
  node.classList.toggle("show", visible);
  if (node.dataset) {
    if (customVisible) node.dataset.pmRuntimeMirroredShow = "1";
    else delete node.dataset.pmRuntimeMirroredShow;
  }
  // 这类 AI 弹窗常把 panel 放在 overlay 内，只切 overlay 的 display；
  // 预览隔离样式会同时隐藏没有 .show 的内层 .modal，因此父层变化时要联动。
  if (
    node.classList.contains("modal-overlay") ||
    node.classList.contains("drawer-overlay")
  ) {
    node
      .querySelectorAll(".modal, .drawer, [role='dialog']")
      .forEach((panel) => {
        // Only this overlay's own panel; nested overlays must remain closed.
        const owner = panel.closest?.(".modal-overlay, .drawer-overlay");
        const parentPanel = panel.parentElement?.closest(".modal, .drawer, [role='dialog']");
        if ((!owner || owner === node) && (!parentPanel || !node.contains(parentPanel))) {
          panel.classList.toggle("show", visible);
          const panelNode = panel as HTMLElement;
          if (panelNode.dataset) {
            // The parent owns this visibility. Marking the child as an independently
            // mirrored surface makes its next z-index/class mutation hide it again.
            delete panelNode.dataset.pmRuntimeMirroredShow;
          }
        }
      });
  }
}

function bodyLevelHost(doc: Document, element: Element): HTMLElement {
  let host = element as HTMLElement;
  while (host.parentElement && host.parentElement !== doc.body) {
    host = host.parentElement;
  }
  return host;
}

/**
 * 隐藏 screen 时会写入 inline !important。重新激活前先还原创作者的 inline
 * 声明，再读取原型 CSS 的真实布局（flex/grid/block）；只有仍为 none 才退回 block。
 */
export function applyPrototypeScreenVisibility(
  doc: Document,
  element: Element,
  active: boolean,
): void {
  const node = element as HTMLElement;
  if (!node.dataset.pmRuntimeScreenDisplaySaved) {
    node.dataset.pmRuntimeScreenDisplaySaved = "1";
    node.dataset.pmRuntimeScreenDisplay = node.style.getPropertyValue("display");
    node.dataset.pmRuntimeScreenDisplayPriority =
      node.style.getPropertyPriority("display");
  }
  const saved = node.dataset.pmRuntimeScreenDisplay || "";
  const savedPriority = node.dataset.pmRuntimeScreenDisplayPriority || "";
  if (saved) node.style.setProperty("display", saved, savedPriority);
  else node.style.removeProperty("display");

  if (!active) {
    node.style.setProperty("display", "none", "important");
    // display:none already hides the page. A persistent visibility override
    // would keep authored style.display navigation invisible when it opens it.
    return;
  }

  const intended =
    element.getAttribute("data-pm-builder") === "1"
      ? "flex"
      : doc.defaultView?.getComputedStyle(node).display || "";
  node.style.setProperty(
    "display",
    intended && intended !== "none" ? intended : "block",
    "important",
  );
  node.style.setProperty("visibility", "visible", "important");
}

/**
 * 旧稿可能把 screen 放在 body > .app 内，而新 AI screen 直接追加到 body。
 * 切屏时除了隐藏 screen，还必须隐藏只包含非激活 screen 的顶层宿主，否则
 * 空的旧菜单壳仍占 800px，把目标页面推到首屏下方。
 */
export function syncPrototypeScreenHosts(
  doc: Document,
  active: Element | null,
): void {
  if (!doc.body) return;
  const screens = Array.from(doc.querySelectorAll(".screen"));
  const activeHost = active ? bodyLevelHost(doc, active) : null;
  const wrapperHosts = new Set<HTMLElement>();
  for (const screen of screens) {
    const host = bodyLevelHost(doc, screen);
    if (host !== screen && host !== doc.body) wrapperHosts.add(host);
  }
  // Legacy .app containers survive when their final child screen is deleted.
  // They no longer appear in the screen-derived host set but still occupy 100vh.
  if (active && activeHost === active) {
    for (const shell of Array.from(doc.querySelectorAll<HTMLElement>("body > .app:not(.screen)"))) {
      if (shell !== activeHost) wrapperHosts.add(shell);
    }
  }
  for (const host of wrapperHosts) {
    if (host === activeHost) {
      if (host.dataset.pmRuntimeHiddenHost === "1") {
        const saved = host.dataset.pmRuntimeHostDisplay || "";
        const priority = host.dataset.pmRuntimeHostDisplayPriority || "";
        if (saved) host.style.setProperty("display", saved, priority);
        else host.style.removeProperty("display");
        host.style.removeProperty("visibility");
        host.style.removeProperty("pointer-events");
        delete host.dataset.pmRuntimeHiddenHost;
        delete host.dataset.pmRuntimeHostDisplay;
        delete host.dataset.pmRuntimeHostDisplayPriority;
      }
      continue;
    }
    if (host.dataset.pmRuntimeHiddenHost !== "1") {
      host.dataset.pmRuntimeHiddenHost = "1";
      host.dataset.pmRuntimeHostDisplay = host.style.getPropertyValue("display");
      host.dataset.pmRuntimeHostDisplayPriority =
        host.style.getPropertyPriority("display");
    }
    host.style.setProperty("display", "none", "important");
    host.style.setProperty("visibility", "hidden", "important");
    host.style.setProperty("pointer-events", "none", "important");
  }
}

/**
 * 原型历史稿可能缺少公共交互脚本，或被灰屏兜底写入的 inline !important
 * 阻断后续 class 切屏。iframe 同源加载后统一补齐运行时，并让切屏同步修正
 * inline display，保证按钮绑定的整页表单和弹窗都能实际打开。
 */
/** Resolve authored layout without the preview visibility override; never persist it. */
export function preservePrototypeSurfaceLayouts(doc: Document): void {
  if (!doc.defaultView?.getComputedStyle || !doc.querySelectorAll) return;
  const styles = Array.from(doc.querySelectorAll<HTMLStyleElement>('style[data-pm-sanitize-overlays-v7]'));
  const sheets = styles.flatMap(style => style.sheet ? [{sheet: style.sheet, disabled: style.sheet.disabled}] : []);
  try {
    sheets.forEach(({sheet}) => { sheet.disabled = true; });
    doc.querySelectorAll<HTMLElement>('.modal, .drawer, .modal-overlay, .drawer-overlay').forEach(node => {
      const originalClass = node.getAttribute('class');
      const originalStyle = node.getAttribute('style');
      let display = '';
      try {
        node.classList.add('show');
        if (node.style.display === 'none') node.style.removeProperty('display');
        display = doc.defaultView!.getComputedStyle(node).display;
      } finally {
        if (originalClass === null) node.removeAttribute('class'); else node.setAttribute('class', originalClass);
        if (originalStyle === null) node.removeAttribute('style'); else node.setAttribute('style', originalStyle);
      }
      const fallback = node.classList.contains('modal') ? 'block' : 'flex';
      node.style.setProperty('--pm-surface-display', display && display !== 'none' ? display : fallback);
    });
  } finally {
    sheets.forEach(({sheet, disabled}) => { sheet.disabled = disabled; });
  }
}

export function ensurePrototypeInteractionRuntime(
  doc: Document,
  rawWin: Window,
): void {
  const win = rawWin as PrototypeRuntimeWindow;
  // Do not bind against about:blank / an incompletely parsed srcdoc: later authored
  // scripts can replace the wrappers while the Window retains our installed flag.
  if (doc.readyState === "loading") return;
  if (win.__pmInteractionRuntimeDocument === doc) return;
  win.__pmInteractionRuntimeInstalled = true;
  win.__pmInteractionRuntimeDocument = doc;
  preservePrototypeSurfaceLayouts(doc);

  const previousSwitch = win.switchScreen;
  const previousShow = win.showScreen;
  const previousOpen = win.openModal;
  const previousClose = win.closeModal;
  const modals = createPrototypeModalStack(doc);

  const isScreen = (el: Element | null): boolean =>
    Boolean(el && /\bscreen\b/.test(String(el.className || "")));

  const enforceScreen = (id: string) => {
    const target = doc.getElementById(id);
    if (!target || !isScreen(target)) return;
    modals.closeAll();
    doc.querySelectorAll(".screen").forEach((el) => {
      const active = el === target;
      el.classList.toggle("active", active);
      applyPrototypeScreenVisibility(doc, el, active);
    });
    syncPrototypeScreenHosts(doc, target);
    doc.body?.classList.toggle(
      "pm-builder-mode",
      target.getAttribute("data-pm-builder") === "1",
    );
    try {
      if (win.parent && win.parent !== win) {
        win.parent.postMessage(
          { type: MSG_SCREEN, screenId: String(id || "") },
          "*",
        );
      }
    } catch {
      /* ignore */
    }
  };

  win.switchScreen = (id: string) => {
    const target = doc.getElementById(id);
    // 目标页不存在时绝不先跑旧 switchScreen：旧实现常先去掉全部 .active，预览会变空白。
    if (!target || !isScreen(target)) return;
    try {
      previousSwitch?.(id);
    } catch {
      /* fallback below */
    }
    enforceScreen(id);
  };

  // 历史稿常用 showScreen，仅切 class 会被预览固定的 inline display 覆盖。
  win.showScreen = (id: string) => {
    const target = doc.getElementById(id);
    if (!target || !isScreen(target)) return;
    try { previousShow?.(id); } catch { /* enforce visibility below */ }
    enforceScreen(id);
  };

  win.openModal = (id: string) => {
    const target = doc.getElementById(id);
    if (isScreen(target)) {
      win.switchScreen?.(id);
      return;
    }
    const original = () => { try { previousOpen?.(id); } catch { /* fallback */ } };
    if (modals.open(id, original)) return;
    doc.getElementById(`${id}Overlay`)?.classList.add("show");
    target?.classList.add("show");
  };

  win.closeModal = (id: string) => {
    const original = () => { try { previousClose?.(id); } catch { /* fallback */ } };
    if (modals.close(id, original)) return;
    doc.getElementById(`${id}Overlay`)?.classList.remove("show");
    doc.getElementById(id)?.classList.remove("show");
  };

  win.pmOpenBoundSurface = (id: string) => {
    if (isScreen(doc.getElementById(id))) {
      win.switchScreen?.(id);
      return;
    }
    win.openModal?.(id);
  };

  // 部分 WebView / srcdoc 环境会保留 inline onclick 文本却不执行内嵌脚本。
  // 在 document 捕获阶段接管系统生成的四类标准动作，确保历史分享稿仍可交互。
  doc.addEventListener(
    "click",
    (event) => {
      const source = event.target as
        | (Element & { parentElement?: Element | null })
        | null;
      const clickable =
        source?.closest?.("[onclick]") ||
        source?.parentElement?.closest?.("[onclick]");
      const raw = clickable?.getAttribute("onclick") || "";
      // A backdrop's inline close handler must not run for clicks inside its panel.
      if (clickable && modals.isMask(clickable) &&
          (source !== clickable || !modals.isTopMask(clickable))) {
        return;
      }
      // Compound handlers must execute their own initialization before our wrapped helper.
      const match = matchStandalonePrototypeAction(raw);
      if (!match) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const [, action, id] = match;
      if (action === "closeModal") win.closeModal?.(id);
      else if (action === "switchScreen") win.switchScreen?.(id);
      else if (action === "showScreen") win.showScreen?.(id);
      else if (action === "openModal") win.openModal?.(id);
      else win.pmOpenBoundSurface?.(id);
    },
    true,
  );

  // Imported prototypes sometimes open a dialog by directly mutating
  // `getElementById(...).style/classList` instead of calling openModal().
  // In WebViews that retain inline onclick text but do not execute it, the
  // capture fallback above cannot see those custom handlers. Run this fallback
  // in the bubble phase: authored inline code gets the first chance to update
  // row-specific content, and only a still-hidden surface is opened here.
  doc.addEventListener("click", (event) => {
    const source = event.target as Element | null;
    const clickable = source?.closest?.("[onclick]");
    const raw = clickable?.getAttribute("onclick") || "";
    const id = directInlineSurfaceTarget(raw, doc);
    if (!id) return;
    const target = doc.getElementById(id) as HTMLElement | null;
    if (!target) return;
    const display = doc.defaultView?.getComputedStyle?.(target).display || target.style.display;
    if (display !== "none" && target.style.display !== "none") return;
    win.openModal?.(id);
  });

  doc.addEventListener("keydown", (event) => {
    const top = modals.topId();
    if (event.key !== "Escape" || !top) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    win.closeModal?.(top);
  }, true);
  if(typeof doc.createElement === 'function' && doc.head)ensurePrototypeTableActionLayout(doc);
  modals.sync();

  // 自定义 onclick（如 openXxx(this)）执行后监听其 inline style 变化，
  // 兼容 AI 已生成函数和弹窗，但没有使用 openModal/.show 协议的历史及新稿。
  // 必须使用 iframe 自己 realm 的 MutationObserver；父窗口构造器配合
  // `instanceof Element` 会把 iframe 内节点判成另一套 Element，监听形同失效。
  const Observer = (
    rawWin as unknown as {
      MutationObserver?: typeof MutationObserver;
    }
  ).MutationObserver;
  const observeRoot = doc.documentElement || doc.body;
  if (typeof Observer === "function" && observeRoot) {
    const observer = new Observer((records: MutationRecord[]) => {
      const surfaces = new Set<Element>();
      for (const record of records) {
        if (
          record.type === "attributes" &&
          (record.attributeName === "style" || record.attributeName === "class") &&
          record.target.nodeType === 1
        ) {
          const target = record.target as Element;
          if (target.matches('.modal, .drawer, [role="dialog"], .modal-overlay, .drawer-overlay, .overlay')) surfaces.add(target);
        }
      }
      // Row hover, animation and progress updates must not rescan every dialog.
      for (const surface of surfaces) syncLegacySurfaceVisibility(surface);
      if (surfaces.size) modals.sync();
    });
    observer.observe(observeRoot, {
      attributes: true,
      attributeFilter: ["style", "class"],
      subtree: true,
    });
  }
}

/** Resolve a modal/drawer directly shown by an imported inline click handler. */
export function directInlineSurfaceTarget(handler: string, doc: Document): string | null {
  const directShow = /\b(?:document|[A-Za-z_$][\w$]*)\.getElementById\(\s*['"]([^'"]+)['"]\s*\)\s*\.(?:classList\.add\(\s*['"](?:show|open|active)['"]\s*\)|style\.display\s*=\s*['"](?:block|flex|grid|inline-block|inline-flex)['"])/g;
  for (const match of handler.matchAll(directShow)) {
    const id = match[1];
    const node = doc.getElementById(id);
    if (node?.matches?.('.modal, .drawer, [role="dialog"]')) return id;
  }
  return null;
}

