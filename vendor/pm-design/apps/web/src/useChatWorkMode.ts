import {useEffect,useMemo,useState,type SetStateAction} from 'react';
type Mode='chat'|'flow'|'modify'|'question';
type Entry={key:string;mode:Mode;ready:boolean};
/** Home's first message waits for an explicit choice; saved conversations retain their mode. */
export function useChatWorkMode({storageKey,isPage,autoMessage,defaultMode}:{storageKey:string;isPage:boolean;autoMessage?:string;defaultMode?:Mode}){
 const entry=useMemo<Entry>(()=>{
  let saved:string|null=null;
  try{saved=localStorage.getItem(storageKey);}catch{/* Keep the confirmation usable without storage. */}
  const confirmed=saved==='chat'||saved==='flow';
  return {key:storageKey,mode:isPage?(saved==='flow'?'flow':'chat'):(defaultMode??'chat'),ready:!isPage||!autoMessage?.trim()||confirmed};
 },[storageKey,isPage,autoMessage,defaultMode]);
 const [state,setState]=useState(entry);
 // Key the gate as well as the mode: a previous project's ready state must never send a new home message.
 const current=state.key===entry.key?state:entry;
 useEffect(()=>{setState(previous=>previous.key===entry.key?previous:entry);},[entry]);
 function setInteractionMode(value:SetStateAction<Mode>){
  setState(previous=>{const active=previous.key===entry.key?previous:entry;return {...active,mode:typeof value==='function'?value(active.mode):value};});
 }
 function confirmWorkMode(mode:'chat'|'flow'){
  try{localStorage.setItem(storageKey,mode);}catch{/* Confirmation remains effective for this mount. */}
  setState({key:storageKey,mode,ready:true});
 }
 return {interactionMode:current.mode,setInteractionMode,workModeReady:current.ready,confirmWorkMode};
}
