import {Link} from 'react-router-dom';
type Props={project:{id:string;name:string};pages?:string[];status?:string;disabled?:boolean};
export function XiaopProjectCard({project,pages=[],status='需求已创建',disabled=false}:Props){
 return <Link className="xiaop-project-card" to={`/projects/${project.id}/prototype-studio`} aria-label={`打开 ${project.name} 工作台`} aria-disabled={disabled} onClick={event=>{if(disabled)event.preventDefault();}}>
  <span className="xiaop-project-card-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><rect x="5" y="3" width="15" height="17" rx="2.5" stroke="currentColor" strokeWidth="1.6"/><path d="M2.5 7.5V19a3 3 0 0 0 3 3H17M9 8h7M9 12h7M9 16h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg></span>
  <span className="xiaop-project-card-body"><strong className="xiaop-project-card-title">{project.name}</strong>{pages.length?<span className="xiaop-project-card-meta"><span className="xiaop-project-card-meta-label">页面</span><span className="xiaop-project-card-pages">{pages.map((page,index)=><span className="xiaop-project-card-page" key={index}>{page}</span>)}</span></span>:<span className="xiaop-project-card-meta xiaop-project-card-status">{status}</span>}</span>
  <span className="xiaop-project-card-action"><span>打开工作台</span><svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 10h12m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
 </Link>;
}
