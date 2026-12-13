"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { loadAppContext } = require("./helpers");

describe("DND_STATE.normalizeCharacter", () => {
  const ctx = loadAppContext({ withData: false, withSheet: false });
  const { createDefaultCharacter, normalizeCharacter } = ctx.DND_STATE;

  it("preenche campos padrão quando recebe objeto vazio ou nulo", () => {
    const c1 = normalizeCharacter(null);
    const c2 = normalizeCharacter({});

    assert.ok(c1.id.startsWith("char_"));
    assert.equal(c1.level, 1);
    assert.equal(c1.startingGearMode, "equipment");
    assert.equal(c1.hpMethod, "average");
    assert.deepEqual(c2.currency, { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 });
    assert.deepEqual(c2.baseAbilities, { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 });
  });

  it("limita o nível entre 1 e 20", () => {
    assert.equal(normalizeCharacter({ level: 0 }).level, 1);
    assert.equal(normalizeCharacter({ level: -5 }).level, 1);
    assert.equal(normalizeCharacter({ level: 25 }).level, 20);
    assert.equal(normalizeCharacter({ level: "12" }).level, 12);
    assert.equal(normalizeCharacter({ level: "abc" }).level, 1);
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

    assert.deepEqual(normalized.equipment, []);
    assert.deepEqual(normalized.spells, []);
    assert.deepEqual(normalized.skillProficiencies, []);
    assert.deepEqual(normalized.weaponMasteries, []);
    assert.deepEqual(normalized.asiChoices, {});
    assert.deepEqual(normalized.hpRolls, {});
    assert.equal(normalized.startingGearMode, "equipment");
    assert.equal(normalized.hpMethod, "average");
    assert.deepEqual(normalized.currency, { cp: 0, sp: 0, ep: 0, gp: 50, pp: 0 });
    assert.equal(normalized.notes.ideals, "Liberdade");
    assert.equal(normalized.notes.flaws, "");
  });

  it("mantém startingGearMode='gold', hpMethod='roll' e normaliza bonusSpells", () => {
    const base = createDefaultCharacter({ startingGearMode: "gold", hpMethod: "roll", bonusSpells: ["shield__phb"] });
    const normalized = normalizeCharacter(base);
    assert.equal(normalized.startingGearMode, "gold");
    assert.equal(normalized.hpMethod, "roll");
    assert.deepEqual(normalized.bonusSpells, ["shield__phb"]);
    assert.deepEqual(normalizeCharacter({ bonusSpells: "invalid" }).bonusSpells, []);
  });
});

describe("DND_STATE.persistência, backup e validação de importação", () => {
  const ctx = loadAppContext();
  const {
    SCHEMA_VERSION,
    createDefaultCharacter,
    saveStore,
    exportSingleCharacter,
    exportLibraryBackup,
    validateImportPayload,
  } = ctx.DND_STATE;

  it("saveStore salva schemaVersion e retorna { ok: true } ou { ok: false, error } em falha", () => {
    const ch = createDefaultCharacter({ name: "Aria" });
    const resOk = saveStore({ activeId: ch.id, characters: [ch] });
    assert.equal(resOk.ok, true);
    const saved = JSON.parse(ctx.localStorage.getItem("dnd5e_sheet_creator_v1"));
    assert.equal(saved.schemaVersion, SCHEMA_VERSION);
    assert.equal(saved.characters.length, 1);

    const origSetItem = ctx.localStorage.setItem;
    ctx.localStorage.setItem = () => {
      const err = new Error("QuotaExceededError");
      err.name = "QuotaExceededError";
      throw err;
    };
    try {
      const resErr = saveStore({ activeId: ch.id, characters: [ch] });
      assert.equal(resErr.ok, false);
      assert.ok(resErr.error instanceof Error);
    } finally {
      ctx.localStorage.setItem = origSetItem;
    }
  });

  it("exportSingleCharacter e exportLibraryBackup incluem schemaVersion e metadados", () => {
    const c1 = createDefaultCharacter({ name: "Kael" });
    const single = exportSingleCharacter(c1);
    assert.equal(single.schemaVersion, SCHEMA_VERSION);
    assert.equal(single.name, "Kael");

    const backup = exportLibraryBackup({ activeId: c1.id, characters: [c1] });
    assert.equal(backup.schemaVersion, SCHEMA_VERSION);
    assert.equal(backup.type, "dnd5e-library-backup");
    assert.equal(backup.activeId, c1.id);
    assert.equal(backup.characters.length, 1);
  });

  it("validateImportPayload aceita ficha única e backup válidos e rejeita payloads inválidos", () => {
    const c1 = createDefaultCharacter({ name: "Lyra" });
    const singleRes = validateImportPayload(exportSingleCharacter(c1));
    assert.equal(singleRes.ok, true);
    assert.equal(singleRes.kind, "single");
    assert.equal(singleRes.characters.length, 1);

    const backupRes = validateImportPayload(exportLibraryBackup({ activeId: c1.id, characters: [c1] }));
    assert.equal(backupRes.ok, true);
    assert.equal(backupRes.kind, "backup");
    assert.equal(backupRes.characters.length, 1);

    for (const bad of [null, "texto", [], {}, { foo: "bar" }, { characters: [] }, { characters: [{}] }]) {
      const res = validateImportPayload(bad);
      assert.equal(res.ok, false);
      assert.ok(typeof res.error === "string" && res.error.length > 0);
    }
  });
});
