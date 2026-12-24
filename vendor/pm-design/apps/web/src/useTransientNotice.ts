import {useCallback,useEffect,useState,type Dispatch,type SetStateAction} from 'react';
/** Repeated identical notices restart their display duration. */
export function useTransientNotice(duration=5000):[string,Dispatch<SetStateAction<string>>,number]{
 const [notice,setNotice]=useState({text:'',sequence:0});
 const show=useCallback((text:SetStateAction<string>)=>setNotice(prev=>({text:typeof text==='function'?text(prev.text):text,sequence:prev.sequence+1})),[]);
 useEffect(()=>{
  if(!notice.text)return;
  const timer=window.setTimeout(()=>setNotice(prev=>prev.sequence===notice.sequence?{...prev,text:''}:prev),duration);
  return ()=>window.clearTimeout(timer);
 },[notice,duration]);
 return [notice.text,show,notice.sequence];
}
