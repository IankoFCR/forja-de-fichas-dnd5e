import { beforeAll, describe, expect, it } from "vitest";
import * as R from "../src/domain/rules";
import { createDefaultCharacter } from "../src/domain/state";
import type { EquipmentItem } from "../src/types/dnd";
import { ensureTestCatalogs } from "./setup";

describe("DND_RULES - Núcleo de Regras", () => {
  beforeAll(async () => {
    await ensureTestCatalogs();
  });

  describe("Modificadores, Proficiência e Point Buy", () => {
    it("calcula modificadores e formatação corretamente", () => {
      expect(R.getMod(1)).toBe(-5);
      expect(R.getMod(8)).toBe(-1);
      expect(R.getMod(10)).toBe(0);
      expect(R.getMod(11)).toBe(0);
      expect(R.getMod(15)).toBe(2);
      expect(R.getMod(20)).toBe(5);
      expect(R.formatMod(3)).toBe("+3");
      expect(R.formatMod(0)).toBe("+0");
      expect(R.formatMod(-2)).toBe("-2");
    });

    it("calcula bônus de proficiência por nível (1 a 20)", () => {
      expect(R.getProficiencyBonus(1)).toBe(2);
      expect(R.getProficiencyBonus(4)).toBe(2);
      expect(R.getProficiencyBonus(5)).toBe(3);
      expect(R.getProficiencyBonus(9)).toBe(4);
      expect(R.getProficiencyBonus(13)).toBe(5);
      expect(R.getProficiencyBonus(17)).toBe(6);
      expect(R.getProficiencyBonus(20)).toBe(6);
    });

    it("calcula custo de Point Buy para Standard Array (27 pontos)", () => {
      const standard = { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 };
      expect(R.getPointBuySpent(standard)).toBe(27);
    });

    it("calcula custo de Point Buy para extremos (todos 8 = 0, todos 15 = 54, acima de 15)", () => {
      expect(R.getPointBuySpent({ str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 })).toBe(0);
      expect(R.getPointBuySpent({ str: 15, dex: 15, con: 15, int: 15, wis: 15, cha: 15 })).toBe(54);
      expect(R.getPointBuySpent({ str: 17, dex: 8, con: 8, int: 8, wis: 8, cha: 8 })).toBe(13);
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
      expect(R.computeDerived(char1).maxHp).toBe(12);

      const char5 = createDefaultCharacter({
        level: 5,
        classId: "fighter__phb",
        hpMethod: "average",
        abilityMethod: "manual",
        baseAbilities: { str: 15, dex: 10, con: 14, int: 10, wis: 10, cha: 8 },
      });
      expect(R.computeDerived(char5).maxHp).toBe(44);
    });

    it("calcula PV com rolagens, Draconic Sorcerer, Tough e override", () => {
      const sorcerer = R.getClassById("sorcerer__phb")!;
      const draconic = (sorcerer.subclasses || []).find((s) => s.name.includes("Draconic"))!;
      const tough = R.getData().feats.find((f) => f.name === "Tough")!;

      const char = createDefaultCharacter({
        level: 4,
        classId: sorcerer.id,
        subclassId: draconic.id,
        hpMethod: "roll",
        hpRolls: { "2": 5, "3": 4, "4": 6 },
        abilityMethod: "manual",
        baseAbilities: { str: 8, dex: 14, con: 12, int: 10, wis: 10, cha: 15 },
        asiChoices: {
          "4": { type: "feat", featId: tough.id },
        },
      });
      expect(R.computeDerived(char).maxHp).toBe(37);

      const overridden = createDefaultCharacter({
        level: 4,
        classId: sorcerer.id,
        hpOverride: 99,
      });
      expect(R.computeDerived(overridden).maxHp).toBe(99);
    });
  });

  describe("Classe de Armadura (CA)", () => {
    const manualAbilities = { str: 16, dex: 16, con: 14, int: 10, wis: 14, cha: 10 };

    it("calcula CA sem armadura, com armadura leve/média/pesada e escudo", () => {
      const charNoArmor = createDefaultCharacter({
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
        equipment: [],
      });
      expect(R.computeDerived(charNoArmor).ac).toBe(13);

      const charLight = createDefaultCharacter({
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
        equipment: [{ uid: "a1", id: "la", name: "Leather", category: "armor", armorType: "LA", ac: 12, qty: 1, equipped: true }],
      });
      expect(R.computeDerived(charLight).ac).toBe(15);

      const charMedShield = createDefaultCharacter({
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
        equipment: [
          { uid: "a1", id: "ma", name: "Half Plate", category: "armor", armorType: "MA", ac: 15, qty: 1, equipped: true },
          { uid: "s1", id: "sh", name: "Shield", category: "armor", armorType: "S", ac: 2, qty: 1, equipped: true },
        ],
      });
      expect(R.computeDerived(charMedShield).ac).toBe(19);

      const charHeavy = createDefaultCharacter({
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
        equipment: [{ uid: "a1", id: "ha", name: "Plate", category: "armor", armorType: "HA", ac: 18, qty: 1, equipped: true }],
      });
      expect(R.computeDerived(charHeavy).ac).toBe(18);
    });

    it("aplica Defesa sem Armadura de Bárbaro, Monge, Feiticeiro Dracônico e acOverride", () => {
      const sorc = R.getClassById("sorcerer__phb")!;
      const draconic = (sorc.subclasses || []).find((s) => s.name.includes("Draconic"))!;

      const charBarbShield = createDefaultCharacter({
        classId: "barbarian__phb",
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
        equipment: [{ uid: "s1", id: "sh", name: "Shield", category: "armor", armorType: "S", ac: 2, qty: 1, equipped: true }],
      });
      expect(R.computeDerived(charBarbShield).ac).toBe(17);

      const charMonkShield = createDefaultCharacter({
        classId: "monk__phb",
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
        equipment: [{ uid: "s1", id: "sh", name: "Shield", category: "armor", armorType: "S", ac: 2, qty: 1, equipped: true }],
      });
      expect(R.computeDerived(charMonkShield).ac).toBe(15);

      const charMonk = createDefaultCharacter({
        classId: "monk__phb",
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
      });
      expect(R.computeDerived(charMonk).ac).toBe(15);

      const charDraconic = createDefaultCharacter({
        level: 1,
        classId: sorc.id,
        subclassId: draconic.id,
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
      });
      expect(R.computeDerived(charDraconic).ac).toBe(16);

      const overrideChar = createDefaultCharacter({
        classId: "barbarian__phb",
        acOverride: 22,
      });
      expect(R.computeDerived(overrideChar).ac).toBe(22);
    });
  });

  describe("Salvaguardas e Perícias", () => {
    it("calcula salvaguardas da classe e talento Resilient", () => {
      const resilient = R.getData().feats.find((f) => f.name === "Resilient")!;
      const char = createDefaultCharacter({
        level: 5,
        classId: "fighter__phb",
        abilityMethod: "manual",
        baseAbilities: { str: 16, dex: 12, con: 14, int: 10, wis: 13, cha: 8 },
        asiChoices: {
          "4": { type: "feat", featId: resilient.id, featAbility: "wis" },
        },
      });
      const derived = R.computeDerived(char);
      expect(derived.saves.str.proficient).toBe(true);
      expect(derived.saves.str.bonus).toBe(6);
      expect(derived.saves.con.proficient).toBe(true);
      expect(derived.saves.con.bonus).toBe(5);
      expect(derived.saves.wis.proficient).toBe(true);
      expect(derived.saves.wis.bonus).toBe(5);
      expect(derived.saves.dex.proficient).toBe(false);
      expect(derived.saves.dex.bonus).toBe(1);
    });

    it("calcula perícias com proficiência, especialização, Jack of All Trades e Percepção Passiva", () => {
      const char = createDefaultCharacter({
        level: 5,
        classId: "bard__phb",
        abilityMethod: "manual",
        baseAbilities: { str: 10, dex: 16, con: 12, int: 10, wis: 14, cha: 18 },
        skillProficiencies: ["perception", "stealth"],
        skillExpertise: ["stealth"],
      });
      const res = R.computeDerived(char).skills;
      const stealth = res.list.find((s) => s.key === "stealth")!;
      const perception = res.list.find((s) => s.key === "perception")!;
      const athletics = res.list.find((s) => s.key === "athletics")!;

      expect(stealth.expertise).toBe(true);
      expect(stealth.bonus).toBe(9);
      expect(perception.proficient).toBe(true);
      expect(perception.bonus).toBe(5);
      expect(athletics.jackOfAllTrades).toBe(true);
      expect(athletics.bonus).toBe(1);
      expect(res.passivePerception).toBe(15);
    });
  });

  describe("Conjuração", () => {
    const manualAbilities = { str: 10, dex: 14, con: 12, int: 18, wis: 16, cha: 16 };

    it("desabilita conjuração para classes não conjuradoras sem subclasse mágica", () => {
      const char = createDefaultCharacter({ level: 5, classId: "fighter__phb" });
      expect(R.computeDerived(char).spellcasting.enabled).toBe(false);
    });

    it("calcula conjuração de Mago (full caster, preparadas e grimório)", () => {
      const char = createDefaultCharacter({
        level: 5,
        classId: "wizard__phb",
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
      });
      const sc = R.computeDerived(char).spellcasting;

      expect(sc.enabled).toBe(true);
      expect(sc.ability).toBe("int");
      expect(sc.saveDC).toBe(15);
      expect(sc.attackBonus).toBe(7);
      expect(sc.slots).toEqual([4, 3, 2, 0, 0, 0, 0, 0, 0]);
      expect(sc.spellsLimit).toBe(9);
      expect(sc.spellbookLimit).toBe(14);
      expect(sc.maxSpellLevel).toBe(3);
    });

    it("calcula conjuração de Paladino (1/2 caster), Cavaleiro Arcano (1/3) e Bruxo (Pact)", () => {
      const charPal1 = createDefaultCharacter({
        level: 1,
        classId: "paladin__phb",
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
      });
      expect(R.computeDerived(charPal1).spellcasting.slots).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0]);

      const charPal5 = createDefaultCharacter({
        level: 5,
        classId: "paladin__phb",
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
      });
      expect(R.computeDerived(charPal5).spellcasting.slots).toEqual([4, 2, 0, 0, 0, 0, 0, 0, 0]);

      const fighter = R.getClassById("fighter__phb")!;
      const ek = (fighter.subclasses || []).find((s) => s.name.includes("Eldritch Knight"))!;
      const charEk3 = createDefaultCharacter({
        level: 3,
        classId: fighter.id,
        subclassId: ek.id,
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
      });
      const scEk3 = R.computeDerived(charEk3).spellcasting;
      expect(scEk3.enabled).toBe(true);
      expect(scEk3.slots).toEqual([2, 0, 0, 0, 0, 0, 0, 0, 0]);
      expect(scEk3.cantripsLimit).toBe(2);

      const charLock11 = createDefaultCharacter({
        level: 11,
        classId: "warlock__phb",
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
      });
      const scLock11 = R.computeDerived(charLock11).spellcasting;
      expect(scLock11.pact?.slots).toBe(3);
      expect(scLock11.pact?.slotLevel).toBe(5);
      expect(scLock11.slots[5]).toBe(1);
    });
  });

  describe("Regras Avançadas (Issue #31)", () => {
    const manualAbilities = { str: 16, dex: 14, con: 14, int: 16, wis: 12, cha: 10 };

    it("calcula ataques de Monge com Destreza e Artes Marciais, bônus mágico e dano versátil", () => {
      const shortsword = R.getData().items.find((i) => i.name === "Shortsword")!;
      const quarterstaff = R.getData().items.find((i) => i.name === "Quarterstaff")!;
      const dagger = R.getData().items.find((i) => i.name === "Dagger")!;
      const moonSickle = R.getData().items.find((i) => i.name === "+1 Moon Sickle")!;
      const monkAbilities = { str: 10, dex: 16, con: 12, int: 10, wis: 14, cha: 8 };

      const charMonk5 = createDefaultCharacter({
        level: 5,
        classId: "monk__phb",
        abilityMethod: "manual",
        baseAbilities: monkAbilities,
        equipment: [
          { ...dagger, uid: "w1", qty: 1, equipped: true },
          { ...quarterstaff, uid: "w2", qty: 1, equipped: true },
          { ...shortsword, uid: "w3", qty: 1, equipped: true },
        ],
      });
      const d5 = R.computeDerived(charMonk5);
      expect(d5.weapons[0].attack.hitBonus).toBe(6);
      expect(d5.weapons[0].attack.dmgStr.startsWith("1d6 + 3")).toBe(true);
      expect(d5.weapons[1].attack.hitBonus).toBe(6);
      expect(d5.weapons[1].attack.dmgStr.includes("1d6 + 3 (2M: 1d8 + 3)")).toBe(true);

      const leather = R.getData().items.find((i) => i.name === "Leather Armor")!;
      const charMonkArmored = createDefaultCharacter({
        level: 11,
        classId: "monk__phb",
        abilityMethod: "manual",
        baseAbilities: monkAbilities,
        equipment: [
          { ...leather, uid: "a1", qty: 1, equipped: true },
          { ...quarterstaff, uid: "w2", qty: 1, equipped: true },
        ],
      });
      const dArmored = R.computeDerived(charMonkArmored);
      expect(dArmored.weapons[0].attack.hitBonus).toBe(4);
      expect(dArmored.weapons[0].attack.dmgStr.includes("1d6 (2M: 1d8)")).toBe(true);

      const charMagic = createDefaultCharacter({
        level: 5,
        classId: "fighter__phb",
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
        equipment: [{ ...moonSickle, uid: "w4", qty: 1, equipped: true }],
      });
      const dMagic = R.computeDerived(charMagic);
      expect(dMagic.weapons[0].attack.hitBonus).toBe(7);
      expect(dMagic.weapons[0].attack.dmgStr.startsWith("1d4 + 4")).toBe(true);
    });

    it("aplica bônus mágicos de armadura, escudo e itens gear equipados na CA", () => {
      const chainMail = R.getData().items.find((i) => i.name === "Chain Mail")!;
      const shield = R.getData().items.find((i) => i.name === "Shield")!;
      const ring = R.getData().items.find((i) => i.name === "Ring of Protection")!;
      const cloak = R.getData().items.find((i) => i.name === "Cloak of Protection")!;
      const bracers = R.getData().items.find((i) => i.name === "Bracers of Defense")!;

      const charArmored = createDefaultCharacter({
        level: 5,
        classId: "fighter__phb",
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
        equipment: [
          { ...chainMail, name: "Chain Mail +1", uid: "a1", qty: 1, equipped: true },
          { ...shield, name: "Shield +2", uid: "s1", qty: 1, equipped: true },
          { ...ring, uid: "g1", qty: 1, equipped: true },
          { ...cloak, uid: "g2", qty: 1, equipped: false },
          { ...bracers, uid: "g3", qty: 1, equipped: true },
        ],
      });
      expect(R.computeDerived(charArmored).ac).toBe(22);

      const charMonkBracers = createDefaultCharacter({
        level: 1,
        classId: "monk__phb",
        abilityMethod: "manual",
        baseAbilities: { str: 10, dex: 16, con: 10, int: 10, wis: 14, cha: 10 },
        equipment: [{ ...bracers, uid: "g3", qty: 1, equipped: true }],
      });
      expect(R.computeDerived(charMonkBracers).ac).toBe(17);
    });

    it("calcula deslocamento de Bárbaro/Monge, iniciativa e salvaguardas avançadas", () => {
      const chainMail = R.getData().items.find((i) => i.name === "Chain Mail")!;
      const charBarb = createDefaultCharacter({
        level: 5,
        raceId: "human__phb",
        classId: "barbarian__phb",
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
        equipment: [],
      });
      expect(R.computeDerived(charBarb).speed).toBe(40);

      charBarb.equipment = [{ ...chainMail, uid: "a1", qty: 1, equipped: true } as EquipmentItem];
      expect(R.computeDerived(charBarb).speed).toBe(30);

      const charMonk14 = createDefaultCharacter({
        level: 14,
        raceId: "human__phb",
        classId: "monk__phb",
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
        equipment: [],
      });
      const dMonk14 = R.computeDerived(charMonk14);
      expect(dMonk14.speed).toBe(55);
      expect(dMonk14.saves.cha.proficient).toBe(true);

      const charBard2 = createDefaultCharacter({
        level: 2,
        classId: "bard__phb",
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
      });
      expect(R.computeDerived(charBard2).initiative).toBe(3);

      const fighter = R.getClassById("fighter__phb")!;
      const champion = (fighter.subclasses || []).find((s) => s.name.includes("Champion"))!;
      const charChamp7 = createDefaultCharacter({
        level: 7,
        classId: fighter.id,
        subclassId: champion.id,
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
      });
      expect(R.computeDerived(charChamp7).initiative).toBe(4);

      const charRogue15 = createDefaultCharacter({
        level: 15,
        classId: "rogue__phb",
        abilityMethod: "manual",
        baseAbilities: manualAbilities,
      });
      expect(R.computeDerived(charRogue15).saves.wis.proficient).toBe(true);

      const ring = R.getData().items.find((i) => i.name === "Ring of Protection")!;
      const charPal6 = createDefaultCharacter({
        level: 6,
        classId: "paladin__phb",
        abilityMethod: "manual",
        baseAbilities: { str: 16, dex: 10, con: 14, int: 8, wis: 10, cha: 16 },
        equipment: [{ ...ring, uid: "g1", qty: 1, equipped: true }],
      });
      const dPal6 = R.computeDerived(charPal6);
      expect(dPal6.saves.str.bonus).toBe(7);
      expect(dPal6.saves.wis.bonus).toBe(7);
    });

    it("reconhece proficiência de armas por raça, subclasse e talento Weapon Master", () => {
      const longbow = R.getData().items.find((i) => i.name === "Longbow")!;
      const greataxe = R.getData().items.find((i) => i.name === "Greataxe")!;
      const highElf = R.getData().races.find((r) => r.name === "Elf (High)")!;
      const wizard = R.getClassById("wizard__phb")!;
      const bard = R.getClassById("bard__phb")!;
      const valor = (bard.subclasses || []).find((s) => s.name.includes("Valor"))!;
      const weaponMaster = R.getData().feats.find((f) => f.name === "Weapon Master")!;

      const charElfWiz = createDefaultCharacter({
        level: 1,
        raceId: highElf.id,
        classId: wizard.id,
        equipment: [{ ...longbow, uid: "w1", qty: 1, equipped: true }],
      });
      expect(R.computeDerived(charElfWiz).weapons[0].attack.proficient).toBe(true);

      const charValor = createDefaultCharacter({
        level: 3,
        classId: bard.id,
        subclassId: valor.id,
        equipment: [{ ...greataxe, uid: "w2", qty: 1, equipped: true }],
      });
      expect(R.computeDerived(charValor).weapons[0].attack.proficient).toBe(true);

      const charWM = createDefaultCharacter({
        level: 4,
        classId: wizard.id,
        asiChoices: {
          "4": {
            type: "feat",
            featId: weaponMaster.id,
            featAbility: "str",
            featWeapons: [greataxe.id],
          },
        },
        equipment: [{ ...greataxe, uid: "w3", qty: 1, equipped: true }],
      });
      expect(R.computeDerived(charWM).weapons[0].attack.proficient).toBe(true);
    });
  });

  describe("evaluateFeatPrerequisite & isStepCompleted", () => {
    it("avalia pré-requisitos de atributo, nível, conjuração, proficiência, raça e narrativos", () => {
      const data = R.getData();
      const fighter = data.classes.find((c) => c.name === "Fighter" && c.source === "PHB")!;
      const wizard = data.classes.find((c) => c.name === "Wizard" && c.source === "PHB")!;
      const elf = data.races.find((r) => r.baseName === "Elf")!;
      const halfElf = data.races.find((r) => r.baseName === "Half-Elf")!;
      const halfling = data.races.find((r) => r.baseName === "Halfling")!;

      const grappler = data.feats.find((f) => f.name === "Grappler")!;
      const ritualCaster = data.feats.find((f) => f.name === "Ritual Caster")!;
      const elementalAdept = data.feats.find((f) => f.name === "Elemental Adept")!;
      const heavilyArmored = data.feats.find((f) => f.name === "Heavily Armored")!;
      const drowHighMagic = data.feats.find((f) => f.name === "Drow High Magic")!;
      const elvenAcc = data.feats.find((f) => f.name === "Elven Accuracy")!;
      const squatNimbleness = data.feats.find((f) => f.name === "Squat Nimbleness")!;
      const aberrant = data.feats.find((f) => f.name === "Aberrant Dragonmark")!;

      const wizardHalfElf = createDefaultCharacter({
        level: 4,
        raceId: halfElf.id,
        classId: wizard.id,
        baseAbilities: { str: 8, dex: 14, con: 13, int: 15, wis: 10, cha: 12 },
      });
      const derivedWiz = R.computeDerived(wizardHalfElf);

      expect(R.evaluateFeatPrerequisite(grappler, wizardHalfElf, derivedWiz).status).toBe("unmet");
      expect(R.evaluateFeatPrerequisite(ritualCaster, wizardHalfElf, derivedWiz).status).toBe("met");
      expect(R.evaluateFeatPrerequisite(elementalAdept, wizardHalfElf, derivedWiz).status).toBe("met");
      expect(R.evaluateFeatPrerequisite(heavilyArmored, wizardHalfElf, derivedWiz).status).toBe("unmet");
      expect(R.evaluateFeatPrerequisite(drowHighMagic, wizardHalfElf, derivedWiz).status).toBe("unmet");
      expect(R.evaluateFeatPrerequisite(elvenAcc, wizardHalfElf, derivedWiz).status).toBe("met");
      expect(R.evaluateFeatPrerequisite(squatNimbleness, wizardHalfElf, derivedWiz).status).toBe("unmet");
      expect(R.evaluateFeatPrerequisite(aberrant, wizardHalfElf, derivedWiz).status).toBe("unknown");

      const fighterElf = createDefaultCharacter({
        level: 4,
        raceId: elf.id,
        classId: fighter.id,
        baseAbilities: { str: 15, dex: 14, con: 13, int: 10, wis: 12, cha: 8 },
      });
      const derivedFtr = R.computeDerived(fighterElf);
      expect(R.evaluateFeatPrerequisite(grappler, fighterElf, derivedFtr).status).toBe("met");
      expect(R.evaluateFeatPrerequisite(elementalAdept, fighterElf, derivedFtr).status).toBe("unmet");
      expect(R.evaluateFeatPrerequisite(heavilyArmored, fighterElf, derivedFtr).status).toBe("met");
      expect(R.evaluateFeatPrerequisite(drowHighMagic, fighterElf, derivedFtr).status).toBe("met");

      const halflingChar = createDefaultCharacter({ raceId: halfling.id });
      const derivedHalf = R.computeDerived(halflingChar);
      expect(R.evaluateFeatPrerequisite(squatNimbleness, halflingChar, derivedHalf).status).toBe("met");
    });

    it("isStepCompleted valida pendências reais nas Etapas 3, 4, 5 e 6", () => {
      const data = R.getData();
      const fighter = data.classes.find((c) => c.name === "Fighter" && c.source === "PHB")!;
      const champion = fighter.subclasses.find((s) => s.name.includes("Champion"))!;
      const human = data.races.find((r) => r.baseName === "Human" && r.source === "PHB")!;
      const acolyte = data.backgrounds.find((b) => b.name === "Acolyte")!;

      const incompletePb = createDefaultCharacter({
        abilityMethod: "pointbuy",
        baseAbilities: { str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 },
      });
      expect(R.isStepCompleted(5, incompletePb, R.computeDerived(incompletePb))).toBe(false);

      const completePb = createDefaultCharacter({ abilityMethod: "pointbuy" });
      expect(R.isStepCompleted(5, completePb, R.computeDerived(completePb))).toBe(true);

      const incompleteRoll = createDefaultCharacter({
        abilityMethod: "roll",
        rolledPool: [{ total: 15, dice: [5, 5, 5, 2] }],
        rolledAssignments: { str: 0, dex: null, con: null, int: null, wis: null, cha: null },
      });
      expect(R.isStepCompleted(5, incompleteRoll, R.computeDerived(incompleteRoll))).toBe(false);

      const withoutBg = createDefaultCharacter({ backgroundId: "" });
      expect(R.isStepCompleted(3, withoutBg, R.computeDerived(withoutBg))).toBe(false);

      const withBg = createDefaultCharacter({ backgroundId: acolyte.id });
      expect(R.isStepCompleted(3, withBg, R.computeDerived(withBg))).toBe(true);

      const incompleteStep4 = createDefaultCharacter({
        level: 4,
        classId: fighter.id,
      });
      expect(R.isStepCompleted(4, incompleteStep4, R.computeDerived(incompleteStep4))).toBe(false);

      const completeStep4 = createDefaultCharacter({
        level: 4,
        classId: fighter.id,
        subclassId: champion.id,
        skillProficiencies: ["athletics", "perception"],
        asiChoices: { "4": { type: "asi", asiMode: "2", asiAb1: "str" } },
      });
      expect(R.isStepCompleted(4, completeStep4, R.computeDerived(completeStep4))).toBe(true);

      const incompleteStep6 = createDefaultCharacter({
        raceId: human.id,
        classId: fighter.id,
        backgroundId: acolyte.id,
        languages: [],
      });
      expect(R.isStepCompleted(6, incompleteStep6, R.computeDerived(incompleteStep6))).toBe(false);

      const langSlots = R.getGrantedLanguageSlotCount(human, acolyte);
      const missingMasteryStep6 = createDefaultCharacter({
        raceId: human.id,
        classId: fighter.id,
        backgroundId: acolyte.id,
        languages: ["Elvish", "Dwarvish", "Draconic"].slice(0, langSlots),
      });
      expect(R.isStepCompleted(6, missingMasteryStep6, R.computeDerived(missingMasteryStep6))).toBe(false);

      const completeStep6 = createDefaultCharacter({
        raceId: human.id,
        classId: fighter.id,
        backgroundId: acolyte.id,
        languages: ["Elvish", "Dwarvish", "Draconic"].slice(0, langSlots),
        weaponMasteries: ["longsword__phb", "longbow__phb", "greatsword__phb"],
      });
      expect(R.isStepCompleted(6, completeStep6, R.computeDerived(completeStep6))).toBe(true);
    });
  });
});
