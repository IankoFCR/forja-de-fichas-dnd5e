import { useEffect, useRef } from "react";
import { useApp } from "../../context/AppContext";
import * as R from "../../domain/rules";
import { formatClassesLabel, formatRaceDisplayLabel } from "../../domain/wizardHelpers";
import * as I from "../../i18n";

export function SummarySidebar() {
  const {
    activeChar,
    derived,
    currentStep,
    summaryDrawerOpen,
    setStep,
    setSummaryDrawerOpen,
  } = useApp();

  const asideRef = useRef<HTMLElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const quickBarRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const prevOpenRef = useRef(summaryDrawerOpen);

  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    const mq = window.matchMedia("(max-width: 1180px)");

    const syncInert = () => {
      const aside = asideRef.current;
      if (!aside) return;
      const setBgInert = (isInert: boolean) => {
        document.querySelector(".topbar")?.toggleAttribute("inert", isInert);
        document.querySelector(".sidebar-stepper")?.toggleAttribute("inert", isInert);
        document.getElementById("main-content")?.toggleAttribute("inert", isInert);
        document.getElementById("summary-quick-bar")?.toggleAttribute("inert", isInert);
      };

      if (mq.matches) {
        aside.inert = !summaryDrawerOpen;
        setBgInert(summaryDrawerOpen);
      } else {
        if (summaryDrawerOpen) setSummaryDrawerOpen(false);
        aside.inert = false;
        setBgInert(false);
      }
    };

    syncInert();
    mq.addEventListener("change", syncInert);
    return () => {
      mq.removeEventListener("change", syncInert);
    };
  }, [summaryDrawerOpen, setSummaryDrawerOpen]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 1180px)");
    if (mq.matches) {
      if (summaryDrawerOpen && !prevOpenRef.current) {
        openerRef.current =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
        closeBtnRef.current?.focus();
      } else if (!summaryDrawerOpen && prevOpenRef.current) {
        const target =
          openerRef.current && document.contains(openerRef.current)
            ? openerRef.current
            : document.getElementById("btn-toggle-summary");
        target?.focus();
      }
    }
    prevOpenRef.current = summaryDrawerOpen;
  }, [summaryDrawerOpen]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && summaryDrawerOpen) {
        setSummaryDrawerOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [summaryDrawerOpen, setSummaryDrawerOpen]);

  const sc = derived.spellcasting;
  const raceDisplay = formatRaceDisplayLabel(activeChar, derived, "Escolha uma Raça");
  const classesDisplay = formatClassesLabel(derived, activeChar.level, "Escolha uma Classe");
  const casters = sc.casters || [];

  return (
    <>
      <aside
        ref={asideRef}
        className={`sidebar-summary no-print${summaryDrawerOpen ? " open" : ""}`}
        id="sidebar-summary"
        aria-label="Resumo em tempo real"
      >
        <div className="summary-sheet-handle" aria-hidden="true" />
        <div className="summary-drawer-header">
          <strong>Resumo da Ficha</strong>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn-icon"
            id="btn-close-summary"
            aria-label="Fechar resumo"
            onClick={() => setSummaryDrawerOpen(false)}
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
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="summary-card summary-identity-card">
          <div className="summary-title">Dossiê do Personagem</div>
          <div className="summary-char-name">{activeChar.name || "Sem Nome"}</div>
          <div className="summary-char-sub">
            Nível {activeChar.level} &middot; {raceDisplay}
            <br />
            {classesDisplay}
          </div>
          <div className="summary-kv-grid">
            <div className="summary-stat">
              <div className="val">{derived.maxHp}</div>
              <div className="lbl">PV Máx</div>
            </div>
            <div className="summary-stat">
              <div className="val">{derived.ac}</div>
              <div className="lbl">CA</div>
            </div>
            <div className="summary-stat">
              <div className="val">{R.formatMod(derived.profBonus)}</div>
              <div className="lbl">Proficiência</div>
            </div>
            <div className="summary-stat">
              <div className="val">{I.tSpeedNum(derived.speed)}</div>
              <div className="lbl">Desloc.</div>
            </div>
          </div>
        </div>

        <div className="summary-card">
          <div className="summary-title">Atributos</div>
          <div className="summary-abilities">
            {R.ABILITY_KEYS.map((k) => {
              const ab = derived.abilities[k];
              return (
                <div className="ab-mini" key={k}>
                  <div className="ab-name">{R.ABILITY_LABELS[k].short}</div>
                  <div className="ab-mod">{R.formatMod(ab.mod)}</div>
                  <div className="ab-score">{ab.total}</div>
                </div>
              );
            })}
          </div>
        </div>

        {sc.enabled && (
          <div className="summary-card">
            <div className="summary-title">Conjuração</div>
            {casters.length > 1 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "12px" }}>
                {casters.map((c) => {
                  const clsObj = R.getClassById(c.classId);
                  return (
                    <div key={c.classId} className="sheet-line-row">
                      <span>{clsObj ? I.tClassName(clsObj) : c.className}</span>
                      <strong>
                        CD {c.saveDC} • {R.formatMod(c.attackBonus)}
                      </strong>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="summary-kv-grid">
                <div className="summary-stat">
                  <div className="val">{sc.saveDC}</div>
                  <div className="lbl">CD Magia</div>
                </div>
                <div className="summary-stat">
                  <div className="val">
                    {sc.attackBonus !== null ? R.formatMod(sc.attackBonus) : "-"}
                  </div>
                  <div className="lbl">Ataque</div>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="summary-card">
          <div className="summary-title">Percepção &amp; Iniciativa</div>
          <div className="sheet-line-row">
            <span>Iniciativa</span>
            <strong>{R.formatMod(derived.initiative)}</strong>
          </div>
          <div className="sheet-line-row">
            <span>Percepção Passiva</span>
            <strong>{derived.skills.passivePerception}</strong>
          </div>
          <div className="sheet-line-row">
            <span>Dado de Vida</span>
            <strong>{derived.hitDiceDisplay || `${activeChar.level}d${derived.cls?.hd || 8}`}</strong>
          </div>
        </div>

        {currentStep !== 10 && (
          <button
            type="button"
            className="btn btn-secondary summary-sheet-cta"
            id="btn-summary-sheet"
            onClick={() => {
              setStep(10);
              setSummaryDrawerOpen(false);
              if (typeof window !== "undefined") {
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
          >
            Ver Ficha Final &rarr;
          </button>
        )}
      </aside>
      <div
        className={`drawer-backdrop no-print${summaryDrawerOpen ? "" : " hidden"}`}
        id="summary-backdrop"
        onClick={() => setSummaryDrawerOpen(false)}
      />

      <button
        ref={quickBarRef}
        type="button"
        className="summary-quick-bar no-print"
        id="summary-quick-bar"
        aria-expanded={summaryDrawerOpen}
        aria-controls="sidebar-summary"
        aria-label={`Abrir resumo completo: PV ${derived.maxHp}, CA ${derived.ac}, Iniciativa ${R.formatMod(derived.initiative)}, Percepção Passiva ${derived.skills.passivePerception}`}
        onClick={() => setSummaryDrawerOpen(!summaryDrawerOpen)}
      >
        <span className="summary-quick-stats">
          <span className="summary-quick-pill">
            <span className="summary-quick-lbl">PV</span>
            <strong className="summary-quick-val">{derived.maxHp}</strong>
          </span>
          <span className="summary-quick-pill">
            <span className="summary-quick-lbl">CA</span>
            <strong className="summary-quick-val">{derived.ac}</strong>
          </span>
          <span className="summary-quick-pill">
            <span className="summary-quick-lbl">Inic.</span>
            <strong className="summary-quick-val">{R.formatMod(derived.initiative)}</strong>
          </span>
          <span className="summary-quick-pill">
            <span className="summary-quick-lbl">PP</span>
            <strong className="summary-quick-val">{derived.skills.passivePerception}</strong>
          </span>
        </span>
        <span className="summary-quick-cta" aria-hidden="true">
          <span>Resumo</span>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="18 15 12 9 6 15" />
          </svg>
        </span>
      </button>
    </>
  );
}
