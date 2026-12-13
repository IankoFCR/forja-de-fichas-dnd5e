import { useApp } from "../../context/AppContext";
import { WIZARD_STEPS } from "../../domain/wizardHelpers";

function StepPlaceholder({ stepId, title }: { stepId: number; title: string }) {
  return (
    <div className="panel">
      <div className="panel-title">
        Etapa {stepId}: {title}
      </div>
      <p className="text-secondary">
        Componente desta etapa será conectado nas próximas etapas da migração.
      </p>
    </div>
  );
}

export function WizardContainer() {
  const { currentStep, setStep, requestPrint } = useApp();
  const stepDef = WIZARD_STEPS.find((s) => s.id === currentStep) || WIZARD_STEPS[0];

  const handleGoStep = (next: number) => {
    setStep(next);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="content-wrap">
      <div className="wizard-header no-print" id="wizard-header">
        <div>
          <div className="brand-sub" style={{ marginBottom: "2px" }}>
            Etapa {stepDef.id} de {WIZARD_STEPS.length}
          </div>
          <h2>{stepDef.title}</h2>
          <p>{stepDef.desc}</p>
        </div>
      </div>

      <div key={currentStep} className="wizard-body step-enter" id="wizard-body">
        <StepPlaceholder stepId={stepDef.id} title={stepDef.title} />
      </div>

      <div className="wizard-footer no-print" id="wizard-footer">
        <button
          type="button"
          className="btn btn-secondary"
          id="btn-prev-step"
          disabled={currentStep === 1}
          onClick={() => {
            if (currentStep > 1) handleGoStep(currentStep - 1);
          }}
        >
          ← Anterior
        </button>
        <div className="muted" style={{ fontSize: "12px" }}>
          Salvo automaticamente no navegador
        </div>
        {currentStep < WIZARD_STEPS.length ? (
          <button
            type="button"
            className="btn btn-primary"
            id="btn-next-step"
            onClick={() => {
              if (currentStep < WIZARD_STEPS.length) handleGoStep(currentStep + 1);
            }}
          >
            Próximo →
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            id="btn-footer-print"
            onClick={requestPrint}
          >
            Imprimir / PDF
          </button>
        )}
      </div>
    </div>
  );
}
