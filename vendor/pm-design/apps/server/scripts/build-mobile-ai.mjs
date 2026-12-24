import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {preferSourceTypescriptEsbuild} from '../../../scripts/source-resolution.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
await build({entryPoints:[path.join(root,'src/mobileAIServer.ts')],outfile:process.argv[2] || path.join(root,'dist/mobile-ai.mjs'),bundle:true,platform:'node',target:'node22',format:'esm',packages:'external',plugins:[preferSourceTypescriptEsbuild()]});
