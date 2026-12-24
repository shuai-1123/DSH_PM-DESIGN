/** Empty document preview, matching the prototype library illustration. */
export function PrdPreviewEmpty({ message = "在 PRD 可用与影响范围同名的 ## 标题或手动点击影响范围进行绑定，点击编辑直接撰写PRD文档" }: { message?: string }) {
  return (
    <div className="prd-preview-empty">
      <svg className="prd-preview-empty-art" viewBox="0 0 240 200" fill="none" aria-hidden="true" focusable="false">
        <circle cx="120" cy="96" r="77" fill="#EDF2FD" />
        <ellipse cx="120" cy="181" rx="72" ry="7" fill="#DDE5F3" opacity=".35" />
        <g transform="rotate(-8 110 100)">
          <rect x="53" y="33" width="111" height="134" rx="12" fill="#F7F9FF" stroke="#D7E2F5" strokeWidth="1.5" />
        </g>
        <rect x="68" y="24" width="113" height="146" rx="12" fill="white" stroke="#C9D8F2" strokeWidth="1.5" />
        <rect x="84" y="43" width="36" height="22" rx="6" fill="#EAF0FF" />
        <path d="M92 49v10m4-10v10m-6-7h8m-8 4h8m8-7v10m4-10v10m-6-7h8m-8 4h8" stroke="#7FA5EF" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="84" y="80" width="75" height="7" rx="3.5" fill="#B8CEF7" />
        <path d="M87 101h70m-70 13h58m-58 13h65m-65 13h43" stroke="#E0E8F6" strokeWidth="5" strokeLinecap="round" />
        <circle cx="178" cy="153" r="23" fill="#EAF0FF" stroke="white" strokeWidth="4" />
        <path d="m168 157 13-13 5 5-13 13-7 2 2-7Z" stroke="#6A95EE" strokeWidth="2" strokeLinejoin="round" />
        <path d="m178 147 5 5" stroke="#6A95EE" strokeWidth="2" />
        <path d="m42 60 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#B7CDF5" />
        <circle cx="200" cy="52" r="3" fill="#C9D9F6" />
      </svg>
      <p>{message}</p>
    </div>
  );
}
