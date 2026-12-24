import { FormEvent, useMemo, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth";
import { LoginWorkspacePreview } from "../components/LoginWorkspacePreview";
import "./WindowsLogin.css";
import "./LoginRefresh.css";
import { isChinaMobile, normalizeChinaMobile } from "../phone";

/** 仅允许站内相对路径回跳，防止开放重定向 */
function safeNextPath(raw: string | null): string {
  const v = String(raw || "").trim();
  if (!v.startsWith("/") || v.startsWith("//")) return "/";
  if (v.startsWith("/login")) return "/";
  return v;
}

export function LoginPage() {
  const { user, login } = useAuth();
  const [search] = useSearchParams();
  const nextPath = useMemo(
    () => safeNextPath(search.get("next")),
    [search],
  );
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorField, setErrorField] = useState<"phone"|"credential"|"">("");

  const windowsPreview = import.meta.env.DEV && search.get("preview") === "windows";
  const windowsLayout = window.pmDesignDesktop?.platform === "win32" || windowsPreview;
  const [windowsForm,setWindowsForm] = useState(search.get("form") === "1");
  const [windowsMethod,setWindowsMethod] = useState<"password"|"invite">("password");
  const fromInvite = nextPath.startsWith("/invite/team/");

  if (user && !windowsPreview) return <Navigate to={nextPath} replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if(busy)return;
    setError("");setErrorField("");
    if(windowsPreview){setError("此为设计预览，不会提交登录请求。");return;}
    const mobile = normalizeChinaMobile(phone);
    if (!isChinaMobile(mobile)) {
      setErrorField("phone");
      setError("请输入正确的中国大陆手机号");
      return;
    }
    const missingCredential = windowsMethod === "password" ? !password.trim() : !inviteCode.trim();
    if (missingCredential) {
      setErrorField("credential");setError(windowsMethod === "password" ? "请输入密码" : "请输入邀请码");
      return;
    }
    setBusy(true);
    try {
      await login(mobile, windowsMethod === "invite" ? "" : password, windowsMethod === "password" ? "" : inviteCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : "操作失败");
    } finally {
      setBusy(false);
    }
  }

  const loginForm = (<form className="login-form" onSubmit={onSubmit} noValidate aria-busy={busy}>
          
          <div className="login-form-brand" aria-label="PM Design">
            <span className="login-form-pm">PM</span>
            <span className="login-form-design">design</span>
          </div>

          <h1 className="login-form-welcome">
            {windowsLayout ? "登录 PM Design" : "欢迎回来"}
          </h1>

          {!windowsLayout && <p className="login-refresh-subtitle">登录，继续你的产品设计。</p>}
          {!windowsLayout && <div className="login-methods" role="group" aria-label="登录方式">{(["password","invite"] as const).map(method=><button key={method} type="button" aria-pressed={windowsMethod===method} disabled={busy} onClick={()=>{setWindowsMethod(method);setError("");setErrorField("");}}>{method==="password"?"密码登录":"邀请码登录"}</button>)}</div>}
          {fromInvite ? (
            <p className="login-form-note">
              登录后将回到邀请页，点击即可加入团队。
            </p>
          ) : null}

          {error && !errorField ? (
            <div className="login-error" role="alert">
              {error}
            </div>
          ) : null}

          <label className="login-field">
            <span>手机号</span>
            <input
              type="tel"
              inputMode="numeric"
              value={phone}
              onChange={(e) => {setPhone(e.target.value);if(errorField==="phone"){setError("");setErrorField("");}}}
              disabled={busy}
              aria-invalid={errorField==="phone"}
              aria-describedby={errorField==="phone"?"login-phone-error":undefined}
              required
              autoComplete="tel"
              autoFocus
              placeholder="请输入手机号"
              maxLength={13}
            />
            {errorField==="phone" && <small id="login-phone-error" className="login-inline-error" role="alert">{error}</small>}
          </label>

          {(windowsMethod === "password") && <label className="login-field">
            <span>密码</span>
            <div className="login-password-wrap"><input
              type={showPassword?"text":"password"}
              aria-label="密码"
              value={password}
              onChange={(e) => {setPassword(e.target.value);if(errorField==="credential"){setError("");setErrorField("");}}}
              disabled={busy}
              aria-invalid={errorField==="credential"}
              aria-describedby={errorField==="credential"?"login-credential-error":undefined}
              autoComplete="current-password"
              placeholder="请输入密码"
            /><button className="login-password-toggle" type="button" aria-label={showPassword?"隐藏密码":"显示密码"} aria-pressed={showPassword} onClick={()=>setShowPassword(v=>!v)}>{showPassword?"隐藏":"显示"}</button></div>
            {errorField==="credential" && <small id="login-credential-error" className="login-inline-error" role="alert">{error}</small>}
          </label>}

          {(windowsMethod === "invite") && <label className="login-field">
            <span>邀请码</span>
            <input value={inviteCode} disabled={busy} aria-invalid={errorField==="credential"} aria-describedby={errorField==="credential"?"login-credential-error":undefined} onChange={(e) => {setInviteCode(e.target.value);if(errorField==="credential"){setError("");setErrorField("");}}} autoComplete="one-time-code" placeholder="请输入邀请码" spellCheck={false} />
            {errorField==="credential" && <small id="login-credential-error" className="login-inline-error" role="alert">{error}</small>}
          </label>}

          <button className="login-submit" disabled={busy} type="submit">
            {busy ? "正在登录…" : "登录"}
          </button>
          {!windowsLayout && <p className="login-refresh-help">{windowsMethod==="password"?"没有密码？可切换邀请码登录。":"使用管理员提供的登录邀请码。"}</p>}
          {windowsLayout && <button className="windows-login-switch" type="button" disabled={busy} onClick={()=>{setWindowsMethod(windowsMethod==="password"?"invite":"password");setError("");setErrorField("");}}>{windowsMethod==="password"?"使用邀请码登录":"使用密码登录"}</button>}
        </form>);

  if(windowsLayout)return <div className="windows-login-page">
    <header className="windows-login-brand"><img src="/icon-192.png" alt=""/><strong>PM Design</strong></header>
    {windowsForm?<section className="windows-login-form-panel"><button className="windows-login-back" type="button" disabled={busy} onClick={()=>{setWindowsForm(false);setError("");}}>← 返回</button>        {loginForm}</section>:<main className="windows-login-welcome">
      <div className="windows-login-emblem"><img src="/icon-192.png" alt="PM Design"/></div>
      <h1><span>欢迎使用</span> PM Design</h1><p>为产品经理而生的AI产品设计工具</p>
      <div className="windows-login-actions"><button className="windows-login-primary" onClick={()=>{setWindowsMethod("password");setWindowsForm(true);}}>登录</button><button className="windows-login-secondary" onClick={()=>{setWindowsMethod("invite");setWindowsForm(true);}}>使用邀请码登录</button></div>
    </main>}
    <footer className="windows-login-footer">需求分析 · 交互原型 · PRD · 团队协作</footer>
  </div>;

  return (
    <div className="login-page login-refresh">
      <aside className="login-refresh-story">
        <a className="login-refresh-logo" href="/login" aria-label="PM Design 登录首页"><img src="/icon-192.png" alt=""/><span>PM Design</span></a>
        <div className="login-refresh-intro"><h2>让想法，<br/>成为可交互的产品。</h2><p>从一句需求开始，把分析、原型与 PRD<br className="login-desktop-break"/>留在同一个工作空间。</p></div>
        <LoginWorkspacePreview/>
        <div className="login-refresh-story-footer"><span>需求分析</span><i/><span>交互原型</span><i/><span>PRD</span><i/><span>团队协作</span></div>
      </aside>
      <main className="login-refresh-entry"><div className="login-refresh-mobile-brand"><img src="/icon-192.png" alt=""/>PM Design</div>{loginForm}<footer>专注产品，减少重复工作。</footer></main>
    </div>
  );
}
