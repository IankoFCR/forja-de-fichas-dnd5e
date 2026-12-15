import { useEffect, useRef } from "react";
import { useApp } from "../../context/AppContext";
import * as R from "../../domain/rules";
import { WIZARD_STEPS } from "../../domain/wizardHelpers";

export function StepperSidebar() {
  const { activeChar, derived, currentStep, setStep } = useApp();
  const navRef = useRef<HTMLElement>(null);
  const activeBtnRef = useRef<HTMLButtonElement>(null);

  const completedCount = WIZARD_STEPS.filter((st) =>
    R.isStepCompleted(st.id, activeChar, derived)
  ).length;
  const pct = Math.round((completedCount / WIZARD_STEPS.length) * 100);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!window.matchMedia("(max-width: 820px)").matches) return;
    const nav = navRef.current;
    const btn = activeBtnRef.current;
    if (!nav || !btn || typeof nav.scrollTo !== "function") return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const targetLeft = Math.max(0, btn.offsetLeft - (nav.clientWidth - btn.offsetWidth) / 2);
    nav.scrollTo({ left: targetLeft, behavior: reducedMotion ? "auto" : "smooth" });
  }, [currentStep]);

  return (
    <aside className="sidebar-stepper no-print" aria-label="Etapas de criação">
      <div className="stepper-header">Etapas da Criação</div>
      <div className="stepper-progress" id="stepper-progress">
        <div className="stepper-progress-meta">
          <span>Progresso</span>
          <strong>
            {completedCount}/{WIZARD_STEPS.length}
          </strong>
        </div>
        <div className="stepper-progress-bar">
          <div className="stepper-progress-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <nav ref={navRef} id="stepper-nav" className="stepper-list">
        {WIZARD_STEPS.map((st) => {
          const active = st.id === currentStep;
          const done = !active && R.isStepCompleted(st.id, activeChar, derived);
          const stepCode = String(st.id).padStart(2, "0");
          return (
            <button
              key={st.id}
              ref={active ? activeBtnRef : undefined}
              type="button"
              className={`step-btn${active ? " active" : ""}${done ? " completed" : ""}`}
              data-goto-step={st.id}
              aria-current={active ? "step" : undefined}
              onClick={() => setStep(st.id)}
            >
              <span className="step-num" aria-hidden="true">
                {done ? (
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : (
                  stepCode
                )}
              </span>
              <span className="step-title">{st.title}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
