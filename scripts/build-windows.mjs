import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {collectPortableDependencies,peInfo,portablePathErrors,resolvePackage} from './portable-dependencies.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const stage=path.resolve(process.env.PM_DSH_WINDOWS_STAGE||path.join(os.tmpdir(),'pm-dsh-windows-build'));
const plugin=path.join(stage,'pm-design-harness-win-x64'),cache=path.join(stage,'downloads');
const nodeVersion='22.22.3',sqliteVersion=JSON.parse(fs.readFileSync(path.join(root,'runtime/node_modules/better-sqlite3/package.json'))).version;
const pdf=resolvePackage('pdf-parse',path.join(root,'runtime')),pdfjs=resolvePackage('pdfjs-dist',pdf),canvasHost=resolvePackage('@napi-rs/canvas',pdfjs);
const canvasVersion=JSON.parse(fs.readFileSync(path.join(canvasHost,'package.json'))).version;
const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
fs.mkdirSync(cache,{recursive:true});
function run(command,args){const result=spawnSync(command,args,{stdio:'inherit',env:{...process.env,LANG:'C',LC_ALL:'C'}});if(result.error)throw result.error;if(result.status!==0)throw new Error(command+' failed: '+result.status);}
function download(url,file){if(!fs.existsSync(file)){run('curl',['--fail','--location','--retry','2','--max-time','120','--silent','--show-error',url,'-o',file+'.tmp']);fs.renameSync(file+'.tmp',file);}return file;}
function seed(file,legacy){if(!fs.existsSync(file)&&fs.existsSync(legacy))fs.copyFileSync(legacy,file);}
const nodeZip=path.join(cache,'node-win-x64.zip'),sqliteTar=path.join(cache,'sqlite-win-x64.tar.gz'),canvasMetadata=path.join(cache,'canvas.json');
seed(nodeZip,'/private/tmp/pm-dsh-node-win-x64.zip');seed(sqliteTar,'/private/tmp/pm-dsh-sqlite-win32-x64.tar.gz');seed(canvasMetadata,'/private/tmp/pm-dsh-canvas-win32.json');
download(`https://nodejs.org/dist/v${nodeVersion}/node-v${nodeVersion}-win-x64.zip`,nodeZip);
download(`https://nodejs.org/dist/v${nodeVersion}/SHASUMS256.txt`,path.join(cache,'node-SHASUMS256.txt'));
const expectedNode=fs.readFileSync(path.join(cache,'node-SHASUMS256.txt'),'utf8').split('\n').find(line=>line.endsWith(`node-v${nodeVersion}-win-x64.zip`))?.split(/\s+/)[0];
if(!expectedNode||createHash('sha256').update(fs.readFileSync(nodeZip)).digest('hex')!==expectedNode)throw new Error('Official Windows Node checksum mismatch');
download(`https://github.com/WiseLibs/better-sqlite3/releases/download/v${sqliteVersion}/better-sqlite3-v${sqliteVersion}-node-v127-win32-x64.tar.gz`,sqliteTar);
download(`https://registry.npmjs.org/@napi-rs%2fcanvas-win32-x64-msvc/${canvasVersion}`,canvasMetadata);
const metadata=JSON.parse(fs.readFileSync(canvasMetadata,'utf8')),canvasTar=path.join(cache,'canvas-win-x64.tgz');
if(metadata.version!==canvasVersion)throw new Error('Canvas version mismatch');download(metadata.dist.tarball,canvasTar);
const [algorithm,expectedCanvas]=metadata.dist.integrity.split('-');
if(createHash(algorithm).update(fs.readFileSync(canvasTar)).digest('base64')!==expectedCanvas)throw new Error('Canvas registry integrity mismatch');
const canvasSource=path.join(cache,'canvas-source');fs.mkdirSync(canvasSource,{recursive:true});run('tar',['-xzf',canvasTar,'--strip-components=1','-C',canvasSource]);

