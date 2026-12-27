---
name: pm-design-workflow
description: Generate or revise requirements analysis, PRDs, requirement reviews, and interactive HTML prototypes in PM Design format, and preview or import those documents into a local PM Design project.
---

# PM Design workflow

Use this workflow when the user asks to design a product, write a PM Design document, create an interactive prototype, or import generated work into PM Design.

## Select the current execution Skill before generating

For every requirements analysis or PRD generation, and for initial prototype creation when the target has no saved prototype, call `pm_design_select_skill` with the matching kind (`requirements`, `prd`, `prototype`) BEFORE writing content. Only one choice is automatic. Multiple choices require an explicit user selection, including when one is marked default. Never choose the first/default silently. For prototype work, check whether the target has a saved prototype before deciding. Existing impact scopes without a saved prototype still use initial creation. If a saved prototype exists, use the modification workflow, including when adding pages or impact scopes, and use the saved prototype as the style and navigation baseline.

The tool uses an MCP form when the client advertises form elicitation. If it returns `selectionRequired:true`, use the available Codex user-input form tool to show the returned names and sources; wait for the user reply, then call `pm_design_select_skill` again with the chosen opaque `skillId`. If no form tool exists, ask the user with a numbered list and wait. Do not promise that every client can render a form. Cancellation means no generation or import.

Use the returned complete `skill.content` and instruction resources, not just SKILL.md. `packageFiles` retains all files for inspection; scripts and binary assets are not executable instructions. Do not execute package scripts by default. The selected Skill replaces the bundled default methodology and visual rules; bundled references remain compatibility/output contracts only. Mandatory server permission, scope, output and import rules still apply. An external Skill does not bypass these rules. For PRD follow the selected Skill instead of forcing the bundled PRD skeleton. A prototype Skill may include both Web and mobile rules; apply them per page, never use the Skill name to exclude one platform.

Read failure, removal, wrong purpose or workspace changes require a retry/selection, never a silent fallback. Selection is per document kind and current task; reuse an explicitly selected ID only for the same kind and workspace in that task. Do not persist raw Skill source in public documents. Report which Skill was used.

## Choose the requested output

- Requirements analysis: clarify the product problem, users, scenarios, goals, scope, constraints, risks, and unresolved decisions.
- PRD: before drafting or revising, read the complete PRD Skill returned by `pm_design_select_skill`. Follow its method, chapter structure and table schemas, while preserving the mandatory output and scope contracts. Use the confirmed brief and current requirements as input; preserve existing scope-id markers when revising.
- Prototype: create a self-contained interactive HTML document that matches the PRD. Include every required page, modal, drawer, detail view, empty/loading/error state, and navigation path in the document source.
- Requirement review: identify contradictions, missing states, unclear rules, delivery risks, and decisions needed. Keep it separate from the formal PRD.

For detailed output contracts, read [references/document-contracts.md](references/document-contracts.md). For prototype rules, also read [references/prototype-contract.md](references/prototype-contract.md), including its impact-scope binding rules for standalone pages and menu additions.

## Read requirement context

`pm_design_read_project` includes saved background, mindmap, flowchart and board pages by default in `studio.pages`, with the binding revision and navigation order. Read `project.description` as the creation brief. Each page keeps its title, scopeId, pageKind, assetKey and complete pageContent. Mindmap/flowchart JSON contains node relationships, edges, labels and tables; board JSON contains text, table cells and layout. Read these structures as requirement evidence, including collapsed nodes. For generated pages referencing an assetKey, use `studio.requirementsSource.content`; this source also includes embedded diagrams that have no separate saved page binding. Do not mistake an empty page for missing permission or invent its content. Report unreadable/ambiguous sources and conflicts instead of silently dropping them.

Before generating or revising a PRD, read this context and the current requirements, reconcile it with the user's requested scope, and preserve unrelated studio pages. These pages are read-only context for document import, not prototype impact scopes. For an explicitly document-only task, callers may set `includeStudioPages:false`; do so for “only draw prototype” requests that must not read existing requirement context. The tool reads saved content, not unsaved editor changes or a rendered screenshot.

## PRD output and import

The selected PRD Skill is the authoritative PRD format; do not substitute a generic PRD template or force the title to `# PRD`. Follow its `<artifact type="prd">...</artifact>` output wrapper when presenting the generated artifact. For `documents.prd` in preview and import calls, submit only the complete Markdown body inside that wrapper, without the wrapper or an enclosing code fence. Preview and import must use the same body.

## Import workflow

1. Before editing, use `pm_design_read_project` to read the selected formal documents and record their revisions. Copy the complete prototype into an isolated local `prototype.html`; edit that file in place even for a local change. Preserve unrelated HTML, CSS, and scripts. For initial creation, write a complete self-contained document; when adding a page to an existing project, append it to the complete file.
2. Use `pm_design_list_projects` to select an existing target. If the user wants to create the target manually, use `pm_design_create_project`; explicit scope creation remains available through `pm_design_create_impact_scope`. During document preview, the plugin automatically proposes missing impact scopes parsed from the requirements, PRD, and top-level prototype screens. Default an inferred scope to Web and AI drawing unless the user specifies otherwise.
3. If no target exists and the user has already authorized importing, offer the same explicit requirement and impact-scope creation flow; do not hide the created names or silently attach documents to an unrelated requirement.
4. Use `pm_design_preview_import` with the complete candidate documents, `baseRevisions` captured before generation, and `prototypeScope` for prototype changes. Use `prototypeScope.scopes` for the confirmed impact scopes when modifying existing prototypes or creating pages. Do not ask the user to select a separate prototype page modification range, and do not require page/surface identification for ordinary scope edits. Keep `surfaceIds` optional only for explicit element/page targeting; use `wholeDocument:true` only for an explicitly authorized whole-document import. Do not widen authorization to bypass a failed check. Present the target, revisions, warnings, and `impactScopeChanges`. Compare the proposed binding changes against the saved bindings and resolve any unauthorized changes before import. Keep the returned `previewId`.
5. After the user has authorized updating the named project, call `pm_design_import_documents` with only `projectId` and the returned `previewId`. The plugin commits the exact cached candidate; do not regenerate or retransmit `documents`. Existing authorization is sufficient; do not ask again. The server commits the exact verified candidate and original revisions. Content or scope changes require a new preview; expired receipts or service restarts also require re-preview. Never replace the baseline revision with a newer revision without reading and reconciling the new formal file.
6. Report the created requirement, created impact scopes, and saved document revisions returned by PM Design. If a revision conflict occurs, read the current project again and preview the change again.

