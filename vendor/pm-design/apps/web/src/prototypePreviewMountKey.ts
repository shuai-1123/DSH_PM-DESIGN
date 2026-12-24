/** A committed revision starts a fresh preview runtime, while in-progress visual
 * edits retain the mounted DOM until the user saves or leaves edit mode. */
export function prototypePreviewMountKey(projectId:string,revision:number,historyId:string,visualSession:number,editingRevision?:number){
 return `prototype-${projectId}-${historyId?`history-${historyId}`:`live-${editingRevision??revision}`}-visual-${visualSession}`;
}
