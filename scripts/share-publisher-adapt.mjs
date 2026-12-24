import fs from'node:fs';import path from'node:path';
export function adaptSharePublisher(root){
 const web=path.join(root,'vendor/pm-design/apps/web'),server=path.join(root,'vendor/pm-design/apps/server/src/routes/auth.ts');
 fs.writeFileSync(path.join(web,'share-builtin.json'),JSON.stringify({serverBaseUrl:'https://pmhub.fun',publishKey:''},null,2));
 fs.writeFileSync(path.join(web,'src/shareBuiltinConfig.ts'),`// HARNESS_LOCAL_PUBLISHER: no secret is compiled into public artifacts.\nexport const BUILTIN_SHARE_SERVER_BASE_URL='https://pmhub.fun';\nexport const BUILTIN_SHARE_PUBLISH_KEY='local-publisher';\n`);
 const remote=path.join(web,'src/shareRemote.ts');let text=fs.readFileSync(remote,'utf8');if(!text.includes('sharePublisherFetch'))text=`import {sharePublisherFetch} from '../../../../../src/share-publisher-client';\n`+text.replace(/await fetch\(/g,'await sharePublisherFetch(');fs.writeFileSync(remote,text);
 text=fs.readFileSync(server,'utf8');if(!text.includes('registerSharePublisherRoutes'))text=`import {registerSharePublisherRoutes} from '../../../../../../src/share-publisher-server.mjs';\n`+text+`\nregisterSharePublisherRoutes(authRouter,authMiddleware);\n`;fs.writeFileSync(server,text);
}
