/** Choose the foreground surface from the live iframe, not the sidebar selection. */
export function getPrototypeScreenshotTarget(doc: Document): HTMLElement {
  const win = doc.defaultView!;
  const visible = (el: HTMLElement) => {
    if (!el.getClientRects().length || el.closest('[inert]')) return false;
    for (let node: HTMLElement | null = el; node; node = node.parentElement) {
      const style = win.getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
    }
    return true;
  };
  const rank = (el: HTMLElement) => {
    let z = 0;
    for (let node: HTMLElement | null = el; node; node = node.parentElement) {
      z = Math.max(z, Number.parseInt(win.getComputedStyle(node).zIndex) || 0);
    }
    return z;
  };
  const top = (nodes: HTMLElement[]) => nodes.filter(visible).sort((a, b) => {
    if (a.contains(b)) return -1;
    if (b.contains(a)) return 1;
    return rank(a) - rank(b);
  }).at(-1);
  const overlay = top(Array.from(doc.querySelectorAll<HTMLElement>('dialog[open], .modal, .drawer, [role="dialog"], [aria-modal="true"], .modal-overlay.show, .drawer-overlay.show')).filter(el => {
    const style = win.getComputedStyle(el);
    // Class names alone are also used by ordinary cards and icons.
    return el.matches('dialog[open], [role="dialog"], [aria-modal="true"]') ||
      (['fixed', 'absolute'].includes(style.position) && el.getBoundingClientRect().width >= 160 && el.getBoundingClientRect().height >= 80);
  }));
  if (overlay) {
    // Some prototypes use .modal for the full-screen backdrop; capture its
    // content panel rather than a viewport-sized mask.
    const panel = Array.from(overlay.querySelectorAll<HTMLElement>('.modal-dialog, .modal-panel, .modal-box, .modal-content, .dialog-panel, .drawer-panel, .drawer-content')).find(visible);
    return panel || overlay;
  }
  // Ordinary pages share navigation outside the active screen. Keep the whole
  // document; hidden screens stay hidden through their existing styles.
  return doc.body;
}

/** Expand the inert mirror viewport before measuring wide-table content. The
 * app shell, header and 100vw backgrounds must reflow together with the table. */
export async function expandPrototypeCaptureViewport(doc: Document, target: HTMLElement) {
  const win = doc.defaultView!;
  const frame = win.frameElement as HTMLIFrameElement | null;
  if (target !== doc.body || !frame || frame.tagName !== 'IFRAME' ||
      !frame.hasAttribute('sandbox') || frame.sandbox.contains('allow-scripts')) return;
  for (let pass = 0; pass < 2; pass += 1) {
    let width = win.innerWidth;
    for (const el of [target, ...Array.from(target.querySelectorAll<HTMLElement>('*'))]) {
      if (!el.getClientRects().length) continue;
      const style = win.getComputedStyle(el);
      if (style.visibility === 'hidden' || el.clientWidth <= 0 || el.scrollWidth <= el.clientWidth + 2 ||
          !/auto|scroll|hidden|clip/.test(style.overflowX)) continue;
      const rect = el.getBoundingClientRect();
      width = Math.max(width, Math.max(0, rect.left) + el.scrollWidth + Math.max(0, win.innerWidth - rect.right));
    }
    width = Math.ceil(width);
    if (width <= win.innerWidth + 2) break;
    if (width > 30000 || width * Math.max(1, win.innerHeight) > 32000000) throw new Error('页面过大，无法生成完整图片，请缩小数据范围后重试');
    frame.style.setProperty('width', `${width}px`, 'important');
    // Read back the viewport after the browser has recomputed responsive CSS.
    await new Promise<void>(resolve => setTimeout(resolve, 0));
  }
}

