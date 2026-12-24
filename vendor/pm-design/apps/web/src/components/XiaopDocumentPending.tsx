export function XiaopDocumentPending({type,state,running,operation}:{type:string;state?:string;running:boolean;operation?:'create'|'modify'}){
 const modifying=operation==='modify';
 const text=running?(modifying?'AI修改中，请稍等':'AI生成中，请稍等'):state==='stopped'?(modifying?'已停止修改':'已停止生成'):state==='done'?'本次未生成文档':modifying?'修改未完成':'生成未完成';
 return <div className="xiaop-document-pending" role="status" aria-live="polite">
  <svg className="xiaop-document-illustration" width="264" height="190" viewBox="0 0 264 190" fill="none" aria-hidden="true">
   <ellipse cx="132" cy="168" rx="96" ry="12" fill="#E9EFFC"/>
   <circle cx="133" cy="88" r="75" fill="#F0F5FF"/>
   <rect x="49" y="42" width="110" height="119" rx="12" transform="rotate(-10 49 42)" fill="#DBE7FF"/>
   <rect x="80" y="25" width="115" height="139" rx="12" fill="white" stroke="#BED2FA" strokeWidth="2"/>
   <rect x="95" y="42" width="85" height="10" rx="4" fill="#E8EFFF"/>
   <rect x="95" y="65" width="32" height="35" rx="5" fill="#BFD4FF"/>
   <path d="M139 68H178M139 80H170M139 92H160M96 115H178M96 127H178M96 139H149" stroke="#D4E0F8" strokeWidth="5" strokeLinecap="round"/>
   <rect x="163" y="107" width="57" height="44" rx="10" fill="#4381F7"/>
   <path d="m183 122-6 7 6 7m17-14 6 7-6 7m-7-17-5 28" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
   <path d="m52 91 3.5 9.5L65 104l-9.5 3.5L52 117l-3.5-9.5L39 104l9.5-3.5L52 91Z" fill="#8EB5FF"/>
   <path d="m209 31 2.5 7.5L219 41l-7.5 2.5L209 51l-2.5-7.5L199 41l7.5-2.5L209 31Z" fill="#8EB5FF"/>
   <circle cx="224" cy="81" r="4" fill="#B6CEFC"/>
  </svg>
  <strong>{text}</strong><p>{running?modifying?'正在更新文档，原稿保留至修改完成，成功后仅保留最新版。':`正在整理${type==='prototype'?'页面与交互':'需求与文档内容'}，完成后将在这里展示。`:'已保留对话和已有成果，可重新发起生成。'}</p>
  {running?<span className="xiaop-document-loading" aria-hidden="true"><i/><i/><i/></span>:null}
 </div>;
}
