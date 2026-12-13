import { beforeEach, describe, expect, it } from "vitest";
import {
  SCHEMA_VERSION,
  createDefaultCharacter,
  exportLibraryBackup,
  exportSingleCharacter,
  normalizeCharacter,
  saveStore,
  validateImportPayload,
} from "../src/domain/state";
import { installLocalStorageMock } from "./setup";

describe("DND_STATE.normalizeCharacter", () => {
  it("preenche campos padrão quando recebe objeto vazio ou nulo", () => {
    const c1 = normalizeCharacter(null);
    const c2 = normalizeCharacter({});

    expect(c1.id.startsWith("char_")).toBe(true);
    expect(c1.level).toBe(1);
    expect(c1.startingGearMode).toBe("equipment");
    expect(c1.hpMethod).toBe("average");
    expect(c2.currency).toEqual({ cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 });
    expect(c2.baseAbilities).toEqual({ str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 });
  });

  it("limita o nível entre 1 e 20", () => {
    expect(normalizeCharacter({ level: 0 }).level).toBe(1);
    expect(normalizeCharacter({ level: -5 }).level).toBe(1);
    expect(normalizeCharacter({ level: 25 }).level).toBe(20);
    expect(normalizeCharacter({ level: "12" }).level).toBe(12);
    expect(normalizeCharacter({ level: "abc" }).level).toBe(1);
  });

  it("normaliza arrays e objetos corrompidos e preserva mesclagem parcial", () => {
    const normalized = normalizeCharacter({
      equipment: "invalid",
      spells: null,
      skillProficiencies: 123,
      weaponMasteries: "sword",
      asiChoices: "invalid",
      hpRolls: null,
      startingGearMode: "invalid",
      hpMethod: "invalid",
      currency: { gp: 50 },
      notes: { ideals: "Liberdade" },
    });

    expect(normalized.equipment).toEqual([]);
    expect(normalized.spells).toEqual([]);
    expect(normalized.skillProficiencies).toEqual([]);
    expect(normalized.weaponMasteries).toEqual([]);
    expect(normalized.asiChoices).toEqual({});
    expect(normalized.hpRolls).toEqual({});
    expect(normalized.startingGearMode).toBe("equipment");
    expect(normalized.hpMethod).toBe("average");
    expect(normalized.currency).toEqual({ cp: 0, sp: 0, ep: 0, gp: 50, pp: 0 });
    expect(normalized.notes.ideals).toBe("Liberdade");
    expect(normalized.notes.flaws).toBe("");
  });

  it("mantém startingGearMode='gold', hpMethod='roll' e normaliza bonusSpells", () => {
    const base = createDefaultCharacter({
      startingGearMode: "gold",
      hpMethod: "roll",
      bonusSpells: ["shield__phb"],
    });
    const normalized = normalizeCharacter(base);
    expect(normalized.startingGearMode).toBe("gold");
    expect(normalized.hpMethod).toBe("roll");
    expect(normalized.bonusSpells).toEqual(["shield__phb"]);
    expect(normalizeCharacter({ bonusSpells: "invalid" }).bonusSpells).toEqual([]);
  });
});

describe("DND_STATE.persistência, backup e validação de importação", () => {
  beforeEach(() => {
    installLocalStorageMock();
  });

  it("saveStore salva schemaVersion e retorna { ok: true } ou { ok: false, error } em falha", () => {
    const ch = createDefaultCharacter({ name: "Aria" });
    const resOk = saveStore({ activeId: ch.id, characters: [ch] });
    expect(resOk.ok).toBe(true);
    const saved = JSON.parse(globalThis.localStorage.getItem("dnd5e_sheet_creator_v1") || "{}");
    expect(saved.schemaVersion).toBe(SCHEMA_VERSION);
    expect(saved.characters.length).toBe(1);

    const origSetItem = globalThis.localStorage.setItem;
    globalThis.localStorage.setItem = () => {
      const err = new Error("QuotaExceededError");
      err.name = "QuotaExceededError";
      throw err;
    };
    try {
      const resErr = saveStore({ activeId: ch.id, characters: [ch] });
      expect(resErr.ok).toBe(false);
      if (!resErr.ok) {
        expect(resErr.error instanceof Error).toBe(true);
      }
    } finally {
      globalThis.localStorage.setItem = origSetItem;
    }
  });

  it("exportSingleCharacter e exportLibraryBackup incluem schemaVersion e metadados", () => {
    const c1 = createDefaultCharacter({ name: "Kael" });
    const single = exportSingleCharacter(c1);
    expect(single.schemaVersion).toBe(SCHEMA_VERSION);
    expect(single.name).toBe("Kael");

    const backup = exportLibraryBackup({ activeId: c1.id, characters: [c1] });
    expect(backup.schemaVersion).toBe(SCHEMA_VERSION);
    expect(backup.type).toBe("dnd5e-library-backup");
    expect(backup.activeId).toBe(c1.id);
    expect(backup.characters.length).toBe(1);
  });

  it("validateImportPayload aceita ficha única e backup válidos e rejeita payloads inválidos", () => {
    const c1 = createDefaultCharacter({ name: "Lyra" });
    const singleRes = validateImportPayload(exportSingleCharacter(c1));
    expect(singleRes.ok).toBe(true);
    if (singleRes.ok) {
      expect(singleRes.kind).toBe("single");
      expect(singleRes.characters.length).toBe(1);
    }

    const backupRes = validateImportPayload(
      exportLibraryBackup({ activeId: c1.id, characters: [c1] })
    );
    expect(backupRes.ok).toBe(true);
    if (backupRes.ok) {
      expect(backupRes.kind).toBe("backup");
      expect(backupRes.characters.length).toBe(1);
    }

    for (const bad of [
      null,
      "texto",
      [],
      {},
      { foo: "bar" },
      { characters: [] },
      { characters: [{}] },
    ]) {
      const res = validateImportPayload(bad);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(typeof res.error === "string" && res.error.length > 0).toBe(true);
      }
    }
  });
});
