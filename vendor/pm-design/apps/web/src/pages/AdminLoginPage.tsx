import { FormEvent, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../auth";
import "../components/AdminShell.css";
import "./AdminLogin.css";

export function AdminLoginPage() {
  const { user, login, logout } = useAuth();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [invite, setInvite] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (user?.accountRole === "admin") return <Navigate to="/admin/reservations" replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(phone, password, invite);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "登录失败");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="pm-admin-login">
      <section className="pm-admin-login-intro">
        <div className="pm-admin-login-brand"><b>PM</b><span>design</span></div>
        <div className="pm-admin-login-visual" aria-hidden="true">
          <div className="pm-admin-visual-window">
            <header><i /><i /><i /><span>CONTROL CENTER</span></header>
            <div><aside /><main><i /><i /><i /><i /></main></div>
          </div>
        </div>
        <div className="pm-admin-login-copy">
          <p>ADMIN CONSOLE</p>
          <h1>把发布与运营管理得更清楚</h1>
          <span>集中处理预约、账号、用户反馈和版本发布。</span>
        </div>
      </section>

      <section className="pm-admin-login-panel">
        <form onSubmit={submit}>
          <div className="pm-admin-login-kicker"><i /> SECURE ACCESS</div>
          <h2>登录管理后台</h2>
          <p>仅限管理员账号访问</p>
          {user ? <div className="error">当前账号没有后台权限。<button type="button" onClick={logout}>退出并切换管理员</button></div> : null}
          <label><span>管理员手机号</span><input type="tel" autoComplete="username" required value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="请输入手机号" /></label>
          <label><span>密码</span><input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="请输入密码" /></label>
          <label><span>邀请码（选填）</span><input type="password" value={invite} onChange={(event) => setInvite(event.target.value)} placeholder="使用邀请码登录时填写" /></label>
          {error ? <div role="alert" className="error">{error}</div> : null}
          <button className="pm-admin-login-submit" disabled={busy || (!password && !invite)}>{busy ? "正在验证…" : "进入管理后台"}</button>
          <footer>登录行为将被安全记录</footer>
        </form>
      </section>
    </main>
  );
}
