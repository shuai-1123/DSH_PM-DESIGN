# PM Design document contracts

Generation must first use `pm_design_select_skill`. The returned `systemContract` is the mandatory current output contract; the selected full Skill supplies methodology and visual rules. The structures below document historical official examples only and must not silently replace a selected external Skill. Do not fall back to bundled rules when selection or source loading fails.

## Requirements analysis

Use Markdown. Start with `# 需求分析` and organize the result under these main sections when applicable:

- `## 需求本质`: problem, users, value, desired outcome, and evidence or assumptions.
- `## 需求全貌`: roles, scenarios, end-to-end flow, functional scope, boundaries, dependencies, and impact range.
- `## 待补充问题`: unresolved decisions, risks, conflicts, and blocking questions. Use a two-column GFM table with the exact headers `问题` and `用户填写`; put one question per row and leave every `用户填写` cell empty for the user.

Separate confirmed facts from assumptions. Do not invent metrics or business rules.

## PRD

Before writing or revising a PRD, read the complete current PRD Skill returned by `pm_design_select_skill`. Its structure and writing rules apply together with the returned mandatory system contract. The bundled [historical PRD example](prd-skill.md) is not an extra default Skill. Use `# {产品名}` as the document title, not a fixed `# PRD` heading. Preserve stable scope-id markers when revising an existing document. Do not invent business rules for unresolved decisions.

Present the artifact using the wrapper required by that Skill. For plugin preview/import, pass only its complete Markdown body as `documents.prd`; omit the `<artifact>` wrapper and enclosing code fences.

## Requirement review

Use Markdown and start with `# 需求评审`. Review the supplied documents rather than rewriting them. Group findings by severity and reference the affected section. Each finding should state the issue, impact, evidence, and recommended decision or correction.
