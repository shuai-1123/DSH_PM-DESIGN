import fs from 'node:fs';import path from 'node:path';
/** Do not accept an old unpacked app as evidence that this build produced an installer. */
export function assertDesktopBuildArtifacts({dir,version,platform,arches=['arm64','x64']}){
 const manifest=platform==='win'?'latest.yml':'latest-mac.yml';
 const files=platform==='win'?[`PM-Design-${version}-win-x64-setup.exe`,`PM-Design-${version}-win-x64-setup.exe.blockmap`]:arches.flatMap(arch=>[`PM-Design-${version}-mac-${arch}.dmg`,`PM-Design-${version}-mac-${arch}.zip`,`PM-Design-${version}-mac-${arch}.zip.blockmap`]);
 const missing=[manifest,...files].filter(name=>{try{const stat=fs.statSync(path.join(dir,name));return !stat.isFile()||stat.size===0;}catch{return true;}});
 if(missing.length)throw new Error(`打包命令已结束，但本轮安装包产物缺失：${missing.join('、')}；不会同步或覆盖发布下载目录`);
 const text=fs.readFileSync(path.join(dir,manifest),'utf8');
 if(!new RegExp(`^version:\\s*["']?${version.replace(/\./g,'\\.')}["']?\\s*$`,'m').test(text))throw new Error(`${manifest} 不是本轮 ${version} 的更新清单`);
 for(const name of files.filter(name=>/\.(exe|zip)$/.test(name))){const fd=fs.openSync(path.join(dir,name),'r');try{const head=Buffer.alloc(2);fs.readSync(fd,head,0,2,0);if(head.toString('ascii')!==(name.endsWith('.exe')?'MZ':'PK'))throw new Error(`本轮安装包格式无效：${name}`);}finally{fs.closeSync(fd);}}
}
