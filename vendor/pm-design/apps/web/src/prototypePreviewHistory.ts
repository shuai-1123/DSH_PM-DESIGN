/** srcdoc has no routable origin. Preserve History state without rewriting the host URL. */
export const PROTOTYPE_HISTORY_RUNTIME=`(()=>{
 if(location.href!=='about:srcdoc'||!window.history)return;
 const history=window.history;
 for(const name of ['pushState','replaceState']){
  const native=history[name];
  history[name]=function(...args){
   try{return Reflect.apply(native,this,args);}
   catch(error){
    if(this!==history||!error||error.name!=='SecurityError'||args.length<3)throw error;
    return Reflect.apply(native,this,args.slice(0,2));
   }
  };
 }
})();`;
