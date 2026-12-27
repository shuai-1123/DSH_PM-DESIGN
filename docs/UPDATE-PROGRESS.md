# Independent DSH update dialog and progress

Included in release 0.1.27. The new dialog is active after restarting into 0.1.27.

- Download progress comes from actual streamed bytes across all ranges. Assembly does not count the bytes a second time. Speed is the average received-byte rate since download started.
- Integrity verification reports processed archive bytes; extraction reports completed archive entries. Installation preparation is indeterminate when no exact percentage is available.
- The authenticated local `/status` API and the existing iframe relay carry progress. No extra public endpoint or provider credential is introduced.
- Closing the dialog can keep work in the background. Reopening reuses the active update; reconnecting to an already running service resumes status observation without downloading again. Late status responses cannot replace a finished stage.
- `waiting` means the bundle is verified and prepared, not installed. The file worker runs after DSH exits. It persists `applying`, `repairing`, `failed`, or `applied` so reopening can show the result; only confirmed replacement and project-data verification produces installed 100%.
- Existing origin checks, exact release paths, size/hash verification, safe extraction, code backup, repair and local project protection remain in force.

Validation includes the 90-test combined regression suite, including streamed byte accounting, authenticated progress, status reconnection, late response isolation, worker success/failure and project preservation. Browser QA covers progress stages, background/reopen, waiting semantics, keyboard controls, a 420px viewport, and the existing project/prototype/PRD workflow. Dialog screenshots use simulated progress, not a public 0.1.28 release.
