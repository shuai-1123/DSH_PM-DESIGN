import {useEffect,useState} from 'react';
import {emptyBoard,parseBoard} from '../../../shared/board';
import {BoardEditor} from './BoardEditor';
export function BoardPage({source,canEdit=false,busy=false,onSave}:{source:string;canEdit?:boolean;busy?:boolean;onSave?:(source:string)=>void}){
 const content=source?.trim()||JSON.stringify(emptyBoard());
 const [draft,setDraft]=useState(content);
 useEffect(()=>setDraft(content),[content]);
 try{parseBoard(content);}catch{return <div role="alert">画板内容无法读取，请恢复完整快照。</div>;}
 return <div className="studio-board-page">{canEdit?<div className="studio-board-toolbar"><button className="btn btn-primary" disabled={busy||draft===content} onClick={()=>onSave?.(draft)}>{busy?'保存中…':'保存画板'}</button></div>:null}<BoardEditor source={content} canEdit={canEdit&&!busy} onChange={setDraft}/></div>;
}
