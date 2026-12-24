const path=require('node:path');
function registerReviewWindows({ipcMain,BrowserWindow,screen,getWindow,origin}){
 const windows=new Map();
 function trusted(event,win){
  if(!win||win.isDestroyed()||event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame)return false;
  try{return new URL(event.senderFrame.url).origin===origin;}catch{return false;}
 }
 function entryFor(event){return [...windows.values()].find(entry=>trusted(event,entry.window));}
 function dispose(){for(const entry of windows.values())if(!entry.window.isDestroyed())entry.window.destroy();windows.clear();}
 ipcMain.handle('pm-review:open',async(event,value)=>{
  const main=getWindow();if(!trusted(event,main))throw new Error('无权打开评审窗口');
  if(!value||typeof value.projectId!=='string'||!value.projectId||value.projectId.length>300||typeof value.projectName!=='string'||!value.materials)throw new Error('评审材料无效');
  const materials=value.materials;
  for(const key of ['prd','prototype'])if(typeof materials[key]?.content!=='string'||!Number.isFinite(materials[key].revision))throw new Error('评审材料无效');
  if(JSON.stringify(value).length>24*1024*1024)throw new Error('评审材料过长');
  const existing=windows.get(value.projectId);
  if(existing&&!existing.window.isDestroyed()){if(existing.window.isMinimized())existing.window.restore();existing.window.show();existing.window.focus();return {opened:true};}
  const area=screen.getDisplayMatching(main.getBounds()).workArea;
  const win=new BrowserWindow({width:Math.min(1380,area.width),height:Math.min(900,area.height),minWidth:Math.min(960,area.width),minHeight:Math.min(640,area.height),x:area.x+Math.max(0,Math.round((area.width-1380)/2)),y:area.y+Math.max(0,Math.round((area.height-900)/2)),title:'AI需求预评审',show:false,backgroundColor:'#f5f7fc',webPreferences:{preload:path.join(__dirname,'review-window-preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
  const session={};for(const key of ['pm-design-session-edition','pm-design-team-data-session'])if(typeof value.session?.[key]==='string'&&value.session[key].length<100000)session[key]=value.session[key];
  const context={session,projectId:value.projectId,projectName:value.projectName.slice(0,500),materials:JSON.parse(JSON.stringify(materials))};
  windows.set(value.projectId,{window:win,context});
  const closeWithMain=()=>{if(!win.isDestroyed())win.destroy();};
  main.once('closed',closeWithMain);
  win.once('closed',()=>{main.removeListener('closed',closeWithMain);if(windows.get(value.projectId)?.window===win)windows.delete(value.projectId);});
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',(event,url)=>{if(url!==`${origin}/review-window`)event.preventDefault();});
  try{await win.loadURL(`${origin}/review-window`);if(!win.isDestroyed())win.show();return {opened:!win.isDestroyed()};}
  catch(error){if(!win.isDestroyed())win.destroy();throw error;}
 });
 ipcMain.handle('pm-review:context',event=>{const entry=entryFor(event);if(!entry)throw new Error('无权读取评审材料');return entry.context;});
 ipcMain.handle('pm-review:close',event=>{const entry=entryFor(event);if(!entry)throw new Error('无权关闭评审窗口');entry.window.close();const main=getWindow();if(main&&!main.isDestroyed())main.focus();});
 ipcMain.handle('pm-review:complete',(event,content)=>{
  const entry=entryFor(event);if(!entry||typeof content!=='string'||content.length>24*1024*1024)throw new Error('评审回填无效');
  const main=getWindow();if(main&&!main.isDestroyed()){main.webContents.send('pm-review:completed',{projectId:entry.context.projectId,content});main.focus();}
  entry.window.close();
 });
 return {dispose};
}
module.exports={registerReviewWindows};
