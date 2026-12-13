import { BookTooltipLayer } from "./components/common/BookTooltipLayer";
import { ToastContainer } from "./components/common/ToastContainer";
import { CharsModal } from "./components/layout/CharsModal";
import { StepperSidebar } from "./components/layout/StepperSidebar";
import { SummarySidebar } from "./components/layout/SummarySidebar";
import { Topbar } from "./components/layout/Topbar";
import { WizardContainer } from "./components/wizard/WizardContainer";
import { AppProvider } from "./context/AppContext";

export default function App() {
  return (
    <AppProvider>
      <BookTooltipLayer />
      <div className="app-shell">
        <a href="#main-content" className="skip-link visually-hidden no-print">
          Pular para o conteúdo principal
        </a>
        <Topbar />
        <div className="workspace">
          <StepperSidebar />
          <main className="main-content" id="main-content" tabIndex={-1}>
            <WizardContainer />
          </main>
          <SummarySidebar />
        </div>
      </div>
      <CharsModal />
      <ToastContainer />
    </AppProvider>
  );
}
