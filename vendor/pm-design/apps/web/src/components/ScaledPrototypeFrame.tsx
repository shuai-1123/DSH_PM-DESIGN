import {PrototypeInlineEditor,type InlineEditRequest,type InlineEditRect} from './PrototypeInlineEditor';
import {needsLegacyPrototypeNavigation} from '../../../shared/prototypeNavigationContract';
import {prototypeHtmlDocuments,documentForSurface} from '../../../shared/prototypeHtmlDocuments';
import {prototypeEditIdentities} from '../prototypeEditableSource';
import {canvasPagePreviewSource} from '../../../shared/prototypeCanvasDocument';
import {buildPrototypePreviewDocument,PROTOTYPE_PREVIEW_SANDBOX} from '../prototypePreviewDocument';
import {guardPrototypeExecution} from '../prototypeExecutionGuard';
import { COLUMN_MARK_RUNTIME } from "../prototypeColumnMarks";
import { DESKTOP_VIEWPORT_RUNTIME } from "../prototypeDesktopViewport";
import { injectPrototypeObserverGuard } from "../prototypeObserverGuard";
import { PROTOTYPE_FRAME_RUNTIME } from "../prototypeFrameRuntime.generated";
export type {PrototypeRuntimeWindow} from "../prototypeRuntime";
export {ensurePrototypeInteractionRuntime, syncLegacySurfaceVisibility, applyPrototypeScreenVisibility, syncPrototypeScreenHosts, preservePrototypeSurfaceLayouts, directInlineSurfaceTarget} from "../prototypeRuntime";
import { MOBILE_VIEWPORT_RUNTIME } from "../prototypeMobileViewport";
import { DYNAMIC_MARK_RUNTIME, MARK_SURFACE_SELECTOR, type DynamicMarkTarget } from "../prototypeDynamicMarks";
import { DYNAMIC_TEXT_RUNTIME, type DynamicTextTarget, type PrototypeTextTarget } from "../prototypeDynamicText";



import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  activatePrototypeScope,
  sanitizePrototypeOverlays,
} from "../impactScope";

export type PrototypeSelection = {
  tag: string;
  label: string;
  selector: string;
  outerHTML: string;
  scope?: string;
  screenId?: string;
  blockId?: string;
  /** 选中节点过大，请点更小的控件 */
  tooLarge?: boolean;
  rect?: InlineEditRect;
};

export type PrototypeVisualOperation =
  | { op: "set_style"; nodeId: string; style: Record<string,string|null> }
  | { op: "set_outer_html"; nodeId: string; html: string }
  | { op: "set_text"; nodeId: string; text: string; textTarget?: PrototypeTextTarget }
  | { op: "set_dynamic_text"; nodeId: string; text: string; target: DynamicTextTarget }
  | {
      op: "set_attributes";
      nodeId: string;
      attributes: Record<string, string | null>;
    }
  | { op: "remove_node"; nodeId: string }
  | {
      op: "insert_before" | "insert_after" | "append_child";
      nodeId: string;
      html: string;
    };

export type PrototypeVisualSelection = {
  outerHTML?:string;
  inlineStyle?:string;
  canEditStructure?:boolean;
  parentNodeId?:string;
  textOptions?: Array<PrototypeTextTarget & { dynamicNodeId?: string; dynamicTarget?: DynamicTextTarget }>;
  dynamicTarget?: DynamicTextTarget;
  nodeId: string;
  tag: string;
  label: string;
  text: string;
  scope?: string;
  screenId?: string;
  attributeName?: string;
  attributeValue?: string;
  attributeOptions?: Array<{ name: string; label: string; value: string }>;
  canEditText: boolean;
  canDelete: boolean;
  unavailableReason?: string;
};

export type PrototypeVisualCommand = {
  id: number;
  operation: PrototypeVisualOperation | {op:"select_parent";nodeId:string};
};

type Props = {
  /** AI authored pages render their CSS unchanged; system components retain viewport adaptation. */
  respectAuthorStyles?: boolean;
  legacyNavigation?: boolean;
  html: string;
  /** 设计稿参考宽度，用于等比缩放 */
  designWidth?: number;
  /** 设计稿参考高度 */
  designHeight?: number;
  /** 手机分享按宽度等比缩放，保留设计稿高度，不反向拉长 iframe。 */
  fitWidth?: boolean;
  /** Harness: preserve design viewport, fit the complete page and dock it to the top. */
  fitAvailable?: boolean;
  title?: string;
  emptyText?: string;
  emptyAction?: ReactNode;
  /** 保留已有原型并覆盖生成中状态；空画布则展示生成中占位 */
  loading?: boolean;
  loadingText?: string;
  /** AI 生成时展示轮换的轻量插画；普通数据加载仍使用转圈。 */
  loadingVariant?: "spinner" | "prototype";
  loadingOperation?: "generate" | "modify";
  /** 点选模式：点击元素后回调 */
  selectMode?: boolean;
  onSelect?: (selection: PrototypeSelection) => void;
  inlineEdit?: InlineEditRequest;
  /** 直接在 iframe 画布中编辑字段、删除和新增节点。 */
  visualEditMode?: boolean;
  onVisualSelect?: (selection: PrototypeVisualSelection | null) => void;
  onVisualOperation?: (operation: PrototypeVisualOperation) => void;
  visualCommand?: PrototypeVisualCommand | null;
  /** 打标记模式：点击组件内小组件切换红框 */
  markMode?: boolean;
  onMarkToggle?: (ev: {
    dynamicMark?: DynamicMarkTarget;
    markId: string;
    marked: boolean;
    indexPath: string;
    surfaceId?: string;
    relativePath?: string;
    elementId?: string;
    nodeId?: string;
    label?: string;
  }) => void;
  /** 手建组件右键菜单（编辑/删除） */
  blockMenuEnabled?: boolean;
  onBlockContextMenu?: (ev: PrototypeBlockMenuEvent) => void;
  /** 原型内切屏（如快捷卡片进入链接页） */
  onScreenChange?: (screenId: string) => void;
  /** Explicit authored navigation to another known HTML document/page. */
  onNavigatePage?: (surfaceId:string) => void;
  /**
   * 目标页面/弹窗。公共预览会先在 srcDoc 中固化目标，再在 iframe
   * 加载后重复导航，避免原型自己的初始化脚本恢复默认页。
   */
  activeScreenId?: string;
  activeOverlayId?: string;
  /** Stable directory IDs supplied by the host; never inferred from authored names. */
  navigationPageIds?: string[];
  /**
   * 原型在画布中的对齐方式。
   * - center：居中（默认，工作室）
   * - top：置顶靠上（分享页等）
   */
  align?: "center" | "top";
};

const PROTOTYPE_LOADING_SCENES = [
  { key: "flow" },
  { key: "layout" },
  { key: "interaction" },
] as const;

const PROTOTYPE_LOADING_MESSAGES = ["正在生成中，请稍等...", "AI正在努力工作中..."] as const;

export function PrototypeLoadingIllustration({ text, modifying = false }: { text: string; modifying?: boolean }) {
  const [scene, setScene] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(
      () => setScene((current) => (current + 1) % (PROTOTYPE_LOADING_SCENES.length * PROTOTYPE_LOADING_MESSAGES.length)),
      2200,
    );
    return () => window.clearInterval(timer);
  }, []);
  const sceneIndex = scene % PROTOTYPE_LOADING_SCENES.length;
  const current = PROTOTYPE_LOADING_SCENES[sceneIndex];
  return (
    <div className="prototype-loading-illustration">
      <div className={`prototype-loading-art is-${current.key}`} aria-hidden="true">
        <span className="prototype-loading-node node-a" />
        <span className="prototype-loading-node node-b" />
        <span className="prototype-loading-node node-c" />
        <span className="prototype-loading-line line-a" />
        <span className="prototype-loading-line line-b" />
      </div>
      <div className="prototype-loading-copy">
        <strong key={scene}>{modifying ? ["正在修改中，请稍等...", "AI正在努力工作中..."][scene % PROTOTYPE_LOADING_MESSAGES.length] : PROTOTYPE_LOADING_MESSAGES[scene % PROTOTYPE_LOADING_MESSAGES.length]}</strong>
        <span>{text}</span>
      </div>
      <div className="prototype-loading-dots" aria-hidden="true">
        {PROTOTYPE_LOADING_SCENES.map((item, index) => (
          <i key={item.key} className={index === sceneIndex ? "is-active" : ""} />
        ))}
      </div>
    </div>
  );
}

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.1;
const MSG_SELECT = "pm-prototype-select";
const MSG_MODE = "pm-prototype-select-mode";
const MSG_CLEAR = "pm-prototype-clear-highlight";
const MSG_BLOCK_MENU = "pm-prototype-block-menu";
const MSG_BLOCK_MENU_MODE = "pm-prototype-block-menu-mode";
const MSG_MARK_MODE = "pm-prototype-mark-mode";
const MSG_MARK_TOGGLE = "pm-prototype-mark-toggle";
const MSG_SCREEN = "pm-prototype-screen";
const MSG_VISUAL_MODE = "pm-prototype-visual-edit-mode";
const MSG_VISUAL_SELECT = "pm-prototype-visual-select";
const MSG_VISUAL_OPERATION = "pm-prototype-visual-operation";
const MSG_VISUAL_APPLY = "pm-prototype-visual-apply";

export type PrototypeBlockMenuEvent = {
  blockId: string;
  blockType: string;
  /** 相对父页面视口的坐标，可直接用于菜单定位 */
  clientX: number;
  clientY: number;
  /** AI 自由口袋（非系统组件，默认不可删） */
  aiFree?: boolean;
};

function clampZoom(value: number) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
}

/** 标记模式只能冻结一份真实原型；空 srcDoc 必须继续跟随 live 内容。 */
export function resolvePrototypeSrcDoc(
  liveSrcDoc: string,
  frozenSrcDoc: string | null,
  markMode: boolean,
): string {
  return markMode && frozenSrcDoc?.trim() ? frozenSrcDoc : liveSrcDoc;
}

