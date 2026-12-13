import { useApp } from "../../context/AppContext";
import * as R from "../../domain/rules";
import { WIZARD_STEPS } from "../../domain/wizardHelpers";

export function StepperSidebar() {
  const { activeChar, derived, currentStep, setStep } = useApp();

  const completedCount = WIZARD_STEPS.filter((st) =>
    R.isStepCompleted(st.id, activeChar, derived)
  ).length;
  const pct = Math.round((completedCount / WIZARD_STEPS.length) * 100);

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
      <nav id="stepper-nav" className="stepper-list">
        {WIZARD_STEPS.map((st) => {
          const active = st.id === currentStep;
          const done = !active && R.isStepCompleted(st.id, activeChar, derived);
          return (
            <button
              key={st.id}
              type="button"
              className={`step-btn${active ? " active" : ""}${done ? " completed" : ""}`}
              data-goto-step={st.id}
              onClick={() => setStep(st.id)}
            >
              <span className="step-num">{done ? "✓" : st.id}</span>
              <span>{st.title}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
