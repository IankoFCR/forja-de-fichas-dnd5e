import { useApp } from "../../context/AppContext";
import { WIZARD_STEPS } from "../../domain/wizardHelpers";
import { FinalSheet } from "../sheet/FinalSheet";
import { Step1Concept } from "./Step1Concept";
import { Step2Race } from "./Step2Race";
import { Step3Class } from "./Step3Class";
import { Step4Background } from "./Step4Background";
import { Step5AbilitiesHp } from "./Step5AbilitiesHp";
import { Step6Proficiencies } from "./Step6Proficiencies";
import { Step7Equipment } from "./Step7Equipment";
import { Step8Spells } from "./Step8Spells";
import { Step9Personality } from "./Step9Personality";

export function WizardStepContent({ stepId }: { stepId: number }) {
  switch (stepId) {
    case 1:
      return <Step1Concept />;
    case 2:
      return <Step2Race />;
    case 3:
      return <Step3Class />;
    case 4:
      return <Step4Background />;
    case 5:
      return <Step5AbilitiesHp />;
    case 6:
      return <Step6Proficiencies />;
    case 7:
      return <Step7Equipment />;
    case 8:
      return <Step8Spells />;
    case 9:
      return <Step9Personality />;
    case 10:
      return <FinalSheet />;
    default:
      return <Step1Concept />;
  }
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
        <WizardStepContent stepId={currentStep} />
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