Never write directly to PM Design's SQLite database. Do not replace an existing document type the user did not select. Keep requirements, PRD, and prototype as separate documents.

## Connection

Use only the tools exposed by this DSH application plugin. Its background PM Design service starts automatically; never ask the user to open a standalone PM Design app or configure another MCP connection. The embedded workspace must be signed in. Before a task, call pm_design_health and verify dshPlugin.managedService is true. If login handoff fails, ask the user to return to the plugin workspace and reconnect there. Preserve account, workspace, revision and preview checks.

## Small existing-page changes

For a localized field or text change, read pm_design_workflow with mode=local-edit and use read_scope, preview_patch, commit_candidate. Keep complete sources inside the plugin instead of echoing them through the model. New pages, ambiguous scopes and changes to unscoped shared scripts/styles must use the complete-document path.

For Studio multi-document prototypes, edit the authored document, never the outer page index. A commit reporting changed:false or document unchanged:true does not prove the requested field was updated; verify the real target instead of claiming success.

## Mandatory first-prototype structure confirmation (DSH)

Before choosing a prototype Skill or writing an initial prototype or its associated PRD:
1. Read the project and any saved structure. Existing impact scopes with no actual saved prototype still require this confirmation. Do not treat the user's initial “generate a prototype” request as approval of a structure you inferred.
2. Call `pm_design_confirm_structure` with `projectId` and `pages:[{title}]`. Each page is ONE IMPACT SCOPE and the user confirms only a flat list of page names. Pages from different systems are additional peer pages, not a system/port/platform hierarchy. Infer optional technical platform metadata from the request when needed; do not ask the user to fill out system or port grouping. Explicit `scopes` remain available to read or revise legacy saved mappings, not as the default structure for new work. Background, goals, shared flows and other public PRD chapters are not prototype pages.
3. The tool asks the real human in the Harness conversation with a native structure review card. “修改页面”, cancellation, disconnection, timeout and no reply do NOT approve generation. Read the feedback, revise and ask again. Never fabricate an approval flag or answer. On older hosts it returns `awaiting-confirmation`: show its `detail`, stop and wait. Only after the real user's later confirmation call action=confirm with the returned proposalId. Replies changing the grouping require a new draft, not an approval.
4. Only `status:confirmed` allows initial generation. Read returned stable scope/system/page/surface/section IDs. Now select prototype Skill with `projectId` and generate the prototype AND associated PRD. Keep surfaceId globally unique across all systems/documents. Preserve each page's `surfaceId` as its HTML `id`, use `.screen` (or data-pm-surface-kind="screen"), `data-scope="confirmed scope title"`, `data-pm-page-id="page.id"` and `data-pm-system-id="page.systemId"`. Several pages may use the SAME data-scope. For modal/drawer pages also give their stable data-pm-page-id, data-parent-screen and parentSurfaceId (a confirmed host page in the same system). For Studio independent documents also preserve documentId. Keep existing hidden IDs for compatibility. Do not expose system/port groups in the navigation or confirmation card; do not guess page identity from duplicate names or turn a menu group into a page.
5. PRD may retain project/system-level background, goals, flows, rules and acceptance chapters. For each page create an actual heading and put its stable `<!-- pm-section:sectionId -->` marker immediately below it; the sectionId is from the confirmed plan. Do not put markers inside code fences or examples. Use one clear heading per page in the project PRD; do not add system/port hierarchy or duplicate page headings just to represent the scope. Changing a heading or paragraph must preserve the marker. First generation previews prototype+PRD together, with original baseRevisions and confirmed prototypeScope.scopes. Missing, extra, duplicate or reassigned pages fail before save.
6. Preview/import uses exact cached candidates as before. Report saved revisions and verify page-to-PRD links. Never replace local databases or migrate original PM Design data.

For an EXISTING saved prototype, ordinary field/text/style edits use local-edit, read_scope, preview_patch, commit_candidate. DO NOT ask for structure confirmation again and do not change IDs. New/deleted pages or changed page/system/scope ownership require a revised complete structure for user confirmation. Existing legacy projects without a structure record remain editable; do not force a migration or new confirmation for a normal field change. PRD-only discussion or standalone document editing does not require prototype structure confirmation.

## Project context pages

Harness may create local project context with `pm_design_create_background`, `pm_design_create_mindmap` and `pm_design_create_flowchart`, and revise an exact existing page with `pm_design_update_studio_page`. Read `pm_design_read_project` first and pass its `studio.revision` as bindingRevision. Use Markdown for background, version-1 mindmap/flowchart JSON for diagrams as documented by each tool. These are project context pages, not prototype impact scopes; do not include them in the prototype page count. Do not silently replace another page or retry stale versions. Compose all AI content in Harness; no independent provider call is made by the plugin.
