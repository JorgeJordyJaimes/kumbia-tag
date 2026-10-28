/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PERF?: string;
  readonly DEV?: boolean;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
