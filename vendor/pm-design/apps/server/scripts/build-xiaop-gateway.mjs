import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {preferSourceTypescriptEsbuild} from '../../../scripts/source-resolution.mjs';
await build({plugins:[preferSourceTypescriptEsbuild()],entryPoints:[fileURLToPath(new URL('../src/xiaopGatewayServer.ts',import.meta.url))],outfile:fileURLToPath(new URL('../dist/xiaop-gateway.mjs',import.meta.url)),bundle:true,platform:'node',target:'node20',format:'esm',external:['express','cors','bcryptjs','jsonwebtoken','better-sqlite3','nanoid'],logLevel:'info'});
