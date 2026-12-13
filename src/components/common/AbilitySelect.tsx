import { ABILITY_LABELS } from "../../domain/rules";
import type { AbilityKey } from "../../types/dnd";

interface AbilitySelectProps {
  value: string;
  allowedKeys: AbilityKey[];
  isDuplicate?: boolean;
  onChange: (val: AbilityKey | "") => void;
  ariaLabel?: string;
  dataAsiSlot?: string;
}

export function AbilitySelect({
  value,
  allowedKeys,
  isDuplicate = false,
  onChange,
  ariaLabel,
  dataAsiSlot,
}: AbilitySelectProps) {
  return (
    <select
      className={isDuplicate ? "select-duplicate" : undefined}
      value={value}
      aria-label={ariaLabel}
      data-asi-slot={dataAsiSlot}
      onChange={(e) => onChange(e.target.value as AbilityKey | "")}
    >
      <option value="">-- Escolher --</option>
      {allowedKeys.map((k) => (
        <option key={k} value={k}>
          {ABILITY_LABELS[k]?.pt || k.toUpperCase()} ({ABILITY_LABELS[k]?.short || k.toUpperCase()})
        </option>
      ))}
    </select>
  );
}
