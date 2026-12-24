import {useRef} from 'react';
import type {CanvasPage} from '../../../shared/prototypeCanvas';
import type {PrototypeProgressivePreview} from '../../../shared/prototypeProgressivePreview';
import {PrototypeCurrentPageGeneration} from './PrototypeCurrentPageGeneration';
/** File/artifact streams and canvas workers use the same ordered HTML renderer. */
export function ProgressivePrototypePreview({preview,surfaceId,scopeId,scopeTitle,mobile}:{preview:PrototypeProgressivePreview;surfaceId:string;scopeId:string;scopeTitle:string;mobile?:boolean}){
 const identity=preview.runId+':'+(scopeId||preview.scopeId||'page');
 const began=useRef({identity,at:Date.now()});if(began.current.identity!==identity)began.current={identity,at:Date.now()};
 const frame=useRef({identity,html:preview.html,revision:Math.max(1,preview.sequence||1)});
 if(frame.current.identity!==identity)frame.current={identity,html:preview.html,revision:Math.max(1,preview.sequence||1)};
 else if(frame.current.html!==preview.html)frame.current={identity,html:preview.html,revision:Math.max(frame.current.revision+1,preview.sequence||1)};
 const page:CanvasPage={id:identity,surfaceId:surfaceId||preview.surfaceId,scopeId:scopeId||preview.scopeId,title:scopeTitle||preview.scopeTitle||'当前页面',platform:(mobile??(/\bdata-(?:pm-)?platform=["'](mobile|web)["']/i.exec(preview.html)?.[1]==='mobile'))?'mobile':'web',agent:'AI',status:'generating',operation:'create',html:preview.html,revision:frame.current.revision,progressPhase:'streaming',startedAt:began.current.at,previewPublishedAt:Date.now()};
 return <PrototypeCurrentPageGeneration key={identity} page={page}/>;
}
