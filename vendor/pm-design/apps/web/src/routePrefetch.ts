// Import only the route the user is about to open; Vite reuses the same chunk
// promise as React.lazy. No data requests, authorization changes or guard bypass.
const loaders:Record<string,()=>Promise<unknown>>={
 '/':()=>import('./pages/HomePage'),
 '/requirements':()=>import('./pages/RequirementsListPage'),
 '/documents':()=>import('./pages/DocumentLibraryPage'),
 '/drawings':()=>import('./pages/DrawingsPage'),
 '/requirement-pool':()=>import('./pages/RequirementPoolPage'),
 '/xiaop':()=>import('./pages/XiaopPage'),
};
const ready=new Map<string,Promise<unknown>>();
export function prefetchRoute(path:string){
 const key=path.split(/[?#]/)[0];
 const loader=key.startsWith('/projects/')?()=>import('./pages/StudioPage'):loaders[key];
 const cacheKey=key.startsWith('/projects/')?'/projects/':key;
 if(!loader||ready.has(cacheKey))return;
 const promise=loader();ready.set(cacheKey,promise);
 void promise.catch(()=>{ready.delete(cacheKey);});
}
