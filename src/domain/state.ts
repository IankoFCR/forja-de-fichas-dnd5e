import type {
  AncestryCultureAbilitySource,
  AncestryCultureConfig,
  AncestryCultureOriginSource,
  AsiChoice,
  Character,
  CharacterClassEntry,
  CharacterSessionState,
  CharacterStore,
  EquipmentItem,
  RaceFeatChoice,
} from "../types/dnd";

export const STORAGE_KEY = "dnd5e_sheet_creator_v1";
export const SCHEMA_VERSION = 1;

export function generateId(): string {
  return "char_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
}

function sanitizeChoicesMap(raw: unknown): Record<string, string[]> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const clean: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (Array.isArray(v)) {
      const filtered = [...new Set(v.filter((x): x is string => typeof x === "string" && x.trim().length > 0))];
      if (filtered.length > 0) clean[k] = filtered;
    }
  }
  return clean;
}

function sanitizeSubclassChoicesMap(raw: unknown): Record<string, string[]> {
  return sanitizeChoicesMap(raw);
}

function sanitizeRaceFeatChoice(raw: unknown): RaceFeatChoice | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Partial<RaceFeatChoice>;
  const featId = typeof r.featId === "string" ? r.featId.trim() : "";
  if (!featId) return null;
  const featAbility = typeof r.featAbility === "string" ? (r.featAbility.trim() as RaceFeatChoice["featAbility"]) : "";
  const featWeapons = Array.isArray(r.featWeapons)
    ? [...new Set(r.featWeapons.filter((w): w is string => typeof w === "string" && w.trim().length > 0))]
    : undefined;
  return {
    featId,
    ...(featAbility ? { featAbility } : {}),
    ...(featWeapons && featWeapons.length > 0 ? { featWeapons } : {}),
  };
}

function sanitizeAsiChoicesMap(raw: unknown): Record<string, AsiChoice> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return { ...(raw as Record<string, AsiChoice>) };
}

function sanitizeStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((x): x is string => typeof x === "string" && x.trim().length > 0))];
}

export function createDefaultAncestryCultureConfig(
  overrides: Partial<AncestryCultureConfig> = {}
): AncestryCultureConfig {
  return {
    enabled: false,
    isMixed: false,
    primaryAncestryId: "",
    secondaryAncestryId: "",
    cultureRaceId: "",
    customLabel: "",
    abilitySource: "flexible",
    sizeFrom: "primary",
    speedFrom: "primary",
    selectedAncestryTraits: [],
    selectedCultureTraits: [],
    ...overrides,
  };
}

function sanitizeOriginSource(raw: unknown): AncestryCultureOriginSource {
  return raw === "secondary" ? "secondary" : "primary";
}

function sanitizeAbilitySource(raw: unknown): AncestryCultureAbilitySource {
  if (raw === "primary" || raw === "secondary" || raw === "culture") return raw;
  return "flexible";
}

export function sanitizeAncestryCultureConfig(raw: unknown): AncestryCultureConfig | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const r = raw as Partial<AncestryCultureConfig>;
  const customLabel = typeof r.customLabel === "string" ? r.customLabel.trim() : "";
  return {
    enabled: Boolean(r.enabled),
    isMixed: Boolean(r.isMixed),
    primaryAncestryId: typeof r.primaryAncestryId === "string" ? r.primaryAncestryId.trim() : "",
    secondaryAncestryId: typeof r.secondaryAncestryId === "string" ? r.secondaryAncestryId.trim() : "",
    cultureRaceId: typeof r.cultureRaceId === "string" ? r.cultureRaceId.trim() : "",
    ...(customLabel ? { customLabel } : {}),
    abilitySource: sanitizeAbilitySource(r.abilitySource),
    sizeFrom: sanitizeOriginSource(r.sizeFrom),
    speedFrom: sanitizeOriginSource(r.speedFrom),
    selectedAncestryTraits: sanitizeStringArray(r.selectedAncestryTraits),
    selectedCultureTraits: sanitizeStringArray(r.selectedCultureTraits),
  };
}

function sanitizeNonNegIntMap(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const clean: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw)) {
    const n = Math.floor(Number(v));
    if (Number.isFinite(n) && n > 0) clean[k] = n;
  }
  return clean;
}

export function createDefaultSessionState(): CharacterSessionState {
  return {
    currentHp: null,
    tempHp: 0,
    hitDiceSpent: {},
    deathSaves: { successes: 0, failures: 0 },
    spellSlotsSpent: {},
    pactSlotsSpent: 0,
  };
}

