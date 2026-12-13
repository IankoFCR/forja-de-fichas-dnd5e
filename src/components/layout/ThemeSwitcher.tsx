import { useEffect, useRef, useState } from "react";
import { useApp } from "../../context/AppContext";
import { THEMES, getThemeDefinition, type ThemeDefinition } from "../../domain/themes";
import type { ThemeMode } from "../../types/dnd";

interface ThemeSwitcherProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectComplete?: () => void;
}

const CLASSIC_THEMES = THEMES.filter((t) => t.group === "classic");
const CATPPUCCIN_THEMES = THEMES.filter((t) => t.group === "catppuccin");

export function ThemeSwitcher({ open, onOpenChange, onSelectComplete }: ThemeSwitcherProps) {
  const { theme, setTheme } = useApp();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const activeDef = getThemeDefinition(theme);
  const [rendered, setRendered] = useState(open);

  useEffect(() => {
    setRendered(open);
  }, [open]);

  useEffect(() => {
    if (!open || typeof document === "undefined") return;

    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onOpenChange(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onOpenChange(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onOpenChange]);

  const handleSelect = (id: ThemeMode, viaKeyboard: boolean) => {
    setTheme(id);
    onOpenChange(false);
    onSelectComplete?.();
    if (viaKeyboard) {
      triggerRef.current?.focus();
    }
  };

  const renderGroup = (title: string, items: readonly ThemeDefinition[]) => (
    <div className="theme-group">
      <div className="theme-group-label">{title}</div>
      <div className="theme-group-list">
        {items.map((def) => {
          const isActive = def.id === theme;
          return (
            <button
              key={def.id}
              type="button"
              className={`theme-option${isActive ? " active" : ""}`}
              data-theme-option={def.id}
              aria-pressed={isActive}
              onClick={(e) => handleSelect(def.id, e.detail === 0)}
            >
              <span className="theme-swatches" aria-hidden="true">
                <span className="theme-swatch" style={{ backgroundColor: def.swatches[0] }} />
                <span className="theme-swatch" style={{ backgroundColor: def.swatches[1] }} />
                <span className="theme-swatch" style={{ backgroundColor: def.swatches[2] }} />
              </span>
              <span className="theme-option-copy">
                <span className="theme-option-name">{def.label}</span>
                <span className="theme-option-desc">{def.description}</span>
              </span>
              <span className="theme-option-meta">
                <span className="theme-scheme-tag">
                  {def.colorScheme === "light" ? "Claro" : "Escuro"}
                </span>
                {isActive && (
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="theme-check-icon"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="popover-anchor theme-switcher" ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        className={`btn btn-secondary theme-trigger-btn${open ? " is-open" : ""}`}
        id="btn-toggle-theme"
        title={`Tema atual: ${activeDef.label}. Clique para escolher tema e paleta de cores`}
        aria-expanded={open}
        aria-controls="theme-popover"
        onClick={() => onOpenChange(!open)}
      >
        <span className="theme-trigger-swatch" aria-hidden="true">
          <span style={{ backgroundColor: activeDef.swatches[0] }} />
          <span style={{ backgroundColor: activeDef.swatches[2] }} />
        </span>
        <span className="theme-label">{activeDef.shortLabel}</span>
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="chevron-icon"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      <div
        id="theme-popover"
        className={`popover-panel theme-popover${rendered ? " open" : ""}`}
        hidden={!rendered}
        aria-label="Seleção de tema e paleta de cores"
      >
        <div className="popover-header">
          <span>Aparência &amp; Cores</span>
          <span className="popover-hint">{THEMES.length} temas</span>
        </div>
        {renderGroup("Clássicos", CLASSIC_THEMES)}
        {renderGroup("Catppuccin", CATPPUCCIN_THEMES)}
      </div>
    </div>
  );
}
