const path = require('node:path');
const KINDS = new Set(['requirements', 'prd', 'prototype']);
function registerGenerationWindow({ipcMain, BrowserWindow, screen, getWindow, origin}) {
  let panel = null, tasks = [], quitting = false, expanded = false, hideTimer = null, dismissed = '', hiddenTerminalIds = new Set();
  const signature = () => tasks.map(t => `${t.id}:${t.state}`).join(',');
  function dispose() {
    clearTimeout(hideTimer); hideTimer = null;
    if (panel && !panel.isDestroyed()) { const current = panel; panel = null; current.destroy(); }
  }
  function position() {
    if (!panel || panel.isDestroyed()) return;
    const main = getWindow(); if (!main || main.isDestroyed()) return;
    const area = screen.getDisplayMatching(main.getBounds()).bounds;
    const width = Math.min(expanded ? 448 : 392, area.width);
    const height = Math.min(expanded ? Math.min(350, 100 + tasks.length * 76) : 60, area.height);
    panel.setBounds({x:area.x + Math.round((area.width - width) / 2), y:area.y, width, height});
  }
  ipcMain.handle('pm-generation:island-hover', (event, value) => {
    if (!panel || panel.isDestroyed() || event.sender !== panel.webContents || event.senderFrame !== panel.webContents.mainFrame) return;
    expanded = value === true; position();
  });
  const reposition = () => position();
  screen.on?.('display-metrics-changed', reposition);
  screen.on?.('display-removed', reposition);
  ipcMain.handle('pm-generation:activity', async (event, value) => {
    const main = getWindow();
    if (!main || main.isDestroyed() || event.sender !== main.webContents || event.senderFrame !== main.webContents.mainFrame) return {handled:false};
    try { if (new URL(event.senderFrame.url).origin !== origin) return {handled:false}; } catch { return {handled:false}; }
    if (!Array.isArray(value) || value.length > 50) return {handled:false};
    tasks = value.filter(t => t && KINDS.has(t.kind) && Number.isSafeInteger(t.id) && Number.isFinite(t.startedAt) && ['running','success','error','stopped'].includes(t.state))
      .map(t => ({id:t.id, kind:t.kind, startedAt:t.startedAt, state:t.state, title:String(t.title || '生成任务').slice(0,200), detail:String(t.detail || '').slice(0,1000)}));
    if (!tasks.length) { dismissed = ''; hiddenTerminalIds.clear(); dispose(); return {handled:true}; }
    if (quitting || dismissed === signature() || tasks.every(t => t.state !== 'running' && hiddenTerminalIds.has(t.id))) return {handled:true};
    clearTimeout(hideTimer); hideTimer = null;
    if (!tasks.some(t => t.state === 'running')) hideTimer = setTimeout(() => { dismissed = signature(); tasks.forEach(t=>hiddenTerminalIds.add(t.id)); dispose(); }, 4000);
    if (panel && !panel.isDestroyed()) { panel.webContents.send('pm-generation:tasks', tasks); position(); return {handled:true}; }
    try {
      expanded = false;
      panel = new BrowserWindow({width:392, height:60, title:'PM Design · 生成状态', show:false, frame:false, ...(process.platform==='darwin'?{type:'panel',enableLargerThanScreen:true}:{}), transparent:true, hasShadow:false, alwaysOnTop:true, skipTaskbar:true, focusable:false, resizable:false, minimizable:false, maximizable:false, fullscreenable:false,
        webPreferences:{preload:path.join(__dirname,'generation-window-preload.cjs'), contextIsolation:true, nodeIntegration:false, sandbox:true}});
      const current = panel;
      position();
      current.setAlwaysOnTop(true, 'status');
      current.setVisibleOnAllWorkspaces(true, {visibleOnFullScreen:true});
      const clear = () => { tasks = []; dismissed = ''; dispose(); };
      main.once('closed', clear); main.webContents.on('render-process-gone', clear);
      current.webContents.setWindowOpenHandler(() => ({action:'deny'}));
      current.webContents.on('will-navigate', event => event.preventDefault());
      current.on('closed', () => { main.removeListener('closed', clear); main.webContents.removeListener('render-process-gone', clear); if (panel === current) panel = null; });
      await current.loadFile(path.join(__dirname,'generation-window.html'));
      if (panel === current && !current.isDestroyed()) { current.webContents.send('pm-generation:tasks', tasks); current.showInactive(); position(); }
      return {handled:true};
    } catch { dispose(); return {handled:false}; }
  });
  return {dispose() { quitting = true; screen.removeListener?.('display-metrics-changed', reposition); screen.removeListener?.('display-removed', reposition); dispose(); }};
}
module.exports = {registerGenerationWindow};
