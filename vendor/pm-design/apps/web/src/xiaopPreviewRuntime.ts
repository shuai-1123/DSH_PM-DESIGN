/** Runs inside the opaque iframe; no access to PM Design storage or credentials. */
export function installXiaopStorage(){
 for(const name of ['localStorage','sessionStorage']){
  try{void (window as any)[name].length;continue;}catch{/* sandbox storage is unavailable */}
  const data=new Map<string,string>();
  try{Object.defineProperty(window,name,{configurable:true,value:{get length(){return data.size;},key:(i:number)=>[...data.keys()][i]??null,getItem:(key:string)=>data.get(String(key))??null,setItem:(key:string,value:string)=>{data.set(String(key),String(value));},removeItem:(key:string)=>{data.delete(String(key));},clear:()=>data.clear()}});}catch{/* keep isolation */}
 }
}

