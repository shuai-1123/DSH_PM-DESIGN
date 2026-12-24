import {xiaopPublicStatus} from '../xiaopUiLabels';
import {xiaopTerminalLabel,xiaopProgressLabel,xiaopInlineGeneration,xiaopPublicProgressLine} from '../xiaopThinking';
import {AgentActivityStatus} from './AgentActivityStatus';
import {describeXiaopTool} from '../../../shared/xiaopToolTrace';
import {useState} from 'react';
import type {Message} from '../xiaopHistory';
export function XiaopThinking({message,running}:{message:Message;running:boolean}){
 const [expanded,setExpanded]=useState<boolean|null>(null);
 const isExpanded=expanded??false;
 const steps=message.processSteps||[],calls=message.toolCalls||[],progress=message.progressHistory||[];
 if(!running&&!message.reasoning&&!steps.length&&!calls.length&&!progress.length)return null;
 const connected=Boolean(message.reasoning||calls.length||message.drafts?.length||message.content||progress.some(p=>['waiting','receiving','reasoning','tool_input','validating'].includes(p.stage)));

 const latestCall=calls.at(-1);
 const activeCall=running?[...calls].reverse().find(call=>call.status==='running'):undefined;
 const currentCall=activeCall||(latestCall&&message.processLabel?.startsWith(latestCall.description)?latestCall:undefined);
 const toolStatus=currentCall?.status==='running'&&!running?'stopped':currentCall?.status;
 const prototype=(message.resultMode||message.retrySelection?.mode)==='prototype';
 const generatingLabel=prototype?(progress.some(item=>item.stage==='retrying')?'正在重新生成原型':'正在生成原型'):'正在生成文档';
 const toolLabel=currentCall?`${currentCall.description} · ${{running:'调用中',done:'已完成',error:'失败',stopped:'已停止'}[toolStatus!]}`:message.progress?.stage==='tool_input'&&message.progress.name?(message.progress.name==='present_document'?generatingLabel:`正在准备${describeXiaopTool(message.progress.name)}`):null;
 const publicLine=xiaopInlineGeneration(message,running)&&message.processLabel==='正在输出回复'?xiaopPublicProgressLine(message):'';
 const liveLabel=xiaopPublicStatus(publicLine||toolLabel||(message.progress?xiaopProgressLabel(message.progress):xiaopTerminalLabel(message.processLabel,message.processState))||(running?'正在处理请求…':message.processState==='error'?'执行未完成':message.processState==='stopped'?'已停止':'回复已完成'));
 const inlineLabel=!connected&&liveLabel.startsWith('准备中')?'准备中…':liveLabel==='思考中'?'思考中':`思考中 · ${liveLabel}`;
 const state=running?'执行中':message.processState==='stopped'?'已停止':message.processState==='error'?'未完成':message.processState==='done'?'已完成':'';
 const statusLabels={running:'执行中',done:'已完成',error:'失败',stopped:'已停止'};
 return <div className="xiaop-thinking-section">
  <details className={`xiaop-thinking${running?' is-running':''}`} open={isExpanded} onToggle={e=>{if(e.currentTarget.open!==isExpanded)setExpanded(e.currentTarget.open);}}>
  <summary className="xiaop-summary-line" title={liveLabel}>
   <span className="xiaop-process-chevron" aria-hidden="true">{isExpanded?'▾':'▸'}</span>
   {running?<AgentActivityStatus label={inlineLabel} phase={connected?"thinking":"preparing"} startedAt={message.createdAt}/>:<span className="xiaop-thinking-toggle">{state&&!toolLabel&&liveLabel!=='回复已完成'&&liveLabel!==state?state+' · ':''}{liveLabel}</span>}
  </summary>
  <div className="xiaop-thinking-body" aria-label="执行过程">
   <h4 className="xiaop-process-heading">执行进度</h4>
   <p className="xiaop-current-step" role="status">{liveLabel}</p>
   {calls.length?<><h4 className="xiaop-process-heading">执行步骤 <span>{calls.length}</span></h4><ol className="xiaop-tool-calls" aria-label="工具调用记录">{calls.map(call=>{
    const status=call.status==='running'&&!running?'stopped':call.status;
    return <li className={`xiaop-tool-call is-${status}`} key={call.id}>
     <span className="xiaop-tool-status" aria-label={statusLabels[status]} title={statusLabels[status]}>{status==='done'?'✓':status==='error'?'!':status==='stopped'?'−':'◌'}</span>
     <span className="xiaop-tool-description">{xiaopPublicStatus(call.description)}</span><span className="xiaop-tool-state">{statusLabels[status]}</span>
     {call.message?<p className="xiaop-tool-message">{xiaopPublicStatus(call.message)}</p>:null}
    </li>;
   })}</ol></>:null}
   {steps.length?<ol className="xiaop-process-notes">{[...new Set(steps)].filter(step=>step!==liveLabel).map((step,i)=><li key={i}>{xiaopPublicStatus(step)}</li>)}</ol>:null}

  </div>
 </details></div>;
}
