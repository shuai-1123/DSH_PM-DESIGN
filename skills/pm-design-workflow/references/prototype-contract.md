# PM Design prototype contract

Return a complete, self-contained HTML document. It must open without a build step or external application state.

- Use semantic HTML, embedded CSS, and embedded JavaScript.
- Resolve visual choices from the current user request, then the matching component rules, then the base style. Scoped supplemental notes apply only to their declared scope. Never infer colors or layout from retired template IDs or override the current template with fixed modal, button, or date-input dimensions. Preserve unspecified existing styles during local edits.
- The vertical modal header/body/footer contract does not constrain the field grid inside its body; use the configured component column count and adapt only when the available width requires it.
- Keep the visual language consistent across pages, modals, drawers, and details.
- Treat `.modal` as the dialog panel. Lay out its header, scrollable body, and footer vertically; keep titles and buttons horizontal and non-shrinking. Put wide tables in an overflow container instead of squeezing the title or actions into narrow columns.
- Implement real navigation and interaction for the paths described in the PRD.
- Keep all screens and overlays in the source even when hidden initially. Hiding a surface must not remove it from the HTML.
- Give navigable screens stable IDs and mark related surfaces with stable `data-scope-id` values when an existing PRD supplies them.
- Give every independent screen, modal, and drawer its own stable root ID and a clear `data-title`; overlays must also declare `data-parent-screen`. These surfaces become separate prototype edit targets inside their owning requirement scope and must not create extra requirement scopes in the left navigation.
- Use `openModal(id)` and `closeModal(id)` for modal/drawer triggers whenever possible. If a custom helper is necessary, it must target the same stable surface ID and show/hide the panel and mask with `show`, `active`, `open`, `visible`, `is-open`, or `is-visible`; do not invent an unsupported visibility class.
- Define each business action modal or drawer exactly once. Reuse that one stable surface for every table row, state, and sample record by passing values into it; never clone same-title dialogs per row or example value.
- Include loading, empty, error, disabled, success, validation, and confirmation states when required by the flow.
- Avoid remote images, fonts, packages, and APIs unless the user explicitly needs them. Prefer inline SVG icons and CSS illustrations.
- Do not include analysis prose outside the HTML document.

Before import, check that menus reach the expected screens and that modal and detail triggers have matching targets in the source. Impact-scope bindings must point at top-level `.screen` roots, never at auto-created detail/export/import/delete modals that share the page `data-scope`. Independent-page sidebars default to presentation-only.

## Navigation consistency

Choose one policy for every visible navigation region and apply it to all business page entries in that region:

- **Functional navigation:** every entry that looks clickable points to a real `.screen` root in the same HTML document. Use consistent `data-screen` metadata and a working screen-switch helper. Missing targets, toast/alert placeholders, empty handlers, and mixed inert entries are invalid.
- **Presentation-only navigation:** when any displayed destination is outside the generated or authorized scope, make every business page entry in that navigation region non-interactive. Remove `onclick`, `href`, and `data-screen`, suppress pointer/hover/focus affordances, add `aria-disabled="true"` where an interactive element must be retained, and keep only the current-page highlight. Independent Web pages with decorative sibling menu items should use this mode by default.

Do not mix the two policies within one sidebar, top navigation, or tab bar. Group expand/collapse controls may remain interactive when they only reveal or hide menu groups and do not claim to open a page. Before preview/import, enumerate visible navigation entries and verify either that every target ID exists or that the whole region is presentation-only. Do not create unrelated screens merely to satisfy a visual reference or repair a partial menu.

## Preview and backfill consistency

- `pm_design_preview_import` validates the complete candidate using complete-file integrity checks and real browser interactions. The updated server does not compare before/after HTML, CSS, or script changes against the selected scope; scope remains a generation instruction. Project access permissions and revision-conflict protection remain enforced. It validates the browser preview. It returns a `previewId` tied to the original document revisions, content, scope and bindings; commit that exact candidate without fragment extraction, reassembly, or normalization after preview. Failed interaction checks require editing the candidate and previewing again. If the browser is unavailable or times out, the server may explicitly return `browserVerified:false` and “浏览器真实验证失败，保留AI返回数据”; do not describe that result as browser-verified. Preview credentials expire after 30 minutes or a service restart.