/** 注入到原型 iframe：点选捕获 + 高亮 + 手建组件右键 + 打标记 */
const PICKER_SCRIPT = `
(function () {
  if (window.__pmPickerInstalled) return;
  window.__pmPickerInstalled = true;
  window.__pmSelectMode = false;
  window.__pmVisualEditMode = false;
  window.__pmBlockMenuMode = false;
  window.__pmMarkMode = false;
  var selected = null;
  var STYLE_ID = "pm-picker-style";

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent =
      "html.pm-select-mode, html.pm-select-mode * { cursor: crosshair !important; }" +
      "html.pm-visual-edit-mode, html.pm-visual-edit-mode * { cursor: default !important; }" +
      "html.pm-visual-edit-mode [data-pm-node-id]:hover { outline: 2px dashed rgba(35,131,226,0.6) !important; outline-offset: 2px !important; cursor: pointer !important; }" +
      "html.pm-visual-edit-mode [contenteditable='plaintext-only'] { white-space: pre-wrap !important; cursor: text !important; outline: 2px solid #2383e2 !important; background: rgba(255,255,255,0.96) !important; }" +
      ".pm-picker-hover { outline: 2px dashed rgba(35,131,226,0.7) !important; outline-offset: 2px !important; }" +
      ".pm-picker-selected { outline: 2px solid #2383e2 !important; outline-offset: 2px !important; box-shadow: 0 0 0 4px rgba(35,131,226,0.18) !important; }" +
      "html.pm-block-menu-mode [data-pm-block-id] { cursor: context-menu; }" +
      "html.pm-block-menu-mode [data-pm-block-id]:hover { outline: 1px dashed rgba(100,116,139,0.55); outline-offset: 2px; }" +
      "[data-pm-mark='1'] { outline: 2px solid #e11d48 !important; outline-offset: 3px !important; box-shadow: 0 0 0 1px rgba(225,29,72,0.2) !important; }" +
      "html.pm-mark-mode, html.pm-mark-mode * { cursor: pointer !important; }" +
      "html.pm-mark-mode .pm-mark-hover { outline: 2px dashed rgba(225,29,72,0.55) !important; outline-offset: 3px !important; }";
    document.head.appendChild(s);
  }

  function setMode(on) {
    window.__pmSelectMode = !!on;
    ensureStyle();
    document.documentElement.classList.toggle("pm-select-mode", !!on);
    if (!on) clearHighlight();
  }

  var disabledProxies=[];
  function clearDisabledProxies(){disabledProxies.forEach(function(item){item.proxy.remove();});disabledProxies=[];}
  function placeDisabledProxies(){disabledProxies.forEach(function(item){
    var rect=item.target.getBoundingClientRect(),style=window.getComputedStyle(item.target);
    var visible=window.__pmVisualEditMode&&item.target.isConnected&&style.visibility!=='hidden'&&style.visibility!=='collapse';
    var left=Math.max(0,rect.left),top=Math.max(0,rect.top),right=Math.min(window.innerWidth,rect.right),bottom=Math.min(window.innerHeight,rect.bottom);
    for(var parent=item.target.parentElement;parent&&parent!==document.body;parent=parent.parentElement){
      var parentStyle=window.getComputedStyle(parent),bounds=parent.getBoundingClientRect();
      if(parentStyle.opacity==='0'||parent.hidden||parent.inert)visible=false;
      if(/auto|scroll|hidden|clip/.test(parentStyle.overflowX)){left=Math.max(left,bounds.left);right=Math.min(right,bounds.right);}
      if(/auto|scroll|hidden|clip/.test(parentStyle.overflowY)){top=Math.max(top,bounds.top);bottom=Math.min(bottom,bounds.bottom);}
    }
    item.proxy.style.setProperty('display',visible&&right>left&&bottom>top?'block':'none','important');
    item.proxy.style.setProperty('left',left+'px','important');item.proxy.style.setProperty('top',top+'px','important');
    item.proxy.style.setProperty('width',Math.max(0,right-left)+'px','important');item.proxy.style.setProperty('height',Math.max(0,bottom-top)+'px','important');
  });}
  function createDisabledProxies(){
    clearDisabledProxies();
    document.querySelectorAll('button:disabled[data-pm-node-id],input:disabled[data-pm-node-id],textarea:disabled[data-pm-node-id],select:disabled[data-pm-node-id]').forEach(function(target){
      var proxy=document.createElement('span');proxy.setAttribute('data-pm-inline-editor','disabled-hit');proxy.setAttribute('aria-hidden','true');
      proxy.style.cssText='position:fixed!important;z-index:2147483645!important;pointer-events:auto!important;cursor:text!important;background:transparent!important;';
      ['click','dblclick'].forEach(function(type){proxy.addEventListener(type,function(event){event.preventDefault();event.stopImmediatePropagation();target.dispatchEvent(new MouseEvent(type,{bubbles:true,cancelable:true,clientX:event.clientX,clientY:event.clientY}));});});
      document.body.appendChild(proxy);disabledProxies.push({proxy:proxy,target:target});
    });placeDisabledProxies();
  }
  window.addEventListener('resize',placeDisabledProxies);document.addEventListener('scroll',placeDisabledProxies,true);

  var editIdentities=[];
  function syncEditIdentities(){
    if(window.__pmVisualEditMode||window.__pmMarkMode){
      (window.__pmPickerIdentityHints||[]).forEach(function(h){var el;try{el=document.querySelector(h.selector);}catch{return;}if(!el||el.tagName.toLowerCase()!==h.tag||el.hasAttribute('data-pm-node-id'))return;el.setAttribute('data-pm-node-id',h.nodeId);editIdentities.push({el:el,id:h.nodeId});});
    }else{editIdentities.forEach(function(h){if(h.el.getAttribute('data-pm-node-id')===h.id)h.el.removeAttribute('data-pm-node-id');});editIdentities=[];}
  }
  function setVisualEditMode(on) {
    window.__pmVisualEditMode = !!on;
    syncEditIdentities();
    ensureStyle();
    document.documentElement.classList.toggle("pm-visual-edit-mode", !!on);
    if(on)createDisabledProxies();else{clearDisabledProxies();clearHighlight();}
  }

  function setBlockMenuMode(on) {
    window.__pmBlockMenuMode = !!on;
    ensureStyle();
    document.documentElement.classList.toggle("pm-block-menu-mode", !!on);
  }

  function setMarkMode(on) {
    window.__pmMarkMode = !!on;
    syncEditIdentities();
    ensureStyle();
    document.documentElement.classList.toggle("pm-mark-mode", !!on);
    if (on) guardNavigation();
  }

  /** 打标记时禁止切屏/开弹窗，避免点列表操作跳走 */
  function guardNavigation() {
    function wrap(name) {
      var fn = window[name];
      if (typeof fn !== "function" || fn.__pmMarkGuard) return;
      var orig = fn;
      var wrapped = function () {
        if (window.__pmMarkMode) return;
        return orig.apply(this, arguments);
      };
      wrapped.__pmMarkGuard = true;
      window[name] = wrapped;
    }
    wrap("switchScreen");
    wrap("openModal");
    wrap("openPmSurface");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", guardNavigation);
  } else {
    guardNavigation();
  }

  function clearHighlight() {
    if (selected) {
      selected.classList.remove("pm-picker-selected");
      selected = null;
    }
    document.querySelectorAll(".pm-picker-hover").forEach(function (el) {
      el.classList.remove("pm-picker-hover");
    });
  }

  function cssPath(el) {
    if (!el || el.nodeType !== 1) return "";
    if (el.id) return "#" + CSS.escape(el.id);
    var parts = [];
    var cur = el;
    var depth = 0;
    while (cur && cur.nodeType === 1 && depth < 6 && cur.tagName.toLowerCase() !== "html") {
      var tag = cur.tagName.toLowerCase();
      if (cur.id) {
        parts.unshift("#" + CSS.escape(cur.id));
        break;
      }
      var scope = cur.getAttribute("data-scope");
      if (scope) {
        parts.unshift(tag + '[data-scope="' + scope.replace(/"/g, '\\\\"') + '"]');
        break;
      }
      var cls = (cur.className && typeof cur.className === "string")
        ? cur.className.trim().split(/\\s+/).filter(Boolean).slice(0, 2)
        : [];
      var part = tag;
      if (cls.length) part += "." + cls.map(function (c) { return CSS.escape(c); }).join(".");
      var parent = cur.parentElement;
      if (parent) {
        var siblings = Array.prototype.filter.call(parent.children, function (n) {
          return n.tagName === cur.tagName;
        });
        if (siblings.length > 1) {
          var idx = Array.prototype.indexOf.call(siblings, cur) + 1;
          part += ":nth-of-type(" + idx + ")";
        }
      }
      parts.unshift(part);
      cur = parent;
      depth++;
    }
    return parts.join(" > ");
  }

  function pickLabel(el) {
    var t = (el.innerText || el.textContent || "").replace(/\\s+/g, " ").trim();
    if (t.length > 40) t = t.slice(0, 40) + "…";
    if (t) return t;
    return el.getAttribute("aria-label") || el.getAttribute("title") || el.tagName.toLowerCase();
  }

  function findScope(el) {
    var s = el.closest("[data-scope]");
    return s ? s.getAttribute("data-scope") || "" : "";
  }

  function findScreenId(el) {
    var s = el.closest("section.screen, .screen, [data-screen]");
    if (!s) return "";
    return s.id || s.getAttribute("data-screen") || "";
  }

  function findBlockEl(el) {
    if (!el || el.nodeType !== 1) return null;
    var byId = el.closest("[data-pm-block-id]");
    if (byId) return byId;
    // 整页/弹窗表单：点到顶栏、底栏或空白区时，落到 detail 组件（否则右键无菜单）
    var screen = el.closest("section.screen, .screen, [data-screen]");
    if (screen) {
      var embedded =
        screen.getAttribute("data-pm-embedded") === "1" ||
        !!screen.querySelector(".pm-form-page, .pm-detail, [data-pm-block-type='detail']");
      if (embedded) {
        var detailInScreen = screen.querySelector(
          "[data-pm-block-type='detail'][data-pm-block-id]"
        );
        if (detailInScreen) return detailInScreen;
      }
    }
    var modalDetail = el.closest(
      ".modal[data-pm-block-type='detail'], .pm-detail[data-pm-block-id], [data-pm-block-type='detail']"
    );
    if (modalDetail && modalDetail.getAttribute("data-pm-block-id")) {
      return modalDetail;
    }
    return null;
  }

  /** 点选目标：优先小控件；避免选中整页主区导致合并时误删其它组件 */
  function pickSelectTarget(el) {
    if (!el || el.nodeType !== 1) return null;
    var interactive = el.closest(
      "button, a, input, select, textarea, label, .btn, .pm-cardlist-btn, .pm-weui-btn, .pm-weui-link, .pm-menu-item"
    );
    if (interactive && interactive !== document.body) return interactive;
    var MAX = 2000;
    var cur = el;
    var best = el;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      var cls = (cur.className && String(cur.className)) || "";
      var tag = (cur.tagName || "").toLowerCase();
      if (
        tag === "section" ||
        tag === "body" ||
        tag === "html" ||
        /(^|\\s)(pm-page-main|pm-page-shell|pm-page-sider|screen|pm-mobile-shell)(\\s|$)/.test(cls)
      ) {
        return best;
      }
      var size = (cur.outerHTML || "").length;
      if (size > MAX) return best;
      best = cur;
      cur = cur.parentElement;
    }
    return best;
  }

  function pickVisualTarget(el) {
    if (!el || el.nodeType !== 1) return null;
    if (dynamicTextAddress(el)) return el;
    var hit = el.closest(
      "button, a, input, select, textarea, label, th, td, [data-pm-node-id]"
    );
    if (!hit || hit === document.body || hit === document.documentElement) return null;
    return hit;
  }

  // Script-created nodes have no persisted ID. Address a leaf relative to its
  // nearest source-backed ancestor, and guard replay with its original text.
  function dynamicMarkAddress(el) {
    if (!el || el.getAttribute("data-pm-node-id")) return null;
    var root = el.parentElement && el.parentElement.closest("[data-pm-node-id]");
    if (!root) return null;
    var path = [], current = el;
    while (current !== root) {
      path.unshift(Array.prototype.indexOf.call(current.parentElement.children, current));
      current = current.parentElement;
    }
    return { nodeId: root.getAttribute("data-pm-node-id"), path: path,
      tag: el.tagName.toLowerCase(), text: el.textContent || "" };
  }

  function dynamicTextAddress(el) {
    if (!el || el.getAttribute("data-pm-node-id") ||
        /^(input|textarea|img|script|style|template|noscript)$/.test(el.tagName.toLowerCase())) return null;
    var root = el.parentElement && el.parentElement.closest("[data-pm-node-id]");
    if (!root || !root.closest(".screen, .modal, .drawer")) return null;
    var path = [], current = el;
    while (current !== root) {
      path.unshift(Array.prototype.indexOf.call(current.parentElement.children, current));
      current = current.parentElement;
    }
    var rules = [];
    try { rules = JSON.parse(root.getAttribute("data-pm-text-overrides") || "[]"); } catch (err) {}
    var old = rules.find(function(rule) { return !rule.textPath && JSON.stringify(rule.path) === JSON.stringify(path) && rule.tag === el.tagName.toLowerCase(); });
    return { nodeId: root.getAttribute("data-pm-node-id"), target: {
      path: path, tag: el.tagName.toLowerCase(), originalText: old ? old.originalText : el.textContent || ""
    }};
  }

  function textOperation(el, text, address, textTarget) {
    address = address || dynamicTextAddress(el);
    return address
      ? { op: "set_dynamic_text", nodeId: address.nodeId, target: address.target, text: text }
      : { op: "set_text", nodeId: el.getAttribute("data-pm-node-id"), text: text, textTarget: textTarget };
  }

  function visualAttributeName(el) {
    var tag = (el && el.tagName || "").toLowerCase();
    if (tag === "input") return /^(button|submit|reset)$/.test(el.type) || el.value ? "value" : "placeholder";
    if (tag === "textarea") return el.value ? "value" : "placeholder";
    if (tag === "img") return "src";
    if (tag === "a") return "href";

    return "";
  }

  function isRequiredTextLabel(el) {
    return el && el.tagName.toLowerCase() === "label" && el.children.length > 0 &&
      Array.from(el.children).every(function(child) {
        return child.tagName.toLowerCase() === "span" && child.children.length === 0 && child.textContent.trim() === "*";
      });
  }

  function directTextNodes(el) {
    return el
      ? Array.from(el.childNodes).filter(function(n) {
          return n.nodeType === 3 && String(n.textContent || "").trim().length > 0;
        })
      : [];
  }

  function hasDirectEditableText(el) {
    return directTextNodes(el).length > 0;
  }

  // Keep each text run separate: replacing a label must not consume its badge,
  // input, icon, nested link, or the text on the other side of that component.
  function visualTextOptions(el) {
    var result = [];
    function visit(node, path) {
      if (node.nodeType === 3) {
        if (String(node.textContent || "").trim()) {
          var option = { path: path, originalText: node.textContent || "" };
          var dynamic = dynamicTextAddress(node.parentElement);
          if (dynamic) {
            option.dynamicNodeId = dynamic.nodeId;
            option.dynamicTarget = Object.assign({}, dynamic.target, {
              textPath: [Array.prototype.indexOf.call(node.parentElement.childNodes, node)], originalText: node.textContent || ""
            });
          }
          result.push(option);
        }
        return;
      }
      if (/^(script|style|template|noscript)$/i.test(node.tagName || "")) return;
      Array.from(node.childNodes || []).forEach(function(child, index) { visit(child, path.concat(index)); });
    }
    visit(el, []);
    return result;
  }

  function visualText(el) {
    var options = visualTextOptions(el);
    return options.length ? options[0].originalText : (el.textContent || "");
  }

  function setVisualText(el, text, locator) {
    if (locator) {
      var leaf = el;
      locator.path.forEach(function(index) { leaf = leaf && leaf.childNodes[index]; });
      if (!leaf || leaf.nodeType !== 3 || leaf.textContent !== locator.originalText) return false;
      leaf.textContent = text;
      return true;
    }
    if (!el.children.length) { el.textContent = text; return true; }
    var nodes = Array.from(el.childNodes).filter(function(n) { return n.nodeType === 3; });
    if (!nodes.some(function(n) { return n.textContent.trim(); }) && !isRequiredTextLabel(el)) return false;
    if (nodes.length) {
      nodes[0].textContent = text;
      nodes.slice(1).forEach(function(n) { n.remove(); });
    } else el.appendChild(document.createTextNode(text));
    return true;
  }

  function canInlineEditText(el) {
    if (!el || (!el.getAttribute("data-pm-node-id") && !dynamicTextAddress(el))) return false;
    var tag = (el.tagName || "").toLowerCase();
    if (/^(input|textarea|img|script|style|template|noscript)$/.test(tag)) return false;
    return visualTextOptions(el).length > 0 || el.children.length === 0;
  }

  function visualSelectionPayload(el) {
    if (!el) return null;
    var nodeId = el.getAttribute("data-pm-node-id") || "";
    var dynamic = dynamicTextAddress(el);
    if (!nodeId && !dynamic) return null;
    var surface = el.closest(".screen, .modal, .drawer");
    var attrName = visualAttributeName(el);
    var snapshot=el.cloneNode(true);
    [snapshot].concat(Array.from(snapshot.querySelectorAll('*'))).forEach(function(node){node.classList.remove('pm-picker-hover','pm-picker-selected');node.removeAttribute('contenteditable');});
    var parentNode=el.parentElement && el.parentElement.closest('[data-pm-node-id]');
    var attributeNames=/^(INPUT|TEXTAREA)$/.test(el.tagName)?[['value','显示内容'],['placeholder','占位提示'],['title','提示文字'],['aria-label','辅助说明']]:el.tagName==='IMG'?[['src','图片地址'],['alt','替代文字'],['title','提示文字']]:el.tagName==='A'?[['href','链接地址'],['title','提示文字'],['aria-label','辅助说明']]:[['title','提示文字'],['aria-label','辅助说明']];
    return {
      outerHTML:snapshot.outerHTML,inlineStyle:el.getAttribute('style')||'',parentNodeId:parentNode && parentNode.getAttribute('data-pm-node-id'),
      canEditStructure:!dynamic && surface!==el && !Array.from(el.querySelectorAll('*')).some(function(node){return !/^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT)$/.test(node.tagName)&&!node.getAttribute('data-pm-node-id');}),
      nodeId: dynamic ? dynamic.nodeId : nodeId,
      dynamicTarget: dynamic ? dynamic.target : undefined,
      tag: (el.tagName || "").toLowerCase(),
      label: pickLabel(el),
      text: canInlineEditText(el) ? visualText(el) : "",
      textOptions: canInlineEditText(el) ? visualTextOptions(el) : [],
      scope: findScope(el),
      screenId: findScreenId(el),
      attributeName: attrName || undefined,
      attributeValue: attrName ? (attrName === "value" ? el.value || "" : el.getAttribute(attrName) || "") : undefined,
      attributeOptions: !dynamic ? attributeNames.map(function(item){return {name:item[0],label:item[1],value:item[0]==='value'?el.value||'':el.getAttribute(item[0])||''};}) : undefined,
      canEditText: canInlineEditText(el),
      canDelete: !dynamic && !!surface && surface !== el
    };
  }

  function postVisualSelection(el) {
    parent.postMessage(
      { type: "${MSG_VISUAL_SELECT}", payload: visualSelectionPayload(el) },
      "*"
    );
  }

  function postVisualOperation(operation) {
    parent.postMessage(
      { type: "${MSG_VISUAL_OPERATION}", operation: operation },
      "*"
    );
  }

  function findVisualNode(nodeId) {
    if (!nodeId) return null;
    return document.querySelector('[data-pm-node-id="' + CSS.escape(nodeId) + '"]');
  }

  function applyVisualOperation(operation) {
    if (!operation || !operation.nodeId) return;
    var target = findVisualNode(operation.nodeId);
    if (!target) return;
    if(operation.op==='select_parent'){var parent=target.parentElement&&target.parentElement.closest('[data-pm-node-id]');if(parent){clearHighlight();selected=parent;parent.classList.add('pm-picker-selected');postVisualSelection(parent);}return;}
    var nextSelected = target;
    if (operation.op === "set_dynamic_text") {
      var rules = [];
      try { rules = JSON.parse(target.getAttribute("data-pm-text-overrides") || "[]"); } catch (err) {}
      var previous = rules.find(function(rule) { return JSON.stringify([rule.path, rule.textPath]) === JSON.stringify([operation.target.path, operation.target.textPath]); });
      rules = rules.filter(function(rule) { return JSON.stringify([rule.path, rule.textPath]) !== JSON.stringify([operation.target.path, operation.target.textPath]); });
      var liveElement = target;
      operation.target.path.forEach(function(index) { liveElement = liveElement && liveElement.children[index]; });
      if (liveElement) {
        var liveText = liveElement;
        (operation.target.textPath || []).forEach(function(index) { liveText = liveText && liveText.childNodes[index]; });
        if (liveText && (operation.target.textPath ? liveText.nodeType === 3 : !liveElement.children.length) &&
            (liveText.textContent === operation.target.originalText || previous && liveText.textContent === previous.text)) liveText.textContent = operation.text;
      }
      rules.push(Object.assign({}, operation.target, { originalText: previous ? previous.originalText : operation.target.originalText, text: operation.text }));
      target.setAttribute("data-pm-text-overrides", JSON.stringify(rules));
      if (window.__pmApplyDynamicText) window.__pmApplyDynamicText();
      nextSelected = target;
      operation.target.path.forEach(function(index) { nextSelected = nextSelected && nextSelected.children[index]; });
    } else if (operation.op === "set_text") {
      if (!setVisualText(target, String(operation.text == null ? "" : operation.text), operation.textTarget)) return;
      var styledTarget = target;
      if (operation.textTarget) {
        var leaf = target;
        operation.textTarget.path.forEach(function(index) { leaf = leaf && leaf.childNodes[index]; });
        styledTarget = leaf && leaf.parentElement || target;
      }
      if (operation.text.indexOf(String.fromCharCode(10)) >= 0) styledTarget.style.setProperty("white-space", "pre-wrap", "important");
    } else if (operation.op === "set_attributes") {
      var attrs = operation.attributes || {};
      Object.keys(attrs).forEach(function (name) {
        var value = attrs[name];
        if (value == null) target.removeAttribute(name);
        else target.setAttribute(name, String(value));
        if (name === "value" && /^(INPUT|TEXTAREA)$/.test(target.tagName)) {
          target.value = value == null ? "" : String(value);
          if (target.tagName === "TEXTAREA") { target.textContent = target.value; target.removeAttribute("value"); }
        }
      });
    } else if(operation.op==='set_style'){
      Object.keys(operation.style||{}).forEach(function(name){var value=operation.style[name];if(value==null)target.style.removeProperty(name);else target.style.setProperty(name,String(value));});
    } else if(operation.op==='set_outer_html'){
      var range=document.createRange();range.selectNode(target);var fragment=range.createContextualFragment(operation.html||'');
      if(fragment.children.length!==1)return;
      var replacement=fragment.firstElementChild;
      ['data-pm-node-id','id','data-scope','data-scope-id','data-parent-screen'].forEach(function(name){if(target.hasAttribute(name))replacement.setAttribute(name,target.getAttribute(name));});
      target.replaceWith(replacement);nextSelected=replacement;
    } else if (operation.op === "remove_node") {
      if (selected === target) selected = null;
      target.remove();
      postVisualSelection(null);
      return;
    } else if (
      operation.op === "insert_before" ||
      operation.op === "insert_after" ||
      operation.op === "append_child"
    ) {
      if (operation.op === "append_child") {
        target.insertAdjacentHTML("beforeend", operation.html || "");
      } else {
        target.insertAdjacentHTML(
          operation.op === "insert_before" ? "beforebegin" : "afterend",
          operation.html || ""
        );
      }
      var match = String(operation.html || "").match(/data-pm-node-id=["']([^"']+)["']/i);
      nextSelected = match ? findVisualNode(match[1]) : target;
    }
    clearHighlight();
    selected = nextSelected && nextSelected.isConnected ? nextSelected : findVisualNode(operation.nodeId);
    if (selected) {
      selected.classList.add("pm-picker-selected");
      postVisualSelection(selected);
    }
  }

  /** 组件内的小组件：查询项、表头、按钮、菜单项等（不是整块 card） */
  function isBigBlockRoot(el) {
    if (!el || !el.getAttribute) return false;
    var t = el.getAttribute("data-pm-block-type") || "";
    return t === "query" || t === "table" || t === "modal" || t === "action-row";
  }

  /**
   * AI 自由页常用带边框的 div 模拟 select，不一定有 .filter-item。
   * 这种控件已有稳定 nodeId，应把控件壳本身当作标记目标，
   * 不能继续向上按 outerHTML 体积猜测，否则较短的查询行会被整行选中。
   */
  function isGeneratedControlShell(el) {
    if (!el || !el.getAttribute || !el.hasAttribute("data-pm-node-id")) return false;
    var tag = String(el.tagName || "").toLowerCase();
    if (tag !== "div" && tag !== "span") return false;
    var role = String(el.getAttribute("role") || "").toLowerCase();
    var title = String(el.getAttribute("title") || "");
    if (
      el.hasAttribute("data-pm-query-field") ||
      role === "combobox" ||
      role === "listbox" ||
      /(?:下拉|多选|单选|选择|日期|时间)/.test(title)
    ) {
      return true;
    }
    if (tag !== "div") return false;
    var style = String(el.getAttribute("style") || "").toLowerCase();
    var text = String(el.innerText || el.textContent || "").replace(/\\s+/g, " ").trim();
    return (
      text.length > 0 &&
      text.length <= 80 &&
      /(?:^|;)\\s*(?:height|min-height)\\s*:/.test(style) &&
      /(?:^|;)\\s*border(?:-[a-z]+)?\\s*:/.test(style) &&
      /(?:^|;)\\s*display\\s*:\\s*(?:flex|inline-flex|grid)/.test(style)
    );
  }

  function findGeneratedControlShell(el) {
    var cur = el;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      if (isGeneratedControlShell(cur)) return cur;
      if (cur.matches && cur.matches(".screen, [data-screen], main, .pm-page-main, .pm-mobile-main")) {
        return null;
      }
      cur = cur.parentElement;
    }
    return null;
  }

  function findMarkTarget(el) {
    if (!el || el.nodeType !== 1) return null;
    if (el === document.documentElement || el === document.body) return null;
    // Clicking the marked column body toggles its owning header, not one cell.
    var columnCell = el.closest("td[data-pm-column-mark]");
    if (columnCell) {
      var table = columnCell.closest("table");
      var owner = columnCell.getAttribute("data-pm-column-mark");
      var headers = table ? table.querySelectorAll("th[data-pm-mark='1']") : [];
      for (var h = 0; h < headers.length; h++) {
        if (headers[h].getAttribute("data-pm-mark-id") === owner) return headers[h];
      }
    }
    // 已在标记上再点 → 取消该标记
    var existing = el.closest("[data-pm-mark='1']");
    if (existing && !isBigBlockRoot(existing)) return existing;

    var hit = el.closest(
      ".filter-item, .filter-item-daterange, .pm-daterange, th, td, button, .btn, .btn-link, .btn-primary, .pm-menu-item, .modal-form-item, label, select, input, .pm-action-row > .btn"
    );
    if (hit && !isBigBlockRoot(hit)) {
      // td 里点链接按钮时优先按钮
      if (hit.tagName === "TD") {
        var btn = el.closest("button, .btn-link, a");
        if (btn && hit.contains(btn)) return btn;
      }
      return hit;
    }

    // 优先命中自绘查询控件。例如点击「当前客服」的箭头 span，
    // 仍应标记包含文案和箭头的整个字段，而不是箭头或整行。
    var generatedControl = findGeneratedControlShell(el);
    if (generatedControl && !isBigBlockRoot(generatedControl)) {
      return generatedControl;
    }

    var blockRoot = el.closest("[data-pm-block-id]");
    if (!blockRoot) {
      // Keep a text field precise instead of climbing to its entire list.
      if (!el.children.length && (el.textContent || "").trim() && !isBigBlockRoot(el)) return el;
      // AI 自由生成的移动端通常只有 div/li/card，没有系统 block 标记。
      // 复用点选模式的小范围目标判定，允许标记卡片、列表行和文字单元，
      // 同时避开整页 main/screen 等大容器。
      var generic = pickSelectTarget(el);
      if (!generic) return null;
      var genericClass = String(generic.className || "");
      if (
        generic === document.body ||
        generic === document.documentElement ||
        generic.matches(".screen, [data-screen], main, .pm-page-main, .pm-mobile-main, .pm-mobile-shell") ||
        /(^|\\s)(screen|pm-page-main|pm-mobile-main|pm-mobile-shell)(\\s|$)/.test(genericClass)
      ) {
        return null;
      }
      return generic;
    }
    if (el === blockRoot || isBigBlockRoot(blockRoot) && el === blockRoot) return null;

    // 从点击处向上，停在「块根的直接内容单元」
    var cur = el;
    while (cur && cur !== blockRoot) {
      var parent = cur.parentElement;
      if (!parent) break;
      if (
        parent === blockRoot ||
        parent.classList.contains("filter-grid") ||
        parent.classList.contains("pm-action-row") ||
        parent.classList.contains("pm-action-bar") ||
        parent.classList.contains("pm-table-scroll") ||
        parent.tagName === "TR" ||
        parent.tagName === "THEAD" ||
        parent.tagName === "TBODY" ||
        parent.classList.contains("pm-menu") ||
        parent.classList.contains("pm-menu-sub") ||
        parent.classList.contains("modal-form") ||
        parent.classList.contains("modal-body")
      ) {
        if (!isBigBlockRoot(cur)) return cur;
      }
      cur = parent;
    }
    return el !== blockRoot && !isBigBlockRoot(el) ? el : null;
  }

  function indexPathFromBody(el) {
    var parts = [];
    var cur = el;
    while (cur && cur.parentElement) {
      var parent = cur.parentElement;
      var kids = Array.prototype.filter.call(parent.children, function (n) {
        var tag = n.tagName;
        return tag !== "SCRIPT" && tag !== "STYLE" && tag !== "LINK";
      });
      var idx = kids.indexOf(cur);
      if (idx < 0) break;
      parts.unshift(idx);
      cur = parent;
      if (cur.tagName === "BODY") break;
    }
    return parts.join("/");
  }

  function indexPathFromAncestor(root, el) {
    var parts = [];
    var cur = el;
    while (cur && cur !== root && cur.parentElement) {
      var parent = cur.parentElement;
      var kids = Array.prototype.filter.call(parent.children, function (n) {
        var tag = n.tagName;
        return tag !== "SCRIPT" && tag !== "STYLE" && tag !== "LINK";
      });
      var idx = kids.indexOf(cur);
      if (idx < 0) return "";
      parts.unshift(idx);
      cur = parent;
    }
    return cur === root ? parts.join("/") : "";
  }

  function markSurface(el) {
    return el.closest(${JSON.stringify(MARK_SURFACE_SELECTOR)});
  }

  function clearMarkHover() {
    document.querySelectorAll(".pm-mark-hover").forEach(function (el) {
      el.classList.remove("pm-mark-hover");
    });
  }

  document.addEventListener(
    "mouseover",
    function (e) {
      if (window.__pmMarkMode) {
        var mt = findMarkTarget(e.target);
        clearMarkHover();
        if (mt && mt.getAttribute("data-pm-mark") !== "1") mt.classList.add("pm-mark-hover");
        return;
      }
      if (window.__pmVisualEditMode) {
        var vt = pickVisualTarget(e.target);
        document.querySelectorAll(".pm-picker-hover").forEach(function (el) {
          if (el !== selected) el.classList.remove("pm-picker-hover");
        });
        if (vt && vt !== selected) vt.classList.add("pm-picker-hover");
        return;
      }
      if (!window.__pmSelectMode) return;
      var t = e.target;
      if (!t || t === document.documentElement || t === document.body) return;
      document.querySelectorAll(".pm-picker-hover").forEach(function (el) {
        if (el !== selected) el.classList.remove("pm-picker-hover");
      });
      if (t !== selected) t.classList.add("pm-picker-hover");
    },
    true
  );

  document.addEventListener(
    "mouseout",
    function (e) {
      if (window.__pmMarkMode) {
        var t = e.target;
        if (t && t.classList) t.classList.remove("pm-mark-hover");
        return;
      }
      if (window.__pmVisualEditMode) {
        var vt2 = e.target;
        if (vt2 && vt2 !== selected && vt2.classList) {
          vt2.classList.remove("pm-picker-hover");
        }
        return;
      }
      if (!window.__pmSelectMode) return;
      var t2 = e.target;
      if (t2 && t2 !== selected) t2.classList.remove("pm-picker-hover");
    },
    true
  );

  document.addEventListener(
    "click",
    function (e) {
      if(e.target && e.target.closest && e.target.closest("[data-pm-inline-editor]"))return;
      if (window.__pmMarkMode) {
        e.preventDefault();
        e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        var target = findMarkTarget(e.target);
        if (!target) return;
        clearMarkHover();
        var marked = target.getAttribute("data-pm-mark") === "1";
        var markId = target.getAttribute("data-pm-mark-id") || "";
        if (marked) {
          target.removeAttribute("data-pm-mark");
          target.removeAttribute("data-pm-mark-id");
          markId = markId || "";
        } else {
          markId = markId || ("mk-" + Math.random().toString(36).slice(2, 9));
          target.setAttribute("data-pm-mark", "1");
          target.setAttribute("data-pm-mark-id", markId);
        }
        var dynamicMark = dynamicMarkAddress(target);
        if (dynamicMark) {
          var markRoot = target.parentElement.closest("[data-pm-node-id]");
          var markRules = [];
          try { markRules = JSON.parse(markRoot.getAttribute("data-pm-dynamic-marks") || "[]"); } catch (err) {}
          markRules = markRules.filter(function(rule) { return JSON.stringify(rule.path) !== JSON.stringify(dynamicMark.path); });
          if (!marked) markRules.push(Object.assign({}, dynamicMark, { markId: markId }));
          markRoot.setAttribute("data-pm-dynamic-marks", JSON.stringify(markRules));
        }
        parent.postMessage(
          {
            type: "${MSG_MARK_TOGGLE}",
            payload: {
              markId: markId,
              dynamicMark: dynamicMark || undefined,
              marked: !marked,
              indexPath: indexPathFromBody(target),
              surfaceId: (function () {
                var surface = markSurface(target);
                return surface
                  ? surface.id || surface.getAttribute("data-screen") || ""
                  : "";
              })(),
              relativePath: (function () {
                var surface = markSurface(target);
                return surface ? indexPathFromAncestor(surface, target) : "";
              })(),
              elementId: target.id || "",
              nodeId: target.getAttribute("data-pm-node-id") || "",
              label: pickLabel(target),
            },
          },
          "*"
        );
        return;
      }
      if (window.__pmVisualEditMode) {
        if (e.target && e.target.isContentEditable) {
          e.stopPropagation();
          if (e.stopImmediatePropagation) e.stopImmediatePropagation();
          return;
        }
        var nativeField=e.target&&(/^(TEXTAREA|SELECT|OPTION)$/.test(e.target.tagName)||(e.target.tagName==='INPUT'&&!/^(button|submit|reset|file|image|hidden)$/.test(e.target.type)));
        if(!nativeField)e.preventDefault();
        e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        var visualTarget = pickVisualTarget(e.target);
        if (!visualTarget) {
          var dynamicTarget = e.target && e.target.closest
            ? e.target.closest("button, a, label, th, td, h1, h2, h3, h4, p, span, strong, div")
            : null;
          parent.postMessage(
            {
              type: "${MSG_VISUAL_SELECT}",
              payload: dynamicTarget
                ? {
                    nodeId: "",
                    tag: (dynamicTarget.tagName || "").toLowerCase(),
                    label: pickLabel(dynamicTarget),
                    text: "",
                    scope: findScope(dynamicTarget),
                    screenId: findScreenId(dynamicTarget),
                    canEditText: false,
                    canDelete: false,
                    unavailableReason: "该内容由脚本动态生成，没有正式节点 ID，请切换到点选修改"
                  }
                : null
            },
            "*"
          );
          return;
        }
        clearHighlight();
        selected = visualTarget;
        selected.classList.remove("pm-picker-hover");
        selected.classList.add("pm-picker-selected");
        postVisualSelection(selected);
        return;
      }
      if (!window.__pmSelectMode) return;
      e.preventDefault();
      e.stopPropagation();
      var t = e.target;
      if (!t || t.nodeType !== 1) return;
      if (t === document.documentElement || t === document.body) return;
      clearHighlight();
      selected = pickSelectTarget(t);
      if (!selected) return;
      selected.classList.remove("pm-picker-hover");
      selected.classList.add("pm-picker-selected");
      // 发给服务端的片段必须去掉点选/悬停临时类，否则与已保存原型对不上、合并失败
      var clone = selected.cloneNode(true);
      if (clone) {
        var stack = [clone];
        while (stack.length) {
          var node = stack.pop();
          if (!node || !node.classList) continue;
          node.classList.remove("pm-picker-selected");
          node.classList.remove("pm-picker-hover");
          node.classList.remove("pm-mark-hover");
          if (!String(node.className || "").trim()) node.removeAttribute("class");
          if (node.children && node.children.length) {
            for (var ci = 0; ci < node.children.length; ci++) {
              stack.push(node.children[ci]);
            }
          }
        }
      }
      var html = (clone && clone.outerHTML) || selected.outerHTML || "";
      // 禁止截断加省略号：否则服务端会误匹配到更大的父节点，把手建组件整段换掉
      if (html.length > 80000) {
        parent.postMessage(
          {
            type: "${MSG_SELECT}",
            payload: {
              tag: selected.tagName.toLowerCase(),
              label: pickLabel(selected),
              selector: cssPath(selected),
              outerHTML: "",
              tooLarge: true,
              scope: findScope(selected),
              screenId: findScreenId(selected),
            },
          },
          "*"
        );
        return;
      }
      parent.postMessage(
        {
          type: "${MSG_SELECT}",
          payload: {
            tag: selected.tagName.toLowerCase(),
            label: pickLabel(selected),
            selector: cssPath(selected),
            outerHTML: html,
            rect: selected.getBoundingClientRect().toJSON(),
            blockId: (selected.getAttribute && selected.getAttribute("data-pm-block-id")) || (selected.closest && selected.closest("[data-pm-block-id]") && selected.closest("[data-pm-block-id]").getAttribute("data-pm-block-id")) || "",
            scope: findScope(selected),
            screenId: findScreenId(selected),
          },
        },
        "*"
      );
    },
    true
  );

  function syncInlineRect(){if(window.__pmSelectMode&&selected)parent.postMessage({type:'pm-inline-edit-rect',rect:selected.getBoundingClientRect().toJSON()},'*');}
  window.addEventListener('scroll',syncInlineRect,true);
  window.addEventListener('resize',syncInlineRect);
  var lastFieldValues=new WeakMap();
  function recordFieldEdit(e){
    if(!window.__pmVisualEditMode)return;
    var field=e.target;if(!field||!/^(INPUT|TEXTAREA|SELECT)$/.test(field.tagName)||!field.getAttribute('data-pm-node-id'))return;
    var value=/^(checkbox|radio)$/.test(field.type)?String(field.checked):field.value;
    e.stopPropagation();if(e.stopImmediatePropagation)e.stopImmediatePropagation();
    if(lastFieldValues.get(field)===value)return;lastFieldValues.set(field,value);
    if(field.tagName==='SELECT')Array.from(field.options).forEach(function(option){var id=option.getAttribute('data-pm-node-id');if(id&&option.selected!==option.hasAttribute('selected')){if(option.selected)option.setAttribute('selected','');else option.removeAttribute('selected');postVisualOperation({op:'set_attributes',nodeId:id,attributes:{selected:option.selected?'':null}});}});
    else if(field.type==='radio'&&field.name){Array.from(document.querySelectorAll('input[type=radio]')).filter(function(peer){return peer.name===field.name&&peer.form===field.form&&peer.closest('.screen,.modal,.drawer')===field.closest('.screen,.modal,.drawer');}).forEach(function(peer){var id=peer.getAttribute('data-pm-node-id');if(id){lastFieldValues.set(peer,String(peer.checked));if(peer.checked)peer.setAttribute('checked','');else peer.removeAttribute('checked');postVisualOperation({op:'set_attributes',nodeId:id,attributes:{checked:peer.checked?'':null}});}});}
    else {var attributes=/^(checkbox|radio)$/.test(field.type)?{checked:field.checked?'':null}:{value:field.value};if(field.tagName==='TEXTAREA')field.textContent=field.value;else if(!/^(checkbox|radio)$/.test(field.type))field.setAttribute('value',field.value);postVisualOperation({op:'set_attributes',nodeId:field.getAttribute('data-pm-node-id'),attributes:attributes});}
    postVisualSelection(field);
  }
  document.addEventListener('input',recordFieldEdit,true);document.addEventListener('change',recordFieldEdit,true);

  document.addEventListener(
    "dblclick",
    function (e) {
      if (!window.__pmVisualEditMode) return;
      var target = pickVisualTarget(e.target);
      if(target&&target.tagName==='SELECT')target=target.options[target.selectedIndex]||target;
      var fieldValue=target&&/^(TEXTAREA|INPUT)$/.test(target.tagName)&&!/^(checkbox|radio|file|image|hidden|button|submit|reset|password)$/.test(target.type||'');
      if (!target || (!fieldValue&&!canInlineEditText(target))) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      var options=visualTextOptions(target),editOption=options[0];
      // Edit only the clicked text run, preserving icons, badges, links and controls.
      var caret=document.caretPositionFromPoint?document.caretPositionFromPoint(e.clientX,e.clientY):null;
      var caretRange=!caret&&document.caretRangeFromPoint?document.caretRangeFromPoint(e.clientX,e.clientY):null;
      var clickedText=caret?caret.offsetNode:caretRange?caretRange.startContainer:null;
      options.forEach(function(option){var node=target;option.path.forEach(function(i){node=node&&node.childNodes[i];});if(node===clickedText)editOption=option;});
      var dynamicAddress=dynamicTextAddress(target);
      if(editOption&&editOption.dynamicTarget)dynamicAddress={nodeId:editOption.dynamicNodeId,target:editOption.dynamicTarget};
      var before=fieldValue?target.value:editOption?editOption.originalText:target.textContent||'';
      var current=before;
      var leaf=target;
      if(editOption)editOption.path.forEach(function(i){leaf=leaf&&leaf.childNodes[i];});
      // A separate HTML editor works for table cells, SVG labels, buttons and
      // nodes with user-select:none/contenteditable:false without replacing children.
      var editHost=document.createElement('textarea');
      editHost.setAttribute('data-pm-inline-editor','1');
      editHost.setAttribute('aria-label','编辑原型文字');
      editHost.value=before;
      var rect=target.getBoundingClientRect(),computed=window.getComputedStyle(target);
      editHost.style.cssText='position:fixed!important;z-index:2147483647!important;box-sizing:border-box!important;display:block!important;pointer-events:auto!important;user-select:text!important;-webkit-user-select:text!important;resize:both!important;margin:0!important;padding:6px 8px!important;border:2px solid #2383e2!important;border-radius:4px!important;background:#fff!important;color:#242424!important;outline:none!important;';
      editHost.style.setProperty('left',Math.max(0,Math.min(rect.left,window.innerWidth-120))+'px','important');
      editHost.style.setProperty('top',Math.max(0,Math.min(rect.top,window.innerHeight-48))+'px','important');
      editHost.style.setProperty('width',Math.max(120,Math.min(rect.width,window.innerWidth-Math.max(0,rect.left)-4))+'px','important');
      editHost.style.setProperty('height',Math.max(40,Math.min(rect.height+12,160))+'px','important');
      editHost.style.setProperty('font',computed.font||'14px sans-serif','important');
      var commit=function(after){
        if(after===current)return;
        if(!target.isConnected)return;
        var locator=editOption?Object.assign({},editOption,{originalText:current}):undefined;
        if(fieldValue){target.value=after;if(target.tagName==='TEXTAREA')target.textContent=after;else target.setAttribute('value',after);}
        else if(!setVisualText(target,after,locator))return;
        var operation=fieldValue?{op:'set_attributes',nodeId:target.getAttribute('data-pm-node-id'),attributes:{value:after}}:textOperation(target,after,dynamicAddress,locator);
        if(dynamicAddress)applyVisualOperation(operation);
        current=after;
        if(after.indexOf(String.fromCharCode(10))>=0)target.style.setProperty('white-space','pre-wrap','important');
        postVisualOperation(operation);
      };
      var finished=false;
      var finish=function(cancelled){
        if(finished)return;finished=true;
        // Input events already update the draft, so clicking Save outside the
        // iframe cannot race the final blur/postMessage and drop the last edit.
        commit(cancelled?before:editHost.value);
        editHost.remove();placeDisabledProxies();selected=target;postVisualSelection(target);
      };
      editHost.addEventListener('input',function(e){e.stopPropagation();if(!e.isComposing)commit(editHost.value);});
      editHost.addEventListener('compositionend',function(){commit(editHost.value);});
      editHost.addEventListener('blur',function(){finish(false);},{once:true});
      editHost.addEventListener('keydown',function(event){
        event.stopPropagation();
        if(event.isComposing)return;
        if(event.key==='Escape'){event.preventDefault();finish(true);}
        else if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)){event.preventDefault();finish(false);}
      });
      document.body.appendChild(editHost);editHost.focus();editHost.select();
    },
    true
  );

  document.addEventListener(
    "contextmenu",
    function (e) {
      if (!window.__pmBlockMenuMode) return;
      var t = e.target;
      var block = findBlockEl(t);
      // AI 自由区：可提示不可删，不当成系统组件删
      var aiFree =
        t && t.closest
          ? t.closest("[data-pm-ai='1'], .pm-ai-free")
          : null;
      if (!block && aiFree) {
        e.preventDefault();
        e.stopPropagation();
        parent.postMessage(
          {
            type: "${MSG_BLOCK_MENU}",
            payload: {
              blockId: "ai-free",
              blockType: "ai-free",
              clientX: e.clientX,
              clientY: e.clientY,
              aiFree: true,
            },
          },
          "*"
        );
        return;
      }
      if (!block) return;
      // 右键打在系统组件上，但该组件若包在 AI 自由区内：仍按系统组件处理（可删）
      e.preventDefault();
      e.stopPropagation();
      parent.postMessage(
        {
          type: "${MSG_BLOCK_MENU}",
          payload: {
            blockId: block.getAttribute("data-pm-block-id") || "",
            blockType: block.getAttribute("data-pm-block-type") || "",
            clientX: e.clientX,
            clientY: e.clientY,
            aiFree: false,
          },
        },
        "*"
      );
    },
    true
  );

  function reportActiveScreen() {
    if(window.__pmAuthorPreviewConfig)return;
    try {
      var a = document.querySelector(".screen.active");
      var sid = a && (a.id || a.getAttribute("data-screen") || "");
      if (sid) {
        parent.postMessage({ type: "${MSG_SCREEN}", screenId: String(sid) }, "*");
      }
    } catch (err) {}
  }

  // 任意点击后同步当前屏（快捷入口切屏后父页要知道，才能把组件写到链接页）
  document.addEventListener(
    "click",
    function () {
      if (window.__pmSelectMode || window.__pmMarkMode || window.__pmVisualEditMode) return;
      setTimeout(reportActiveScreen, 0);
    },
    false
  );

  window.addEventListener("message", function (e) {
    if (e.source !== parent) return;
    var data = e.data || {};
    if(data.type==='pm-prototype-identity-hints'){window.__pmPickerIdentityHints=Array.isArray(data.hints)?data.hints:[];syncEditIdentities();}
    if (data.type === "${MSG_MODE}") setMode(!!data.enabled);
    if (data.type === "pm-inline-edit-clear") clearHighlight();
    if (data.type === "${MSG_VISUAL_MODE}") setVisualEditMode(!!data.enabled);
    if (data.type === "${MSG_VISUAL_APPLY}") applyVisualOperation(data.operation);
    if (data.type === "${MSG_CLEAR}") clearHighlight();
    if (data.type === "${MSG_BLOCK_MENU_MODE}") setBlockMenuMode(!!data.enabled);
    if (data.type === "${MSG_MARK_MODE}") setMarkMode(!!data.enabled);
  });

  // Initial navigation belongs to the parent onIframeLoad handler: it restores
  // activeScreenId before reporting the active page. Reporting the source's
  // default here races that restore and overwrites the remembered edited page.
  // Subsequent user navigation is reported by the click listener above.
})();
`;

