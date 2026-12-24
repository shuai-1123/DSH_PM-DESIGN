import { FormEvent, useEffect, useState } from "react";
import { api } from "../api";

type Version = {
  id: string;
  label: string;
  note: string;
  createdAt: string;
  createdByName: string;
};

type AutoSnapshot = {
  id: string;
  createdAt: string;
  reason: string;
  contentHash: string;
  requirementsLen?: number;
  prdLen?: number;
  prototypeLen?: number;
};

type Props = {
  projectId: string;
  canEdit: boolean;
  onView: () => void;
};

export function VersionsPanel({ projectId, canEdit, onView }: Props) {
  const [versions, setVersions] = useState<Version[]>([]);
  const [snapshots, setSnapshots] = useState<AutoSnapshot[]>([]);
  const [label, setLabel] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [detail, setDetail] = useState<{
    kind: "version" | "snapshot";
    label: string;
    note: string;
    snapshot: { requirements?: string; prd: string; prototype: string };
    headings?: string[];
  } | null>(null);

  async function load() {
    const [v, s] = await Promise.all([
      api<{ versions: Version[] }>(`/api/projects/${projectId}/versions`),
      api<{ snapshots: AutoSnapshot[] }>(
        `/api/projects/${projectId}/snapshots?limit=100`,
      ),
    ]);
    setVersions(v.versions);
    setSnapshots(s.snapshots || []);
  }

  useEffect(() => {
    onView();
    load().catch((e) => setError(e.message));
  }, [projectId]);

  async function createVersion(e: FormEvent) {
    e.preventDefault();
    setError("");
    setMsg("");
    try {
      await api(`/api/projects/${projectId}/versions`, {
        method: "POST",
        body: JSON.stringify({ label, note }),
      });
      setLabel("");
      setNote("");
      setMsg("版本已创建");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "打版本失败");
    }
  }

  async function openDetail(id: string) {
    setError("");
    try {
      const r = await api<{
        version: {
          label: string;
          note: string;
          snapshot: { requirements?: string; prd: string; prototype: string };
        };
      }>(`/api/projects/${projectId}/versions/${id}`);
      setDetail({
        kind: "version",
        label: r.version.label,
        note: r.version.note,
        snapshot: r.version.snapshot,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载失败");
    }
  }

  async function openSnapshotDetail(id: string) {
    setError("");
    try {
      const r = await api<{
        id: string;
        createdAt: string;
        summary: {
          prdPreview: string;
          requirementsPreview: string;
          prdHeadings: string[];
          prototypeLen: number;
          prdLen: number;
          requirementsLen: number;
        };
      }>(`/api/projects/${projectId}/snapshots/${id}?preview=1`);
      setDetail({
        kind: "snapshot",
        label: new Date(r.createdAt).toLocaleString("zh-CN", { hour12: false }),
        note: `需求清单 ${r.summary.requirementsLen} 字 · PRD ${r.summary.prdLen} 字 · 原型 ${r.summary.prototypeLen} 字`,
        snapshot: {
          requirements: r.summary.requirementsPreview,
          prd: r.summary.prdPreview,
          prototype: `（原型 ${r.summary.prototypeLen} 字，预览页不展示整份 HTML）`,
        },
        headings: r.summary.prdHeadings,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载快照失败");
    }
  }

  async function restore(id: string) {
    if (!confirm("确定回滚到该版本？当前未保存的修改会被覆盖。")) return;
    setError("");
    setMsg("");
    try {
      await api(`/api/projects/${projectId}/versions/${id}/restore`, {
        method: "POST",
        body: "{}",
      });
      setMsg("已回滚，请到需求 / PRD / 原型页查看");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "回滚失败");
    }
  }

  async function restoreSnapshot(id: string, createdAt: string) {
    if (
      !confirm(
        `确定恢复到 ${new Date(createdAt).toLocaleString()} 的自动快照？\n会覆盖当前需求清单 / PRD / 原型 / 影响范围绑定。`,
      )
    ) {
      return;
    }
    setError("");
    setMsg("");
    try {
      await api(`/api/projects/${projectId}/snapshots/${id}/restore`, {
        method: "POST",
        body: "{}",
      });
      setMsg("已从自动快照恢复，请刷新原型页查看");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "恢复快照失败");
    }
  }

  return (
    <div style={{ display: "grid", gap: 14 }}>
      {error ? <div className="error">{error}</div> : null}
      {msg ? <div className="ok">{msg}</div> : null}

      <section className="panel">
        <h2>自动快照（约每 10 分钟）</h2>
        <p className="meta" style={{ marginTop: 0 }}>
          后台定时保存需求清单、PRD、原型和影响范围绑定；内容没变则跳过。与下方「分享版本」分开。
        </p>
        <div className="list">
          {snapshots.map((s) => (
            <div className="list-item" key={s.id}>
              <div>
                <strong>
                  {new Date(s.createdAt).toLocaleString("zh-CN", {
                    hour12: false,
                  })}
                </strong>
                <div className="meta">
                  {s.reason === "interval" ? "定时快照" : s.reason}
                  {typeof s.prdLen === "number"
                    ? ` · PRD ${s.prdLen} 字 · 原型 ${s.prototypeLen || 0} 字`
                    : ""}
                </div>
              </div>
              <div className="toolbar">
                <button
                  className="btn"
                  type="button"
                  onClick={() => openSnapshotDetail(s.id)}
                >
                  查看
                </button>
                {canEdit ? (
                  <button
                    className="btn btn-danger"
                    type="button"
                    onClick={() => restoreSnapshot(s.id, s.createdAt)}
                  >
                    恢复
                  </button>
                ) : null}
              </div>
            </div>
          ))}
          {!snapshots.length ? (
            <p className="meta">
              还没有自动快照。服务启动约半分钟后开始记录，之后约每 10
              分钟一次（有改动才会新增）。
            </p>
          ) : null}
        </div>
      </section>

      <section className="panel">
        <h2>分享版本</h2>
        <p className="meta" style={{ marginTop: 0 }}>
          点「分享 / 重新上传最新内容」成功后会自动记一条。也可手动命名冻结。
        </p>
        <div className="list">
          {versions.map((v) => (
            <div className="list-item" key={v.id}>
              <div>
                <strong>{v.label}</strong>
                <div className="meta">
                  {v.createdByName} · {new Date(v.createdAt).toLocaleString()}
                </div>
                <div className="meta">{v.note || "无说明"}</div>
              </div>
              <div className="toolbar">
                <button className="btn" type="button" onClick={() => openDetail(v.id)}>
                  查看
                </button>
                {canEdit ? (
                  <button
                    className="btn btn-danger"
                    type="button"
                    onClick={() => restore(v.id)}
                  >
                    回滚
                  </button>
                ) : null}
              </div>
            </div>
          ))}
          {!versions.length ? (
            <p className="meta">还没有分享版本。上传分享内容后会自动留下。</p>
          ) : null}
        </div>
      </section>

      {canEdit ? (
        <form className="panel" onSubmit={createVersion}>
          <h2>手动打一个命名版本</h2>
          <div className="field">
            <label>版本名称</label>
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="例如：v0.1 评审稿"
              required
            />
          </div>
          <div className="field">
            <label>说明</label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="这次冻结了什么改动？"
            />
          </div>
          <button className="btn btn-primary" type="submit">
            打版本（冻结当前需求清单 + PRD + 原型）
          </button>
        </form>
      ) : null}

      {detail ? (
        <section className="panel">
          <h2>
            {detail.kind === "snapshot" ? "快照内容" : "版本摘要"} ·{" "}
            {detail.label}
          </h2>
          <p className="meta">{detail.note}</p>
          {detail.headings?.length ? (
            <div style={{ marginBottom: 10 }}>
              <h3>PRD 章节</h3>
              <ul>
                {detail.headings.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="split">
            <div>
              <h3>PRD 片段</h3>
              <pre className="code-block">
                {(detail.snapshot.prd || "").slice(0, 2000)}
              </pre>
            </div>
            <div>
              <h3>
                {detail.kind === "snapshot" ? "原型说明" : "原型片段"}
              </h3>
              <pre className="code-block">
                {(detail.snapshot.prototype || "").slice(0, 800)}
              </pre>
            </div>
          </div>
          <button className="btn" type="button" onClick={() => setDetail(null)}>
            关闭
          </button>
        </section>
      ) : null}
    </div>
  );
}
