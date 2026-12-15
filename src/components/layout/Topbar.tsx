import { useEffect, useRef, useState } from "react";
import { useApp } from "../../context/AppContext";
import { IS_OFFICIAL_ONLY } from "../../data/catalog";
import * as I from "../../i18n";
import { ThemeSwitcher } from "./ThemeSwitcher";

export function Topbar() {
  const {
    store,
    activeChar,
    derived,
    lang,
    summaryDrawerOpen,
    mobileActionsOpen,
    setSummaryDrawerOpen,
    setMobileActionsOpen,
    toggleLang,
    setCharsModalOpen,
    createNewChar,
    exportActiveJson,
    exportActiveMd,
    importJsonFile,
    requestPrint,
  } = useApp();

  const topbarRef = useRef<HTMLElement>(null);
  const actionsTriggerRef = useRef<HTMLButtonElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const fileMenuRef = useRef<HTMLDivElement>(null);
  const fileTriggerRef = useRef<HTMLButtonElement>(null);

  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [fileMenuOpen, setFileMenuOpen] = useState(false);

  const clsName = derived.cls ? I.tClassName(derived.cls) : "Sem Classe";
  const raceName = derived.race ? I.tRaceBaseName(derived.race) : "Sem Raça";

  const closeMobileActionsIfNeeded = () => {
    if (typeof window !== "undefined" && window.innerWidth <= 768) {
      setMobileActionsOpen(false);
    }
  };

  useEffect(() => {
    if (summaryDrawerOpen) {
      setThemeMenuOpen(false);
      setFileMenuOpen(false);
      setMobileActionsOpen(false);
    }
  }, [summaryDrawerOpen, setMobileActionsOpen]);

  useEffect(() => {
    if (!mobileActionsOpen || typeof document === "undefined") return;

    const onPointerDown = (e: PointerEvent) => {
      if (topbarRef.current && !topbarRef.current.contains(e.target as Node)) {
        setMobileActionsOpen(false);
        setThemeMenuOpen(false);
        setFileMenuOpen(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !themeMenuOpen && !fileMenuOpen) {
        setMobileActionsOpen(false);
        actionsTriggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileActionsOpen, themeMenuOpen, fileMenuOpen, setMobileActionsOpen]);

  useEffect(() => {
    if (!fileMenuOpen || typeof document === "undefined") return;

    const onPointerDown = (e: PointerEvent) => {
      if (fileMenuRef.current && !fileMenuRef.current.contains(e.target as Node)) {
        setFileMenuOpen(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setFileMenuOpen(false);
        fileTriggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [fileMenuOpen]);

  return (
    <header ref={topbarRef} className="topbar no-print">
      <div className="topbar-left">
        <div className="topbar-brand">
          <div className="brand-emblem" aria-hidden="true">
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinejoin="round"
            >
              <polygon points="12 2 21 7.2 21 16.8 12 22 3 16.8 3 7.2" />
              <polygon points="12 6.2 17.5 15.5 6.5 15.5" />
              <line x1="12" y1="2" x2="12" y2="6.2" />
              <line x1="21" y1="16.8" x2="17.5" y2="15.5" />
              <line x1="3" y1="16.8" x2="6.5" y2="15.5" />
            </svg>
          </div>
          <div className="brand-copy">
            <h1>Forja de Fichas</h1>
            <span className="brand-sub">
              {IS_OFFICIAL_ONLY
                ? "D&D 5e \u00b7 Regras Oficiais 2014"
                : "D&D 5e \u00b7 Regras 2014"}
            </span>
          </div>
        </div>

        <span className="topbar-divider" aria-hidden="true" />

        <button
          type="button"
          className="topbar-active-char"
          id="topbar-char-badge"
          title="Abrir lista de fichas salvas"
          onClick={() => setCharsModalOpen(true)}
        >
          <strong className="topbar-char-name">{activeChar.name || "Sem Nome"}</strong>
          <span className="badge badge-gold">Nv. {activeChar.level}</span>
          <span className="text-secondary topbar-char-meta">
            {raceName} &middot; {clsName}
          </span>
        </button>
      </div>

      <div className="topbar-mobile-controls">
        <button
          type="button"
          className="btn btn-secondary btn-sm summary-toggle-btn"
          id="btn-toggle-summary"
          aria-expanded={summaryDrawerOpen}
          aria-controls="sidebar-summary"
          onClick={() => {
            const next = !summaryDrawerOpen;
            if (next) setMobileActionsOpen(false);
            setSummaryDrawerOpen(next);
          }}
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          <span>Resumo</span>
        </button>
        <button
          ref={actionsTriggerRef}
          type="button"
          className={`btn btn-secondary btn-sm actions-toggle-btn${mobileActionsOpen ? " is-open" : ""}`}
          id="btn-toggle-actions"
          aria-expanded={mobileActionsOpen}
          aria-controls="topbar-actions"
          onClick={() => {
            const next = !mobileActionsOpen;
            if (next) {
              setSummaryDrawerOpen(false);
            } else {
              setThemeMenuOpen(false);
              setFileMenuOpen(false);
            }
            setMobileActionsOpen(next);
          }}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {mobileActionsOpen ? (
              <>
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </>
            ) : (
              <>
                <line x1="3" y1="7" x2="21" y2="7" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="17" x2="21" y2="17" />
              </>
            )}
          </svg>
          <span>{mobileActionsOpen ? "Fechar" : "Menu"}</span>
        </button>
      </div>

      <div className={`topbar-actions${mobileActionsOpen ? " open" : ""}`} id="topbar-actions">
        <ThemeSwitcher
          open={themeMenuOpen}
          onOpenChange={(next) => {
            setThemeMenuOpen(next);
            if (next) setFileMenuOpen(false);
          }}
          onSelectComplete={closeMobileActionsIfNeeded}
        />

        <button
          type="button"
          className="btn btn-secondary"
          id="btn-toggle-lang"
          title="Trocar idioma de Raças, Classes e Antecedentes (PT-BR / EN)"
          onClick={() => {
            toggleLang();
            closeMobileActionsIfNeeded();
          }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M2 12h20" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
          <span className="lang-label">{lang === "pt" ? "PT-BR" : "EN"}</span>
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          id="btn-my-chars"
          title="Gerenciar fichas salvas"
          onClick={() => {
            setCharsModalOpen(true);
            setFileMenuOpen(false);
            setThemeMenuOpen(false);
            closeMobileActionsIfNeeded();
          }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          </svg>
          <span>Fichas</span>
          <span className="count-pill">{store.characters.length}</span>
        </button>

        <div className="popover-anchor file-menu-anchor" ref={fileMenuRef}>
          <button
            ref={fileTriggerRef}
            type="button"
            className={`btn btn-secondary file-trigger-btn${fileMenuOpen ? " is-open" : ""}`}
            id="btn-file-menu"
            title="Criar, importar ou exportar fichas"
            aria-expanded={fileMenuOpen}
            aria-controls="file-menu-popover"
            onClick={() => {
              const next = !fileMenuOpen;
              setFileMenuOpen(next);
              if (next) setThemeMenuOpen(false);
            }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
            <span>Arquivo</span>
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
            id="file-menu-popover"
            className={`popover-panel file-popover${fileMenuOpen ? " open" : ""}`}
            hidden={!fileMenuOpen}
            aria-label="Ações de arquivo da ficha"
          >
            <button
              type="button"
              className="file-menu-item file-menu-item-accent"
              id="btn-new-char"
              title="Criar nova ficha em branco"
              onClick={() => {
                createNewChar();
                setFileMenuOpen(false);
                closeMobileActionsIfNeeded();
              }}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              <span>Nova Ficha</span>
            </button>

            <div className="popover-divider" aria-hidden="true" />

            <button
              type="button"
              className="file-menu-item"
              id="btn-export-json"
              title="Baixar ficha em JSON"
              onClick={() => {
                exportActiveJson();
                setFileMenuOpen(false);
                closeMobileActionsIfNeeded();
              }}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>Exportar JSON</span>
            </button>

            <button
              type="button"
              className="file-menu-item"
              id="btn-export-md"
              title="Baixar ficha em Markdown (.md)"
              onClick={() => {
                exportActiveMd();
                setFileMenuOpen(false);
                closeMobileActionsIfNeeded();
              }}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
              <span>Exportar Markdown (.md)</span>
            </button>

            <label
              className="file-menu-item file-btn"
              title="Importar ficha de arquivo JSON"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  importInputRef.current?.click();
                }
              }}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              <span>Importar JSON</span>
              <input
                ref={importInputRef}
                type="file"
                id="input-import-json"
                accept=".json,application/json"
                hidden
                onChange={(e) => {
                  importJsonFile(e.target.files?.[0]);
                  e.target.value = "";
                  setFileMenuOpen(false);
                  closeMobileActionsIfNeeded();
                }}
              />
            </label>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          id="btn-print"
          title="Imprimir ou salvar em PDF"
          onClick={() => {
            requestPrint();
            setFileMenuOpen(false);
            setThemeMenuOpen(false);
            closeMobileActionsIfNeeded();
          }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="6 9 6 2 18 2 18 9" />
            <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
            <rect x="6" y="14" width="12" height="8" />
          </svg>
          <span>Imprimir / PDF</span>
        </button>
      </div>
    </header>
  );
}
