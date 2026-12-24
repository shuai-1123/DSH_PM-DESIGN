import {useState} from 'react';
import {api} from '../api';
import type {ReviewToolEvidence} from '../../../shared/reviewTools';

type BrowserDetails={observations?:{step:number;action:string;target:string}[];assertions?:{condition:string;expected?:unknown;actual?:unknown;passed:boolean}[]};
const actions:Record<string,string>={click:'点击',fill:'填写',select:'选择',press:'按键'};
const expectations:Record<string,string>={visible:'应显示',hidden:'应隐藏',text_contains:'应包含文字',value_equals:'填写值应为',count_equals:'数量应为',valid:'应通过输入校验',invalid:'应提示输入无效'};
function BrowserEvidence({value}:{value:unknown}){
 const details=value as BrowserDetails;
 return <>{details.observations?.length?<><strong>已执行操作</strong><ol>{details.observations.map(item=><li key={item.step}>{actions[item.action]||'操作'}「{item.target||'目标控件'}」</li>)}</ol></>:null}{details.assertions?.length?<><strong>验证结果</strong><ol>{details.assertions.map((item,index)=><li key={index}>{item.passed?'通过':'未通过'}：{expectations[item.condition]||'核对预期结果'}{item.expected!==undefined?`「${String(item.expected)}」`:''}</li>)}</ol></>:null}</>;
}
export function ReviewToolEvidenceView({items,base,spaceId}:{items:ReviewToolEvidence[];base:string;spaceId:string}){
 const [images,setImages]=useState<Record<string,string>>({}),[error,setError]=useState('');
 async function screenshot(item:ReviewToolEvidence){try{const result=await api<{dataUrl:string}>(`${base}/${encodeURIComponent(spaceId)}/evidence/${item.screenshotId}`);setImages(previous=>({...previous,[item.id]:result.dataUrl}));setError('');}catch(e){setError(e instanceof Error?e.message:'读取验证截图失败');}}
 return <details className="review-tool-evidence"><summary>核验记录（{items.length}项）</summary>{items.map(item=><section key={item.id}><div><strong>{item.label}</strong><span className={item.status==='success'?'is-success':item.status==='unavailable'?'is-unavailable':'is-failed'}>{item.status==='success'?'已完成':item.status==='unavailable'?'未能执行':'未通过 / 未完成'}</span></div><p>{item.summary}</p><small>原型 v{item.prototypeRevision} · PRD v{item.prdRevision}</small>{item.name==='verify_prototype_actions'&&item.details?<BrowserEvidence value={item.details}/>:null}{item.screenshotId?<button className="btn btn-ghost" onClick={()=>void screenshot(item)}>查看验证截图</button>:null}{images[item.id]?<img src={images[item.id]} alt="本轮原型验证截图"/>:null}</section>)}{error?<p role="alert">{error}</p>:null}</details>;
}
