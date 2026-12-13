import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Topbar } from "../src/components/layout/Topbar";
import { AppProvider } from "../src/context/AppContext";
import { createDefaultCharacter } from "../src/domain/state";
import {
  DEFAULT_THEME,
  THEMES,
  THEME_STORAGE_KEY,
  getOppositeTheme,
  getThemeDefinition,
  isValidTheme,
  resolveStoredTheme,
} from "../src/domain/themes";

describe("DND_THEMES - Sistema de temas e Catppuccin", () => {
  it("expõe exatamente 6 temas únicos (2 clássicos + 4 Catppuccin)", () => {
    expect(THEMES.length).toBe(6);
    const ids = new Set(THEMES.map((t) => t.id));
    expect(ids.size).toBe(6);

    const classic = THEMES.filter((t) => t.group === "classic");
    const catppuccin = THEMES.filter((t) => t.group === "catppuccin");

    expect(classic.map((t) => t.id)).toEqual(["dark", "light"]);
    expect(catppuccin.map((t) => t.id)).toEqual([
      "catppuccin-latte",
      "catppuccin-frappe",
      "catppuccin-macchiato",
      "catppuccin-mocha",
    ]);
  });

  it("define colorScheme correto para temas claros e escuros", () => {
    expect(getThemeDefinition("dark").colorScheme).toBe("dark");
    expect(getThemeDefinition("light").colorScheme).toBe("light");
    expect(getThemeDefinition("catppuccin-latte").colorScheme).toBe("light");
    expect(getThemeDefinition("catppuccin-frappe").colorScheme).toBe("dark");
    expect(getThemeDefinition("catppuccin-macchiato").colorScheme).toBe("dark");
    expect(getThemeDefinition("catppuccin-mocha").colorScheme).toBe("dark");
  });

  it("valida e resolve valores armazenados com fallback seguro para dark", () => {
    expect(THEME_STORAGE_KEY).toBe("dnd5e_theme");
    expect(DEFAULT_THEME).toBe("dark");

    for (const def of THEMES) {
      expect(isValidTheme(def.id)).toBe(true);
      expect(resolveStoredTheme(def.id)).toBe(def.id);
    }

    expect(isValidTheme("neon-pink")).toBe(false);
    expect(isValidTheme(null)).toBe(false);
    expect(resolveStoredTheme("invalid")).toBe("dark");
    expect(resolveStoredTheme(undefined)).toBe("dark");
    expect(resolveStoredTheme(null)).toBe("dark");
  });

  it("alterna entre claro e escuro preservando a família do tema", () => {
    expect(getOppositeTheme("dark")).toBe("light");
    expect(getOppositeTheme("light")).toBe("dark");
    expect(getOppositeTheme("catppuccin-latte")).toBe("catppuccin-mocha");
    expect(getOppositeTheme("catppuccin-mocha")).toBe("catppuccin-latte");
    expect(getOppositeTheme("catppuccin-frappe")).toBe("catppuccin-latte");
    expect(getOppositeTheme("catppuccin-macchiato")).toBe("catppuccin-latte");
  });

  it("renderiza Topbar com os 6 temas, IDs protegidos e sem emojis de tema", () => {
    const char = createDefaultCharacter({ name: "Eldrin" });
    const html = renderToStaticMarkup(
      createElement(
        AppProvider,
        {
          initialStore: { activeId: char.id, characters: [char] },
          initialStep: 1,
          skipSideEffects: true,
        },
        createElement(Topbar)
      )
    );

    const requiredIds = [
      'id="topbar-char-badge"',
      'id="btn-toggle-summary"',
      'id="btn-toggle-actions"',
      'id="topbar-actions"',
      'id="btn-toggle-theme"',
      'id="theme-popover"',
      'id="btn-toggle-lang"',
      'id="btn-my-chars"',
      'id="btn-file-menu"',
      'id="file-menu-popover"',
      'id="btn-new-char"',
      'id="btn-export-json"',
      'id="btn-export-md"',
      'id="input-import-json"',
      'id="btn-print"',
    ];

    for (const idAttr of requiredIds) {
      expect(html.includes(idAttr)).toBe(true);
    }

    for (const def of THEMES) {
      expect(html.includes(`data-theme-option="${def.id}"`)).toBe(true);
      expect(html.includes(def.label)).toBe(true);
    }

    expect(html.includes("🌙")).toBe(false);
    expect(html.includes("☀️")).toBe(false);
  });
});
