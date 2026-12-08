"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { loadAppContext } = require("./helpers");

describe("DND_RULES - Núcleo de Regras", () => {
  const ctx = loadAppContext();
  const R = ctx.DND_RULES;
  const { createDefaultCharacter } = ctx.DND_STATE;

  describe("Modificadores, Proficiência e Point Buy", () => {
    it("calcula modificadores e formatação corretamente", () => {
      assert.equal(R.getMod(1), -5);
      assert.equal(R.getMod(8), -1);
      assert.equal(R.getMod(10), 0);
      assert.equal(R.getMod(11), 0);
      assert.equal(R.getMod(15), 2);
      assert.equal(R.getMod(20), 5);
      assert.equal(R.formatMod(3), "+3");
      assert.equal(R.formatMod(0), "+0");
      assert.equal(R.formatMod(-2), "-2");
    });

    it("calcula bônus de proficiência por nível (1 a 20)", () => {
      assert.equal(R.getProficiencyBonus(1), 2);
      assert.equal(R.getProficiencyBonus(4), 2);
      assert.equal(R.getProficiencyBonus(5), 3);
      assert.equal(R.getProficiencyBonus(9), 4);
      assert.equal(R.getProficiencyBonus(13), 5);
      assert.equal(R.getProficiencyBonus(17), 6);
      assert.equal(R.getProficiencyBonus(20), 6);
    });

    it("calcula custo de Point Buy para Standard Array (27 pontos)", () => {
      const standard = { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 };
      assert.equal(R.getPointBuySpent(standard), 27);
    });

    it("calcula custo de Point Buy para extremos (todos 8 = 0, todos 15 = 54, acima de 15)", () => {
      assert.equal(R.getPointBuySpent({ str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 }), 0);
      assert.equal(R.getPointBuySpent({ str: 15, dex: 15, con: 15, int: 15, wis: 15, cha: 15 }), 54);
      assert.equal(R.getPointBuySpent({ str: 17, dex: 8, con: 8, int: 8, wis: 8, cha: 8 }), 13);
    });
  });

  describe("Pontos de Vida (PV)", () => {
    it("calcula PV no nível 1 e por média nos níveis seguintes", () => {
      const char1 = createDefaultCharacter({
        level: 1,
        classId: "fighter__phb",
        abilityMethod: "manual",
        baseAbilities: { str: 15, dex: 10, con: 14, int: 10, wis: 10, cha: 8 },
      });
      assert.equal(R.computeDerived(char1).maxHp, 12); // 10 + 2

      // Fighter hd=10, avg=6, conMod=+2 => lvl1=12 + 4*(6+2) = 44
      const char5 = createDefaultCharacter({
        level: 5,
        classId: "fighter__phb",
        hpMethod: "average",
        abilityMethod: "manual",
        baseAbilities: { str: 15, dex: 10, con: 14, int: 10, wis: 10, cha: 8 },
      });
      assert.equal(R.computeDerived(char5).maxHp, 44);
    });

    it("calcula PV com rolagens, Draconic Sorcerer, Tough e override", () => {
      const sorcerer = R.getClassById("sorcerer__phb");
      const draconic = (sorcerer.subclasses || []).find((s) => s.name.includes("Draconic"));
      const tough = R.getData().feats.find((f) => f.name === "Tough");

      const char = createDefaultCharacter({
        level: 4,
        classId: sorcerer.id,
        subclassId: draconic.id, // +1 HP/lvl
        hpMethod: "roll",
        hpRolls: { "2": 5, "3": 4, "4": 6 },
        abilityMethod: "manual",
        baseAbilities: { str: 8, dex: 14, con: 12, int: 10, wis: 10, cha: 15 }, // CON 12 (+1)
        asiChoices: {
          "4": { type: "feat", featId: tough.id }, // +2 HP/lvl
        },
      });
      // Sorcerer hd=6, conMod=+1: lvl1=7, lvl2=(5+1)=6, lvl3=(4+1)=5, lvl4=(6+1)=7 => 25
      // Draconic (+4), Tough (+8) => 37
      assert.equal(R.computeDerived(char).maxHp, 37);

      const overridden = createDefaultCharacter({
        level: 4,
        classId: sorcerer.id,
        hpOverride: 99,
      });
      assert.equal(R.computeDerived(overridden).maxHp, 99);
    });
  });

  describe("Classe de Armadura (CA)", () => {
    const manualAbilities = { str: 16, dex: 16, con: 14, int: 10, wis: 14, cha: 10 }; // +3 DEX, +2 CON, +2 WIS

    it("calcula CA sem armadura, com armadura leve/média/pesada e escudo", () => {
      const charNoArmor = createDefaultCharacter({
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
        equipment: [],
      });
      assert.equal(R.computeDerived(charNoArmor).ac, 13);

      const charLight = createDefaultCharacter({
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
        equipment: [{ category: "armor", armorType: "LA", ac: 12, equipped: true }],
      });
      assert.equal(R.computeDerived(charLight).ac, 15);

      const charMedShield = createDefaultCharacter({
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
        equipment: [
          { category: "armor", armorType: "MA", ac: 15, equipped: true },
          { category: "armor", armorType: "S", ac: 2, equipped: true },
        ],
      });
      // 15 + min(2, 3) + 2 = 19
      assert.equal(R.computeDerived(charMedShield).ac, 19);

      const charHeavy = createDefaultCharacter({
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
        equipment: [{ category: "armor", armorType: "HA", ac: 18, equipped: true }],
      });
      assert.equal(R.computeDerived(charHeavy).ac, 18);
    });

    it("aplica Defesa sem Armadura de Bárbaro, Monge, Feiticeiro Dracônico e acOverride", () => {
      const sorc = R.getClassById("sorcerer__phb");
      const draconic = (sorc.subclasses || []).find((s) => s.name.includes("Draconic"));

      const charBarbShield = createDefaultCharacter({
        classId: "barbarian__phb",
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
        equipment: [{ category: "armor", armorType: "S", ac: 2, equipped: true }],
      });
      // Bárbaro usa escudo: 10 + 3 (DEX) + 2 (CON) + 2 (Shield) = 17
      assert.equal(R.computeDerived(charBarbShield).ac, 17);

      const charMonkShield = createDefaultCharacter({
        classId: "monk__phb",
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
        equipment: [{ category: "armor", armorType: "S", ac: 2, equipped: true }],
      });
      // Monge perde defesa sem armadura se usar escudo: 10 + 3 + 2 = 15
      assert.equal(R.computeDerived(charMonkShield).ac, 15);

      const charMonk = createDefaultCharacter({
        classId: "monk__phb",
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
      });
      assert.equal(R.computeDerived(charMonk).ac, 15); // 10 + 3 + 2

      const charDraconic = createDefaultCharacter({
        level: 1,
        classId: sorc.id,
        subclassId: draconic.id,
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
      });
      assert.equal(R.computeDerived(charDraconic).ac, 16); // 13 + 3

      const overrideChar = createDefaultCharacter({
        classId: "barbarian__phb",
        acOverride: 22,
      });
      assert.equal(R.computeDerived(overrideChar).ac, 22);
    });
  });

  describe("Salvaguardas e Perícias", () => {
    it("calcula salvaguardas da classe e talento Resilient", () => {
      const resilient = R.getData().feats.find((f) => f.name === "Resilient");
      const char = createDefaultCharacter({
        level: 5, // prof = +3
        classId: "fighter__phb", // saves: str, con
        abilityMethod: "manual",
        baseAbilities: { str: 16, dex: 12, con: 14, int: 10, wis: 13, cha: 8 },
        asiChoices: {
          "4": { type: "feat", featId: resilient.id, featAbility: "wis" },
        },
      });
      const derived = R.computeDerived(char);
      assert.equal(derived.saves.str.proficient, true);
      assert.equal(derived.saves.str.bonus, 6); // +3 + 3
      assert.equal(derived.saves.con.proficient, true);
      assert.equal(derived.saves.con.bonus, 5); // +2 + 3
      assert.equal(derived.saves.wis.proficient, true);
      assert.equal(derived.saves.wis.bonus, 5); // (13+1=14 -> +2) + 3
      assert.equal(derived.saves.dex.proficient, false);
      assert.equal(derived.saves.dex.bonus, 1);
    });

    it("calcula perícias com proficiência, especialização, Jack of All Trades e Percepção Passiva", () => {
      const char = createDefaultCharacter({
        level: 5, // prof = +3, Jack of All Trades = +1
        classId: "bard__phb",
        abilityMethod: "manual",
        baseAbilities: { str: 10, dex: 16, con: 12, int: 10, wis: 14, cha: 18 },
        skillProficiencies: ["perception", "stealth"],
        skillExpertise: ["stealth"],
      });
      const res = R.computeDerived(char).skills;
      const stealth = res.list.find((s) => s.key === "stealth");
      const perception = res.list.find((s) => s.key === "perception");
      const athletics = res.list.find((s) => s.key === "athletics");

      assert.equal(stealth.expertise, true);
      assert.equal(stealth.bonus, 9); // 3 + 3*2
      assert.equal(perception.proficient, true);
      assert.equal(perception.bonus, 5); // 2 + 3
      assert.equal(athletics.jackOfAllTrades, true);
      assert.equal(athletics.bonus, 1); // 0 + floor(3/2)
      assert.equal(res.passivePerception, 15); // 10 + 5
    });
  });

  describe("Conjuração", () => {
    const manualAbilities = { str: 10, dex: 14, con: 12, int: 18, wis: 16, cha: 16 }; // INT +4, WIS +3, CHA +3

    it("desabilita conjuração para classes não conjuradoras sem subclasse mágica", () => {
      const char = createDefaultCharacter({ level: 5, classId: "fighter__phb" });
      assert.equal(R.computeDerived(char).spellcasting.enabled, false);
    });

    it("calcula conjuração de Mago (full caster, preparadas e grimório)", () => {
      const char = createDefaultCharacter({
        level: 5,
        classId: "wizard__phb",
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
      });
      const sc = R.computeDerived(char).spellcasting;

      assert.equal(sc.enabled, true);
      assert.equal(sc.ability, "int");
      assert.equal(sc.saveDC, 15); // 8 + 3 + 4
      assert.equal(sc.attackBonus, 7); // 3 + 4
      assert.deepEqual(sc.slots, [4, 3, 2, 0, 0, 0, 0, 0, 0]);
      assert.equal(sc.spellsLimit, 9); // 5 + 4
      assert.equal(sc.spellbookLimit, 14); // 6 + 4*2
      assert.equal(sc.maxSpellLevel, 3);
    });

    it("calcula conjuração de Paladino (1/2 caster), Cavaleiro Arcano (1/3) e Bruxo (Pact)", () => {
      const charPal1 = createDefaultCharacter({ level: 1, classId: "paladin__phb", abilityMethod: "manual", baseAbilities: manualAbilities });
      assert.deepEqual(R.computeDerived(charPal1).spellcasting.slots, [0, 0, 0, 0, 0, 0, 0, 0, 0]);

      const charPal5 = createDefaultCharacter({ level: 5, classId: "paladin__phb", abilityMethod: "manual", baseAbilities: manualAbilities });
      assert.deepEqual(R.computeDerived(charPal5).spellcasting.slots, [4, 2, 0, 0, 0, 0, 0, 0, 0]);

      const fighter = R.getClassById("fighter__phb");
      const ek = (fighter.subclasses || []).find((s) => s.name.includes("Eldritch Knight"));
      const charEk3 = createDefaultCharacter({ level: 3, classId: fighter.id, subclassId: ek.id, abilityMethod: "manual", baseAbilities: manualAbilities });
      const scEk3 = R.computeDerived(charEk3).spellcasting;
      assert.equal(scEk3.enabled, true);
      assert.deepEqual(scEk3.slots, [2, 0, 0, 0, 0, 0, 0, 0, 0]);
      assert.equal(scEk3.cantripsLimit, 2);

      const charLock11 = createDefaultCharacter({ level: 11, classId: "warlock__phb", abilityMethod: "manual", baseAbilities: manualAbilities });
      const scLock11 = R.computeDerived(charLock11).spellcasting;
      assert.equal(scLock11.pact.slots, 3);
      assert.equal(scLock11.pact.slotLevel, 5);
      assert.equal(scLock11.slots[5], 1); // Mystic Arcanum 6º círculo
    });
  });
});
