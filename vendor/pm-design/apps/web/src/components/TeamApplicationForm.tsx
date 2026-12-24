import {useRef, useState, type FormEvent} from 'react';
import {teamApplicationApi} from '../api';

export function TeamApplicationForm() {
  const [busy,setBusy] = useState(false);
  const submitting = useRef(false);
  const [error,setError] = useState('');
  const [success,setSuccess] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    submitting.current = true; setBusy(true); setError('');
    try { await teamApplicationApi(false, '', {method:'POST',body:JSON.stringify(data)}); setSuccess(true); }
    catch (e) { setError(e instanceof Error ? e.message : '提交失败，请稍后重试'); }
    finally {submitting.current=false;setBusy(false);}
  }
  if (success) return <section role="status"><h3>申请已提交</h3><p>我们已收到你的团队版申请，将通过填写的联系方式与你联系。</p></section>;
  return <form onSubmit={submit} className="team-application-form">
    <p>填写团队信息，我们将联系你了解使用需求。</p>
    <label>公司／团队名称 <span>*</span><input name="organization" required maxLength={100} autoComplete="organization" placeholder="请输入公司或团队名称"/></label>
    <label>联系人 <span>*</span><input name="contactName" required maxLength={50} autoComplete="name" placeholder="请输入姓名"/></label>
    <label>联系方式 <span>*</span><input name="contact" required maxLength={150} placeholder="手机号、微信号或邮箱"/></label>
    <label>团队规模 <span>*</span><select name="teamSize" required defaultValue=""><option value="" disabled>请选择</option>{['2–5人','6–20人','21–50人','51–100人','100人以上'].map(v=><option key={v}>{v}</option>)}</select></label>
    <label>需求说明<textarea name="requirements" maxLength={2000} rows={3} placeholder="使用场景、协作需求或希望了解的功能（选填）"/></label>
    <p className="home-resource-note">提交的信息将用于联系你并处理团队版申请。</p>
    {error && <p role="alert" className="team-application-error">{error}</p>}
    <button type="submit" className="btn btn-primary" disabled={busy}>{busy?'正在提交…':'提交申请'}</button>
  </form>;
}
