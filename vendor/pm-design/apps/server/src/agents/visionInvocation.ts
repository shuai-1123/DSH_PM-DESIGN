import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/** Standalone image reads must not inherit the application repository as context. */
export function visionWorkingDirectory(agent:string, images:string[], explicitCwd?:string):string|undefined {
  if (explicitCwd || agent !== 'codex' || !images.length) return explicitCwd;
  const directory=path.join(os.tmpdir(),'pm-design-codex-vision');
  fs.mkdirSync(directory,{recursive:true});
  return directory;
}
export function visionImageMetrics(images:string[]) {
  return images.map(file=>{
    try { return {bytes:fs.statSync(file).size}; }
    catch { return {bytes:null}; }
  });
}
