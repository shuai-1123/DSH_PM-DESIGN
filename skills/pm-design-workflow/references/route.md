# Choose one PM Design task route

Do not reanalyse requirements after each tool result. Read the relevant route once, then execute it.

- EXISTING page field/text edit: call pm_design_workflow(mode="local-edit",purpose="prototype"). Use read_scope, one batched preview_patch, commit_candidate, one read-back, finish. No full-file editing, creation Skill or structure confirmation.
- INITIAL generation or NEW pages: call pm_design_workflow(mode="full",purpose="prototype"). Read saved project/structure. First generation asks the human to confirm page names once. For additions use pm_design_confirm_structure(mode="add",pages=[only new pages]); saved pages/IDs are preserved. Generate only the authorized new content in the existing style. Explicitly requested removals/merges use mode="revise". Wait for genuine confirmation.
- PRD/analysis-only: mode="full",purpose="prd" or "analysis"; follow the explicit selected Skill, preserve unrelated documents.

Full generation previews prototype AND associated PRD together. If complete candidates already exist as local files in candidateWorkspace, use documentFiles with path and SHA-256 to avoid retransmitting full bodies. Imported content always comes from the exact cached preview receipt: projectId + previewId only, NEVER documents again. browserVerified=false is a disclosed browser-verification limitation, not an instruction to repeatedly edit an otherwise readyToImport=true candidate. Do not claim browser verification passed.

Read back once after saving and report formal revisions. Two consecutive same-class preview failures stop writes for that target in this task. Explain the concrete failure and unsaved status; never restart requirements analysis or switch write tools to bypass a guard.
