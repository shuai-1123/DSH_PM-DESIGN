import { BrandMark } from "./BrandMark";

type Props = {
  /** 加载文案 */
  label?: string;
};

/**
 * 分享页加载态：品牌字标 + 轻插画动效。
 * 用于远程分享主机与本机 /share 页在数据未就绪时的占位。
 */
export function ShareLoadingScreen({
  label = "正在加载分享内容…",
}: Props) {
  return (
    <div className="share-loading" role="status" aria-live="polite">
      <div className="share-loading-card">
        <BrandMark variant="hero" className="share-loading-brand" />
        <div className="share-loading-art" aria-hidden="true">
          <svg
            className="share-loading-svg"
            viewBox="0 0 280 160"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="shareLoadBg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#EEF4FF" />
                <stop offset="100%" stopColor="#F7F6F3" />
              </linearGradient>
              <linearGradient id="shareLoadAccent" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#2F6FED" />
                <stop offset="100%" stopColor="#5B8DEF" />
              </linearGradient>
            </defs>
            <rect
              x="8"
              y="12"
              width="264"
              height="136"
              rx="18"
              fill="url(#shareLoadBg)"
            />
            {/* 左侧目录条 */}
            <g className="share-loading-rail">
              <rect x="24" y="28" width="52" height="104" rx="10" fill="#fff" />
              <rect x="34" y="40" width="32" height="8" rx="4" fill="#D7E4FB" />
              <rect x="34" y="56" width="28" height="6" rx="3" fill="#E8EEF8" />
              <rect x="34" y="70" width="30" height="6" rx="3" fill="#E8EEF8" />
              <rect x="34" y="84" width="24" height="6" rx="3" fill="#E8EEF8" />
              <rect x="34" y="98" width="28" height="6" rx="3" fill="#E8EEF8" />
            </g>
            {/* 中间原型框 */}
            <g className="share-loading-proto">
              <rect x="88" y="28" width="100" height="104" rx="10" fill="#fff" />
              <rect
                x="100"
                y="42"
                width="76"
                height="10"
                rx="5"
                fill="url(#shareLoadAccent)"
                opacity="0.85"
              />
              <rect x="100" y="62" width="76" height="6" rx="3" fill="#E8EEF8" />
              <rect x="100" y="74" width="60" height="6" rx="3" fill="#E8EEF8" />
              <rect x="100" y="92" width="76" height="24" rx="6" fill="#F0F4FA" />
            </g>
            {/* 右侧 PRD */}
            <g className="share-loading-prd">
              <rect x="200" y="28" width="60" height="104" rx="10" fill="#fff" />
              <rect x="210" y="42" width="40" height="7" rx="3.5" fill="#D7E4FB" />
              <rect x="210" y="56" width="36" height="5" rx="2.5" fill="#E8EEF8" />
              <rect x="210" y="68" width="40" height="5" rx="2.5" fill="#E8EEF8" />
              <rect x="210" y="80" width="28" height="5" rx="2.5" fill="#E8EEF8" />
              <rect x="210" y="98" width="40" height="18" rx="5" fill="#F0F4FA" />
            </g>
            {/* 漂浮光点 */}
            <circle className="share-loading-dot d1" cx="72" cy="24" r="4" fill="#2F6FED" opacity="0.35" />
            <circle className="share-loading-dot d2" cx="248" cy="130" r="3.5" fill="#2F6FED" opacity="0.28" />
            <circle className="share-loading-dot d3" cx="168" cy="20" r="3" fill="#5B8DEF" opacity="0.4" />
          </svg>
        </div>
        <p className="share-loading-label">{label}</p>
        <div className="share-loading-bar" aria-hidden="true">
          <span className="share-loading-bar-fill" />
        </div>
      </div>
    </div>
  );
}
