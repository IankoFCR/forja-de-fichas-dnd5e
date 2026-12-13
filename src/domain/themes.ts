import type { ThemeMode } from "../types/dnd";

export const THEME_STORAGE_KEY = "dnd5e_theme";
export const DEFAULT_THEME: ThemeMode = "dark";

export interface ThemeDefinition {
  id: ThemeMode;
  label: string;
  shortLabel: string;
  group: "classic" | "catppuccin";
  colorScheme: "dark" | "light";
  description: string;
  swatches: readonly [string, string, string];
}

export const THEMES: readonly ThemeDefinition[] = [
  {
    id: "dark",
    label: "Obsidiana",
    shortLabel: "Obsidiana",
    group: "classic",
    colorScheme: "dark",
    description: "Preto profundo com acento dourado",
    swatches: ["#0b0c10", "#161921", "#d6ab5c"],
  },
  {
    id: "light",
    label: "Pergaminho",
    shortLabel: "Pergaminho",
    group: "classic",
    colorScheme: "light",
    description: "Papel quente com tinta carvalho",
    swatches: ["#f4f1ea", "#ffffff", "#9a6b16"],
  },
  {
    id: "catppuccin-latte",
    label: "Catppuccin Latte",
    shortLabel: "Latte",
    group: "catppuccin",
    colorScheme: "light",
    description: "Tema claro pastel suave",
    swatches: ["#eff1f5", "#e6e9ef", "#8839ef"],
  },
  {
    id: "catppuccin-frappe",
    label: "Catppuccin Frappé",
    shortLabel: "Frappé",
    group: "catppuccin",
    colorScheme: "dark",
    description: "Ardósia média com lavanda",
    swatches: ["#303446", "#414559", "#ca9ee6"],
  },
  {
    id: "catppuccin-macchiato",
    label: "Catppuccin Macchiato",
    shortLabel: "Macchiato",
    group: "catppuccin",
    colorScheme: "dark",
    description: "Noite profunda e suave",
    swatches: ["#24273a", "#363a4f", "#c6a0f6"],
  },
  {
    id: "catppuccin-mocha",
    label: "Catppuccin Mocha",
    shortLabel: "Mocha",
    group: "catppuccin",
    colorScheme: "dark",
    description: "Contraste aconchegante escuro",
    swatches: ["#1e1e2e", "#313244", "#cba6f7"],
  },
] as const;

const THEME_MAP: Record<ThemeMode, ThemeDefinition> = {
  dark: THEMES[0],
  light: THEMES[1],
  "catppuccin-latte": THEMES[2],
  "catppuccin-frappe": THEMES[3],
  "catppuccin-macchiato": THEMES[4],
  "catppuccin-mocha": THEMES[5],
};

export function isValidTheme(value: unknown): value is ThemeMode {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(THEME_MAP, value);
}

export function getThemeDefinition(id: ThemeMode): ThemeDefinition {
  return THEME_MAP[id] ?? THEME_MAP[DEFAULT_THEME];
}

export function resolveStoredTheme(raw: string | null | undefined): ThemeMode {
  return isValidTheme(raw) ? raw : DEFAULT_THEME;
}

export function getOppositeTheme(current: ThemeMode): ThemeMode {
  const def = getThemeDefinition(current);
  if (def.group === "catppuccin") {
    return def.colorScheme === "light" ? "catppuccin-mocha" : "catppuccin-latte";
  }
  return def.colorScheme === "light" ? "dark" : "light";
}

export function applyThemeToDocument(theme: ThemeMode): void {
  if (typeof document === "undefined") return;
  const resolved = isValidTheme(theme) ? theme : DEFAULT_THEME;
  const def = getThemeDefinition(resolved);

  if (resolved === DEFAULT_THEME) {
    delete document.documentElement.dataset.theme;
  } else {
    document.documentElement.dataset.theme = resolved;
  }

  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute("content", def.colorScheme);
  }
}
