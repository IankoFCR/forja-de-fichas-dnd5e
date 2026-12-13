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

  describe("Regras Avançadas (Issue #31)", () => {
    const manualAbilities = { str: 16, dex: 14, con: 14, int: 16, wis: 12, cha: 10 };
    it("calcula ataques de Monge com Destreza e Artes Marciais, bônus mágico e dano versátil", () => {
      const shortsword = R.getData().items.find((i) => i.name === "Shortsword");
      const quarterstaff = R.getData().items.find((i) => i.name === "Quarterstaff");
      const dagger = R.getData().items.find((i) => i.name === "Dagger");
      const moonSickle = R.getData().items.find((i) => i.name === "+1 Moon Sickle");
      const monkAbilities = { str: 10, dex: 16, con: 12, int: 10, wis: 14, cha: 8 };

      const charMonk5 = createDefaultCharacter({
        level: 5,
        classId: "monk__phb",
        abilityMethod: "manual",
        baseAbilities: monkAbilities,
        equipment: [
          { ...dagger, uid: "w1", equipped: true },
          { ...quarterstaff, uid: "w2", equipped: true },
          { ...shortsword, uid: "w3", equipped: true },
        ],
      });
      const d5 = R.computeDerived(charMonk5);
      // Adaga (1d4 -> 1d6 Artes Marciais nv 5), DES +3, prof +3
      assert.equal(d5.weapons[0].attack.hitBonus, 6);
      assert.ok(d5.weapons[0].attack.dmgStr.startsWith("1d6 + 3"));
      // Bordão (1d6 / dmg2 1d8), DES +3
      assert.equal(d5.weapons[1].attack.hitBonus, 6);
      assert.ok(d5.weapons[1].attack.dmgStr.includes("1d6 + 3 (2M: 1d8 + 3)"));

      // Monge nível 11 usando armadura perde Artes Marciais (usa FOR +0 em Bordão)
      const leather = R.getData().items.find((i) => i.name === "Leather Armor");
      const charMonkArmored = createDefaultCharacter({
        level: 11,
        classId: "monk__phb",
        abilityMethod: "manual",
        baseAbilities: monkAbilities,
        equipment: [
          { ...leather, uid: "a1", equipped: true },
          { ...quarterstaff, uid: "w2", equipped: true },
        ],
      });
      const dArmored = R.computeDerived(charMonkArmored);
      assert.equal(dArmored.weapons[0].attack.hitBonus, 4); // prof +4 + FOR +0
      assert.ok(dArmored.weapons[0].attack.dmgStr.includes("1d6 (2M: 1d8)"));

      // Arma mágica +1
      const charMagic = createDefaultCharacter({
        level: 5,
        classId: "fighter__phb",
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
        equipment: [{ ...moonSickle, uid: "w4", equipped: true }],
      });
      const dMagic = R.computeDerived(charMagic);
      // Fighter FOR +3, prof +3, +1 mágico = +7; dano 1d4 + 4
      assert.equal(dMagic.weapons[0].attack.hitBonus, 7);
      assert.ok(dMagic.weapons[0].attack.dmgStr.startsWith("1d4 + 4"));
    });

    it("aplica bônus mágicos de armadura, escudo e itens gear equipados na CA", () => {
      const chainMail = R.getData().items.find((i) => i.name === "Chain Mail");
      const shield = R.getData().items.find((i) => i.name === "Shield");
      const ring = R.getData().items.find((i) => i.name === "Ring of Protection");
      const cloak = R.getData().items.find((i) => i.name === "Cloak of Protection");
      const bracers = R.getData().items.find((i) => i.name === "Bracers of Defense");

      const charArmored = createDefaultCharacter({
        level: 5,
        classId: "fighter__phb",
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
        equipment: [
          { ...chainMail, name: "Chain Mail +1", uid: "a1", equipped: true },
          { ...shield, name: "Shield +2", uid: "s1", equipped: true },
          { ...ring, uid: "g1", equipped: true },
          { ...cloak, uid: "g2", equipped: false }, // não equipado não soma
          { ...bracers, uid: "g3", equipped: true }, // com armadura/escudo não soma
        ],
      });
      // 16 (Chain Mail) + 1 (+1) + 2 (Shield) + 2 (+2) + 1 (Ring) = 22
      assert.equal(R.computeDerived(charArmored).ac, 22);

      const charMonkBracers = createDefaultCharacter({
        level: 1,
        classId: "monk__phb",
        abilityMethod: "manual",
        baseAbilities: { str: 10, dex: 16, con: 10, int: 10, wis: 14, cha: 10 },
        equipment: [{ ...bracers, uid: "g3", equipped: true }],
      });
      // 10 + 3 (DES) + 2 (SAB) + 2 (Bracers) = 17
      assert.equal(R.computeDerived(charMonkBracers).ac, 17);
    });

    it("calcula deslocamento de Bárbaro/Monge, iniciativa e salvaguardas avançadas", () => {
      const chainMail = R.getData().items.find((i) => i.name === "Chain Mail");
      const charBarb = createDefaultCharacter({
        level: 5,
        raceId: "human__phb",
        classId: "barbarian__phb",
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
        equipment: [],
      });
      assert.equal(R.computeDerived(charBarb).speed, 40);

      charBarb.equipment = [{ ...chainMail, uid: "a1", equipped: true }];
      assert.equal(R.computeDerived(charBarb).speed, 30);

      const charMonk14 = createDefaultCharacter({
        level: 14,
        raceId: "human__phb",
        classId: "monk__phb",
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
        equipment: [],
      });
      const dMonk14 = R.computeDerived(charMonk14);
      assert.equal(dMonk14.speed, 55); // 30 + 25 Unarmored Movement
      assert.equal(dMonk14.saves.cha.proficient, true); // Diamond Soul

      // Bardo nível 2: Jack of All Trades na iniciativa
      const charBard2 = createDefaultCharacter({
        level: 2,
        classId: "bard__phb",
        abilityMethod: "manual",
        baseAbilities: manualAbilities, // dex 14 -> +2
      });
      assert.equal(R.computeDerived(charBard2).initiative, 3); // +2 + floor(2/2)

      // Guerreiro Campeão nível 7: Remarkable Athlete na iniciativa
      const fighter = R.getClassById("fighter__phb");
      const champion = (fighter.subclasses || []).find((s) => s.name.includes("Champion"));
      const charChamp7 = createDefaultCharacter({
        level: 7,
        classId: fighter.id,
        subclassId: champion.id,
        abilityMethod: "manual",
        baseAbilities: manualAbilities, // dex 14 -> +2, prof +3 -> ceil(3/2)=2
      });
      assert.equal(R.computeDerived(charChamp7).initiative, 4);

      // Ladino nível 15: Slippery Mind (Sabedoria)
      const charRogue15 = createDefaultCharacter({
        level: 15,
        classId: "rogue__phb",
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
      });
      assert.equal(R.computeDerived(charRogue15).saves.wis.proficient, true);

      // Paladino nível 6: Aura of Protection (+CAR) + Ring of Protection
      const ring = R.getData().items.find((i) => i.name === "Ring of Protection");
      const charPal6 = createDefaultCharacter({
        level: 6,
        classId: "paladin__phb",
        abilityMethod: "manual",
        baseAbilities: { str: 16, dex: 10, con: 14, int: 8, wis: 10, cha: 16 },
        equipment: [{ ...ring, uid: "g1", equipped: true }],
      });
      const dPal6 = R.computeDerived(charPal6);
      // FOR (+3) + Aura (+3) + Ring (+1) = +7
      assert.equal(dPal6.saves.str.bonus, 7);
      // SAB (+0) + prof (+3) + Aura (+3) + Ring (+1) = +7
      assert.equal(dPal6.saves.wis.bonus, 7);
    });

    it("reconhece proficiência de armas por raça, subclasse e talento Weapon Master", () => {
      const longbow = R.getData().items.find((i) => i.name === "Longbow");
      const greataxe = R.getData().items.find((i) => i.name === "Greataxe");
      const highElf = R.getData().races.find((r) => r.name === "Elf (High)");
      const wizard = R.getClassById("wizard__phb");
      const bard = R.getClassById("bard__phb");
      const valor = (bard.subclasses || []).find((s) => s.name.includes("Valor"));
      const weaponMaster = R.getData().feats.find((f) => f.name === "Weapon Master");

      // Mago High Elf tem proficiência com Longbow (Elf Weapon Training)
      const charElfWiz = createDefaultCharacter({
        level: 1,
        raceId: highElf.id,
        classId: wizard.id,
        equipment: [{ ...longbow, uid: "w1", equipped: true }],
      });
      assert.equal(R.computeDerived(charElfWiz).weapons[0].attack.proficient, true);

      // Bardo College of Valor nível 3 ganha proficiência com armas marciais
      const charValor = createDefaultCharacter({
        level: 3,
        classId: bard.id,
        subclassId: valor.id,
        equipment: [{ ...greataxe, uid: "w2", equipped: true }],
      });
      assert.equal(R.computeDerived(charValor).weapons[0].attack.proficient, true);

      // Mago com talento Weapon Master escolhendo Greataxe
      const charWM = createDefaultCharacter({
        level: 4,
        classId: wizard.id,
        asiChoices: {
          "4": { type: "feat", featId: weaponMaster.id, featAbility: "str", featWeapons: [greataxe.id] },
        },
        equipment: [{ ...greataxe, uid: "w3", equipped: true }],
      });
      assert.equal(R.computeDerived(charWM).weapons[0].attack.proficient, true);
    });
  });

  describe("evaluateFeatPrerequisite & isStepCompleted", () => {
    it("avalia pré-requisitos de atributo, nível, conjuração, proficiência, raça e narrativos", () => {
      const data = R.getData();
      const fighter = data.classes.find((c) => c.name === "Fighter" && c.source === "PHB");
      const wizard = data.classes.find((c) => c.name === "Wizard" && c.source === "PHB");
      const elf = data.races.find((r) => r.baseName === "Elf");
      const halfElf = data.races.find((r) => r.baseName === "Half-Elf");
      const halfling = data.races.find((r) => r.baseName === "Halfling");

      const grappler = data.feats.find((f) => f.name === "Grappler"); // STR 13+
      const ritualCaster = data.feats.find((f) => f.name === "Ritual Caster"); // INT 13+ or WIS 13+
      const elementalAdept = data.feats.find((f) => f.name === "Elemental Adept"); // Spellcasting or Pact Magic
      const heavilyArmored = data.feats.find((f) => f.name === "Heavily Armored"); // Proficiency with medium armor
      const drowHighMagic = data.feats.find((f) => f.name === "Drow High Magic"); // elf
      const elvenAcc = data.feats.find((f) => f.name === "Elven Accuracy"); // elf or half-elf
      const squatNimbleness = data.feats.find((f) => f.name === "Squat Nimbleness"); // dwarf or small race
      const aberrant = data.feats.find((f) => f.name === "Aberrant Dragonmark"); // No other dragonmark

      const wizardHalfElf = createDefaultCharacter({
        level: 4,
        raceId: halfElf.id,
        classId: wizard.id,
        baseAbilities: { str: 8, dex: 14, con: 13, int: 15, wis: 10, cha: 12 },
      });
      const derivedWiz = R.computeDerived(wizardHalfElf);

      assert.equal(R.evaluateFeatPrerequisite(grappler, wizardHalfElf, derivedWiz).status, "unmet");
      assert.equal(R.evaluateFeatPrerequisite(ritualCaster, wizardHalfElf, derivedWiz).status, "met");
      assert.equal(R.evaluateFeatPrerequisite(elementalAdept, wizardHalfElf, derivedWiz).status, "met");
      assert.equal(R.evaluateFeatPrerequisite(heavilyArmored, wizardHalfElf, derivedWiz).status, "unmet");
      assert.equal(R.evaluateFeatPrerequisite(drowHighMagic, wizardHalfElf, derivedWiz).status, "unmet");
      assert.equal(R.evaluateFeatPrerequisite(elvenAcc, wizardHalfElf, derivedWiz).status, "met");
      assert.equal(R.evaluateFeatPrerequisite(squatNimbleness, wizardHalfElf, derivedWiz).status, "unmet");
      assert.equal(R.evaluateFeatPrerequisite(aberrant, wizardHalfElf, derivedWiz).status, "unknown");

      const fighterElf = createDefaultCharacter({
        level: 4,
        raceId: elf.id,
        classId: fighter.id,
        baseAbilities: { str: 15, dex: 14, con: 13, int: 10, wis: 12, cha: 8 },
      });
      const derivedFtr = R.computeDerived(fighterElf);
      assert.equal(R.evaluateFeatPrerequisite(grappler, fighterElf, derivedFtr).status, "met");
      assert.equal(R.evaluateFeatPrerequisite(elementalAdept, fighterElf, derivedFtr).status, "unmet");
      assert.equal(R.evaluateFeatPrerequisite(heavilyArmored, fighterElf, derivedFtr).status, "met");
      assert.equal(R.evaluateFeatPrerequisite(drowHighMagic, fighterElf, derivedFtr).status, "met");

      const halflingChar = createDefaultCharacter({ raceId: halfling.id });
      const derivedHalf = R.computeDerived(halflingChar);
      assert.equal(R.evaluateFeatPrerequisite(squatNimbleness, halflingChar, derivedHalf).status, "met");
    });

    it("isStepCompleted valida pendências reais nas Etapas 3, 5 e 6", () => {
      const data = R.getData();
      const fighter = data.classes.find((c) => c.name === "Fighter" && c.source === "PHB");
      const champion = fighter.subclasses.find((s) => s.name.includes("Champion"));
      const human = data.races.find((r) => r.baseName === "Human" && r.source === "PHB");
      const acolyte = data.backgrounds.find((b) => b.name === "Acolyte");

      // Etapa 5: point buy com pontos sobrando deve ser false
      const incompletePb = createDefaultCharacter({
        abilityMethod: "pointbuy",
        baseAbilities: { str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 },
      });
      assert.equal(R.isStepCompleted(5, incompletePb, R.computeDerived(incompletePb)), false);

      const completePb = createDefaultCharacter({ abilityMethod: "pointbuy" }); // 27 pts
      assert.equal(R.isStepCompleted(5, completePb, R.computeDerived(completePb)), true);

      // Etapa 5: roll sem alocar todos os 6
      const incompleteRoll = createDefaultCharacter({
        abilityMethod: "roll",
        rolledPool: [{ total: 15, dice: [5, 5, 5, 2] }],
        rolledAssignments: { str: 0, dex: null, con: null, int: null, wis: null, cha: null },
      });
      assert.equal(R.isStepCompleted(5, incompleteRoll, R.computeDerived(incompleteRoll)), false);

      // Etapa 3: falta subclasse no nível 4, perícias e ASI
      const incompleteStep3 = createDefaultCharacter({
        level: 4,
        classId: fighter.id,
      });
      assert.equal(R.isStepCompleted(3, incompleteStep3, R.computeDerived(incompleteStep3)), false);

      const completeStep3 = createDefaultCharacter({
        level: 4,
        classId: fighter.id,
        subclassId: champion.id,
        skillProficiencies: ["athletics", "perception"],
        asiChoices: { "4": { type: "asi", asiMode: "2", asiAb1: "str" } },
      });
      assert.equal(R.isStepCompleted(3, completeStep3, R.computeDerived(completeStep3)), true);

      // Etapa 6: idiomas concedidos e maestrias de armas pendentes
      const incompleteStep6 = createDefaultCharacter({
        raceId: human.id,
        classId: fighter.id,
        backgroundId: acolyte.id,
        languages: [],
      });
      assert.equal(R.isStepCompleted(6, incompleteStep6, R.computeDerived(incompleteStep6)), false);

      const langSlots = R.getGrantedLanguageSlotCount(human, acolyte);
      const missingMasteryStep6 = createDefaultCharacter({
        raceId: human.id,
        classId: fighter.id,
        backgroundId: acolyte.id,
        languages: ["Elvish", "Dwarvish", "Draconic"].slice(0, langSlots),
      });
      assert.equal(R.isStepCompleted(6, missingMasteryStep6, R.computeDerived(missingMasteryStep6)), false);

      const completeStep6 = createDefaultCharacter({
        raceId: human.id,
        classId: fighter.id,
        backgroundId: acolyte.id,
        languages: ["Elvish", "Dwarvish", "Draconic"].slice(0, langSlots),
        weaponMasteries: ["longsword__phb", "longbow__phb", "greatsword__phb"],
      });
      assert.equal(R.isStepCompleted(6, completeStep6, R.computeDerived(completeStep6)), true);
    });
  });
});
