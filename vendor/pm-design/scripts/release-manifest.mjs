/** 把管理员更新说明稳定写入 electron-builder YAML，重复执行必须幂等。 */
export function setReleaseNotesInYml(source, notes) {
  const text = String(notes || "").trim();
  if (!text) return String(source || "");
  const lines = String(source || "").replace(/\r\n/g, "\n").split("\n");
  const block = [
    "releaseNotes: |",
    ...text.split("\n").map((line) => `  ${line}`),
  ];
  const start = lines.findIndex((line) => /^releaseNotes:\s*(?:\|[-+]?)?\s*$/.test(line));
  if (start < 0) {
    while (lines.at(-1) === "") lines.pop();
    lines.push(...block, "");
    return lines.join("\n");
  }
  let end = start + 1;
  while (end < lines.length && (lines[end] === "" || /^\s/.test(lines[end]))) {
    end += 1;
  }
  lines.splice(start, end - start, ...block);
  while (lines.at(-1) === "") lines.pop();
  lines.push("");
  return lines.join("\n");
}

/** Electron Mac auto-updates consume ZIP; DMG belongs exclusively to website downloads. */
export function automaticUpdateManifest(source){
 const lines=String(source).replace(/\r\n/g,'\n').split('\n');
 const start=lines.findIndex(line=>/^files:\s*$/.test(line));
 if(start<0)throw new Error('更新清单缺少 files');
 let end=start+1;while(end<lines.length&&!/^\S/.test(lines[end]))end++;
 const entries=[];let block=[];
 for(const line of lines.slice(start+1,end)){
  if(/^  - url:/.test(line)){if(block.length)entries.push(block);block=[line];}
  else if(block.length)block.push(line);
  else if(line.trim())throw new Error('无法识别更新清单 files 格式');
 }
 if(block.length)entries.push(block);
 const name=b=>b[0].replace(/^  - url:\s*/, '').replace(/^["']|["']$/g,'').trim();
 const kept=entries.filter(b=>!name(b).endsWith('.dmg'));
 if(!kept.length||!kept.some(b=>/\.(zip|exe)$/.test(name(b))))throw new Error('自动更新清单缺少 ZIP 或 EXE');
 if(kept.length===entries.length)return String(source);
 lines.splice(start+1,end-start-1,...kept.flat());
 const pathIndex=lines.findIndex(line=>/^path:/.test(line));
 if(pathIndex>=0&&/\.dmg["']?\s*$/.test(lines[pathIndex])){
  const hash=kept[0].find(line=>/^    sha512:/.test(line))?.trim();if(!hash)throw new Error('自动更新包缺少 sha512');
  lines[pathIndex]='path: '+name(kept[0]);const hi=lines.findIndex(line=>/^sha512:/.test(line));if(hi<0)throw new Error('更新清单缺少 sha512');lines[hi]=hash;
 }
 return lines.join('\n');
}