export function injectPicker(html:string,options:{legacyNavigation?:boolean;respectAuthorStyles?:boolean;screenId?:string;overlayId?:string;navigationPageIds?:string[];sourcePrepared?:boolean;documentSurfaceIds?:string[];deferIdentities?:boolean}={}){
 const built=buildPrototypePreviewDocument(html,options);
 const hints=JSON.stringify(options.deferIdentities?[]:prototypeEditIdentities(html)).replace(/</g,'\\u003c');
 const picker='<script data-pm-editor-picker>window.__pmPickerIdentityHints='+hints+';'+PICKER_SCRIPT+'</script>';
 return /<\/body>/i.test(built)?built.replace(/<\/body>/i,picker+'</body>'):built+picker;
}

/**
 * 将原型 iframe 等比缩放，使整页落入可视区域，并支持手动放大缩小。
 * 可选点选模式：点击元素后回传选择信息。
 */
export function ScaledPrototypeFrame({
  html,
  designWidth = 1280,
  respectAuthorStyles,
  legacyNavigation: legacyNavigationOverride,
  designHeight = 800,
  fitWidth = false,
  fitAvailable = false,
  title = "prototype",
  emptyText = "还没有原型",
  emptyAction,
  loading = false,
  loadingText = "原型正在生成中…",
  loadingVariant = "spinner",
  loadingOperation = "generate",
  selectMode = false,
  onSelect,
  inlineEdit,
  visualEditMode = false,
  onVisualSelect,
  onVisualOperation,
  visualCommand = null,
  markMode = false,
  onMarkToggle,
  blockMenuEnabled = false,
  onBlockContextMenu,
  onScreenChange,
  onNavigatePage,
  activeScreenId = "",
  activeOverlayId = "",
  navigationPageIds,
  align = "center",
}: Props) {
  // HARNESS_WEB_OVERVIEW: sizing never changes the authored Web viewport.
  const stageRef = useRef<HTMLDivElement>(null);
  const fitContainerRef=useRef<HTMLDivElement>(null);
  const [availableHeight,setAvailableHeight]=useState(designHeight);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [inlineRect,setInlineRect]=useState<InlineEditRect|null>(null);
  const hasInlineEdit=Boolean(inlineEdit);
  useEffect(()=>{if(!hasInlineEdit){setInlineRect(null);iframeRef.current?.contentWindow?.postMessage({type:'pm-inline-edit-clear'},'*');}},[hasInlineEdit,html,activeScreenId,selectMode]);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onVisualSelectRef = useRef(onVisualSelect);
  onVisualSelectRef.current = onVisualSelect;
  const onVisualOperationRef = useRef(onVisualOperation);
  onVisualOperationRef.current = onVisualOperation;
  const onMarkToggleRef = useRef(onMarkToggle);
  onMarkToggleRef.current = onMarkToggle;
  const onBlockMenuRef = useRef(onBlockContextMenu);
  onBlockMenuRef.current = onBlockContextMenu;
  const onScreenChangeRef = useRef(onScreenChange);
  onScreenChangeRef.current = onScreenChange;
  const onNavigatePageRef=useRef(onNavigatePage);onNavigatePageRef.current=onNavigatePage;
  const knownPageIdsRef=useRef(navigationPageIds);knownPageIdsRef.current=navigationPageIds;
  const designSizeRef = useRef({ w: designWidth, h: designHeight });
  const [fitScale, setFitScale] = useState(1);
  const viewportHeight = designHeight;
  designSizeRef.current = { w: designWidth, h: viewportHeight };
  const [navigationNotice,setNavigationNotice]=useState('');
  const [zoom, setZoom] = useState(1);
  /** 打标记期间冻结 srcDoc，避免每次保存标记都整页重载闪烁、并丢失当前详情屏 */
  const [markFrozenSrcDoc, setMarkFrozenSrcDoc] = useState<string | null>(
    null,
  );
  const lastHtmlNormRef = useRef("");
  /** Reuse only byte-identical srcDoc; whitespace can be authored content. */
  const lastSrcDocRef = useRef("");
  const sentIdentitySourceRef=useRef<string|null>(null);
  // Keep the DOM containing unsaved edits intact even if preview props refresh.
  const visualFrozenSrcDocRef = useRef<string | null>(null);

  // Initial target is baked in only when the document changes. Later scope
  // changes use pm-runtime-navigate without rescanning the entire document.
  const ownedDocument=useMemo(()=>{const docs=prototypeHtmlDocuments(html);return docs?documentForSurface(docs,activeScreenId):undefined;},[html,activeScreenId]);
  const documentPageIds=ownedDocument?[ownedDocument.surfaceId,...(ownedDocument.aliases||[])]:navigationPageIds;
  const navigationTargetRef=useRef({screenId:activeScreenId,overlayId:activeOverlayId,navigationPageIds:documentPageIds});
  navigationTargetRef.current={screenId:activeScreenId,overlayId:activeOverlayId,navigationPageIds:documentPageIds};
  const navigationRequestRef=useRef({key:'',requestId:0});
  // A new current/history document can reuse the same page ID and WindowProxy.
  // Its navigation results must not be confused with the previous document.
  const navigationDocumentRef=useRef({html,revision:0});
  if(navigationDocumentRef.current.html!==html)navigationDocumentRef.current={html,revision:navigationDocumentRef.current.revision+1};
  const navigationKey=JSON.stringify([navigationDocumentRef.current.revision,activeScreenId||'',activeOverlayId||'']);
  if(navigationRequestRef.current.key!==navigationKey)navigationRequestRef.current={key:navigationKey,requestId:navigationRequestRef.current.requestId+1};
  // Canvas pages are independent documents; legacy pages keep in-document navigation.
  const legacyNavigation=legacyNavigationOverride??needsLegacyPrototypeNavigation(html);
  const directoryPageKey=JSON.stringify(navigationPageIds);
  const previewSource=useMemo(()=>canvasPagePreviewSource(html,activeScreenId,navigationPageIds),[html,activeScreenId,directoryPageKey]);
  const liveSrcDoc = useMemo(() => {
    if (!html?.trim()) {
      lastSrcDocRef.current = "";
      return "";
    }
    const next=injectPicker(previewSource,{respectAuthorStyles,legacyNavigation,...navigationTargetRef.current,sourcePrepared:true,documentSurfaceIds:ownedDocument?documentPageIds:undefined,deferIdentities:true});
    if (lastSrcDocRef.current === next) return lastSrcDocRef.current;
    lastSrcDocRef.current = next;
    return next;
  }, [previewSource, respectAuthorStyles, directoryPageKey,legacyNavigation]);

  if (!visualEditMode) visualFrozenSrcDocRef.current = null;
  else if (!visualFrozenSrcDocRef.current?.trim() && liveSrcDoc.trim()) {
    // Freeze the document already mounted in the iframe, not the newly prepared
    // source: entering edit mode may change preview props or leave mark mode.
    // Keeping srcDoc identical preserves open dialogs, form values and dynamic DOM.
    visualFrozenSrcDocRef.current = resolvePrototypeSrcDoc(
      liveSrcDoc, iframeRef.current?.getAttribute("srcdoc") ?? null, true,
    );
  }
  const srcDoc = visualEditMode && visualFrozenSrcDocRef.current
    ? visualFrozenSrcDocRef.current : resolvePrototypeSrcDoc(
    liveSrcDoc,
    markFrozenSrcDoc,
    markMode,
  );

  // Hide the old document in the same render that changes target/viewport.
  // Effects alone run after paint and would expose a desktop page in a phone.
  const loadedPreviewSourceRef=useRef('');
  const readinessRef=useRef({source:srcDoc,requestId:navigationRequestRef.current.requestId});
  readinessRef.current={source:srcDoc,requestId:navigationRequestRef.current.requestId};
  const [settledPreview,setSettledPreview]=useState<{source:string;requestId:number}|null>(null);
  const settledPreviewRef=useRef(settledPreview);settledPreviewRef.current=settledPreview;
  // Only a change between Web and mobile needs to hide the previous viewport.
  // Same-platform navigation retains its authored transition without a loader.
  const mobilePreview=designWidth<=420;
  const previousPlatformRef=useRef(mobilePreview);
  const waitForPlatformRef=useRef(mobilePreview); // Protect the first phone preview from a desktop default.
  if(previousPlatformRef.current!==mobilePreview){
    previousPlatformRef.current=mobilePreview;
    waitForPlatformRef.current=true;
  }
  const currentTargetSettled=settledPreview?.source===srcDoc&&settledPreview?.requestId===navigationRequestRef.current.requestId;
  if(currentTargetSettled)waitForPlatformRef.current=false;
  const navigationPending=Boolean(waitForPlatformRef.current&&respectAuthorStyles!==false&&!visualEditMode&&!markMode&&(activeScreenId||activeOverlayId)&&!currentTargetSettled);
  useEffect(()=>setNavigationNotice(''),[srcDoc,navigationKey]);
  useEffect(()=>{
    if(!navigationPending)return;
    const expected={...readinessRef.current};
    const timeout=window.setTimeout(()=>{
      if(readinessRef.current.source!==expected.source||readinessRef.current.requestId!==expected.requestId||
         settledPreviewRef.current?.source===expected.source&&settledPreviewRef.current?.requestId===expected.requestId)return;
      setNavigationNotice('页面切换未完成，已保留完整原型，可使用原型内的操作继续浏览。');
      setSettledPreview(expected);
    },5000);
    return()=>window.clearTimeout(timeout);
  },[navigationPending,srcDoc,navigationKey]);

  useEffect(() => {
    if (markMode) {
      // 切项目时 liveSrcDoc 会短暂为空。不能把空文档永久冻结成灰色画布；
      // 等真实原型到达后再冻结。
      setMarkFrozenSrcDoc((prev) =>
        prev?.trim() ? prev : liveSrcDoc.trim() ? liveSrcDoc : null,
      );
      return;
    }
    setMarkFrozenSrcDoc(null);
  }, [markMode, liveSrcDoc]);

  useEffect(() => {
    // 打标记保存会改 html，不要因此重置缩放（配合冻结 srcDoc）
    if (markMode) return;
    const norm = (s: string) => String(s || "").replace(/\s+/g, " ").trim();
    const prev = lastHtmlNormRef.current;
    const next = norm(html);
    if (prev && prev === next) return;
    lastHtmlNormRef.current = next;
    setZoom(1);
  }, [html, markMode]);

  useEffect(() => {
    const el = fitAvailable?fitContainerRef.current:stageRef.current;
    if (!el) return;

    const update = () => {
      const w = Math.max(el.clientWidth - (fitAvailable?20:24), 120);
      const h = Math.max(el.clientHeight - (fitAvailable?58:24), 120);
      if(fitAvailable)setAvailableHeight(el.clientHeight);
      const s = Math.min(w / designWidth, fitWidth ? 1 : h / designHeight, 1);
      setFitScale(s > 0 ? s : 1);
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [designWidth, designHeight, html, fitWidth, fitAvailable]);

  useEffect(() => {
    function onMessage(ev: MessageEvent) {
      if (ev.source !== iframeRef.current?.contentWindow) return;
      if(ev.data?.type==="pm-runtime-ready") { if(iframeRef.current) iframeRef.current.dataset.pmRuntimeReady="1"; syncNavigation(); return; }
      if(ev.data?.type==="pm-runtime-hint") {setInteractionHint(String(ev.data.text||""));return;}
      const data = ev.data;
      // A prior scope may finish after React has already selected another one.
      if(data?.origin==='directory'&&data.requestId!==navigationRequestRef.current.requestId)return;
      if(data?.type==="pm-runtime-navigation-result"){
        // An iframe load is not a navigation receipt. Require the latest request
        // from the loaded source, including when the same WindowProxy is reused.
        if(data.origin==='directory'&&typeof data.requestId==='number'&&loadedPreviewSourceRef.current===readinessRef.current.source){
          setSettledPreview({...readinessRef.current});
        }
        setNavigationNotice(data.unavailable?"无法通过原型已有入口定位此范围，已保留完整原型，可使用原型内的操作继续浏览。":"");return;
      }
      if (!data || typeof data !== "object") return;
      if(data.type==='pm-inline-edit-rect'){setInlineRect(data.rect);return;}
      if (data.type === MSG_SELECT) {
        const p = data.payload as PrototypeSelection | undefined;
        if (!p?.selector) return;
        setInlineRect(p.tooLarge?null:p.rect||null);
        onSelectRef.current?.(p);
        return;
      }
      if (data.type === MSG_VISUAL_SELECT) {
        onVisualSelectRef.current?.(
          (data.payload as PrototypeVisualSelection | null | undefined) || null,
        );
        return;
      }
      if (data.type === MSG_VISUAL_OPERATION) {
        const operation = data.operation as PrototypeVisualOperation | undefined;
        if (!operation?.op || !operation.nodeId) return;
        onVisualOperationRef.current?.(operation);
        return;
      }
      if (data.type === MSG_MARK_TOGGLE) {
        const p = data.payload as
          | {
              dynamicMark?: DynamicMarkTarget;
              markId?: string;
              marked?: boolean;
              indexPath?: string;
              surfaceId?: string;
              relativePath?: string;
              elementId?: string;
              nodeId?: string;
              label?: string;
            }
          | undefined;
        if (!p || (!p.indexPath && !p.surfaceId && !p.elementId && !p.nodeId)) return;
        onMarkToggleRef.current?.({
          dynamicMark: p.dynamicMark,
          markId: String(p.markId || ""),
          marked: Boolean(p.marked),
          indexPath: String(p.indexPath || ""),
          surfaceId: p.surfaceId ? String(p.surfaceId) : undefined,
          relativePath:
            p.relativePath != null ? String(p.relativePath) : undefined,
          elementId: p.elementId ? String(p.elementId) : undefined,
          nodeId: p.nodeId ? String(p.nodeId) : undefined,
          label: p.label ? String(p.label) : undefined,
        });
        return;
      }
      if (data.type === MSG_BLOCK_MENU) {
        const p = data.payload as
          | {
              blockId?: string;
              blockType?: string;
              clientX?: number;
              clientY?: number;
              aiFree?: boolean;
            }
          | undefined;
        const aiFree = Boolean(p?.aiFree);
        // AI 自由区可能没有 blockId，仍要上报以便提示「不可删除」
        if (!p || (!p.blockId && !aiFree)) return;
        const iframe = iframeRef.current;
        if (!iframe) return;
        const rect = iframe.getBoundingClientRect();
        const { w, h } = designSizeRef.current;
        const sx = w > 0 ? rect.width / w : 1;
        const sy = h > 0 ? rect.height / h : 1;
        onBlockMenuRef.current?.({
          blockId: String(p.blockId || (aiFree ? "ai-free" : "")),
          blockType: String(p.blockType || (aiFree ? "ai-free" : "")),
          clientX: rect.left + Number(p.clientX || 0) * sx,
          clientY: rect.top + Number(p.clientY || 0) * sy,
          aiFree,
        });
        return;
      }
      if(data.type==='pm-prototype-open-page'){const target=String(data.surfaceId||'');if(knownPageIdsRef.current?.includes(target))(onNavigatePageRef.current||onScreenChangeRef.current)?.(target);return;}
      if (data.type === MSG_SCREEN) {
        onScreenChangeRef.current?.(String(data.screenId || ""));
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const [showInteractionHints, setShowInteractionHints] = useState(false);
  const [interactionHint, setInteractionHint] = useState("");
  function syncInteractionHints() {
    iframeRef.current?.contentWindow?.postMessage({type:"pm-runtime-hints",enabled:showInteractionHints && !selectMode && !visualEditMode && !markMode},"*");
  }
  useEffect(syncInteractionHints,[showInteractionHints,selectMode,visualEditMode,markMode,srcDoc]);

  function syncModes() {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    if((visualEditMode||markMode||selectMode)&&sentIdentitySourceRef.current!==previewSource){win.postMessage({type:'pm-prototype-identity-hints',hints:prototypeEditIdentities(previewSource)},'*');sentIdentitySourceRef.current=previewSource;}
    win.postMessage({ type: MSG_MODE, enabled: selectMode }, "*");
    win.postMessage({ type: MSG_VISUAL_MODE, enabled: visualEditMode }, "*");
    win.postMessage(
      { type: MSG_BLOCK_MENU_MODE, enabled: blockMenuEnabled && !markMode },
      "*",
    );
    win.postMessage({ type: MSG_MARK_MODE, enabled: markMode }, "*");
    if (!selectMode && !visualEditMode) {
      win.postMessage({ type: MSG_CLEAR }, "*");
    }
  }

  function syncNavigation() {
    const target=navigationTargetRef.current;
    iframeRef.current?.contentWindow?.postMessage({type:"pm-runtime-navigate",screenId:target.screenId,overlayId:target.overlayId,pageIds:target.navigationPageIds,requestId:navigationRequestRef.current.requestId},"*");
  }

  useEffect(() => {
    syncModes();
  }, [selectMode, visualEditMode, blockMenuEnabled, markMode, srcDoc]);

  useEffect(() => {
    // The current runtime screen/overlay is the edit surface. Replaying the
    // sidebar target here would close a dialog opened inside the preview.
    if (visualEditMode) return;
    // srcDoc 未变化时直接切换 iframe 内 DOM；大型原型无需再次解析和执行脚本。
    const frame = window.requestAnimationFrame(syncNavigation);
    return () => window.cancelAnimationFrame(frame);
  }, [activeScreenId, activeOverlayId, srcDoc, visualEditMode]);

  useEffect(() => {
    if (!visualCommand || !visualEditMode) return;
    iframeRef.current?.contentWindow?.postMessage(
      {
        type: MSG_VISUAL_APPLY,
        operation: visualCommand.operation,
      },
      "*",
    );
  }, [visualCommand, visualEditMode]);

  function onIframeLoad() {
    loadedPreviewSourceRef.current=srcDoc;
    sentIdentitySourceRef.current=null;
    if (iframeRef.current) iframeRef.current.dataset.pmRuntimeLoad="1";
    syncModes();syncInteractionHints();
    if(!visualEditMode)syncNavigation();
  }
  const scale = fitScale * zoom;
  const scaledW = designWidth * scale;
  const scaledH = viewportHeight * scale;

  function zoomIn() {
    setZoom((z) => clampZoom(Number((z + ZOOM_STEP).toFixed(2))));
  }

  function zoomOut() {
    setZoom((z) => clampZoom(Number((z - ZOOM_STEP).toFixed(2))));
  }

  function resetZoom() {
    setZoom(1);
  }

  if (!html?.trim()) {
    return (
      <div className={`prototype-fit-wrap${loading ? " is-loading" : ""}`}>
        <div className="prototype-fit-stage prototype-fit-empty">
          <div className="prototype-generating-state" style={{ minHeight: 200 }}>
            {loading && loadingVariant === "prototype" ? (
              <PrototypeLoadingIllustration text={loadingText} modifying={loadingOperation==="modify"} />
            ) : (
              <>
                {loading ? <span className="prototype-generating-spinner" /> : null}
                {loading || !emptyAction ? <span>{loading ? loadingText : emptyText}</span> : null}
              </>
            )}
            {!loading ? emptyAction : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={fitContainerRef}
      className={`prototype-fit-wrap ${fitAvailable?"is-workbench-overview is-align-top":""} ${selectMode ? "is-select-mode" : ""} ${
        visualEditMode ? "is-visual-edit-mode" : ""
      } ${
        markMode ? "is-mark-mode" : ""
      } ${align === "top" ? "is-align-top" : ""} ${
        designWidth <= 420 ? "is-mobile-frame" : ""
      }`}
    >
      {selectMode&&inlineEdit&&inlineRect&&iframeRef.current&&!navigationPending&&!loading?<PrototypeInlineEditor frame={iframeRef.current} rect={inlineRect} designWidth={designWidth} zoomScale={scale} request={inlineEdit}/>:null}
      {!navigationPending&&navigationNotice&&<div role="status" className="prototype-navigation-notice">{navigationNotice}</div>}
      <div className="prototype-fit-stage" ref={stageRef} style={fitAvailable?{height:Math.max(80,Math.min(availableHeight,Math.ceil(scaledH)+58)),flex:"0 0 auto"}:fitWidth ? { maxHeight: scaledH + 26 } : undefined}>
        <div
          className="prototype-fit-canvas"
          style={{
            width: Math.max(scaledW, 0),
            height: Math.max(scaledH, 0),
          }}
        >
          <div
            className="prototype-fit-scaler"
            style={{
              width: scaledW,
              height: scaledH,
            }}
          >
            <iframe
              ref={iframeRef}
              title={title}
              aria-busy={navigationPending}
              className="prototype-fit-iframe"
              sandbox={PROTOTYPE_PREVIEW_SANDBOX} referrerPolicy="no-referrer"
              srcDoc={srcDoc}
              onLoad={onIframeLoad}
              style={{
                width: designWidth,
                height: viewportHeight,
                visibility: navigationPending ? "hidden" : "visible",
                // 外层 scaler 按缩放后尺寸占位，iframe 保持设计视口尺寸。
                transform: `scale(${scale})`,
                transformOrigin: "top left",
              }}
            />
          </div>
        </div>
        {navigationPending&&!loading ? <div className="prototype-generating-overlay" role="status" aria-live="polite"><div className="prototype-generating-card"><span className="prototype-generating-spinner"/><span>正在切换页面…</span></div></div> : null}
        {loading ? (
          <div className="prototype-generating-overlay" role="status" aria-live="polite">
            {loadingVariant === "prototype" ? (
              <PrototypeLoadingIllustration text={loadingText} modifying={loadingOperation==="modify"} />
            ) : (
              <div className="prototype-generating-card">
                <span className="prototype-generating-spinner" />
                <span>{loadingText}</span>
              </div>
            )}
          </div>
        ) : null}
      </div>

      {interactionHint && <div role="status" style={{position:"absolute",bottom:52,right:16,padding:"6px 10px",background:"#eff6ff",color:"#1e40af",borderRadius:6,fontSize:12,pointerEvents:"none",zIndex:20}}>{interactionHint}</div>}
      <div className="prototype-fit-zoom-bar" role="toolbar" aria-label="原型缩放" style={fitAvailable?{top:Math.max(0,Math.min(availableHeight,Math.ceil(scaledH)+58)-44),bottom:"auto"}:undefined}>
        <button type="button" className="btn btn-ghost prototype-fit-hints" aria-label="交互标记" aria-pressed={showInteractionHints}
          disabled={selectMode || visualEditMode || markMode}
          title="蓝色虚线表示有明确目标的交互入口，悬停查看目标"
          onClick={() => setShowInteractionHints(value => !value)}>
          <svg width="15" height="15" className="prototype-fit-hints-icon" aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 7V4h3m6 0h3v3m0 6v3h-3m-6 0H4v-3"/><path d="m8 8 5 2-2 1-1 2-2-5Z" strokeLinejoin="round"/></svg><span>交互标记</span>
        </button>
        <button
          type="button"
          className="btn btn-ghost prototype-fit-zoom-btn"
          onClick={zoomOut}
          disabled={zoom <= MIN_ZOOM}
          aria-label="缩小原型"
          title="缩小"
        >
          −
        </button>
        <button
          type="button"
          className="btn btn-ghost prototype-fit-zoom-label"
          onClick={fitAvailable?()=>setZoom(clampZoom(1/fitScale)):resetZoom}
          aria-label={fitAvailable?"原始大小 100%":undefined}
          title={fitAvailable?"以原始大小查看":"适应窗口"}
        >
          {Math.round((fitAvailable?scale:zoom) * 100)}%
        </button>
        <button
          type="button"
          className="btn btn-ghost prototype-fit-zoom-btn"
          onClick={zoomIn}
          disabled={zoom >= MAX_ZOOM}
          aria-label="放大原型"
          title="放大"
        >
          +
        </button>
        <button
          type="button"
          className="btn btn-ghost prototype-fit-zoom-fit"
          onClick={resetZoom}
          title="适应窗口"
        >
          {fitAvailable?"适应整页":"适应"}
        </button>
      </div>
    </div>
  );
}
