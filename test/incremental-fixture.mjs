import fs from'node:fs';import os from'node:os';import path from'node:path';import{execFileSync}from'node:child_process';import{createHash}from'node:crypto';
export const pluginRoot=path.resolve(import.meta.dirname,'..');
export function fixture(){
 const dir=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'dsh-delta-'))),base=dir+'/base/pm-design-harness-win-x64',next=dir+'/next/pm-design-harness-win-x64',installed=dir+'/installed',data=dir+'/data';
 fs.mkdirSync(base,{recursive:true});fs.mkdirSync(data);fs.writeFileSync(data+'/projects.sqlite','project-data');fs.writeFileSync(data+'/login.json','login-retained');
 const write=(name,text)=>{const file=base+'/'+name;fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,text);};
 write('package.json',JSON.stringify({name:'@pm-design/harness-app',version:'0.1.31'}));write('update-source.json',JSON.stringify({manifestUrl:'https://pmhub.fun/dsh/updates/stable-v2.json',downloadBaseUrl:'https://pmhub.fun/dsh/install/'}));write('runtime/package.json','{}');write('runtime/bin/node.exe','MZ synthetic Node fixture');write('runtime/server/index.js','server unchanged');write('dist/client.js','client old');write('src/index.mjs','host unchanged');write('src/deleted.txt','obsolete');
 for(const file of ['update-worker.mjs','install-safety.mjs','update-artifacts.mjs','incremental-update.mjs'])write('src/'+file,fs.readFileSync(pluginRoot+'/src/'+file));
 fs.cpSync(base,next,{recursive:true});fs.writeFileSync(next+'/package.json',JSON.stringify({name:'@pm-design/harness-app',version:'0.1.32'}));fs.writeFileSync(next+'/dist/client.js','client new');fs.rmSync(next+'/src/deleted.txt');fs.writeFileSync(next+'/src/new.txt','new content');fs.cpSync(base,installed,{recursive:true});
 const python=process.platform==='win32'?'python':'python3',zip=(source,file)=>execFileSync(python,['-c',`import pathlib,zipfile,sys\nr=pathlib.Path(sys.argv[1]);z=zipfile.ZipFile(sys.argv[2],'w',zipfile.ZIP_DEFLATED)\nfor p in r.rglob('*'):\n if p.is_file():z.write(p,'pm-design-harness-win-x64/'+p.relative_to(r).as_posix())\nz.close()`,source,file]);
 zip(base,dir+'/base.zip');zip(next,dir+'/target.zip');execFileSync(python,[pluginRoot+'/scripts/create-incremental-package.py',dir+'/base.zip',dir+'/target.zip']);
 // Only the test parser dependency is linked; no link is part of either fixture package.
 fs.symlinkSync(pluginRoot+'/runtime/node_modules',installed+'/runtime/node_modules',process.platform==='win32'?'junction':'dir');
 const record=JSON.parse(fs.readFileSync(dir+'/incremental-package.json')),deltaBytes=fs.readFileSync(dir+'/'+record.entry.name),fullBytes=fs.readFileSync(dir+'/target.zip'),fullName='pm-design-harness-0.1.32-win32-x64.zip',fullUrl='https://pmhub.fun/dsh/install/0.1.32/'+fullName;
 const manifest={schemaVersion:1,version:'0.1.32',assets:[{name:fullName,url:fullUrl,size:fullBytes.length,sha256:createHash('sha256').update(fullBytes).digest('hex')}],deltas:[record.entry]};
 // Tiny fixtures can have larger inventory overhead than the full ZIP. Selection
 // tests use an explicit offered size; stage tests set the validated plan directly.
 const calls=[];const fetchImpl=async(url,options)=>{calls.push({url:String(url),method:options.method});if(String(url).includes('/updates/'))return Response.json(manifest);const bytes=url===record.entry.url?deltaBytes:fullBytes;if(options.method==='HEAD')return new Response(null,{headers:{'content-length':String(bytes.length)}});return new Response(bytes);};
 return {dir,base,next,installed,data,record,deltaBytes,fullBytes,manifest,fetchImpl,calls,cleanup:()=>fs.rmSync(dir,{recursive:true,force:true})};
}
