/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_OFFICIAL_ONLY?: string;
  readonly VITE_BASE_PATH?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

import "react";

declare module "react" {
  interface DialogHTMLAttributes<T> {
    closedby?: string;
  }
}
