/// <reference types="vite/client" />

import "react";

declare module "react" {
  interface DialogHTMLAttributes<T> {
    closedby?: string;
  }
}
