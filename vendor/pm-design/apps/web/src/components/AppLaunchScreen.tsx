type Props = {
  compact?: boolean;
  message?: string;
};

export function AppLaunchScreen({
  compact = false,
  message = "正在启动产品工作台",
}: Props) {
  return (
    <main className={`app-launch-screen${compact ? " is-compact" : ""}`} aria-live="polite">
      <section className="app-launch-card">
        <div className="app-launch-brand" aria-label="PM Design">
          <span>PM</span><strong>design</strong>
        </div>
        <div className="app-launch-canvas" aria-hidden="true">
          <i className="app-launch-node is-a" />
          <i className="app-launch-node is-b" />
          <i className="app-launch-node is-c" />
          <i className="app-launch-line is-ab" />
          <i className="app-launch-line is-bc" />
          <i className="app-launch-cursor" />
        </div>
        <div className="app-launch-copy">
          <h1>让需求更快解决</h1>
          <p>{message}</p>
        </div>
        <div className="app-launch-progress" aria-hidden="true"><span /></div>
      </section>
    </main>
  );
}
