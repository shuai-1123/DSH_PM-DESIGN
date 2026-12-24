function launchScreenHtml() {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="color-scheme" content="light"><style>
  *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#181818;background:#f2f1ed}
  body{display:grid;place-items:center;background:radial-gradient(circle at 50% 35%,#fff 0,#f5f4f0 42%,#e9e8e3 100%)}
  .card{width:430px;text-align:center}.brand{display:flex;justify-content:center;align-items:baseline;gap:5px}.brand b{font-size:27px;letter-spacing:-1.7px}.brand span{font-size:21px;font-weight:500;letter-spacing:-.7px}
  .art{position:relative;width:176px;height:112px;margin:38px auto 24px}.node{position:absolute;z-index:2;width:42px;height:28px;border:1px solid #d9dce4;border-radius:8px;background:#fff;box-shadow:0 8px 24px rgba(28,34,48,.08);animation:float 2.4s ease-in-out infinite}.node:after{content:"";display:block;width:16px;height:3px;margin:12px auto;border-radius:9px;background:#b7c9f4}.a{left:0;top:5px}.b{right:0;top:5px;animation-delay:-.8s}.c{left:67px;bottom:1px;animation-delay:-1.6s}.line{position:absolute;z-index:1;height:1px;background:#b8c7e8;transform-origin:left center}.ab{left:42px;top:19px;width:92px}.bc{left:131px;top:31px;width:72px;transform:rotate(136deg)}.cursor{position:absolute;z-index:3;left:78px;top:37px;width:15px;height:20px;background:#2f6fed;clip-path:polygon(0 0,100% 70%,58% 76%,39% 100%);animation:cursor 1.7s cubic-bezier(.22,1,.36,1) infinite alternate;filter:drop-shadow(0 5px 7px rgba(47,111,237,.25))}
  h1{margin:0 0 8px;font-size:24px;letter-spacing:-1px}p{margin:0;color:#74736f;font-size:13px}.progress{width:176px;height:3px;margin:28px auto 0;overflow:hidden;border-radius:999px;background:rgba(32,35,42,.08)}.progress i{display:block;width:42%;height:100%;border-radius:inherit;background:#2f6fed;animation:progress 1.35s ease-in-out infinite}
  @keyframes float{50%{transform:translateY(-4px)}}@keyframes cursor{to{transform:translate(25px,31px) rotate(-5deg)}}@keyframes progress{from{transform:translateX(-110%)}to{transform:translateX(350%)}}@media(prefers-reduced-motion:reduce){*{animation:none!important}}

/* Quiet blueprint canvas: static gradients and grid avoid continuous repaint. */
.launch-background{position:relative;isolation:isolate;color:#17284b;background:radial-gradient(ellipse at 18% 14%,#dceaff 0,transparent 48%),radial-gradient(ellipse at 86% 84%,#e2e9ff 0,transparent 45%),linear-gradient(135deg,#f4f8ff,#fcfdff 52%,#eef3fc)}
.launch-background::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background-image:linear-gradient(#597eb80a 1px,transparent 1px),linear-gradient(90deg,#597eb80a 1px,transparent 1px);background-size:48px 48px;mask-image:radial-gradient(ellipse at center,transparent 22%,#000 85%)}
.launch-background::after{content:none}
.card{position:relative;width:min(440px,100%);box-sizing:border-box;padding:44px 28px 40px;border:1px solid #ffffff;border-radius:28px;background:linear-gradient(145deg,#ffffffeb,#ffffffb3);box-shadow:0 24px 80px -36px #315ca630,0 2px 8px #4b6c9e05}
.card::before{content:none}
.brand{color:#254476}
.card h1{color:#203454;font-size:23px;font-weight:600;letter-spacing:-.035em}
.card p{color:#8190a8;letter-spacing:.06em}
.node{border-color:#dbe6f7;box-shadow:0 8px 20px #3868b412}
.progress{height:3px;background:#e9eff9}
.progress i{background:linear-gradient(90deg,#95bbff,#326cf5)}
@media(max-width:520px){.launch-background{padding:20px}.card{padding:36px 20px;border-radius:24px}}
@media(max-height:520px){.card{padding:20px}.art{margin-top:20px;margin-bottom:14px}.progress{margin-top:20px}}

  </style></head><body class="launch-background"><main class="card"><div class="brand"><b>PM</b><span>design</span></div><div class="art"><i class="node a"></i><i class="node b"></i><i class="node c"></i><i class="line ab"></i><i class="line bc"></i><i class="cursor"></i></div><h1>让需求更快解决</h1><p id="startup-message">正在启动产品工作台</p><small id="startup-elapsed" style="display:block;min-height:16px;margin-top:10px;color:#8190a8;font-size:12px"></small><div class="progress"><i></i></div></main></body></html>`;
}

function launchScreenUrl() {
  return `data:text/html;charset=utf-8,${encodeURIComponent(launchScreenHtml())}`;
}

module.exports = { launchScreenHtml, launchScreenUrl };
