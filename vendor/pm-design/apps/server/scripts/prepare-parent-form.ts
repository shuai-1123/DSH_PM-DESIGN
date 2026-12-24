import fs from 'node:fs';import {parse} from 'parse5';import vm from 'node:vm';
const p='/tmp/pm-parent-form/';const source=fs.readFileSync(p+'before.html','utf8');const ast=parse(source,{sourceCodeLocationInfo:true});let target:any;function walk(n:any){if(n.attrs?.some((a:any)=>a.name==='id'&&a.value==='pm-create-parent-view'))target=n;for(const c of n.childNodes||[])walk(c)}walk(ast);if(!target)throw Error('Missing target');
const js=fs.readFileSync(p+'behavior.js','utf8');new vm.Script(js);
const fragment=fs.readFileSync(p+'fragment.html','utf8')+'<script data-pm-local="parent-form-screenshot">'+js+'</script>';
const start=target.sourceCodeLocation.startTag.endOffset,end=target.sourceCodeLocation.endTag.startOffset;
const after=source.slice(0,start)+fragment+source.slice(end);fs.writeFileSync(p+'after.html',after);fs.writeFileSync(p+'index.html',after);fs.writeFileSync(p+'range.json',JSON.stringify({start,end,beforeLength:source.length,afterLength:after.length}));console.log(JSON.stringify({before:source.length,after:after.length,onlyTargetInnerChanged:after.slice(0,start)===source.slice(0,start)&&after.endsWith(source.slice(end))}));
