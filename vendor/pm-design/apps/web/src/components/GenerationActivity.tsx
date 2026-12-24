import {ServerGenerationRecovery} from './ServerGenerationRecovery';
import {useEffect,useSyncExternalStore} from 'react';
import {GenerationIsland} from './GenerationIsland';
import {useAuth} from '../auth';
import {dismissGeneration,generationSnapshot,subscribeGeneration} from '../generationTasks';

export function GenerationActivity(){
 const {user}=useAuth();
 const tasks=useSyncExternalStore(subscribeGeneration,generationSnapshot,generationSnapshot);
 useEffect(()=>{
  const send=()=>{void window.pmDesignDesktop?.showGenerationActivity?.(user?generationSnapshot().filter(t=>t.kind):[]).catch(()=>{});};
  const unsubscribe=subscribeGeneration(send);send();
  return ()=>{unsubscribe();void window.pmDesignDesktop?.showGenerationActivity?.([]).catch(()=>{});};
 },[user]);
 useEffect(()=>{
  if(!user)for(const task of generationSnapshot())dismissGeneration(task.id);
 },[user]);
 return user?<><ServerGenerationRecovery/>{!window.pmDesignDesktop?.showGenerationActivity?<GenerationIsland tasks={tasks}/>:null}</>:null;
}
