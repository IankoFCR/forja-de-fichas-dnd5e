import type { CharacterSessionState, DerivedCharacter, HitDiePool } from "../types/dnd";
import { createDefaultSessionState } from "./state";

export type RollMode = "normal" | "advantage" | "disadvantage";

export interface DiceRollResult {
  id: string;
  timestamp: number;
  label: string;
  kind: "d20" | "damage";
  mode?: RollMode;
  d20Rolls?: number[];
  chosenD20?: number;
  modifier?: number;
  formula?: string;
  diceRolls?: number[];
  total: number;
  isCrit?: boolean;
  isFumble?: boolean;
}

export interface ShortRestOutcome {
  session: CharacterSessionState;
  hpRecovered: number;
  diceSpentCount: number;
  rollsDetail: Array<{ hd: number; roll: number; conMod: number; healed: number }>;
}

/**
 * Normalizes a potentially undefined session object and clamps currentHp to [0, maxHp].
 */
export function resolveSession(
  session: CharacterSessionState | undefined,
  maxHp: number
): CharacterSessionState & { effectiveHp: number } {
  const base = createDefaultSessionState();
  const s: CharacterSessionState = session
    ? {
        currentHp: session.currentHp ?? null,
        tempHp: Math.max(0, Math.floor(Number(session.tempHp) || 0)),
        hitDiceSpent: { ...(session.hitDiceSpent || {}) },
        deathSaves: {
          successes: Math.max(0, Math.min(3, Math.floor(Number(session.deathSaves?.successes) || 0))),
          failures: Math.max(0, Math.min(3, Math.floor(Number(session.deathSaves?.failures) || 0))),
        },
        spellSlotsSpent: { ...(session.spellSlotsSpent || {}) },
        pactSlotsSpent: Math.max(0, Math.floor(Number(session.pactSlotsSpent) || 0)),
      }
    : base;

  const safeMax = Math.max(0, Math.floor(maxHp));
  const rawHp = s.currentHp === null ? safeMax : Math.floor(s.currentHp);
  const effectiveHp = Math.max(0, Math.min(safeMax, rawHp));

  return {
    ...s,
    effectiveHp,
  };
}

/**
 * Applies damage to tempHp first, then to currentHp (clamped at 0).
 */
export function applyDamage(
  session: CharacterSessionState | undefined,
  maxHp: number,
  amount: number
): CharacterSessionState {
  const dmg = Math.max(0, Math.floor(Number(amount) || 0));
  const resolved = resolveSession(session, maxHp);
  if (dmg === 0) return stripEffective(resolved);

  const absorbedByTemp = Math.min(resolved.tempHp, dmg);
  const remainingDmg = dmg - absorbedByTemp;
  const nextTemp = resolved.tempHp - absorbedByTemp;
  const nextHp = Math.max(0, resolved.effectiveHp - remainingDmg);

  return {
    ...stripEffective(resolved),
    currentHp: nextHp,
    tempHp: nextTemp,
  };
}

/**
 * Applies healing to currentHp up to maxHp. Resets death saves if recovering from 0 HP.
 */
export function applyHealing(
  session: CharacterSessionState | undefined,
  maxHp: number,
  amount: number
): CharacterSessionState {
  const heal = Math.max(0, Math.floor(Number(amount) || 0));
  const resolved = resolveSession(session, maxHp);
  if (heal === 0) return stripEffective(resolved);

  const safeMax = Math.max(0, Math.floor(maxHp));
  const nextHp = Math.min(safeMax, resolved.effectiveHp + heal);
  const resetSaves = resolved.effectiveHp === 0 && nextHp > 0;

  return {
    ...stripEffective(resolved),
    currentHp: nextHp,
    deathSaves: resetSaves ? { successes: 0, failures: 0 } : resolved.deathSaves,
  };
}

export function setCurrentHp(
  session: CharacterSessionState | undefined,
  maxHp: number,
  value: number
): CharacterSessionState {
  const resolved = resolveSession(session, maxHp);
  const safeMax = Math.max(0, Math.floor(maxHp));
  const nextHp = Math.max(0, Math.min(safeMax, Math.floor(Number(value) || 0)));
  return {
    ...stripEffective(resolved),
    currentHp: nextHp,
  };
}

export function setTempHp(
  session: CharacterSessionState | undefined,
  maxHp: number,
  value: number
): CharacterSessionState {
  const resolved = resolveSession(session, maxHp);
  const nextTemp = Math.max(0, Math.floor(Number(value) || 0));
  return {
    ...stripEffective(resolved),
    tempHp: nextTemp,
  };
}

