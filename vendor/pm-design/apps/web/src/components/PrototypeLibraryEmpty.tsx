/** Lightweight vector illustration for the empty prototype canvas. */
export function PrototypeLibraryEmpty({ disabled, onChoose }: {
  disabled: boolean;
  onChoose: () => void;
}) {
  return (
    <div className="prototype-library-empty-state">
      <svg className="prototype-library-empty-art" viewBox="0 0 320 220" fill="none" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="pm-empty-glow" x1="70" y1="40" x2="250" y2="190" gradientUnits="userSpaceOnUse">
            <stop stopColor="#EEF3FF" />
            <stop offset="1" stopColor="#D9E6FF" stopOpacity=".55" />
          </linearGradient>
          <filter id="pm-empty-soft" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#2F6FED" floodOpacity=".08" />
          </filter>
        </defs>
        <ellipse cx="160" cy="201" rx="118" ry="12" fill="#2F6FED" opacity=".06" />
        <circle cx="160" cy="110" r="94" fill="url(#pm-empty-glow)" />
        <g transform="rotate(-9 95 110)" filter="url(#pm-empty-soft)">
          <rect x="36" y="57" width="112" height="120" rx="12" fill="#F8FAFF" stroke="#D8E1F2" />
          <rect x="49" y="73" width="45" height="6" rx="3" fill="#D6E0F4" />
          <rect x="49" y="91" width="85" height="54" rx="6" fill="#EAF0FC" />
          <path d="m58 133 20-22 15 14 12-10 21 18" stroke="#BDCCE8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="49" y="155" width="65" height="5" rx="2.5" fill="#D6E0F4" />
        </g>
        <g transform="rotate(8 232 105)" filter="url(#pm-empty-soft)">
          <rect x="185" y="52" width="100" height="121" rx="12" fill="#F8FAFF" stroke="#D8E1F2" />
          <rect x="199" y="69" width="52" height="6" rx="3" fill="#D6E0F4" />
          <rect x="199" y="88" width="72" height="17" rx="4" fill="#E7EDFA" />
          <rect x="199" y="113" width="72" height="17" rx="4" fill="#E7EDFA" />
          <rect x="199" y="142" width="39" height="7" rx="3.5" fill="#C3D3F4" />
        </g>
        <g filter="url(#pm-empty-soft)">
          <rect x="92" y="39" width="140" height="147" rx="14" fill="white" stroke="#C9D8F2" strokeWidth="1.5" />
          <path d="M93 67h138" stroke="#E8EDF7" />
          <circle cx="106" cy="54" r="3" fill="#AEC5F5" />
          <circle cx="117" cy="54" r="3" fill="#D4DFF3" />
          <circle cx="128" cy="54" r="3" fill="#D4DFF3" />
          <rect x="107" y="82" width="25" height="87" rx="5" fill="#F0F4FC" />
          <path d="M114 93h11m-11 12h8m-8 12h11" stroke="#C2D1EC" strokeWidth="3" strokeLinecap="round" />
          <rect x="143" y="82" width="72" height="10" rx="4" fill="#B4CAF6" />
          <rect x="143" y="104" width="32" height="30" rx="5" fill="#E5EDFC" />
          <rect x="183" y="104" width="32" height="30" rx="5" fill="#EFF3FB" />
          <path d="M145 147h68m-68 11h49" stroke="#DFE7F6" strokeWidth="5" strokeLinecap="round" />
        </g>
        <circle cx="231" cy="165" r="21" fill="#316CF4" stroke="white" strokeWidth="4" />
        <path d="M223 165h16m-8-8v16" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
        <path d="m65 31 2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#AFC5F4">
          <animate attributeName="opacity" values="0.55;1;0.55" dur="3.2s" repeatCount="indefinite" />
        </path>
        <circle cx="273" cy="30" r="3" fill="#C5D5F5">
          <animate attributeName="opacity" values="0.4;1;0.4" dur="2.6s" repeatCount="indefinite" />
        </circle>
      </svg>
      <p>从原型库选择原型进行设计</p>
      <button
        type="button"
        className="prototype-library-add"
        aria-label="从原型库选择"
        title="从原型库选择"
        disabled={disabled}
        onClick={onChoose}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}
