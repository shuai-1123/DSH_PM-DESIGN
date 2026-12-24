/** Main process decides whether the application is actually in the foreground. */
function registerGenerationNotifications({ipcMain,Notification,getWindow,origin}) {
  const active=new Set();
  ipcMain.handle('pm-generation:complete',(event)=>{
    const win=getWindow();
    if(!win||win.isDestroyed()||event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame)return {shown:false};
    try{if(new URL(event.senderFrame.url).origin!==origin)return {shown:false};}catch{return {shown:false};}
    if(win.isFocused()&&!win.isMinimized()||!Notification.isSupported())return {shown:false};
    try{
      const notification=new Notification({title:'PM Design · 生成完毕',body:'AI 生成的内容已就绪，点击返回 PM Design 查看。',timeoutType:'default'});
      active.add(notification);
      let timer;
      notification.on('click',()=>{const current=getWindow();if(current&&!current.isDestroyed()){if(current.isMinimized())current.restore();current.show();current.focus();}notification.close();});
      notification.on('close',()=>{clearTimeout(timer);active.delete(notification);});
      notification.show();
      timer=setTimeout(()=>{notification.close();active.delete(notification);},60000);timer.unref?.();
      return {shown:true};
    }catch{return {shown:false};}
  });
}
module.exports={registerGenerationNotifications};