export function toggleDeathSave(
  session: CharacterSessionState | undefined,
  maxHp: number,
  kind: "successes" | "failures",
  index: number
): CharacterSessionState {
  const resolved = resolveSession(session, maxHp);
  const current = resolved.deathSaves[kind];
  const nextVal = current >= index ? index - 1 : index;
  return {
    ...stripEffective(resolved),
    deathSaves: {
      ...resolved.deathSaves,
      [kind]: Math.max(0, Math.min(3, nextVal)),
    },
  };
}

export function resetDeathSaves(
  session: CharacterSessionState | undefined,
  maxHp: number
): CharacterSessionState {
  const resolved = resolveSession(session, maxHp);
  return {
    ...stripEffective(resolved),
    deathSaves: { successes: 0, failures: 0 },
  };
}

/**
 * Toggles a 1-based slot checkbox for a spell circle (1..9).
 */
export function toggleSpellSlot(
  session: CharacterSessionState | undefined,
  maxHp: number,
  level: number,
  slotIndex: number,
  maxSlots: number
): CharacterSessionState {
  const resolved = resolveSession(session, maxHp);
  const key = String(level);
  const current = Math.min(maxSlots, resolved.spellSlotsSpent[key] || 0);
  const nextSpent = current >= slotIndex ? slotIndex - 1 : slotIndex;
  const nextMap = { ...resolved.spellSlotsSpent };
  if (nextSpent <= 0) {
    delete nextMap[key];
  } else {
    nextMap[key] = Math.min(maxSlots, nextSpent);
  }
  return {
    ...stripEffective(resolved),
    spellSlotsSpent: nextMap,
  };
}

/**
 * Toggles a 1-based Pact Slot checkbox.
 */
export function togglePactSlot(
  session: CharacterSessionState | undefined,
  maxHp: number,
  slotIndex: number,
  maxSlots: number
): CharacterSessionState {
  const resolved = resolveSession(session, maxHp);
  const current = Math.min(maxSlots, resolved.pactSlotsSpent || 0);
  const nextSpent = current >= slotIndex ? slotIndex - 1 : slotIndex;
  return {
    ...stripEffective(resolved),
    pactSlotsSpent: Math.max(0, Math.min(maxSlots, nextSpent)),
  };
}

/**
 * Toggles a 1-based hit die checkbox for a given die size (e.g. 8 for d8).
 */
export function toggleHitDieSpent(
  session: CharacterSessionState | undefined,
  maxHp: number,
  hd: number,
  dieIndex: number,
  maxCount: number
): CharacterSessionState {
  const resolved = resolveSession(session, maxHp);
  const key = String(hd);
  const current = Math.min(maxCount, resolved.hitDiceSpent[key] || 0);
  const nextSpent = current >= dieIndex ? dieIndex - 1 : dieIndex;
  const nextMap = { ...resolved.hitDiceSpent };
  if (nextSpent <= 0) {
    delete nextMap[key];
  } else {
    nextMap[key] = Math.min(maxCount, nextSpent);
  }
  return {
    ...stripEffective(resolved),
    hitDiceSpent: nextMap,
  };
}

/**
 * Applies a Short Rest: spends selected Hit Dice (rolling 1d<hd> + CON mod, min 1 HP per die),
 * heals currentHp up to maxHp, and restores all Pact Slots.
 */
export function applyShortRest(
  session: CharacterSessionState | undefined,
  derived: Pick<DerivedCharacter, "maxHp" | "hitDice" | "abilities">,
  diceToSpend: Record<number, number>,
  rng: () => number = Math.random
): ShortRestOutcome {
  const resolved = resolveSession(session, derived.maxHp);
  const conMod = derived.abilities.con.mod;
  const nextHitDiceSpent = { ...resolved.hitDiceSpent };
  const rollsDetail: ShortRestOutcome["rollsDetail"] = [];
  let totalHealed = 0;
  let diceSpentCount = 0;

  for (const pool of derived.hitDice) {
    const key = String(pool.hd);
    const alreadySpent = Math.min(pool.count, nextHitDiceSpent[key] || 0);
    const available = Math.max(0, pool.count - alreadySpent);
    const requested = Math.max(0, Math.floor(Number(diceToSpend[pool.hd]) || 0));
    const toSpend = Math.min(available, requested);

    if (toSpend > 0) {
      nextHitDiceSpent[key] = alreadySpent + toSpend;
      diceSpentCount += toSpend;
      for (let i = 0; i < toSpend; i += 1) {
        const roll = rollDie(pool.hd, rng);
        const healed = Math.max(1, roll + conMod);
        totalHealed += healed;
        rollsDetail.push({ hd: pool.hd, roll, conMod, healed });
      }
    }
  }

  const prevHp = resolved.effectiveHp;
  const nextHp = Math.min(Math.max(0, derived.maxHp), prevHp + totalHealed);
  const hpRecovered = Math.max(0, nextHp - prevHp);
  const resetSaves = prevHp === 0 && nextHp > 0;

  return {
    session: {
      ...stripEffective(resolved),
      currentHp: nextHp,
      hitDiceSpent: nextHitDiceSpent,
      pactSlotsSpent: 0,
      deathSaves: resetSaves ? { successes: 0, failures: 0 } : resolved.deathSaves,
    },
    hpRecovered,
    diceSpentCount,
    rollsDetail,
  };
}