fs.rmSync(plugin,{recursive:true,force:true});fs.mkdirSync(plugin,{recursive:true});
for(const name of ['update-source.json','package.json','src','dist','locale','icon.svg','cordis.patch.yml','skills'])fs.cpSync(path.join(root,name),path.join(plugin,name),{recursive:true,dereference:true});
for(const name of ['server','web','mcp','skills'])fs.cpSync(path.join(root,'runtime',name),path.join(plugin,'runtime',name),{recursive:true,dereference:true});
fs.mkdirSync(path.join(plugin,'runtime/bin'),{recursive:true});
run('python3',['-c',"import sys,zipfile,pathlib; z=zipfile.ZipFile(sys.argv[1]); out=pathlib.Path(sys.argv[2]); prefix=sys.argv[3]; [(out.joinpath(dest).write_bytes(z.read(prefix+src))) for src,dest in [('node.exe','node.exe'),('LICENSE','NODE-LICENSE')]]",nodeZip,path.join(plugin,'runtime/bin'),`node-v${nodeVersion}-win-x64/`]);
const sourceRoot=path.join(root,'runtime');
const names=Object.keys(JSON.parse(fs.readFileSync(path.join(root,'vendor/pm-design/apps/server/package.json'),'utf8')).dependencies);
const inventory=collectPortableDependencies({sourceRoot,outputRoot:path.join(plugin,'runtime'),names,platform:'win32',arch:'x64',overrides:{'@napi-rs/canvas-win32-x64-msvc':canvasSource}});
const sqliteSource=path.join(cache,'sqlite-source');fs.mkdirSync(sqliteSource,{recursive:true});run('tar',['-xzf',sqliteTar,'-C',sqliteSource]);
const sqliteDirectory=resolvePackage('better-sqlite3',path.join(plugin,'runtime'));fs.mkdirSync(path.join(sqliteDirectory,'build/Release'),{recursive:true});fs.copyFileSync(path.join(sqliteSource,'build/Release/better_sqlite3.node'),path.join(sqliteDirectory,'build/Release/better_sqlite3.node'));
const canvasDirectory=resolvePackage('@napi-rs/canvas-win32-x64-msvc',path.join(plugin,'runtime'));fs.copyFileSync(path.join(canvasSource,'skia.win32-x64-msvc.node'),path.join(canvasDirectory,'skia.win32-x64-msvc.node'));
fs.writeFileSync(path.join(plugin,'runtime/package.json'),JSON.stringify({type:'module',private:true},null,2));
fs.writeFileSync(path.join(plugin,'runtime/platform.json'),JSON.stringify({platform:'win32',arch:'x64',node:'v'+nodeVersion,sqlite:sqliteVersion,canvas:canvasVersion,builtAt:new Date().toISOString(),windowsExecutionVerified:false},null,2));
fs.writeFileSync(path.join(plugin,'runtime/dependency-inventory.json'),JSON.stringify(inventory,null,2));
fs.writeFileSync(path.join(plugin,'THIRD-PARTY-NOTICES.md'),'# Windows runtime dependencies\n\nNode.js license: runtime/bin/NODE-LICENSE. Each dependency retains its license files.\n\n'+inventory.map(item=>`- ${item.name} ${item.version}: ${typeof item.license==='string'?item.license:JSON.stringify(item.license)}`).join('\n')+'\n');
fs.copyFileSync(path.join(root,'docs/WINDOWS.md'),path.join(plugin,'README.md'));
fs.copyFileSync(path.join(root,'docs/WINDOWS.md'),path.join(plugin,'Windows-installation.md'));
if(!fs.existsSync(path.join(plugin,'src/repair/PMDesign-DSH-Maintenance.exe')))throw Error('Build and verify the bundled maintenance executable on Windows before packaging');
fs.writeFileSync(path.join(plugin,'Install-PMDesign.cmd'),'@echo off\r\nsetlocal\r\nchcp 65001 >nul\r\necho Save your work and completely exit DSH, including the tray icon.\r\n"%~dp0runtime\\bin\\node.exe" "%~dp0src\\installer.mjs"\r\nset "PM_DSH_INSTALL_EXIT=%ERRORLEVEL%"\r\necho.\r\npause\r\nexit /b %PM_DSH_INSTALL_EXIT%\r\n');
fs.writeFileSync(path.join(plugin,'Windows-self-check.cmd'),'@echo off\r\nsetlocal\r\nchcp 65001 >nul\r\n"%~dp0runtime\\bin\\node.exe" "%~dp0src\\windows-check.mjs"\r\nset "PM_DSH_CHECK_EXIT=%ERRORLEVEL%"\r\necho.\r\necho Diagnostic complete. This window can be closed.\r\npause\r\nexit /b %PM_DSH_CHECK_EXIT%\r\n');

