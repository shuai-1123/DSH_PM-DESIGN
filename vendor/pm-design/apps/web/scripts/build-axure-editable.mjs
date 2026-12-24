import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve('vite'))('esbuild');
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
await build({absWorkingDir:root,entryPoints:['src/vendor/axhub/editable/html-to-axure-CZX7BFJ7.mjs'],bundle:true,format:'iife',globalName:'PMEditableAxure',platform:'browser',minify:true,outfile:'src/vendor/axhub/editable/browser.js',legalComments:'eof'});
