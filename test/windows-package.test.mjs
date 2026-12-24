import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {collectPortableDependencies,portablePathErrors,supportsPlatform,resolvePackage} from '../scripts/portable-dependencies.mjs';
import {mcpEnvironment} from '../src/mcp-client.mjs';

test('Windows MCP preserves OS paths but excludes model credentials',()=>{
 const env=mcpEnvironment('http://127.0.0.1:19000',{SystemRoot:'C:\\Windows',USERPROFILE:'C:\\Users\\fixture',TEMP:'C:\\Temp',PATH:'C:\\Node',OPENAI_API_KEY:'do-not-copy'});
 assert.equal(env.SystemRoot,'C:\\Windows');assert.equal(env.USERPROFILE,'C:\\Users\\fixture');assert.equal(env.OPENAI_API_KEY,undefined);
});
test('portable paths and native package platform selection',()=>{
 assert.equal(supportsPlatform({os:['darwin'],cpu:['x64']},'win32','x64'),false);
 assert.equal(supportsPlatform({os:['!linux'],cpu:['x64']},'win32','x64'),true);
 assert.equal(portablePathErrors('runtime/node_modules/valid.js').length,0);
 assert.ok(portablePathErrors('runtime/CON.txt').length);assert.ok(portablePathErrors('runtime/file:bad').length);
});
test('portable dependency graph retains conflicting versions and cycles without symlinks',t=>{
 const fixture=fs.mkdtempSync(path.join(os.tmpdir(),'pm-portable-graph-'));t.after(()=>fs.rmSync(fixture,{recursive:true,force:true}));
 const source=path.join(fixture,'source'),output=path.join(fixture,'output');fs.mkdirSync(source);fs.mkdirSync(output);
 const make=(directory,name,version,dependencies={})=>{fs.mkdirSync(directory,{recursive:true});fs.writeFileSync(path.join(directory,'package.json'),JSON.stringify({name,version,main:'index.js',dependencies}));fs.writeFileSync(path.join(directory,'index.js'),'module.exports='+JSON.stringify(version));return directory;};
 make(source,'fixture','1');const a=make(path.join(source,'node_modules/a'),'a','1',{shared:'1'}),b=make(path.join(source,'node_modules/b'),'b','1',{shared:'2'});
 make(path.join(a,'node_modules/shared'),'shared','1');const shared=make(path.join(b,'node_modules/shared'),'shared','2',{b:'1'});fs.mkdirSync(path.join(shared,'node_modules'));fs.symlinkSync(b,path.join(shared,'node_modules/b'),'dir');
 const result=collectPortableDependencies({sourceRoot:source,outputRoot:output,names:['a','b'],platform:'win32',arch:'x64'});
 assert.equal(result.length,4);assert.equal(JSON.parse(fs.readFileSync(path.join(output,'node_modules/shared/package.json'))).version,'1');assert.equal(JSON.parse(fs.readFileSync(path.join(output,'node_modules/b/node_modules/shared/package.json'))).version,'2');
 function check(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){assert.equal(entry.isSymbolicLink(),false);if(entry.isDirectory())check(path.join(dir,entry.name));}}check(output);
});
test('portable collector resolves packages whose names also match Node built-ins',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'pm-builtin-package-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const directory=path.join(root,'node_modules/string_decoder');fs.mkdirSync(directory,{recursive:true});fs.writeFileSync(path.join(root,'package.json'),'{}');fs.writeFileSync(path.join(directory,'package.json'),JSON.stringify({name:'string_decoder',version:'1.3.0'}));assert.equal(resolvePackage('string_decoder',root),fs.realpathSync(directory));
});
