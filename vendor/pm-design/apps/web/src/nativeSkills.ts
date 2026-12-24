import {useCallback,useEffect,useRef,useState} from 'react';
import {api} from './api';
import {useAuth} from './auth';
import type {NativeSkillUse} from '../../shared/nativeSkillUses';
export type NativeSkillOption={id:string;name:string;description:string;agent:string;source:string;usages:NativeSkillUse[]};
const CHANGED='pm-native-skill-uses-changed';
export async function updateNativeSkillUses(id:string,usages:NativeSkillUse[]){
 const result=await api<{skill:NativeSkillOption}>(`/api/agents/skills/${encodeURIComponent(id)}/usages`,{method:'PUT',body:JSON.stringify({usages})});
 window.dispatchEvent(new Event(CHANGED));return result.skill;
}
/** Local authenticated route: source files and purpose labels stay on this device. */
export function useNativeSkills(agent?:string,kind?:string){
 const {user}=useAuth();const owner=user?.id||'';
 const [skills,setSkills]=useState<NativeSkillOption[]>([]);const [error,setError]=useState('');const [loading,setLoading]=useState(true);
 const [generation,setGeneration]=useState(0);const lastKey=useRef('');
 const reload=useCallback(()=>setGeneration(n=>n+1),[]);
 useEffect(()=>{window.addEventListener(CHANGED,reload);return()=>window.removeEventListener(CHANGED,reload);},[reload]);
 useEffect(()=>{let cancelled=false;const key=`${owner}:${agent||'default'}:${kind||'all'}`;if(lastKey.current!==key){setSkills([]);lastKey.current=key;}setError('');setLoading(true);
  (async()=>{try{
   const selected=agent || (await api<{settings:{defaultAgent:string}}>('/api/agents/configuration')).settings.defaultAgent;
   const result=await api<{skills:NativeSkillOption[]}>('/api/agents/skills');
   if(!cancelled)setSkills(result.skills.filter(s=>(selected==='all'||s.agent===selected)&&(!kind||(s.usages||[]).includes(kind as NativeSkillUse))));
  }catch{if(!cancelled)setError('本机 Skill 读取失败，请刷新重试');}
  finally{if(!cancelled)setLoading(false);}})();return()=>{cancelled=true;};
 },[owner,agent,kind,generation]);
 return {skills,error,loading,reload};
}
