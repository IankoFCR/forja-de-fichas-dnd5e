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

  it("mantém startingGearMode='gold' e hpMethod='roll' quando válidos", () => {
    const base = createDefaultCharacter({ startingGearMode: "gold", hpMethod: "roll" });
    const normalized = normalizeCharacter(base);
    assert.equal(normalized.startingGearMode, "gold");
    assert.equal(normalized.hpMethod, "roll");
  });
});