- Preserve separately authored masks and panels. A centered dialog and an edge-attached drawer are different layouts: do not wrap a drawer in a centered `.modal-dialog` or apply full-screen mask geometry to the panel itself. Keep the authored header/body/footer and body scrolling.
- For separate layers, use stable paired IDs such as `editorDrawer` and `editorDrawerOverlay`, or `detailModal` and `detailModalOverlay`. Open and close both layers together; preserve dynamic stacking when a confirmation dialog appears over a drawer.
- Do not rewrite handlers or fixed/viewport dimensions just to make a temporary preview fit. Use PM Design's shared authored-HTML preview; keep business scripts intact and repair only proven obsolete system wrappers.

## Screenshot reconstruction

用户要求按截图还原时，必须保留截图可辨认的完整菜单、顺序、层级、图标及选中状态。保留菜单不代表新增页面或影响范围；没有对应页面的入口仅展示，不添加跳转。只有用户明确要求精简菜单时才可删减。

This takes priority over default business-menu simplification. When the user asks only to borrow the screenshot’s visual style, adapt navigation to the authorized business instead. Preserve visible labels and hierarchy without inventing unreadable screenshot content.

## Impact-scope page bindings and navigation

Top-level pages in the authorized scope may become impact-scope directory entries. Decide whether each is a menu page or a standalone page. A standalone page such as Login must have its own stable root ID and impact-scope binding and open directly from that directory. Do not add a business menu entry just to make it reachable. Mark full-page creation forms and related details with `data-parent-screen="owning-primary-id"` and `data-pm-page-role="internal"`; modals and drawers also belong to the owning primary page. Keep them directly usable through the prototype's internal actions, without adding directory entries.

For multi-page HTML, expose `window.pmPrototypeNavigation = { navigate(surfaceId) { /* call the same authored page-switch function used by menus and internal actions */ return true; } }`. Match exact stable page IDs; unknown IDs return false without changing state. The outer directory prefers a real menu entry matching its binding, otherwise invokes this authored API with the bound ID. Verify that selecting a standalone page from another screen opens the intended page even with no matching menu entry. Switching to a primary page exits its detail/form state. On every successful switch to a menu page, the same authored function must show the target page and update the visible menu selection for its stable ID, clearing the previous selection in that navigation region, expanding the parent group when needed, and keeping the authored selected class and accessibility state in sync. Standalone pages need no fabricated menu entry or highlight. Before delivery, switch from another menu page to the target and back, checking both the visible page and the selected menu after each switch. A separate complete single-page document does not need this API.

The preview must not inject display/visibility overrides, guessed active classes, or hidden attributes to navigate. Preserve all authored CSS and use the prototype's own business state and switching logic. If navigation is missing, repair the candidate's own navigation before import rather than relying on host styling.

### Adding menu entries to an existing prototype

- Read the saved page roots, working menu targets, and impact-scope bindings before editing. For each requested menu destination, decide from the business purpose and existing targets whether it is a new page or another entry to an existing page. Reuse the existing stable page ID and any existing scope for the same page. If a genuinely new page is needed, implement the full page, give it a unique stable ID, and propose its impact-scope entry bound to that ID. If a reused page lacks a scope and the request calls for one, bind the new scope to that existing page. A menu group or a decorative reference item alone does not create a page or scope. When the user includes a display-only menu entry in the impact scope, register the scope without a prototype binding until an actual destination is provided.
- Preserve every existing binding unless the user explicitly authorizes the specific binding change. A request to add a menu or page does not authorize redirecting, deleting, or replacing an existing binding. If the destination is ambiguous or the requested addition conflicts with a saved binding, clarify the conflict instead of guessing.
- Preview the complete candidate through `pm_design_preview_import`. Check the new menu destinations, direct standalone-page navigation, and the proposed scope changes against the saved bindings. Resolve any unauthorized binding change before import. Commit the exact validated candidate and related scope/binding changes together through `pm_design_import_documents`.
