import fs from'node:fs';import os from'node:os';import path from'node:path';
// Each test worker owns its data; one test's cleanup must never delete another fixture.
process.env.PM_DESIGN_DATA_DIR=fs.mkdtempSync('/tmp/pm-suite-worker-');
