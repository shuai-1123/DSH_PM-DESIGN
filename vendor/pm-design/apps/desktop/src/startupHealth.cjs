const http = require('node:http');

function startupTimeout(platform = process.platform) { return platform === 'win32' ? 180000 : 90000; }

function probeHealth({url, timeoutMs, pid, transport = http}) {
  return new Promise(resolve => {
    let settled = false, deadline;
    const finish = value => { if (!settled) { settled = true; clearTimeout(deadline); resolve(value); } };
    const request = transport.get(url, response => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', chunk => {
        body += chunk;
        if (body.length > 16384) { finish({error:'健康检查返回内容过大'}); response.destroy(); }
      });
      response.on('error', error => finish({error:error.message}));
      response.on('aborted', () => finish({error:'健康检查连接中断'}));
      response.on('end', () => {
        if (response.statusCode !== 200) return finish({error:`健康检查 HTTP ${response.statusCode}`});
        let data; try { data = JSON.parse(body); } catch { return finish({error:'健康检查未返回 JSON'}); }
        if (data?.ok !== true || data?.name !== 'PM 设计工作台') return finish({error:'端口未返回 PM Design 就绪状态'});
        if (Number.isInteger(pid) && data.pid !== pid) return finish({fatal:'本机服务端口被其他进程占用，请关闭重复运行的 PM Design 后重试'});
        finish({ready:true,data});
      });
    });
    request.on('error', error => finish({error:error.message}));
    // A socket inactivity timeout alone does not bound a slowly streaming response.
    if (!settled) deadline = setTimeout(() => { finish({error:'健康检查请求超时'}); request.destroy(); }, timeoutMs);
    request.setTimeout(timeoutMs, () => { finish({error:'健康检查请求超时'}); request.destroy(); });
  });
}

async function waitForServerHealth({url,getServer,lastLog=()=>'',timeoutMs=startupTimeout(),requestTimeoutMs=2000,intervalMs=500,onProgress=()=>{},probe=probeHealth,now=Date.now,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))}) {
  const started = now(); let lastError = '本机服务尚未响应';
  while (now() - started < timeoutMs) {
    const child = getServer();
    if (!child || child.exitCode != null || child.signalCode != null) throw new Error(`本机服务进程已退出。\n${lastLog().slice(-1200)}`);
    onProgress({elapsedMs:now()-started,lastError});
    const result = await probe({url,pid:child.pid,timeoutMs:Math.min(requestTimeoutMs,timeoutMs-(now()-started))});
    if (result.fatal) throw new Error(result.fatal);
    if (result.ready) return result.data;
    lastError = result.error || lastError;
    const remaining = timeoutMs - (now() - started);
    if (remaining > 0) await sleep(Math.min(intervalMs,remaining));
  }
  throw new Error(`本机服务启动超时（已等待 ${Math.round(timeoutMs/1000)} 秒）。${lastError}\n${lastLog().slice(-1200)}`);
}
module.exports = {startupTimeout,probeHealth,waitForServerHealth};