export function sanitizeSessionState(raw: unknown): CharacterSessionState {
  const base = createDefaultSessionState();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;
  const r = raw as Partial<CharacterSessionState>;
  const currentHp =
    r.currentHp === null || r.currentHp === undefined || r.currentHp === ("" as unknown)
      ? null
      : Number.isFinite(Number(r.currentHp))
        ? Math.max(0, Math.floor(Number(r.currentHp)))
        : null;
  const tempHp = Number.isFinite(Number(r.tempHp)) ? Math.max(0, Math.floor(Number(r.tempHp))) : 0;
  const rawDs = (r.deathSaves && typeof r.deathSaves === "object" ? r.deathSaves : {}) as {
    successes?: unknown;
    failures?: unknown;
  };
  const successes = Number.isFinite(Number(rawDs.successes))
    ? Math.max(0, Math.min(3, Math.floor(Number(rawDs.successes))))
    : 0;
  const failures = Number.isFinite(Number(rawDs.failures))
    ? Math.max(0, Math.min(3, Math.floor(Number(rawDs.failures))))
    : 0;
  const pactSlotsSpent = Number.isFinite(Number(r.pactSlotsSpent))
    ? Math.max(0, Math.floor(Number(r.pactSlotsSpent)))
    : 0;
  return {
    currentHp,
    tempHp,
    hitDiceSpent: sanitizeNonNegIntMap(r.hitDiceSpent),
    deathSaves: { successes, failures },
    spellSlotsSpent: sanitizeNonNegIntMap(r.spellSlotsSpent),
    pactSlotsSpent,
  };
}

export function getCharacterClasses(char: Pick<Character, "classes" | "classId" | "level" | "subclassId" | "classChoices" | "subclassChoices" | "asiChoices" | "skillProficiencies">): CharacterClassEntry[] {
  if (Array.isArray(char.classes) && char.classes.length > 0) {
    if (char.classes.length === 1 && char.classes[0].classId === char.classId) {
      const only = char.classes[0];
      return [
        {
          ...only,
          level: Math.max(1, Math.min(20, Number(char.level) || only.level || 1)),
          subclassId: char.subclassId ?? only.subclassId ?? "",
          classChoices:
            char.classChoices && Object.keys(char.classChoices).length > 0
              ? char.classChoices
              : only.classChoices,
          subclassChoices:
            char.subclassChoices && Object.keys(char.subclassChoices).length > 0
              ? char.subclassChoices
              : only.subclassChoices,
          asiChoices:
            char.asiChoices && Object.keys(char.asiChoices).length > 0
              ? char.asiChoices
              : only.asiChoices,
          skillProficiencies:
            Array.isArray(char.skillProficiencies) && char.skillProficiencies.length > 0
              ? char.skillProficiencies
              : only.skillProficiencies,
        },
      ];
    }
    return char.classes;
  }
  if (char.classId) {
    return [
      {
        classId: char.classId,
        level: Math.max(1, Math.min(20, Number(char.level) || 1)),
        subclassId: char.subclassId || "",
        classChoices: sanitizeChoicesMap(char.classChoices),
        subclassChoices: sanitizeSubclassChoicesMap(char.subclassChoices),
        asiChoices: sanitizeAsiChoicesMap(char.asiChoices),
        skillProficiencies: sanitizeStringArray(char.skillProficiencies),
      },
    ];
  }
  return [];
}

