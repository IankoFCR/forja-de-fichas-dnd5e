import { getBookName } from "../../domain/rules";

export function BookBadge({
  source,
  extraClass = "",
}: {
  source: string;
  extraClass?: string;
}) {
  const full = getBookName(source);
  const hasTip = Boolean(full && full !== source);
  const cls = ["badge", extraClass].filter(Boolean).join(" ");
  return (
    <span
      className={cls}
      data-tooltip={hasTip ? full : undefined}
      aria-label={hasTip ? `${source} — ${full}` : undefined}
    >
      {source}
    </span>
  );
}

export function BookTag({ source }: { source: string }) {
  const full = getBookName(source);
  const hasTip = Boolean(full && full !== source);
  if (!hasTip) {
    return <>{source}</>;
  }
  return (
    <span
      className="book-tag"
      data-tooltip={full}
      aria-label={`${source} — ${full}`}
    >
      {source}
    </span>
  );
}
