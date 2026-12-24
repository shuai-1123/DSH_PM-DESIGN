const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('pmDesignDesktop',{
 isDesktop:true,
 getReviewWindowContext:()=>ipcRenderer.invoke('pm-review:context'),
 closeReviewWindow:()=>ipcRenderer.invoke('pm-review:close'),
 completeReviewWindow:(content)=>ipcRenderer.invoke('pm-review:complete',content),
});