export function syncCharacterClasses(char: Character): Character {
  const rawClasses = Array.isArray(char.classes) ? char.classes : [];
  if (rawClasses.length > 0) {
    const seenIds = new Set<string>();
    const cleaned: CharacterClassEntry[] = [];
    let totalLevel = 0;

    for (const rawEntry of rawClasses) {
      if (!rawEntry || typeof rawEntry !== "object") continue;
      const cid = typeof rawEntry.classId === "string" ? rawEntry.classId.trim() : "";
      if (!cid || seenIds.has(cid)) continue;
      const remainingBudget = 20 - totalLevel;
      if (remainingBudget <= 0) break;
      const lvl = Math.max(1, Math.min(remainingBudget, Math.floor(Number(rawEntry.level) || 1)));
      seenIds.add(cid);
      totalLevel += lvl;
      const isPrimary = cleaned.length === 0;
      const entryClassChoices = sanitizeChoicesMap(rawEntry.classChoices);
      const entrySubChoices = sanitizeSubclassChoicesMap(rawEntry.subclassChoices);
      const entryAsiChoices = sanitizeAsiChoicesMap(rawEntry.asiChoices);
      const entrySkills = sanitizeStringArray(rawEntry.skillProficiencies);

      cleaned.push({
        classId: cid,
        level: lvl,
        subclassId: typeof rawEntry.subclassId === "string" ? rawEntry.subclassId : "",
        classChoices:
          isPrimary && Object.keys(entryClassChoices).length === 0
            ? sanitizeChoicesMap(char.classChoices)
            : entryClassChoices,
        subclassChoices:
          isPrimary && Object.keys(entrySubChoices).length === 0
            ? sanitizeSubclassChoicesMap(char.subclassChoices)
            : entrySubChoices,
        asiChoices:
          isPrimary && Object.keys(entryAsiChoices).length === 0
            ? sanitizeAsiChoicesMap(char.asiChoices)
            : entryAsiChoices,
        skillProficiencies:
          isPrimary && entrySkills.length === 0
            ? sanitizeStringArray(char.skillProficiencies)
            : entrySkills,
      });
    }

    if (cleaned.length > 0) {
      const primary = cleaned[0];
      return {
        ...char,
        classes: cleaned,
        classId: primary.classId,
        subclassId: primary.subclassId,
        level: Math.max(1, Math.min(20, totalLevel)),
        classChoices: primary.classChoices || {},
        subclassChoices: primary.subclassChoices || {},
        asiChoices: primary.asiChoices || {},
        skillProficiencies: primary.skillProficiencies || [],
      };
    }
  }

  const clampedLevel = Math.max(1, Math.min(20, Number(char.level) || 1));
  const cleanClassChoices = sanitizeChoicesMap(char.classChoices);
  const cleanSubChoices = sanitizeSubclassChoicesMap(char.subclassChoices);
  const cleanAsiChoices = sanitizeAsiChoicesMap(char.asiChoices);
  const cleanSkills = sanitizeStringArray(char.skillProficiencies);
  const classId = typeof char.classId === "string" ? char.classId : "";
  const subclassId = typeof char.subclassId === "string" ? char.subclassId : "";

  return {
    ...char,
    level: clampedLevel,
    classId,
    subclassId,
    classChoices: cleanClassChoices,
    subclassChoices: cleanSubChoices,
    asiChoices: cleanAsiChoices,
    skillProficiencies: cleanSkills,
    classes: classId
      ? [
          {
            classId,
            level: clampedLevel,
            subclassId,
            classChoices: cleanClassChoices,
            subclassChoices: cleanSubChoices,
            asiChoices: cleanAsiChoices,
            skillProficiencies: cleanSkills,
          },
        ]
      : [],
  };
}

export function createDefaultCharacter(overrides: Partial<Character> = {}): Character {
  const draft: Character = {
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
    raceFeatChoice: null,
    raceSizeChoice: "",
    raceCantripChoice: "",
    raceToolChoice: "",
    classId: "",
    subclassId: "",
    classChoices: {},
    subclassChoices: {},
    asiChoices: {},
    classes: [],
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
    session: createDefaultSessionState(),
    ...overrides,
  };
  return syncCharacterClasses(draft);
}

function sanitizeEquipmentList(rawEquipment: unknown): EquipmentItem[] {
  if (!Array.isArray(rawEquipment)) return [];
  const out: EquipmentItem[] = [];
  for (const entry of rawEquipment) {
    if (!entry || typeof entry !== "object") continue;
    const item = { ...(entry as EquipmentItem) };
    const rawIds: string[] = [];
    if (Array.isArray(item.materialIds)) {
      for (const id of item.materialIds) {
        if (typeof id === "string" && id.trim()) rawIds.push(id.trim());
      }
    }
    if (typeof item.materialId === "string" && item.materialId.trim()) {
      rawIds.push(item.materialId.trim());
    }
    const deduped = Array.from(new Set(rawIds)).slice(0, 4);
    if (deduped.length > 0) {
      item.materialIds = deduped;
      item.materialId = deduped[0];
    } else {
      delete item.materialIds;
      delete item.materialId;
    }
    out.push(item);
  }
  return out;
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
  merged.equipment = sanitizeEquipmentList(merged.equipment);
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
  merged.raceFeatChoice = sanitizeRaceFeatChoice(merged.raceFeatChoice);
  merged.raceSizeChoice = typeof merged.raceSizeChoice === "string" ? merged.raceSizeChoice.trim() : "";
  merged.raceCantripChoice = typeof merged.raceCantripChoice === "string" ? merged.raceCantripChoice.trim() : "";
  merged.raceToolChoice = typeof merged.raceToolChoice === "string" ? merged.raceToolChoice.trim() : "";
  const sanitizedAc = sanitizeAncestryCultureConfig(r.ancestryCulture);
  if (sanitizedAc) {
    merged.ancestryCulture = sanitizedAc;
  } else {
    delete merged.ancestryCulture;
  }
  if (!Array.isArray(merged.rolledPool)) merged.rolledPool = [];
  merged.classChoices = sanitizeChoicesMap(merged.classChoices);
  merged.subclassChoices = sanitizeSubclassChoicesMap(merged.subclassChoices);
  merged.asiChoices = sanitizeAsiChoicesMap(merged.asiChoices);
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
  merged.session = sanitizeSessionState(r.session);
  return syncCharacterClasses(merged);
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
    isPlainObject(obj.ancestryCulture) ||
    typeof obj.classId === "string" ||
    Array.isArray(obj.classes) ||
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
    if (typeof localStorage === "undefined") {
      return { ok: false, error: new Error("localStorage indisponível") };
    }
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
