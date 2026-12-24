let receive;const ipcRenderer={on:(_name,fn)=>{receive=fn;},invoke:async()=>{}};
let tasks = [], expanded = false, leaveTimer = null;
const labels = {requirements:'需求分析', prd:'PRD', prototype:'原型'};
function render() {
  const island = document.getElementById('island'); if (!island) return;
  const running = tasks.filter(t => t.state === 'running').length;
  island.classList.toggle('settled', running === 0);
  island.classList.toggle('success', tasks.length > 0 && tasks.every(t => t.state === 'success')); 
  island.classList.toggle('error', tasks.some(t => t.state === 'error'));
  document.getElementById('count').textContent = tasks.length > 1 ? String(running || tasks.length) : '';
  document.getElementById('caption').textContent = running ? `${running > 1 ? running + ' 个任务正在生成' : 'AI 正在生成'}` : tasks.some(t => t.state === 'error') ? '生成未完成' : tasks.every(t => t.state === 'success') ? '生成完成' : '生成已停止';
  const root = document.getElementById('tasks'); root.replaceChildren();
  for (const task of tasks) {
    const row = document.createElement('section'), title = document.createElement('strong'), detail = document.createElement('p'), time = document.createElement('small');
    row.className = 'task';
    const name = task.title.replace(/\s*·\s*AI 生成$/, '') || labels[task.kind];
    title.textContent = `${name}${task.state === 'running' ? '正在生成中' : task.state === 'success' ? '已生成' : task.state === 'error' ? '生成未完成' : '已停止'}`;
    title.title = title.textContent;
    detail.textContent = task.detail;
    if (task.state === 'running') {time.textContent = `${Math.max(0, Math.floor((Date.now() - task.startedAt) / 1000))} 秒`; detail.append(time);}
    row.append(title, detail); root.append(row);
  }
}
function hover(value) {
  if (expanded === value) return;
  expanded = value;
  document.getElementById('island')?.classList.toggle('expanded', value);
  void ipcRenderer.invoke('pm-generation:island-hover', value).catch(() => {});
}
ipcRenderer.on('pm-generation:tasks', (_event, value) => { tasks = value; render(); });
window.addEventListener('DOMContentLoaded', () => {
  render();
  document.getElementById('island').addEventListener('mouseenter', () => {clearTimeout(leaveTimer); hover(true);});
  document.getElementById('island').addEventListener('mouseleave', () => {leaveTimer = setTimeout(() => hover(false), 160);});
});
setInterval(render, 1000);

let seq=0,current=[];
const publish=()=>{document.getElementById('island').hidden=!current.length;receive(null,current);};
function start(){current=[{id:++seq,kind:'prd',title:'订单列表 · PRD',state:'running',detail:'正在结合关联对话整理本次改动',startedAt:Date.now()}];publish();}
window.addEventListener('DOMContentLoaded',()=>{
 document.getElementById('start').onclick=start;
 document.getElementById('multi').onclick=()=>{start();current.push({id:++seq,kind:'prototype',title:'商品详情 · 原型',state:'running',detail:'正在生成页面与交互',startedAt:Date.now()});publish();};
 document.getElementById('finish').onclick=()=>{current=current.map(t=>({...t,state:'success',detail:'生成完成（演示状态）'}));publish();};
 document.getElementById('reset').onclick=()=>{current=[];publish();};
 start();
});
