import {isImageInput} from '../../shared/prototypeScreenshotReconstruction.js';
export function chatMessageWithAttachments(projectId:string,message:string,attachments:ReadonlyArray<{id:string;filename:string;mime?:string}>){
 if(!attachments.length)return message;
 return [message,'','【附件】',...attachments.map(a=>isImageInput(a)?`![${a.filename.replace(/([\\\]])/g,'\\$1')}](/api/projects/${encodeURIComponent(projectId)}/attachments/${encodeURIComponent(a.id)}/file "点击放大查看")`:`- ${a.filename}`)].join('\n');
}
