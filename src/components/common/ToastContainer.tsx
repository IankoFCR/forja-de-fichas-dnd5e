import { useApp } from "../../context/AppContext";

export function ToastContainer() {
  const { toasts } = useApp();
  return (
    <div
      className="toast-container no-print"
      id="toast-container"
      role="status"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={t.variant === "error" ? "toast toast-error" : "toast"}
          role={t.variant === "error" ? "alert" : undefined}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
