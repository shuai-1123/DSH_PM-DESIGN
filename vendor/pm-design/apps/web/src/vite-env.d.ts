/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PM_SHARE_SERVER?: string;
  readonly VITE_PM_SHARE_PUBLISH_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare const __PM_DESIGN_VERSION__: string;
