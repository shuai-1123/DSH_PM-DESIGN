/** Preview-only viewport contract. Inline important beats legacy #page rules
 * (including !important), without changing the stored prototype or card sizes. */
export const MOBILE_VIEWPORT_RUNTIME = `
(function fitMobilePrototypeViewport(doc) {
  const set = (node, values) => {
    for (const [name, value] of Object.entries(values)) node.style.setProperty(name, value, "important");
  };
  doc.querySelectorAll('.screen[data-pm-platform="mobile"]').forEach(root => {
    if (root.hasAttribute("data-pm-embedded")) return;
    set(root, {
      width: "100%", "max-width": "100%", "min-width": "0",
      height: "100vh", "max-height": "100vh", "min-height": "0",
      margin: "0", border: "0", "box-sizing": "border-box",
    });
    // Only page shells, never arbitrary children such as product cards/forms.
    for (const child of Array.from(root.children)) {
      if (!child.matches('.app-mobile,.pm-mobile-shell,[data-pm-mobile-role="shell"]')) continue;
      set(child, { width: "100%", "max-width": "100%", "min-width": "0", height: "100%", "max-height": "100%", "min-height": "0", margin: "0", "box-sizing": "border-box" });
      for (const body of Array.from(child.children)) {
        if (body.matches('main,.app-mobile-body,.pm-mobile-main,[data-pm-mobile-role="body"]')) {
          set(body, { "min-height": "0", "overflow-y": "auto" });
        }
      }
    }
  });
})(document);
`;
