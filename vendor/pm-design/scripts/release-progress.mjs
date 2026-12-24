export const RELEASE_EVENT_PREFIX="PM_RELEASE_EVENT ";
export function emitReleaseProgress(event){process.stdout.write("\n"+RELEASE_EVENT_PREFIX+JSON.stringify(event)+"\n");}
export function parseRsyncProgress(line){
 const m=String(line).replace(/\x1b\[[0-9;]*m/g,"").match(/^\s*([\d,]+)\s+(\d+)%\s+([\d.]+\s*[kMGT]?B\/s)\s+([\d:]+)/i);
 if(!m)return null;
 return {bytes:Number(m[1].replace(/,/g,"")),percent:Math.min(100,Number(m[2])),speed:m[3],eta:m[4]};
}
export function releasePackageId(name){
 return /mac-arm64/.test(name)?"mac-arm64":/mac-x64/.test(name)?"mac-x64":/win-x64/.test(name)?"win-x64":"support";
}
