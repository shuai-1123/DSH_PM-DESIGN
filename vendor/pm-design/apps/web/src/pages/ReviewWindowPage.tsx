import {useEffect,useState} from 'react';
import type {ReviewWindowContext} from '../desktop';
import {ReviewSpace} from '../components/ReviewSpace';
export function ReviewWindowPage({initialContext}:{initialContext?:ReviewWindowContext}={}){
 const [context,setContext]=useState<ReviewWindowContext|null>(initialContext||null),[error,setError]=useState('');
 useEffect(()=>{if(initialContext)return;let active=true;const bridge=window.pmDesignDesktop;
  if(!bridge?.getReviewWindowContext){setError('请从桌面端的开始评审入口打开此窗口');return;}
  void bridge.getReviewWindowContext().then(value=>{if(active)setContext(value);}).catch(()=>{if(active)setError('读取评审材料失败，请关闭窗口后重试');});
  return()=>{active=false;};
 },[initialContext]);
 if(error)return <div role="alert" style={{padding:32}}>{error}</div>;
 if(!context)return <div style={{padding:32}}>正在准备评审材料…</div>;
 return <ReviewSpace {...context} onClose={()=>void window.pmDesignDesktop?.closeReviewWindow?.()} onComplete={content=>{void window.pmDesignDesktop?.completeReviewWindow?.(content).catch(()=>setError('评审已保存，关闭窗口后可在原页面查看结果'));}}/>;
}
