import type { Character, CharacterStore } from "../types/dnd";

export const STORAGE_KEY = "dnd5e_sheet_creator_v1";
export const SCHEMA_VERSION = 1;

export function generateId(): string {
  return "char_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
}

export function createDefaultCharacter(overrides: Partial<Character> = {}): Character {
  return {
    id: generateId(),
    updatedAt: Date.now(),
    name: "Novo Aventureiro",
    playerName: "",
    level: 1,
    alignment: "Neutral Good",
    sourceFilter: "ALL",
    raceId: "",
    useTashaAbility: false,
    tashaMode: "2_1",
    tashaPicks: { plus2: "", plus1a: "", plus1b: "", plus1c: "" },
    tashaBonuses: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
    raceChoiceBonuses: [],
    raceSkillChoices: [],
    raceLanguageChoices: [],
    classId: "",
    subclassId: "",
    subclassChoices: {},
    asiChoices: {},
    backgroundId: "",
    abilityMethod: "pointbuy",
    baseAbilities: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
    standardAssignments: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
    rolledPool: [],
    rolledAssignments: { str: null, dex: null, con: null, int: null, wis: null, cha: null },
    skillProficiencies: [],
    skillExpertise: [],
    weaponMasteries: [],
    languages: [],
    extraLanguages: [],
    toolProficiencies: [],
    extraTools: [],
    startingGearMode: "equipment",
    startingGearChoices: {},
    startingGearSubPicks: {},
    lastWealthRoll: null,
    lastDmgWealthRoll: null,
    equipment: [],
    currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 },
    spells: [],
    bonusSpells: [],
    hpMethod: "average",
    hpRolls: {},
    hpOverride: null,
    acOverride: null,
    notes: {
      personality: "",
      ideals: "",
      bonds: "",
      flaws: "",
      appearance: "",
      backstory: "",
    },
    ...overrides,
  };
}

export function normalizeCharacter(raw: unknown): Character {
  const base = createDefaultCharacter();
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<Character>;
  const merged: Character = {
    ...base,
    ...r,
    tashaPicks: { ...base.tashaPicks, ...(r.tashaPicks || {}) },
    tashaBonuses: { ...base.tashaBonuses, ...(r.tashaBonuses || {}) },
    baseAbilities: { ...base.baseAbilities, ...(r.baseAbilities || {}) },
    standardAssignments: { ...base.standardAssignments, ...(r.standardAssignments || {}) },
    rolledAssignments: { ...base.rolledAssignments, ...(r.rolledAssignments || {}) },
    currency: { ...base.currency, ...(r.currency || {}) },
    notes: { ...base.notes, ...(r.notes || {}) },
  };
  if (!merged.id) merged.id = generateId();
  merged.level = Math.max(1, Math.min(20, Number(merged.level) || 1));
  if (!Array.isArray(merged.equipment)) merged.equipment = [];
  if (!Array.isArray(merged.spells)) merged.spells = [];
  if (!Array.isArray(merged.bonusSpells)) merged.bonusSpells = [];
  if (!Array.isArray(merged.skillProficiencies)) merged.skillProficiencies = [];
  if (!Array.isArray(merged.skillExpertise)) merged.skillExpertise = [];
  if (!Array.isArray(merged.weaponMasteries)) merged.weaponMasteries = [];
  if (!Array.isArray(merged.languages)) merged.languages = [];
  if (!Array.isArray(merged.extraLanguages)) merged.extraLanguages = [];
  if (!Array.isArray(merged.toolProficiencies)) merged.toolProficiencies = [];
  if (!Array.isArray(merged.extraTools)) merged.extraTools = [];
  if (!Array.isArray(merged.raceChoiceBonuses)) merged.raceChoiceBonuses = [];
  if (!Array.isArray(merged.raceSkillChoices)) merged.raceSkillChoices = [];
  if (!Array.isArray(merged.raceLanguageChoices)) merged.raceLanguageChoices = [];
  if (!Array.isArray(merged.rolledPool)) merged.rolledPool = [];
  if (!merged.subclassChoices || typeof merged.subclassChoices !== "object" || Array.isArray(merged.subclassChoices)) {
    merged.subclassChoices = {};
  } else {
    const clean: Record<string, string[]> = {};
    for (const [k, v] of Object.entries(merged.subclassChoices)) {
      if (Array.isArray(v)) {
        const filtered = [...new Set(v.filter((x): x is string => typeof x === "string" && x.trim().length > 0))];
        if (filtered.length > 0) clean[k] = filtered;
      }
    }
    merged.subclassChoices = clean;
  }
  if (!merged.asiChoices || typeof merged.asiChoices !== "object" || Array.isArray(merged.asiChoices)) {
    merged.asiChoices = {};
  }
  if (!merged.startingGearChoices || typeof merged.startingGearChoices !== "object" || Array.isArray(merged.startingGearChoices)) {
    merged.startingGearChoices = {};
  }
  if (!merged.startingGearSubPicks || typeof merged.startingGearSubPicks !== "object" || Array.isArray(merged.startingGearSubPicks)) {
    merged.startingGearSubPicks = {};
  }
  if (merged.startingGearMode !== "gold") merged.startingGearMode = "equipment";
  if (merged.hpMethod !== "roll") merged.hpMethod = "average";
  if (!merged.hpRolls || typeof merged.hpRolls !== "object" || Array.isArray(merged.hpRolls)) {
    merged.hpRolls = {};
  }
  return merged;
}

