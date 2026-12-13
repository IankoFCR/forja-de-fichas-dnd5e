import { useRef } from "react";
import { useApp } from "../../context/AppContext";
import * as I from "../../i18n";

export function Topbar() {
  const {
    activeChar,
    derived,
    lang,
    theme,
    summaryDrawerOpen,
    mobileActionsOpen,
    setSummaryDrawerOpen,
    setMobileActionsOpen,
    toggleLang,
    toggleTheme,
    setCharsModalOpen,
    createNewChar,
    exportActiveJson,
    exportActiveMd,
    importJsonFile,
    requestPrint,
  } = useApp();

  const importInputRef = useRef<HTMLInputElement>(null);

  const clsName = derived.cls ? I.tClassName(derived.cls) : "Sem Classe";
  const raceName = derived.race ? I.tRaceBaseName(derived.race) : "Sem Raça";
  const isLight = theme === "light";

  const closeMobileActionsIfNeeded = () => {
    if (typeof window !== "undefined" && window.innerWidth <= 768) {
      setMobileActionsOpen(false);
    }
  };

  return (
    <header className="topbar no-print">
      <div className="topbar-brand">
        <div className="brand-emblem" aria-hidden="true">
          <svg
            width="20"
            height="20"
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
        <div>
          <h1>Forja de Fichas</h1>
          <span className="brand-sub">D&amp;D 5e &middot; Regras 2014</span>
        </div>
      </div>

      <div className="topbar-active-char" id="topbar-char-badge">
        <strong>{activeChar.name || "Sem Nome"}</strong>
        <span className="badge badge-gold">Nv. {activeChar.level}</span>
        <span className="text-secondary">
          {raceName} • {clsName}
        </span>
      </div>

      <div className="topbar-mobile-controls">
        <button
          type="button"
          className="btn btn-secondary btn-sm summary-toggle-btn"
          id="btn-toggle-summary"
          aria-expanded={summaryDrawerOpen}
          aria-controls="sidebar-summary"
          onClick={() => setSummaryDrawerOpen(!summaryDrawerOpen)}
        >
          Resumo
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm actions-toggle-btn"
          id="btn-toggle-actions"
          aria-expanded={mobileActionsOpen}
          aria-controls="topbar-actions"
          onClick={() => setMobileActionsOpen(!mobileActionsOpen)}
        >
          Menu
        </button>
      </div>

      <div className={`topbar-actions${mobileActionsOpen ? " open" : ""}`} id="topbar-actions">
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
          id="btn-toggle-theme"
          title="Alternar entre tema escuro e tema claro"
          aria-pressed={isLight}
          onClick={() => {
            toggleTheme();
            closeMobileActionsIfNeeded();
          }}
        >
          <span className="theme-icon" aria-hidden="true">
            {isLight ? "🌙" : "☀️"}
          </span>
          <span className="theme-label">{isLight ? "Tema Escuro" : "Tema Claro"}</span>
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          id="btn-my-chars"
          title="Gerenciar fichas salvas"
          onClick={() => {
            setCharsModalOpen(true);
            closeMobileActionsIfNeeded();
          }}
        >
          Minhas Fichas
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          id="btn-new-char"
          title="Criar nova ficha em branco"
          onClick={() => {
            createNewChar();
            closeMobileActionsIfNeeded();
          }}
        >
          + Nova Ficha
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          id="btn-export-json"
          title="Baixar ficha em JSON"
          onClick={() => {
            exportActiveJson();
            closeMobileActionsIfNeeded();
          }}
        >
          Exportar JSON
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          id="btn-export-md"
          title="Baixar ficha em Markdown (.md)"
          onClick={() => {
            exportActiveMd();
            closeMobileActionsIfNeeded();
          }}
        >
          Exportar MD
        </button>

        <label
          className="btn btn-secondary file-btn"
          title="Importar ficha de arquivo JSON"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              importInputRef.current?.click();
            }
          }}
        >
          Importar JSON
          <input
            ref={importInputRef}
            type="file"
            id="input-import-json"
            accept=".json,application/json"
            hidden
            onChange={(e) => {
              importJsonFile(e.target.files?.[0]);
              e.target.value = "";
              closeMobileActionsIfNeeded();
            }}
          />
        </label>

        <button
          type="button"
          className="btn btn-primary"
          id="btn-print"
          title="Imprimir ou salvar em PDF"
          onClick={() => {
            requestPrint();
            closeMobileActionsIfNeeded();
          }}
        >
          Imprimir / PDF
        </button>
      </div>
    </header>
  );
}
