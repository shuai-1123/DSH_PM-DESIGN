import type {CanvasRun} from '../../shared/prototypeCanvas';
/** Chat and canvas read the same task snapshot; streamed model prose is not progress. */
export function canvasGenerationProgress(run:CanvasRun|undefined|null,threadId?:string):string{
 if(!run||!['running','validating'].includes(run.status)||(threadId!==undefined&&run.threadId!==threadId))return '';
 return '正在生成';
}
