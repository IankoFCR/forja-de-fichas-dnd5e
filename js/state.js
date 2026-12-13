(function (global) {
  "use strict";

  const STORAGE_KEY = "dnd5e_sheet_creator_v1";
  const SCHEMA_VERSION = 1;

  function generateId() {
    return "char_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  }

  function createDefaultCharacter(overrides = {}) {
    return {
      id: generateId(),
      updatedAt: Date.now(),
      name: "Novo Aventureiro",
      playerName: "",
      level: 1,
      alignment: "Neutral Good",
      sourceFilter: "ALL", // "ALL" or array of source codes
      raceId: "",
      useTashaAbility: false,
      tashaMode: "2_1", // "2_1" or "1_1_1"
      tashaPicks: { plus2: "", plus1a: "", plus1b: "", plus1c: "" },
      tashaBonuses: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
      raceChoiceBonuses: [], // e.g. ["dex", "con"] for Half-Elf choose 2
      raceSkillChoices: [],
      raceLanguageChoices: [],
      classId: "",
      subclassId: "",
      asiChoices: {}, // { "4": { type: "asi"|"feat", asiMode: "2"|"1_1", asiAb1: "", asiAb2: "", abilities: {}, featId: "", featAbility: "" } }
      backgroundId: "",
      abilityMethod: "pointbuy", // "pointbuy" | "standard" | "roll" | "manual"
      baseAbilities: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
      standardAssignments: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
      rolledPool: [], // array of { total, dice: [d1,d2,d3,d4] }
      rolledAssignments: { str: null, dex: null, con: null, int: null, wis: null, cha: null },
      skillProficiencies: [], // class picks
      skillExpertise: [],
      weaponMasteries: [], // weapon IDs chosen for Weapon Mastery
      languages: [], // granted language picks (by slot index)
      extraLanguages: [], // optional user-added languages
      toolProficiencies: [], // granted tool choice picks (by slot index)
      extraTools: [], // optional user-added tools
      startingGearMode: "equipment", // "equipment" | "gold"
      startingGearChoices: {}, // { "0": "a", ... }
      startingGearSubPicks: {}, // { "0_w1": "longsword__phb", ... }
      lastWealthRoll: null, // { total, rolls, label }
      lastDmgWealthRoll: null, // { tier, baseGp, rolls, bonusGp, total, isAvg }
      equipment: [], // { uid, id, name, category, qty, equipped, custom, ... }
      currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 },
      spells: [], // array of spell IDs
      bonusSpells: [], // array of spell IDs always prepared / bonus (excluded from class limits)
      hpMethod: "average", // "average" | "roll"
      hpRolls: {}, // { "2": 5, "3": 7, ... }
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

  function normalizeCharacter(raw) {
    const base = createDefaultCharacter();
    const merged = {
      ...base,
      ...(raw || {}),
      tashaPicks: { ...base.tashaPicks, ...((raw && raw.tashaPicks) || {}) },
      tashaBonuses: { ...base.tashaBonuses, ...((raw && raw.tashaBonuses) || {}) },
      baseAbilities: { ...base.baseAbilities, ...((raw && raw.baseAbilities) || {}) },
      standardAssignments: { ...base.standardAssignments, ...((raw && raw.standardAssignments) || {}) },
      rolledAssignments: { ...base.rolledAssignments, ...((raw && raw.rolledAssignments) || {}) },
      currency: { ...base.currency, ...((raw && raw.currency) || {}) },
      notes: { ...base.notes, ...((raw && raw.notes) || {}) },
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
    if (!merged.asiChoices || typeof merged.asiChoices !== "object") merged.asiChoices = {};
    if (!merged.startingGearChoices || typeof merged.startingGearChoices !== "object") merged.startingGearChoices = {};
    if (!merged.startingGearSubPicks || typeof merged.startingGearSubPicks !== "object") merged.startingGearSubPicks = {};
    if (merged.startingGearMode !== "gold") merged.startingGearMode = "equipment";
    if (merged.hpMethod !== "roll") merged.hpMethod = "average";
    if (!merged.hpRolls || typeof merged.hpRolls !== "object") merged.hpRolls = {};
    return merged;
  }

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.characters) && parsed.characters.length > 0) {
          return {
            activeId: parsed.activeId || parsed.characters[0].id,
            characters: parsed.characters.map(normalizeCharacter),
          };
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

  function isPlainObject(val) {
    return Boolean(val) && typeof val === "object" && !Array.isArray(val);
  }

  function isValidCharacterLike(obj) {
    if (!isPlainObject(obj)) return false;
    return (
      typeof obj.name === "string" ||
      typeof obj.raceId === "string" ||
      typeof obj.classId === "string" ||
      typeof obj.level === "number" ||
      isPlainObject(obj.baseAbilities)
    );
  }

  function exportSingleCharacter(char) {
    return {
      schemaVersion: SCHEMA_VERSION,
      ...char,
    };
  }

  function exportLibraryBackup(store) {
    return {
      schemaVersion: SCHEMA_VERSION,
      type: "dnd5e-library-backup",
      exportedAt: Date.now(),
      activeId: store.activeId,
      characters: store.characters,
    };
  }

  function validateImportPayload(raw) {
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
        characters: raw.characters,
      };
    }
    if (!isValidCharacterLike(raw)) {
      return { ok: false, error: "Arquivo JSON não corresponde a uma ficha D&D 5e válida." };
    }
    return {
      ok: true,
      kind: "single",
      schemaVersion: Number(raw.schemaVersion) || 1,
      characters: [raw],
    };
  }

  function saveStore(store) {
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

  global.DND_STATE = {
    SCHEMA_VERSION,
    createDefaultCharacter,
    normalizeCharacter,
    loadStore,
    saveStore,
    generateId,
    exportSingleCharacter,
    exportLibraryBackup,
    validateImportPayload,
  };
})(window);
