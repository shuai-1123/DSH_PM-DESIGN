/** Resize only desktop page shells. Business cards and mobile canvases retain
 * their authored dimensions; never persist these preview overrides. */
export const DESKTOP_VIEWPORT_RUNTIME = `(() => {
  const set = (node, values) => {
    for (const [name, value] of Object.entries(values)) node.style.setProperty(name, value, 'important');
  };
  const shells = new Set();
  document.querySelectorAll('.screen').forEach(screen => {
    if (screen.matches('[data-pm-platform="mobile"],[data-pm-embedded="1"]')) return;
    // AI-authored shells keep their own dimensions; fit only explicit/system canvases.
    if (!screen.matches('[data-pm-builder="1"],[data-pm-preview-fit="1"]')) return;
    let outer = screen;
    while (outer.parentElement && outer.parentElement !== document.body) outer = outer.parentElement;
    if (outer !== screen && !outer.querySelector('.screen[data-pm-platform="mobile"]')) shells.add(outer);
    for (const child of screen.children) {
      if (child.matches('.app,.app-shell,.pm-page-shell,[data-pm-web-role="shell"]')) shells.add(child);
    }
  });
  const resizeShells = () => shells.forEach(shell => {
    // Sibling fixed navigation is commonly reserved with a shell margin.
    // Preserve that gutter and subtract it from the available width; resetting
    // margins puts filters and the first table columns underneath the sidebar.
    const style = getComputedStyle(shell);
    const gutter = Math.max(0, parseFloat(style.marginLeft) || 0)
      + Math.max(0, parseFloat(style.marginRight) || 0);
    const width = gutter ? 'calc(100% - ' + gutter + 'px)' : '100%';
    set(shell, {
    width, 'max-width':width, 'min-width':'0',
    height:'100%', 'min-height':'0', 'max-height':'100%',
    'box-sizing':'border-box'
    });
  });
  resizeShells();
  window.addEventListener('resize', resizeShells);
})();`;
