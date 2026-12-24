const PANEL = '.modal, .drawer, [role="dialog"]';
const MASK = '.modal-overlay, .drawer-overlay, .overlay';

/** Preview-only stacking. Nodes are moved, never cloned, to preserve form state/listeners. */
export function createPrototypeModalStack(doc: Document) {
  type Entry = {
    panel: HTMLElement; mask: HTMLElement | null; focus: HTMLElement | null;
    roots: { node: HTMLElement; anchor: Comment }[];
    saved: Map<HTMLElement, { z: string; priority: string; inert: boolean }>;
    maskClick?: HTMLElement['onclick'];
  };
  const stack: Entry[] = [];
  function resolve(id: string) {
    const target = doc.getElementById(id);
    if (!target?.matches) return null;
    const conventionalMaskId = `${id}Overlay`;
    const modalSuffixMaskId = /Modal$/.test(id)
      ? `${id.replace(/Modal$/, '')}Overlay`
      : '';
    let mask = target.matches(MASK) ? target :
      doc.getElementById(conventionalMaskId) ||
      (modalSuffixMaskId ? doc.getElementById(modalSuffixMaskId) : null) ||
      target.closest<HTMLElement>(MASK);
    const panel = target.matches(PANEL) ? target : target.matches(MASK)
      ? Array.from(target.querySelectorAll<HTMLElement>(PANEL)).find(p => p.closest(MASK) === target) ||
        doc.getElementById(id.replace(/Overlay$/i, '')) : null;
    const parentPanel = panel?.parentElement?.closest(PANEL);
    if (mask && parentPanel && mask.contains(parentPanel)) mask = null;
    return panel ? { panel, mask: mask === panel ? null : mask } : null;
  }
  function visible(node: HTMLElement) {
    return (node.classList.contains('show') || node.classList.contains('active')) &&
      node.style.display !== 'none';
  }
  function show(node: HTMLElement) {
    node.classList.add('show');
    if (node.classList.contains('overlay')) node.classList.add('open');
    if (node.style.display === 'none') node.style.removeProperty('display');
  }
  function paint() {
    stack.forEach((entry, index) => {
      const nodes = entry.mask ? [entry.mask, entry.panel] : [entry.panel];
      nodes.forEach((node, offset) => {
        const z = String(10000 + index * 10 + offset);
        if (node.style.getPropertyValue('z-index') !== z) node.style.setProperty('z-index', z, 'important');
        node.inert = index !== stack.length - 1;
      });
    });
  }
  function add(panel: HTMLElement, mask: HTMLElement | null) {
    if (stack.some(entry => entry.panel === panel)) { paint(); return; }
    const entry: Entry = { panel, mask, focus: doc.activeElement as HTMLElement | null, roots: [], saved: new Map() };
    if (mask) {
      entry.maskClick = mask.onclick;
      mask.onclick = event => {
        if (event.target === mask) entry.maskClick?.call(mask, event);
      };
    }
    for (const node of mask ? [mask, panel] : [panel]) {
      entry.saved.set(node, { z: node.style.getPropertyValue('z-index'), priority: node.style.getPropertyPriority('z-index'), inert: node.inert });
    }
    // A child under a transformed/clipped parent dialog cannot escape its stacking context.
    const root = mask?.contains(panel) ? mask : panel;
    const roots = mask && root !== mask ? [mask, panel] : [root];
    for (const node of roots) {
      if (!node.parentElement?.closest(PANEL + ', ' + MASK)) continue;
      const anchor = doc.createComment('pm-preview-modal-position');
      node.before(anchor);
      doc.body.appendChild(node);
      entry.roots.push({ node, anchor });
    }
    stack.push(entry);
    paint();
    panel.querySelector<HTMLElement>('input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex="0"]')?.focus({ preventScroll: true });
  }
  function closeAt(index: number) {
    if (index < 0) return;
    const entries = stack.splice(index);
    for (const entry of entries.reverse()) {
      for (const [node, saved] of entry.saved) {
        node.classList.remove('show', 'active', 'open', 'visible', 'is-open', 'is-visible');
        if (node.style.display && node.style.display !== 'none') node.style.setProperty('display', 'none');
        if (saved.z) node.style.setProperty('z-index', saved.z, saved.priority);
        else node.style.removeProperty('z-index');
        node.inert = saved.inert;
      }
      for (const { node, anchor } of entry.roots.reverse()) anchor.replaceWith(node);
      if (entry.mask) entry.mask.onclick = entry.maskClick || null;
    }
    paint();
    const focus = entries.at(-1)?.focus;
    return focus;
  }
  return {
    open(id: string, original?: () => void) {
      const found = resolve(id);
      if (!found) { original?.(); return false; }
      // Legacy openModal functions sometimes hide every dialog first. Preserve the parents.
      original?.();
      for (const entry of stack) { show(entry.panel); if (entry.mask) show(entry.mask); }
      show(found.panel);
      if (found.mask) show(found.mask);
      add(found.panel, found.mask);
      return true;
    },
    close(id: string, original?: () => void) {
      const found = resolve(id);
      const index = stack.findIndex(entry => entry.panel === found?.panel);
      original?.();
      if (index < 0) return false;
      const focus = closeAt(index);
      // A legacy close handler may hide other dialogs; keep the remaining parents alive.
      for (const entry of stack) { show(entry.panel); if (entry.mask) show(entry.mask); }
      if (focus?.isConnected) focus.focus?.({ preventScroll: true });
      return true;
    },
    closeAll() { closeAt(0); },
    topId() { const top = stack.at(-1); return top?.panel.id || top?.mask?.id; },
    isMask(node: Element) { return node.matches?.(MASK) || false; },
    isTopMask(node: Element) { return stack.at(-1)?.mask === node; },
    sync() {
      for (let i = stack.length - 1; i >= 0; i--) {
        const entry = stack[i];
        if (!entry.panel.isConnected || !visible(entry.panel) || (entry.mask && !visible(entry.mask))) closeAt(i);
      }
      doc.querySelectorAll<HTMLElement>(PANEL).forEach(panel => {
        if (!visible(panel) || doc.defaultView?.getComputedStyle(panel).display === 'none') return;
        const found = resolve(panel.id);
        if (found && (!found.mask || visible(found.mask))) add(found.panel, found.mask);
      });
    },
  };
}
