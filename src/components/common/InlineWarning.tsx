export function InlineWarning({
  message,
  amber = false,
}: {
  message?: string | null;
  amber?: boolean;
}) {
  if (!message) return null;
  return (
    <div className={`inline-warning${amber ? " warn-amber" : ""}`}>
      ⚠ {message}
    </div>
  );
}
