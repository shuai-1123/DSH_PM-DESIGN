/** 需求卡片封面：迷你原型线框图（纯装饰） */
export function ProjectCoverWireframe({ seed = 0 }: { seed?: number }) {
  const variant = Math.abs(seed) % 3;

  return (
    <span className="od-proj-wireframe" aria-hidden>
      <svg
        className="od-proj-wireframe-svg"
        viewBox="0 0 160 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* 两层画布衬底，保持 SVG 轻量且不依赖外部图片 */}
        <rect x="23" y="18" width="118" height="74" rx="9" fill="#e9eff8" opacity="0.55" transform="rotate(-5 82 55)" />
        {/* 外框：应用窗口 */}
        <rect
          x="18"
          y="12"
          width="124"
          height="76"
          rx="8"
          fill="#fff"
          stroke="#d0dbea"
          strokeWidth="1.25"
        />
        {/* 顶栏 */}
        <rect x="18" y="12" width="124" height="14" rx="8" fill="#f5f7fb" />
        <rect x="18" y="19" width="124" height="7" fill="#f5f7fb" />
        <circle cx="28" cy="19" r="2" fill="#c0cfe4" />
        <circle cx="36" cy="19" r="2" fill="#c0cfe4" />
        <circle cx="44" cy="19" r="2" fill="#c0cfe4" />
        <rect x="56" y="16.5" width="48" height="5" rx="2.5" fill="#e2e9f3" />

        {variant === 0 ? <LayoutSidebar /> : null}
        {variant === 1 ? <LayoutCards /> : null}
        {variant === 2 ? <LayoutForm /> : null}
      </svg>
    </span>
  );
}

function LayoutSidebar() {
  return (
    <>
      <rect x="24" y="32" width="28" height="50" rx="3" fill="#f8fafd" stroke="#dfe6f0" />
      <rect x="28" y="38" width="16" height="3.5" rx="1.5" fill="#b6c7df" />
      <rect x="28" y="46" width="20" height="3.5" rx="1.5" fill="#e5ebf4" />
      <rect x="28" y="54" width="14" height="3.5" rx="1.5" fill="#e5ebf4" />
      <rect x="28" y="62" width="18" height="3.5" rx="1.5" fill="#e5ebf4" />

      <rect x="58" y="32" width="36" height="22" rx="3" fill="#f5f7fb" stroke="#d0dbea" />
      <rect x="64" y="38" width="12" height="10" rx="2" fill="#7d9fd9" opacity="0.9" />
      <rect x="80" y="39" width="10" height="2.5" rx="1" fill="#d0dbea" />
      <rect x="80" y="44" width="8" height="2.5" rx="1" fill="#d5dfed" />

      <rect x="98" y="32" width="38" height="22" rx="3" fill="#fff" stroke="#dfe6f0" />
      <rect x="104" y="38" width="26" height="2.5" rx="1" fill="#d5dfed" />
      <rect x="104" y="44" width="18" height="2.5" rx="1" fill="#eaf0f7" />
      <rect x="104" y="50" width="22" height="2.5" rx="1" fill="#eaf0f7" />

      <rect x="58" y="58" width="78" height="24" rx="3" fill="#fff" stroke="#dfe6f0" />
      <rect x="64" y="64" width="40" height="2.5" rx="1" fill="#d5dfed" />
      <rect x="64" y="70" width="66" height="2.5" rx="1" fill="#eaf0f7" />
      <rect x="64" y="76" width="52" height="2.5" rx="1" fill="#eaf0f7" />
    </>
  );
}

function LayoutCards() {
  return (
    <>
      <rect x="24" y="32" width="112" height="10" rx="2" fill="#f8fafd" stroke="#dfe6f0" />
      <rect x="28" y="35" width="28" height="4" rx="1.5" fill="#b6c7df" />
      <rect x="108" y="34.5" width="22" height="5" rx="2.5" fill="#7d9fd9" opacity="0.85" />

      {[0, 1, 2].map((i) => {
        const x = 24 + i * 38;
        return (
          <g key={i}>
            <rect
              x={x}
              y="48"
              width="34"
              height="34"
              rx="3"
              fill="#fff"
              stroke="#dfe6f0"
            />
            <rect
              x={x + 4}
              y="52"
              width="26"
              height="14"
              rx="2"
              fill="#f5f7fb"
              stroke="#e1e8f2"
            />
            <path
              d={`M${x + 10} 56 L${x + 24} 62 M${x + 24} 56 L${x + 10} 62`}
              stroke="#c0cfe4"
              strokeWidth="1"
            />
            <rect x={x + 4} y="70" width="20" height="2.5" rx="1" fill="#d5dfed" />
            <rect x={x + 4} y="75" width="14" height="2.5" rx="1" fill="#eaf0f7" />
          </g>
        );
      })}
    </>
  );
}

function LayoutForm() {
  return (
    <>
      <rect x="24" y="32" width="70" height="50" rx="3" fill="#fff" stroke="#dfe6f0" />
      <rect x="30" y="38" width="32" height="3.5" rx="1.5" fill="#b6c7df" />
      <rect x="30" y="46" width="58" height="8" rx="2" fill="#f8fafd" stroke="#e1e8f2" />
      <rect x="30" y="58" width="24" height="3" rx="1" fill="#e5ebf4" />
      <rect x="30" y="64" width="58" height="8" rx="2" fill="#f8fafd" stroke="#e1e8f2" />
      <rect x="30" y="76" width="22" height="6" rx="2" fill="#7d9fd9" opacity="0.9" />

      <rect x="100" y="32" width="36" height="50" rx="3" fill="#f8fafd" stroke="#dfe6f0" />
      <rect x="106" y="38" width="24" height="16" rx="2" fill="#fff" stroke="#e1e8f2" />
      <path d="M112 43 L124 49 M124 43 L112 49" stroke="#c0cfe4" strokeWidth="1" />
      <rect x="106" y="58" width="24" height="2.5" rx="1" fill="#d5dfed" />
      <rect x="106" y="64" width="18" height="2.5" rx="1" fill="#eaf0f7" />
      <rect x="106" y="70" width="20" height="2.5" rx="1" fill="#eaf0f7" />
    </>
  );
}

/** 用项目 id 稳定选封面变体 */
export function coverSeedFromId(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) {
    h = (h * 31 + id.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}