export function loadStore(): CharacterStore {
  try {
    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<CharacterStore> | null;
        if (parsed && Array.isArray(parsed.characters) && parsed.characters.length > 0) {
          return {
            activeId: parsed.activeId || parsed.characters[0].id,
            characters: parsed.characters.map(normalizeCharacter),
          };
        }
      }
    }
  } catch (err) {
    console.warn("Erro ao carregar localStorage:", err);
  }
  const first = createDefaultCharacter();
  return {
    activeId: first.id,
    characters: [first],
  };
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return Boolean(val) && typeof val === "object" && !Array.isArray(val);
}

function isValidCharacterLike(obj: unknown): obj is Partial<Character> {
  if (!isPlainObject(obj)) return false;
  return (
    typeof obj.name === "string" ||
    typeof obj.raceId === "string" ||
    typeof obj.classId === "string" ||
    typeof obj.level === "number" ||
    isPlainObject(obj.baseAbilities)
  );
}

export function exportSingleCharacter(char: Character): Character & { schemaVersion: number } {
  return {
    schemaVersion: SCHEMA_VERSION,
    ...char,
  };
}

export function exportLibraryBackup(store: CharacterStore) {
  return {
    schemaVersion: SCHEMA_VERSION,
    type: "dnd5e-library-backup" as const,
    exportedAt: Date.now(),
    activeId: store.activeId,
    characters: store.characters,
  };
}

export type ValidateImportResult =
  | {
      ok: true;
      kind: "backup" | "single";
      schemaVersion: number;
      characters: Partial<Character>[];
    }
  | {
      ok: false;
      error: string;
    };

export function validateImportPayload(raw: unknown): ValidateImportResult {
  if (!isPlainObject(raw)) {
    return { ok: false, error: "Arquivo JSON inválido: esperado objeto de ficha ou backup." };
  }
  if (Array.isArray(raw.characters)) {
    if (raw.characters.length === 0 || !raw.characters.every(isValidCharacterLike)) {
      return { ok: false, error: "Backup JSON inválido ou sem fichas válidas." };
    }
    return {
      ok: true,
      kind: "backup",
      schemaVersion: Number(raw.schemaVersion) || 1,
      characters: raw.characters as Partial<Character>[],
    };
  }
  if (!isValidCharacterLike(raw)) {
    return { ok: false, error: "Arquivo JSON não corresponde a uma ficha D&D 5e válida." };
  }
  return {
    ok: true,
    kind: "single",
    schemaVersion: Number((raw as { schemaVersion?: unknown }).schemaVersion) || 1,
    characters: [raw as Partial<Character>],
  };
}

export function saveStore(store: CharacterStore): { ok: true } | { ok: false; error: unknown } {
  try {
    const payload = {
      schemaVersion: SCHEMA_VERSION,
      activeId: store.activeId,
      characters: store.characters,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return { ok: true };
  } catch (err) {
    console.warn("Erro ao salvar localStorage:", err);
    return { ok: false, error: err };
  }
}