const binaries=[],pathErrors=[];let files=0,maxPathLength=0;
function audit(directory){for(const item of fs.readdirSync(directory,{withFileTypes:true})){const absolute=path.join(directory,item.name),relative=path.relative(plugin,absolute).split(path.sep).join('/');if(item.isSymbolicLink())throw new Error('Windows ZIP must contain no symlink: '+relative);if(portablePathErrors(relative).length)pathErrors.push(relative);maxPathLength=Math.max(maxPathLength,relative.length);if(item.isDirectory())audit(absolute);else{files++;if(/\.(?:node|exe|dll)$/.test(item.name)){const info=peInfo(absolute);if(info.machine!==0x8664||info.bits!==64)throw new Error('Non-Windows-x64 binary: '+relative);binaries.push({path:relative,...info});}}}}
audit(plugin);if(pathErrors.length)throw new Error('Unsupported Windows file names: '+pathErrors.join(', '));
if(!binaries.some(item=>item.path.endsWith('better_sqlite3.node'))||!binaries.some(item=>item.path.endsWith('skia.win32-x64-msvc.node')))throw new Error('Required native libraries missing');
const sqliteBinary=fs.readFileSync(path.join(sqliteDirectory,'build/Release/better_sqlite3.node'));
if(!sqliteBinary.includes(Buffer.from('node_register_module_v127')))throw new Error('SQLite binary does not export the expected Node 22 ABI');
for(const item of inventory){const directory=path.join(plugin,'runtime',item.path),data=JSON.parse(fs.readFileSync(path.join(directory,'package.json')));for(const name of Object.keys(data.dependencies||{})){if(name in(data.optionalDependencies||{}))continue;resolvePackage(name,directory);}}
const report={platform:'win32',arch:'x64',node:'v'+nodeVersion,sqlite:sqliteVersion,canvas:canvasVersion,files,packages:inventory.length,maxRelativePathLength:maxPathLength,symlinks:0,binaries,nodeChecksumVerified:true,canvasIntegrityVerified:true,sqliteAbiVerified:127,requiredDependenciesResolved:true,dshManifestVerified:pkg.dsh.bundle.patch==='./cordis.patch.yml'&&pkg.dsh.client.platform==='web',windowsExecutionVerified:false};
fs.mkdirSync(path.join(root,'artifacts'),{recursive:true});fs.writeFileSync(path.join(root,'artifacts/windows-release-report.json'),JSON.stringify(report,null,2));
const release=path.join(root,'release'),zip=path.join(release,`pm-design-harness-${pkg.version}-win32-x64.zip`);fs.mkdirSync(release,{recursive:true});
run('python3',['-c',"import sys,pathlib,zipfile; root=pathlib.Path(sys.argv[1]); z=zipfile.ZipFile(sys.argv[2],'w',zipfile.ZIP_DEFLATED,compresslevel=6); [(z.write(p,p.relative_to(root.parent).as_posix())) for p in sorted(root.rglob('*')) if p.is_file()]; z.close()",plugin,zip]);
const sha=createHash('sha256').update(fs.readFileSync(zip)).digest('hex');fs.writeFileSync(zip+'.sha256',sha+'  '+path.basename(zip)+'\n');console.log(JSON.stringify({...report,zip,bytes:fs.statSync(zip).size},null,2));
