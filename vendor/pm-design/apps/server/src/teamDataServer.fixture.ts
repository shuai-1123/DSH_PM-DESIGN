// Production independent storage app, with a test-only platform transport.
import {createStorageApp} from './team-storage/server.js';
const nativeFetch=globalThis.fetch;
const {app,close}=createStorageApp({dataDir:process.env.PM_DESIGN_DATA_DIR!,pairingKey:process.env.PM_DESIGN_TEAM_PAIRING_KEY!,platformBase:'https://platform.test',platformFetch:(input,options)=>nativeFetch(String(input).replace('https://platform.test',process.env.TEST_PLATFORM_ORIGIN!),options)});
const server=app.listen(0,'127.0.0.1',()=>process.stdout.write(`TEST_PORT=${(server.address() as any).port}\n`));
process.on('SIGTERM',()=>server.close(()=>{close();process.exit(0);}));
