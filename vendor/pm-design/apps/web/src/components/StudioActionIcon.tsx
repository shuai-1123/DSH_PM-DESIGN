export function StudioActionIcon({ name }: { name: "library" | "figma" | "axure" | "chat" | "edit" | "code" | "mark" | "select" | "prd" | "advice" | "preview" | "save" | "close" | "fulltext" | "attachment" | "knowledge" | "clear-citations" | "review" }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {name === "fulltext" && <><path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m13-5v3a2 2 0 0 1-2 2h-3M7 8h10M7 12h10M7 16h7"/></>}
    {name === "attachment" && <path d="m8 13 7-7a3 3 0 0 1 4 4l-9 9a5 5 0 0 1-7-7L13 2m-2 15 8-8"/>}
    {name === "knowledge" && <><path d="M12 5C9 3 5 3 2 4v16c3-1 7-1 10 1 3-2 7-2 10-1V4c-3-1-7-1-10 1Zm0 0v16M5 8h4m-4 4h4m6-4h4m-4 4h4"/></>}
    {name === "clear-citations" && <><path d="M9 6H5a2 2 0 0 0-2 2v4h6V6Zm12 0h-6v6h6V6ZM9 12c0 4-2 6-5 6m17-6c0 4-2 6-5 6M3 3l18 18"/></>}
    {name === "review" && <><path d="M9 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-3"/><rect x="9" y="2" width="6" height="4" rx="1"/><path d="m8 13 3 3 5-6"/></>}
    {name === "preview" && <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></>}
    {name === "save" && <><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12l4 4v12a2 2 0 0 1-2 2Z"/><path d="M7 3v6h10V3M7 21v-8h10v8"/></>}
    {name === "close" && <path d="m6 6 12 12M18 6 6 18"/>}
    {name === "library" && <><path d="M3 8V5a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8Z"/><path d="M12 9v8m-3-3 3 3 3-3" /></>}
    {name === "figma" && <><path d="M9 3H6a3 3 0 0 0 0 6h3V3Zm0 6H6a3 3 0 0 0 0 6h3V9Zm0 6H6a3 3 0 1 0 3 3v-3ZM9 3h3a3 3 0 0 1 0 6H9"/><circle cx="12" cy="12" r="3"/><path d="M17 2h5v5m0-5-5 5"/></>}
    {name === "axure" && <><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M15 4H6a2 2 0 0 0-2 2v9M11 17l3-6 3 6M12 15h4" /></>}
    {name === "chat" && <><path d="M20 14a3 3 0 0 1-3 3H9l-5 4V6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v8Z"/><path d="M8 8h8M8 12h5"/></>}
    {name === "edit" && <><path d="m15 5 4 4M4 20l4-1 12-12a2.8 2.8 0 0 0-4-4L4 15v5Z"/><path d="M12 20h8"/></>}
    {name === "code" && <><path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 20"/></>}
    {name === "mark" && <><rect x="4" y="4" width="16" height="16" rx="3" strokeDasharray="3 3"/><path d="M9 12h6m-3-3v6"/></>}
    {name === "select" && <><path d="m5 3 4 17 4-7 7-4L5 3Zm8 10 6 6"/></>}
    {name === "prd" && <><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Z"/><path d="M14 3v6h6M8 13h8m-8 4h5"/></>}
    {name === "advice" && <><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3ZM20 3v4m-2-2h4"/></>}
  </svg>;
}
