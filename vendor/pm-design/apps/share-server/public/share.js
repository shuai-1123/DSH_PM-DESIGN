(function () {
  const token = location.pathname.split("/").filter(Boolean).pop() || "";
  const projectNameEl = document.getElementById("projectName");
  const statusText = document.getElementById("statusText");
  const errorBox = document.getElementById("errorBox");
  const mainLayout = document.getElementById("mainLayout");
  const scopeList = document.getElementById("scopeList");
  const scopeHint = document.getElementById("scopeHint");
  const protoFrame = document.getElementById("protoFrame");
  const protoEmpty = document.getElementById("protoEmpty");
  const prdBody = document.getElementById("prdBody");

  /**
   * @typedef {{
   *   id?: string,
   *   title: string,
   *   markdown?: string,
   *   screenId?: string,
   *   overlayId?: string,
   *   surfaceKind?: string,
   *   parentScreenId?: string,
   *   prototypeHtml?: string
   * }} ScopeItem
   */

  /** @type {ScopeItem[]} */
  let scopes = [];
  let fullPrd = "";
  /** 完整可交互原型 */
  let prototypeHtml = "";
  let activeIndex = 0;
  let loadedToken = "";

  function showError(message) {
    errorBox.hidden = false;
    errorBox.textContent = message;
    mainLayout.hidden = true;
    projectNameEl.textContent = "无法打开分享";
  }

  function normTitle(s) {
    return String(s || "")
      .replace(/\s+/g, "")
      .toLowerCase();
  }

  /** 旧快照兜底：仅按 PRD ## 切分 */
  function parseScopesFromPrd(prdMarkdown) {
    const text = String(prdMarkdown || "");
    const lines = text.split("\n");
    /** @type {{ title: string, start: number }[]} */
    const heads = [];
    for (let i = 0; i < lines.length; i += 1) {
      const m = /^##\s+(.+?)\s*$/.exec(lines[i].trim());
      if (m) heads.push({ title: m[1].trim(), start: i });
    }
    if (!heads.length) {
      return [{ title: "全文", markdown: text || "（空）" }];
    }
    return heads.map((h, idx) => {
      const end = idx + 1 < heads.length ? heads[idx + 1].start : lines.length;
      return {
        title: h.title,
        markdown: lines.slice(h.start, end).join("\n").trim() || `## ${h.title}`,
      };
    });
  }

  function normalizeUploadedScopes(list) {
    if (!Array.isArray(list) || !list.length) return [];
    return list
      .map((s) => {
        const title = String(s?.title || "").trim();
        if (!title) return null;
        return {
          id: String(s.id || title),
          title,
          markdown: String(s.prdMarkdown || s.markdown || ""),
          screenId: s.screenId ? String(s.screenId) : "",
          overlayId: s.overlayId ? String(s.overlayId) : "",
          surfaceKind: s.surfaceKind ? String(s.surfaceKind) : "",
          parentScreenId: s.parentScreenId ? String(s.parentScreenId) : "",
          prototypeHtml: s.prototypeHtml ? String(s.prototypeHtml) : "",
        };
      })
      .filter(Boolean);
  }

  /**
   * 强制只显示当前屏，避免「点哪个影响范围都像同一张图」
   */
  function injectScreenCss(html) {
    if (!html || !html.trim()) return html || "";
    if (html.includes("data-pm-share-screen-css")) return html;
    const css = `<style data-pm-share-screen-css>
.screen:not(.active){display:none!important}
.screen.active{visibility:visible!important;pointer-events:auto!important}
/* 旧原型的 screen 位于 body > .app 内；外壳没有 active screen 时必须退出布局 */
body > :not(.screen):has(.screen):not(:has(.screen.active)),
body:has(> .screen.active) > .app:not(.screen):not(:has(.screen.active)){
  display:none!important;visibility:hidden!important;pointer-events:none!important
}
.modal:not(.show):not(.active){display:none!important;visibility:hidden!important;pointer-events:none!important}
.modal.show,.modal.active{display:flex!important;flex-direction:column!important;visibility:visible!important;pointer-events:auto!important}
.modal-overlay:not(.show):not(.active),
.drawer-overlay:not(.show):not(.active),
.drawer:not(.show):not(.active){display:none!important}
.modal-overlay.show,.modal-overlay.active,
.drawer-overlay.show,.drawer-overlay.active,
.drawer.show,.drawer.active{display:flex!important;visibility:visible!important}
</style>`;
    if (/<\/head>/i.test(html)) return html.replace(/<\/head>/i, `${css}</head>`);
    if (/<body[^>]*>/i.test(html)) {
      return html.replace(/<body([^>]*)>/i, `<body$1>${css}`);
    }
    return css + html;
  }

  function addShowClass(html, elementId) {
    if (!elementId) return html;
    const esc = elementId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    let next = html;
    next = next.replace(
      new RegExp(
        `(<(?:div|aside|section)[^>]*\\bid=["']${esc}["'][^>]*\\bclass=["'])([^"']*)(["'])`,
        "i",
      ),
      (_full, a, classes, b) => {
        let cls = String(classes)
          .replace(/\bshow\b/g, "")
          .replace(/\bactive\b/g, "")
          .replace(/\s+/g, " ")
          .trim();
        cls = `${cls} show active`.trim();
        return `${a}${cls}${b}`;
      },
    );
    return next;
  }

  /**
   * 按影响范围激活整份可交互原型（与工作室一致）
   */
  function activatePrototypeScope(html, scope) {
    if (!html || !html.trim()) return "";
    let next = injectScreenCss(html);
    const surfaceKind = scope?.surfaceKind || "";
    const isOverlay = surfaceKind === "modal" || surfaceKind === "drawer";
    const screenId = isOverlay
      ? scope.parentScreenId || scope.screenId || ""
      : scope?.screenId || "";
    const overlayId = isOverlay ? scope?.overlayId || "" : "";
    const openOverlay = Boolean(overlayId);

    // 无定位信息时：尽量点亮第一屏，避免所有屏叠在一起
    if (!screenId && !overlayId) {
      next = next.replace(
        /(<section[^>]*\bclass=["'])([^"']*\bscreen\b[^"']*)(["'][^>]*>)/i,
        (full, a, classes, b) => {
          let cls = classes.replace(/\bactive\b/g, "").replace(/\s+/g, " ").trim();
          cls = `${cls} active`.trim();
          return `${a}${cls}${b}`;
        },
      );
      const bootFirst = `<script>(function(){
  function hostOf(el){var h=el;while(h&&h.parentElement&&h.parentElement!==document.body)h=h.parentElement;return h;}
  function syncHosts(active){
    var activeHost=active?hostOf(active):null;
    var hosts=[];
    document.querySelectorAll('.screen').forEach(function(s){var h=hostOf(s);if(h&&h!==s&&hosts.indexOf(h)<0)hosts.push(h);});
    if(active&&activeHost===active)document.querySelectorAll('body > .app:not(.screen)').forEach(function(h){if(h!==activeHost&&hosts.indexOf(h)<0)hosts.push(h);});
    hosts.forEach(function(h){
      if(h===activeHost){h.style.removeProperty('display');h.style.removeProperty('visibility');h.style.removeProperty('pointer-events');}
      else{h.style.setProperty('display','none','important');h.style.setProperty('visibility','hidden','important');h.style.setProperty('pointer-events','none','important');}
    });
  }
  var screens=document.querySelectorAll('.screen');
  if(!screens.length) return;
  var has=false;
  screens.forEach(function(s){ if(s.classList.contains('active')) has=true; });
  if(!has) screens[0].classList.add('active');
  syncHosts(document.querySelector('.screen.active'));
})();</script>`;
      if (/<\/body>/i.test(next)) return next.replace(/<\/body>/i, `${bootFirst}</body>`);
      return next + bootFirst;
    }

    if (screenId) {
      // section / div 都可能是 .screen
      next = next.replace(
        /(<(?:section|div)[^>]*\bclass=["'])([^"']*\bscreen\b[^"']*)(["'][^>]*>)/gi,
        (full, a, classes, b) => {
          const id = (full.match(/\bid=["']([^"']+)["']/i) || [])[1] || "";
          const scopeName =
            (full.match(/\bdata-scope=["']([^"']+)["']/i) || [])[1] || "";
          const hit =
            id === screenId ||
            normTitle(scopeName) === normTitle(screenId) ||
            normTitle(id) === normTitle(screenId);
          let cls = classes.replace(/\bactive\b/g, "").replace(/\s+/g, " ").trim();
          if (hit) cls = `${cls} active`.trim();
          return `${a}${cls}${b}`;
        },
      );
    }

    if (overlayId) {
      let panelId = overlayId;
      let maskId = overlayId;
      if (/overlay$/i.test(overlayId)) {
        maskId = overlayId;
        panelId = overlayId.replace(/overlay$/i, "");
      } else if (/modal$/i.test(overlayId) || /drawer$/i.test(overlayId)) {
        panelId = overlayId;
        maskId = overlayId + "Overlay";
      }
      next = addShowClass(next, panelId);
      if (maskId !== panelId) next = addShowClass(next, maskId);
    }

    const boot = `<script>
(function(){
  var screenId = ${JSON.stringify(screenId || "")};
  var overlayId = ${JSON.stringify(overlayId || "")};
  var openOverlay = ${openOverlay ? "true" : "false"};
  function norm(s){ return String(s||'').replace(/\\s+/g,'').toLowerCase(); }
  function hostOf(el){var h=el;while(h&&h.parentElement&&h.parentElement!==document.body)h=h.parentElement;return h;}
  function syncHosts(active){
    var activeHost=active?hostOf(active):null;
    var hosts=[];
    document.querySelectorAll('.screen').forEach(function(s){var h=hostOf(s);if(h&&h!==s&&hosts.indexOf(h)<0)hosts.push(h);});
    if(active&&activeHost===active)document.querySelectorAll('body > .app:not(.screen)').forEach(function(h){if(h!==activeHost&&hosts.indexOf(h)<0)hosts.push(h);});
    hosts.forEach(function(h){
      if(h===activeHost){h.style.removeProperty('display');h.style.removeProperty('visibility');h.style.removeProperty('pointer-events');}
      else{h.style.setProperty('display','none','important');h.style.setProperty('visibility','hidden','important');h.style.setProperty('pointer-events','none','important');}
    });
  }
  document.querySelectorAll('.modal.show, .modal-overlay.show, .drawer.show, .drawer-overlay.show').forEach(function(el){
    el.classList.remove('show','active');
  });
  if (screenId) {
    var screens = document.querySelectorAll('.screen');
    if (screens.length) {
      screens.forEach(function(s){ s.classList.remove('active'); });
      var hit = document.getElementById(screenId)
        || document.querySelector('[data-scope="'+screenId+'"]')
        || null;
      if (!hit) {
        document.querySelectorAll('.screen').forEach(function(s){
          if (norm(s.getAttribute('data-scope')) === norm(screenId) || norm(s.id) === norm(screenId)) hit = s;
        });
      }
      if (hit && hit.classList && hit.classList.contains('screen')) hit.classList.add('active');
      else if (hit) {
        var host = hit.closest ? hit.closest('.screen') : null;
        if (host) host.classList.add('active');
        else if (screens[0]) screens[0].classList.add('active');
      } else if (screens[0]) screens[0].classList.add('active');
      var activeScreen = document.querySelector('.screen.active');
      if (activeScreen && getComputedStyle(activeScreen).display === 'none') {
        activeScreen.style.setProperty('display', activeScreen.getAttribute('data-pm-builder') === '1' ? 'flex' : 'block', 'important');
      }
    }
    document.querySelectorAll('.tab').forEach(function(t){
      t.classList.toggle('active', t.getAttribute('data-screen') === screenId);
    });
  }
  if (openOverlay && overlayId) {
    var panelId = overlayId;
    var maskId = overlayId;
    if (/overlay$/i.test(overlayId)) {
      maskId = overlayId;
      panelId = overlayId.replace(/overlay$/i, '');
    } else if (/modal$/i.test(overlayId) || /drawer$/i.test(overlayId)) {
      panelId = overlayId;
      maskId = overlayId + 'Overlay';
    }
    var panel = document.getElementById(panelId);
    var mask = document.getElementById(maskId);
    if (panel) { panel.classList.add('show'); panel.classList.add('active'); }
    if (mask && mask !== panel) { mask.classList.add('show'); mask.classList.add('active'); }
    var parentScreen = (panel || document.getElementById(overlayId));
    parentScreen = parentScreen && parentScreen.closest ? parentScreen.closest('.screen') : null;
    if (parentScreen) {
      document.querySelectorAll('.screen').forEach(function(s){ s.classList.remove('active'); });
      parentScreen.classList.add('active');
    }
  }
  syncHosts(document.querySelector('.screen.active'));
})();
</script>`;

    if (/<\/body>/i.test(next)) {
      return next.replace(/<\/body>/i, `${boot}</body>`);
    }
    return next + boot;
  }

  function renderMarkdown(md) {
    if (window.marked && typeof window.marked.parse === "function") {
      prdBody.innerHTML = window.marked.parse(md || "（空）");
    } else {
      prdBody.textContent = md || "（空）";
    }
  }

  /**
   * 每个影响范围必须对应「激活后的那一屏」。
   * 优先用上传时预烘焙的 HTML（最准）；否则用完整原型 + 元数据激活。
   */
  function htmlForScope(scope) {
    if (scope?.prototypeHtml && scope.prototypeHtml.trim()) {
      return injectScreenCss(scope.prototypeHtml);
    }
    if (prototypeHtml.trim()) {
      return activatePrototypeScope(prototypeHtml, scope || {});
    }
    return "";
  }

  function renderActive() {
    const scope = scopes[activeIndex] || scopes[0];
    if (!scope) return;
    scopeHint.textContent = scope.title;
    renderMarkdown(scope.markdown || fullPrd || "（空）");

    Array.from(scopeList.querySelectorAll(".scope-item")).forEach((btn, i) => {
      btn.classList.toggle("active", i === activeIndex);
    });

    const html = htmlForScope(scope);
    if (html.trim()) {
      protoEmpty.hidden = true;
      protoFrame.hidden = false;
      // 强制刷新 iframe，避免浏览器复用上一份 srcdoc
      protoFrame.removeAttribute("srcdoc");
      protoFrame.srcdoc = html;
    } else {
      protoFrame.hidden = true;
      protoEmpty.hidden = false;
    }
  }

  function renderScopeNav() {
    scopeList.innerHTML = "";
    scopes.forEach((s, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "scope-item" + (i === activeIndex ? " active" : "");
      btn.textContent = s.title;
      btn.addEventListener("click", () => {
        activeIndex = i;
        renderActive();
      });
      scopeList.appendChild(btn);
    });
  }

  async function load() {
    if (!token) {
      showError("无效的分享链接");
      return;
    }
    statusText.textContent = "加载中…";
    try {
      // 禁止缓存，避免不同 token 被 CDN/浏览器当成同一份
      const res = await fetch(`/api/share/${encodeURIComponent(token)}?_=${Date.now()}`, {
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || `加载失败（${res.status}）`);
      }

      loadedToken = String(body.share?.token || token);
      const name = body.project?.name || "未命名项目";
      projectNameEl.textContent = name;
      fullPrd = body.documents?.prd?.content || "";
      prototypeHtml = body.documents?.prototype?.content || "";

      const uploaded = normalizeUploadedScopes(body.scopes);
      scopes = uploaded.length ? uploaded : parseScopesFromPrd(fullPrd);
      activeIndex = 0;

      mainLayout.hidden = false;
      errorBox.hidden = true;
      // 顶部显示项目名 + 短 token，方便确认「不同链接是否加载了不同快照」
      const short = loadedToken.length > 8 ? loadedToken.slice(0, 8) : loadedToken;
      statusText.textContent = `只读 · ${short}…`;
      document.title = `${name} · 分享预览`;

      renderScopeNav();
      renderActive();
    } catch (err) {
      showError(err instanceof Error ? err.message : "加载失败");
      statusText.textContent = "";
    }
  }

  load();
})();
