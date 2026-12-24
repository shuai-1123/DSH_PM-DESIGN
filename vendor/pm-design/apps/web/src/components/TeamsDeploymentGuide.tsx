const nginxExample=`server {
    listen 443 ssl;
    server_name team.example.com;
    ssl_certificate /etc/nginx/certs/team.example.com/fullchain.pem;
    ssl_certificate_key /etc/nginx/certs/team.example.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    client_max_body_size 32m;
    location / {
        proxy_pass http://127.0.0.1:7458;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 120s;
    }
}`;
export function TeamDeploymentGuide(){return <>
 <p><strong>当前部署包：1.5.1。</strong>支持需求、原型、PRD、附件、原型库、团队样式和团队 Skill 存储，并提供容量与备份管理。首次启动会初始化四类官方 Skill，后续升级保留团队修改。个人版数据仍在本机，已有个人数据不会自动上传。</p>
 <p>使用团队 Skill 时，客户端或本机服务也需更新到配套版本；AI 生成、系统硬性规则及保存校验仍在成员本机执行。</p>
 <p>无需宝塔、Docker、Compose 或单独安装 OpenSSL。存储程序需要 Node.js 22.13 或更新版本（建议 22 LTS）；对外 HTTPS 可复用已有 Nginx、网关或负载均衡。宝塔只是可选的图形配置方式。</p>
 <ol>
  <li><strong>准备自己的域名和 Linux 服务器</strong><p>以下以 team.example.com 为例，请替换为自己的真实域名。账号服务连接配置已内置，无需填写。</p></li>
  <li><strong>添加域名解析</strong><p>进入域名实际使用的 DNS 服务商控制台。腾讯云：云解析 DNS / DNSPod → 目标域名 → 添加记录。</p><table className="team-guide-table"><thead><tr><th>字段</th><th>填写内容</th></tr></thead><tbody><tr><td>主机记录</td><td>team（不带 https，不填完整域名）</td></tr><tr><td>类型 / 线路</td><td>A / 默认</td></tr><tr><td>记录值</td><td>服务器公网 IPv4 地址</td></tr><tr><td>TTL</td><td>默认</td></tr></tbody></table><p>在自己的电脑执行 nslookup team.example.com，确认返回该服务器公网 IP。未配置 IPv6 时，检查同名 AAAA 记录是否错误指向其他机器。</p></li>
  <li><strong>开放 HTTPS 入口端口</strong><p>在云服务器安全组及系统防火墙放行入站 TCP 80、443。同机反向代理无需对公网开放 7458。</p></li>
  <li><strong>下载、解压并启动</strong><p>将部署包上传到服务器，解压后执行：</p><pre><code>{`cd pm-design-team-server/deploy/team-server/runtime
node start.cjs`}</code></pre><p>自动生成数据目录和配对密钥。保持终端运行，记下密钥；另开服务器终端执行 curl http://127.0.0.1:7458/api/health，确认返回包含 "ok":true 的 JSON。</p></li>
  <li><strong>配置 HTTPS：先判断已有配置，再选择方式</strong>
   <table className="team-guide-table"><thead><tr><th>当前情况</th><th>需要操作</th></tr></thead><tbody><tr><td>域名已启用 HTTPS，证书有效且匹配当前域名</td><td>跳过申请和安装证书，只检查或配置反向代理。</td></tr><tr><td>证书和反向代理都已完成</td><td>若该域名的 /api/health 返回 "ok":true 且 name 为 PM Design Team Storage，可跳过本步，直接配对。</td></tr><tr><td>没有证书、已过期或域名不匹配</td><td>先申请或更新证书，再配置反向代理。</td></tr></tbody></table>
   <p>已有证书只代表 HTTPS 加密已配置，不代表请求已经转发到存储程序。只申请到了证书、但尚未部署到入口时，仍需安装证书。主域名的证书也不一定覆盖团队子域名，请核对证书包含的域名。</p>
   <details><summary>方式 A：已有 Nginx / 网关，不用宝塔</summary><p><strong>已有有效证书：</strong>复用当前 HTTPS 站点的证书配置，不用重新申请或重复增加 443 监听；检查或补充下方反向代理配置。</p><p><strong>尚无可用证书：</strong>在证书服务商控制台申请绑定 team.example.com 的单域名证书。选择 DNS 验证，将控制台提供的验证记录添加到 DNS；签发后下载 Nginx 格式，上传证书链和私钥。</p><p>下方是完整站点示例。已有 HTTPS 站点时保留现有 server_name、443 和证书配置，只检查或补充 location / 内的代理规则及请求体大小限制；新建站点才使用完整示例，并替换域名及证书路径。</p><pre><code>{nginxExample}</code></pre><p>先执行 sudo nginx -t，成功后再执行 sudo nginx -s reload。完整 HTTP 跳转配置见部署包 README。网关 / 负载均衡可配置 HTTPS 443 监听及 /api/health 检查；如果网关在另一台机器，需使用后端服务器的私网地址并配置监听和访问规则，不能填写 127.0.0.1。</p></details>
   <details><summary>方式 B：已有宝塔，用面板配置</summary><p>① 确认 Nginx 已运行。网站 → 添加站点，域名填 team.example.com，创建静态站点，无需数据库和 PHP。</p><p>② 已启用有效网站证书时跳过申请。尚无有效证书时进入该站点设置 → SSL → 免费证书，勾选自己的域名，按提示完成验证并部署。这里是网站 SSL，不是面板 SSL。</p><p>③ 该站点设置 → 反向代理 → 添加反向代理：名称 team-storage、目录 /、目标 URL http://127.0.0.1:7458、发送域名 $host，关闭缓存并保存。</p><p>④ 开启强制 HTTPS，保留证书验证目录规则并检查续期。请求体上限至少设为 32 MB，透传 Authorization 和完整请求路径。</p></details>
  </li>
  <li><strong>从自己电脑验证公网访问</strong><p>浏览器打开 https://team.example.com/api/health，或执行下面命令。应无证书警告，并返回包含 "ok":true 的 JSON。</p><pre><code>curl https://team.example.com/api/health</code></pre><p>不要跳过证书校验；域名首页是需求查看入口，服务状态请检查 /api/health。</p></li>
  <li><strong>回到上方配置并配对</strong><p>服务器地址填 https://team.example.com，不带 :7458 或 /api/health；密钥填脚本输出值。点击「保存并检测服务器」，再邀请成员测试查看。长期运行请配置进程常驻、开机启动和证书续期。</p></li>
 </ol>
 <details><summary>已部署用户：如何更新域名预览页？</summary><ol>
 <li>下载新版部署包，上传到服务器并解压到独立的更新目录，不直接覆盖原目录。</li>
 <li>停止旧服务：终端运行按 Ctrl+C，系统服务或面板托管则在原管理器停止。停止后备份原部署文件夹，保留 runtime/data 和 runtime/.runtime-config.json。</li>
 <li>将新版 runtime/storage.cjs 和完整 runtime/viewer 文件夹复制到原 runtime 目录，只替换程序和页面。无需重新配对。</li>
 <li>在原 runtime 目录执行 node start.cjs，或从原管理器启动服务，不能重复启动。</li>
 <li>先检查 https://你的团队域名/api/health，再打开域名首页。单团队时默认显示按创建时间排序的第一个需求；多团队时使用带 teamId 的链接或具体需求链接，只展示对应团队内容，右上角「切换需求」可切换并查看需求、原型、PRD。暂无数据时显示空状态。</li>
 </ol><p>已经配置整个域名 / 的反向代理时，无需改 HTTPS 配置。仅代理 /api/ 时需补全 /；自行静态托管时也要更新网站目录中的完整 viewer。旧页面可强制刷新并清理站点缓存。访问域名的人可只读浏览服务器上的需求列表和内容。</p><p>部署包 README 的「已部署用户：更新域名预览页」包含备份、复制、重启命令和故障排查。</p></details>
 <details><summary>对象存储部署：阿里云 OSS / 腾讯云 COS</summary>
 <p>两种方式都需先部署团队服务器，统一使用 1.5.0 部署包和配套客户端。服务器地址填团队服务的 HTTPS 域名，不填对象存储 Endpoint。已有服务先停止并备份，只替换 storage.cjs 与完整 viewer，保留 data、配对配置和 start.cjs，升级无需重新配对。</p>
 <p>团长打开「设置 → 团队 → 团队存储配置 → 服务器连接配置」，部署模式在服务器地址上方。个人版也可配置自己团队的服务器，该通道还需账号平台支持；普通成员不用填写密钥。</p>
 <details><summary>阿里云 OSS：部署步骤</summary><ol>
  <li>创建普通地域的私有 Bucket，记录桶名和 Region，例如 my-team-bucket、cn-hangzhou。</li>
  <li>创建专用 RAM 用户及 AccessKey，授予实际 Bucket/目录的 oss:GetObject、oss:PutObject、oss:DeleteObject 权限。完整 JSON 策略见部署包 README。</li>
  <li>选择「阿里云 OSS 存储」，填写 Bucket、Region、目录前缀、AccessKey ID / Secret。Endpoint 留空自动生成，或填 https://oss-cn-hangzhou.aliyuncs.com，不含 Bucket。</li>
  <li>服务器地址填自己的团队域名，首次绑定填部署配对密钥；已绑定且地址不变可留空。统一点击「保存并检测服务器」。已绑定的同一服务器可先点「检测读写」，它不会保存配置。</li>
  <li>等待首次同步完成、待同步为 0，再新增测试需求并上传附件，核对保存、预览、下载以及桶内业务对象。</li>
 </ol><p><a href="https://help.aliyun.com/en/oss/user-guide/create-a-bucket-4" target="_blank" rel="noreferrer">创建 Bucket</a> · <a href="https://help.aliyun.com/en/oss/user-guide/ram-policy/" target="_blank" rel="noreferrer">RAM 权限策略</a></p></details>
 <details><summary>腾讯云 COS：部署步骤</summary><ol>
  <li>创建私有 COS 桶，记录完整桶名（含 APPID，例如 examplebucket-1250000000）和 Region（例如 ap-guangzhou）。</li>
  <li>创建专用 CAM 子用户的 SecretId / SecretKey，授予目标目录的 name/cos:GetObject、name/cos:PutObject、name/cos:DeleteObject 权限。策略中的 APPID 与桶名后缀一致，完整示例见部署包 README。</li>
  <li>选择「腾讯云 COS 存储」，填写完整 Bucket、Region、目录前缀、SecretId 和 SecretKey。Endpoint 留空自动生成，或填 https://examplebucket-1250000000.cos.ap-guangzhou.myqcloud.com。</li>
  <li>服务器地址仍填团队服务域名，首次绑定填部署配对密钥，统一点击「保存并检测服务器」。不需要单独保存部署模式。</li>
  <li>等待首次同步完成，再验证测试需求的保存、原型/PRD 预览、附件下载及 COS 桶中的业务对象。</li>
 </ol><p><a href="https://cloud.tencent.com/document/product/436/6224" target="_blank" rel="noreferrer">地域与域名</a> · <a href="https://cloud.tencent.cn/document/product/436/18023" target="_blank" rel="noreferrer">COS 权限策略</a></p></details>
 <p>两种桶均保持私有，无需网站托管或浏览器 CORS。只支持标准区域 HTTPS 域名和公网 IPv4 解析，不支持自定义/加速 Endpoint 或临时 STS 密钥。对象存储不会替代团队服务，预览仍走原团队域名。</p>
 <p>多个团队可分别绑定同一个 Bucket，目录前缀也可以相同。系统使用「目录前缀/teams/团队ID/servers/服务器ID」隔离内容；同一新版团队服务器地址可以分别绑定多个团队，服务端自动为各团队建立独立数据目录和配对信息，无需另开端口。</p><p>切回本地前完成待同步任务；更换供应商、桶、地域或密钥 ID 需重新填写目标密钥，旧桶不自动删除。同步失败时保留编辑内容，等待自动重试或点击「重试同步」，完成后刷新核对。服务器数据库、配对文件和备份仍需保留，目前不能仅凭 Bucket 一键恢复。</p>
 </details>
 <details><summary>访问失败如何排查？</summary><p>解析不到域名：检查 DNS 与缓存；连接超时：检查 80/443、防火墙及 HTTPS 入口；502：检查 Node 进程和本地 health；返回默认站点：检查域名匹配和代理路径；证书错误：检查域名、有效期和完整证书链；上传 413：将入口请求体上限设为 32 MB，单附件仍限 8 MB。</p></details>
 <details><summary>已经安装 Docker 的另一种部署方式</summary><p>具备 Docker、Compose 和 OpenSSL 时，可在解压根目录执行下面命令，脚本通过 Caddy 自动配置 HTTPS。域名须提前解析到服务器并放行 80/443；不要与同机已有 HTTPS 入口冲突。</p><pre><code>bash deploy/team-server/start.sh team.example.com</code></pre></details>
 <p className="meta">部署包内 README 含完整教程和故障排查。直接运行模式请保留 runtime/data 与 runtime/.runtime-config.json；已有数据不会自动迁移。</p>
 <p className="meta">参考：<a href="https://cloud.tencent.com/document/api/302/3449" target="_blank" rel="noreferrer">DNS 解析</a> · <a href="https://cloud.tencent.com/document/product/400/6814" target="_blank" rel="noreferrer">证书申请</a> · <a href="https://nginx.org/en/docs/http/configuring_https_servers.html" target="_blank" rel="noreferrer">Nginx HTTPS</a> · <a href="https://docs.bt.cn/user-guide/site/php/site-config/ssl/" target="_blank" rel="noreferrer">宝塔 SSL</a> · <a href="https://docs.bt.cn/user-guide/site/php/site-config/reverse-proxy" target="_blank" rel="noreferrer">宝塔反向代理</a></p>
 </>;}