/**
 * Applies a Long Rest: restores full HP, clears tempHP, spell slots, pact slots, death saves,
 * and recovers half of total Hit Dice (rounded down, minimum 1).
 */
export function applyLongRest(
  session: CharacterSessionState | undefined,
  derived: Pick<DerivedCharacter, "maxHp" | "hitDice">
): CharacterSessionState {
  const resolved = resolveSession(session, derived.maxHp);
  const totalHitDice = derived.hitDice.reduce((acc, p) => acc + p.count, 0);
  let toRecover = totalHitDice > 0 ? Math.max(1, Math.floor(totalHitDice / 2)) : 0;

  const nextHitDiceSpent: Record<string, number> = {};
  // Recover largest hit dice first
  const sortedPools: HitDiePool[] = [...derived.hitDice].sort((a, b) => b.hd - a.hd);
  for (const pool of sortedPools) {
    const key = String(pool.hd);
    const spent = Math.min(pool.count, resolved.hitDiceSpent[key] || 0);
    if (spent <= 0) continue;
    const recovered = Math.min(spent, toRecover);
    const remaining = spent - recovered;
    toRecover -= recovered;
    if (remaining > 0) {
      nextHitDiceSpent[key] = remaining;
    }
  }

  return {
    currentHp: Math.max(0, Math.floor(derived.maxHp)),
    tempHp: 0,
    hitDiceSpent: nextHitDiceSpent,
    deathSaves: { successes: 0, failures: 0 },
    spellSlotsSpent: {},
    pactSlotsSpent: 0,
  };
}

export function rollDie(sides: number, rng: () => number = Math.random): number {
  const s = Math.max(1, Math.floor(sides));
  return Math.floor(rng() * s) + 1;
}

/**
 * Rolls 1d20 + bonus (or 2d20 keeping highest/lowest for advantage/disadvantage).
 */
export function rollD20Check(
  label: string,
  bonus: number,
  mode: RollMode = "normal",
  rng: () => number = Math.random
): DiceRollResult {
  const d1 = rollDie(20, rng);
  const d2 = mode === "normal" ? null : rollDie(20, rng);
  const d20Rolls = d2 === null ? [d1] : [d1, d2];
  const chosenD20 =
    mode === "advantage"
      ? Math.max(d1, d2!)
      : mode === "disadvantage"
        ? Math.min(d1, d2!)
        : d1;

  return {
    id: `roll_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: Date.now(),
    label,
    kind: "d20",
    mode,
    d20Rolls,
    chosenD20,
    modifier: bonus,
    total: chosenD20 + bonus,
    isCrit: chosenD20 === 20,
    isFumble: chosenD20 === 1,
  };
}

/**
 * Parses and rolls a D&D damage expression such as "1d8+3 Cortante" or "2d6 + 1d4 + 2".
 */
export function rollDamageExpression(
  label: string,
  dmgStr: string,
  rng: () => number = Math.random
): DiceRollResult {
  const cleaned = (dmgStr || "").replace(/,/g, ".");
  const normalized = cleaned.replace(/\s+/g, "");
  const tokens = normalized.match(/[+-]?(?:\d+d\d+|\d+)/gi) || [];

  const diceRolls: number[] = [];
  let flatMod = 0;
  let total = 0;
  const formulaParts: string[] = [];

  for (const tok of tokens) {
    const diceMatch = tok.match(/^([+-]?)(\d+)d(\d+)$/i);
    if (diceMatch) {
      const sign = diceMatch[1] === "-" ? -1 : 1;
      const count = Math.min(50, Math.max(1, parseInt(diceMatch[2], 10)));
      const sides = Math.max(1, parseInt(diceMatch[3], 10));
      formulaParts.push(tok);
      for (let i = 0; i < count; i += 1) {
        const r = rollDie(sides, rng) * sign;
        diceRolls.push(r);
        total += r;
      }
      continue;
    }
    const flatMatch = tok.match(/^([+-]?\d+)$/);
    if (flatMatch) {
      const val = parseInt(flatMatch[1], 10);
      flatMod += val;
      total += val;
      formulaParts.push(tok);
    }
  }

  return {
    id: `roll_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: Date.now(),
    label,
    kind: "damage",
    formula: formulaParts.join("") || dmgStr,
    diceRolls,
    modifier: flatMod,
    total,
  };
}

function stripEffective(
  resolved: CharacterSessionState & { effectiveHp: number }
): CharacterSessionState {
  const { effectiveHp: _ignored, ...rest } = resolved;
  return rest;
}
