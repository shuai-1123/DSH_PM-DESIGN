import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';import{resolvePinnedPnpm,assertPinnedPnpmExecutable}from'./pinned-pnpm.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const canonical=JSON.parse(fs.readFileSync(path.join(root,'config/release-source.json'),'utf8')).sourceRoot;if(fs.realpathSync(root)!==fs.realpathSync(canonical))throw Error('请从统一本地发布目录执行：'+canonical);
const required=['apps/desktop/build/signingPolicy.cjs','apps/desktop/build/sign.cjs','apps/desktop/build/notarize.cjs','apps/desktop/build/installer.nsh','apps/desktop/build/windows-setup.nsh','apps/desktop/build/previewBrowserHarness.cjs','apps/desktop/build/icon.icns','apps/desktop/build/icon.ico','website/public/releases.json','config/share-builtin.json','scripts/pack-desktop.mjs'];
for(const file of required)if(!fs.existsSync(path.join(root,file)))throw Error('缺少发布资源：'+file);
if(/Mobile Documents|CloudDocs/.test(fs.realpathSync(path.join(root,'node_modules'))))throw Error('发布依赖仍指向 iCloud，请先完成本地依赖安装');
const tool=assertPinnedPnpmExecutable(resolvePinnedPnpm({root}));const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'))),desktop=JSON.parse(fs.readFileSync(path.join(root,'apps/desktop/package.json')));if(pkg.version!==desktop.version)throw Error('桌面版本与根版本不一致');
console.log(JSON.stringify({sourceRoot:root,version:pkg.version,pnpm:tool.version,resources:required.length,publication:false},null,2));