/** Capture the live, selected prototype, including nested scrolling panels. */
export async function capturePrototypeDocument(doc: Document) {
  const win = doc.defaultView;
  if (!doc?.body || !win) throw new Error('原型尚未加载完成，请稍后重试');
  const { default: html2canvas } = await import('html2canvas');
  const target = getPrototypeScreenshotTarget(doc);
  await expandPrototypeCaptureViewport(doc, target);
  const elements = [target, ...Array.from(target.querySelectorAll<HTMLElement>('*'))];
  const visible = elements.filter(el => el.getClientRects().length && win.getComputedStyle(el).visibility !== 'hidden');
  const scrollables = visible.filter(el => el.scrollHeight > el.clientHeight + 2 && el.clientHeight > 0 && (el === doc.scrollingElement || /auto|scroll|hidden/.test(win.getComputedStyle(el).overflowY)));
  const horizontal = visible.filter(el => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2 && /auto|scroll|hidden|clip/.test(win.getComputedStyle(el).overflowX));
  const positions = Array.from(new Set([...scrollables, ...horizontal])).map(el => ({ el, top: el.scrollTop, left: el.scrollLeft, behavior: el.style.getPropertyValue('scroll-behavior'), priority: el.style.getPropertyPriority('scroll-behavior') }));
  const windowPosition = {x: win.scrollX, y: win.scrollY};
  const tick = () => new Promise<void>(resolve => setTimeout(resolve, 60));
  const marker = `data-pm-capture-${Date.now()}`;
  try {
    scrollables.forEach(el => el.style.setProperty('scroll-behavior', 'auto', 'important'));
    // Visit every scroll segment to trigger lazy images/content, including
    // independently scrolling tables. Restore the user's position afterwards.
    for (const el of scrollables) {
      let steps = 0;
      for (let y = 0; y < el.scrollHeight; y += Math.max(100, el.clientHeight - 40)) {
        if (++steps > 160) throw new Error('页面过长，无法完整截图，请缩小当前页面的数据范围后重试');
        el.scrollTop = y;
        await tick();
      }
      el.scrollTop = 0;
    }
    await Promise.race([doc.fonts.ready, new Promise(resolve => setTimeout(resolve, 3000))]);
    await Promise.all(Array.from(doc.images).map(img => Promise.race([
      img.decode().catch(() => {}), new Promise(resolve => setTimeout(resolve, 3000)),
    ])));
    visible.forEach((el, i) => el.setAttribute(marker, String(i)));
    const expand = new Map<number, number>();
    for (const el of scrollables) {
      expand.set(visible.indexOf(el), el.scrollHeight);
      // A 100vh/flex ancestor must grow too, otherwise its background and
      // following siblings still end at the original viewport height.
      for (let parent = el.parentElement; parent && target.contains(parent); parent = parent.parentElement) {
        const i = visible.indexOf(parent);
        if (i >= 0 && !expand.has(i)) expand.set(i, parent.clientHeight);
      }
    }
    let width = target === doc.body ? win.innerWidth || 1280 : target.offsetWidth || target.clientWidth;
    const expandWidths = new Map<number, number>();
    for (const el of horizontal) {
      expandWidths.set(visible.indexOf(el), el.scrollWidth);
    }
    const estimatedHeight = Math.max(target.scrollHeight, ...Array.from(expand.values()));
    if (estimatedHeight > 30000 || width * estimatedHeight > 32000000) throw new Error('页面过长，超出图片尺寸限制，请缩小数据范围后重试');
    const prepareCapture = (clonedDoc: Document) => {
        const clonedTarget = clonedDoc.querySelector<HTMLElement>(`[${marker}="0"]`)!;
        if (target !== doc.body) {
          // Preserve CSS ancestry, but remove background screens and release
          // centered/fixed dialog positioning only inside the capture clone.
          let child = clonedTarget;
          for (let parent = child.parentElement; parent; parent = child.parentElement) {
            for (const sibling of Array.from(parent.children)) {
              if (sibling !== child && !['STYLE', 'LINK', 'SCRIPT'].includes(sibling.tagName)) (sibling as HTMLElement).style.setProperty('display', 'none', 'important');
            }
            for (const [key, value] of Object.entries({display:'block', position:'static', transform:'none', height:'auto', 'min-height':'0', 'max-height':'none', overflow:'visible', padding:'0', margin:'0', border:'0', width:`${width}px`})) parent.style.setProperty(key, value, 'important');
            child = parent;
          }
          for (const [key, value] of Object.entries({position:'relative', inset:'auto', transform:'none', margin:'0', width:`${width}px`, 'max-width':'none', height:'auto', 'max-height':'none', overflow:'visible'})) clonedTarget.style.setProperty(key, value, 'important');
        }
        clonedDoc.querySelectorAll<HTMLElement>(`[${marker}]`).forEach(el => {
          const i = Number(el.getAttribute(marker));
          const height = expand.get(i);
          if (height !== undefined) {
            el.style.setProperty('height', 'auto', 'important');
            el.style.setProperty('min-height', `${height}px`, 'important');
            el.style.setProperty('max-height', 'none', 'important');
            el.style.setProperty('overflow-y', 'visible', 'important');
            el.style.setProperty('flex-shrink', '0', 'important');
            el.scrollTop = 0;
          }
          const fullWidth = expandWidths.get(i);
          if (fullWidth !== undefined) {
            el.style.setProperty('min-width', `${fullWidth}px`, 'important');
            el.style.setProperty('max-width', 'none', 'important');
            el.style.setProperty('overflow-x', 'visible', 'important');
            el.scrollLeft = 0;
            for (let parent = el.parentElement; parent && clonedTarget.contains(parent); parent = parent.parentElement) {
              parent.style.setProperty('overflow-x', 'visible', 'important');
              parent.style.setProperty('max-width', 'none', 'important');
            }
          }
          if (win.getComputedStyle(visible[i]).position === 'sticky') el.style.setProperty('position', 'relative', 'important');
        });
        for (const el of [clonedDoc.documentElement, clonedDoc.body]) {
          el.style.setProperty('height', 'auto', 'important');
          el.style.setProperty('overflow', 'visible', 'important');
        }
        const fullHeight = Math.max(clonedTarget.scrollHeight, clonedTarget.offsetHeight);
        clonedTarget.style.setProperty('min-height', `${fullHeight}px`, 'important');
        if (fullHeight > 30000 || width * fullHeight > 32000000) throw new Error('页面过长，无法生成完整图片');
    };
    // This document is an inert capture mirror, so prepare it before measuring.
    // html2canvas measures its canvas before onclone; expanding only in onclone
    // silently crops everything below the original viewport.
    prepareCapture(doc);
    // A viewport-height sidebar/fixed background belongs to the full exported
    // page, not the original short iframe. Resize only the inert mirror.
    const captureFrame = win.frameElement as HTMLIFrameElement | null;
    const expandedHeight = Math.max(target.scrollHeight, target.offsetHeight);
    if (target === doc.body && captureFrame?.tagName === 'IFRAME' &&
        captureFrame.hasAttribute('sandbox') && !captureFrame.sandbox.contains('allow-scripts')) {
      if (expandedHeight > 30000 || width * expandedHeight > 32000000) throw new Error('页面过大，无法生成完整图片，请缩小数据范围后重试');
      captureFrame.style.setProperty('height', `${expandedHeight}px`, 'important');
      await new Promise<void>(resolve => setTimeout(resolve, 0));
    }
    width = Math.max(width, target.scrollWidth, target.offsetWidth);
    const height = Math.max(target.scrollHeight, target.offsetHeight);
    if (width > 30000 || height > 30000 || width * height > 32000000) throw new Error('页面过大，无法生成完整图片，请缩小数据范围后重试');
    const canvas = await html2canvas(target, {
      backgroundColor: '#ffffff', useCORS: true, logging: false,
      scale: 1, width, height, windowWidth: win.innerWidth, windowHeight: win.innerHeight,
      scrollX: 0, scrollY: 0,
    });
    return {dataUrl:canvas.toDataURL("image/png"),width:canvas.width,height:canvas.height};
  } finally {
    visible.forEach(el => el.removeAttribute(marker));
    positions.forEach(({el, top, left, behavior, priority}) => {
      el.scrollTop = top; el.scrollLeft = left;
      if (behavior) el.style.setProperty('scroll-behavior', behavior, priority);
      else el.style.removeProperty('scroll-behavior');
    });
    win.scrollTo(windowPosition.x, windowPosition.y);
  }
}
