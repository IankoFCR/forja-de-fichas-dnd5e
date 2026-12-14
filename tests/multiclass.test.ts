import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { FinalSheet } from "../src/components/sheet/FinalSheet";
import { WizardStepContent } from "../src/components/wizard/WizardContainer";
import { AppProvider } from "../src/context/AppContext";
import { buildCharacterMarkdown } from "../src/domain/markdown";
import * as R from "../src/domain/rules";
import { createDefaultCharacter, normalizeCharacter } from "../src/domain/state";
import type { Character } from "../src/types/dnd";
import { ensureTestCatalogs } from "./setup";

function renderStepHtml(char: Character, stepId: number): string {
  return renderToStaticMarkup(
    createElement(
      AppProvider,
      {
        initialStore: { activeId: char.id, characters: [char] },
        initialStep: stepId,
        skipSideEffects: true,
      },
      createElement(WizardStepContent, { stepId })
    )
  );
}

describe("Multiclasse (Issue #33)", () => {
  beforeAll(async () => {
    await ensureTestCatalogs();
  });

  describe("Persistência e Retrocompatibilidade", () => {
    it("migra ficha monoclasse legada em normalizeCharacter sem perder dados", () => {
      const legacy = {
        name: "Aldric",
        level: 6,
        classId: "fighter__phb",
        subclassId: "fighter-champion__phb",
        skillProficiencies: ["athletics", "perception"],
        asiChoices: { "4": { type: "asi", asiMode: "2", asiAb1: "str" } },
      };

      const norm = normalizeCharacter(legacy);
      expect(norm.level).toBe(6);
      expect(norm.classId).toBe("fighter__phb");
      expect(norm.subclassId).toBe("fighter-champion__phb");
      expect(norm.classes).toHaveLength(1);
      expect(norm.classes[0]).toMatchObject({
        classId: "fighter__phb",
        level: 6,
        subclassId: "fighter-champion__phb",
        skillProficiencies: ["athletics", "perception"],
      });
      expect(norm.classes[0].asiChoices?.["4"]).toEqual({
        type: "asi",
        asiMode: "2",
        asiAb1: "str",
      });
    });

    it("normaliza múltiplas classes, limita nível total a 20 e remove duplicatas", () => {
      const norm = normalizeCharacter({
        classes: [
          { classId: "fighter__phb", level: 12, subclassId: "fighter-champion__phb" },
          { classId: "fighter__phb", level: 3, subclassId: "" }, // duplicada
          { classId: "wizard__phb", level: 12, subclassId: "wizard-school-of-evocation__phb" }, // ultrapassaria 20
        ],
      });

      expect(norm.classes).toHaveLength(2);
      expect(norm.classes[0].level).toBe(12);
      expect(norm.classes[1].level).toBe(8);
      expect(norm.level).toBe(20);
      expect(norm.classId).toBe("fighter__phb");
    });
  });

  describe("Pré-requisitos de Multiclasse (PHB p. 163, Blood Hunter e Xyleff)", () => {
    it("valida pré-requisitos para ambas as classes (atual e nova)", () => {
      const invalidChar = createDefaultCharacter({
        abilityMethod: "manual",
        baseAbilities: { str: 14, dex: 10, con: 14, int: 10, wis: 10, cha: 8 },
        classes: [
          { classId: "fighter__phb", level: 3, subclassId: "" },
          { classId: "wizard__phb", level: 2, subclassId: "" },
        ],
      });
      const dInvalid = R.computeDerived(invalidChar);
      expect(dInvalid.isMulticlass).toBe(true);
      expect(dInvalid.multiclassWarnings.some((w) => w.includes("Wizard"))).toBe(true);

      const validChar = createDefaultCharacter({
        abilityMethod: "manual",
        baseAbilities: { str: 14, dex: 10, con: 14, int: 14, wis: 10, cha: 8 },
        classes: [
          { classId: "fighter__phb", level: 3, subclassId: "" },
          { classId: "wizard__phb", level: 2, subclassId: "" },
        ],
      });
      expect(R.computeDerived(validChar).multiclassWarnings).toEqual([]);
    });

    it("valida Blood Hunter e regras Xyleff (incluindo proibição de Aventureiro)", () => {
      const avChar = createDefaultCharacter({
        abilityMethod: "manual",
        baseAbilities: { str: 16, dex: 16, con: 16, int: 16, wis: 16, cha: 16 },
        classes: [
          { classId: "aventureiro__xyleff", level: 2, subclassId: "" },
          { classId: "fighter__phb", level: 1, subclassId: "" },
        ],
      });
      const dAv = R.computeDerived(avChar);
      expect(dAv.multiclassWarnings.some((w) => w.includes("Aventureiro"))).toBe(true);

      const bhChar = createDefaultCharacter({
        abilityMethod: "manual",
        baseAbilities: { str: 10, dex: 14, con: 12, int: 13, wis: 13, cha: 10 },
        classes: [
          { classId: "ranger__phb", level: 2, subclassId: "" },
          { classId: "blood-hunter__bh2022", level: 2, subclassId: "" },
        ],
      });
      expect(R.computeDerived(bhChar).multiclassWarnings).toEqual([]);

      const xyleffChar = createDefaultCharacter({
        abilityMethod: "manual",
        baseAbilities: { str: 13, dex: 13, con: 13, int: 10, wis: 10, cha: 10 },
        classes: [
          { classId: "lutador__xyleff", level: 2, subclassId: "" },
          { classId: "cozinheiro__xyleff", level: 1, subclassId: "" },
        ],
      });
      expect(R.computeDerived(xyleffChar).multiclassWarnings).toEqual([]);
    });
  });

  describe("PV, Dados de Vida, ASIs, Subclasses, Salvaguardas e Proficiências", () => {
    it("calcula PV e múltiplos Dados de Vida corretamente", () => {
      // Fighter 5 (d10) + Cleric 3 (d8), CON 14 (+2)
      // Lvl 1 Fighter: 10 + 2 = 12
      // Lvl 2..5 Fighter: 4 * (6 + 2) = 32
      // Lvl 1..3 Cleric: 3 * (5 + 2) = 21
      // Total = 65
      const ftrClr = createDefaultCharacter({
        abilityMethod: "manual",
        baseAbilities: { str: 16, dex: 10, con: 14, int: 10, wis: 14, cha: 8 },
        classes: [
          { classId: "fighter__phb", level: 5, subclassId: "" },
          { classId: "cleric__phb", level: 3, subclassId: "" },
        ],
      });
      const d1 = R.computeDerived(ftrClr);
      expect(d1.hitDiceDisplay).toBe("5d10 + 3d8");
      expect(d1.maxHp).toBe(65);
      expect(d1.profBonus).toBe(3); // Nível total 8

      // Fighter 5 (d10) + Paladin 3 (d10) agrupa mesmo dado -> 8d10
      const ftrPal = createDefaultCharacter({
        classes: [
          { classId: "fighter__phb", level: 5, subclassId: "" },
          { classId: "paladin__phb", level: 3, subclassId: "" },
        ],
      });
      expect(R.computeDerived(ftrPal).hitDiceDisplay).toBe("8d10");

      // Rolagem de PV usa o dado da classe correspondente em cada nível
      const rolled = createDefaultCharacter({
        hpMethod: "roll",
        abilityMethod: "manual",
        baseAbilities: { str: 16, dex: 10, con: 12, int: 10, wis: 14, cha: 8 },
        hpRolls: { "2": 8, "3": 4 }, // Nv.2 Fighter (8+1=9), Nv.3 Wizard (4+1=5)
        classes: [
          { classId: "fighter__phb", level: 2, subclassId: "" },
          { classId: "wizard__phb", level: 1, subclassId: "" },
        ],
      });
      // Nv.1 Fighter: 10 + 1 = 11; Nv.2 = 9; Nv.3 = 5 -> 25
      expect(R.computeDerived(rolled).maxHp).toBe(25);
    });

    it("desbloqueia ASIs e subclasses conforme o nível em cada classe (não nível total)", () => {
      const ftr3Rog3 = createDefaultCharacter({
        abilityMethod: "manual",
        baseAbilities: { str: 15, dex: 15, con: 14, int: 10, wis: 10, cha: 8 },
        classes: [
          {
            classId: "fighter__phb",
            level: 3,
            subclassId: "fighter-champion__phb",
            skillProficiencies: ["athletics", "perception"],
          },
          {
            classId: "rogue__phb",
            level: 3,
            subclassId: "rogue-assassin__phb",
            skillProficiencies: ["stealth"],
          },
        ],
      });
      const d33 = R.computeDerived(ftr3Rog3);
      expect(d33.classes[0].unlockedAsiLevels).toEqual([]);
      expect(d33.classes[1].unlockedAsiLevels).toEqual([]);
      expect(d33.classes[0].subclassUnlocked).toBe(true);
      expect(d33.classes[1].subclassUnlocked).toBe(true);
      expect(d33.abilities.str.asi).toBe(0);

      const ftr4Rog4 = createDefaultCharacter({
        abilityMethod: "manual",
        baseAbilities: { str: 14, dex: 14, con: 14, int: 10, wis: 10, cha: 8 },
        classes: [
          {
            classId: "fighter__phb",
            level: 4,
            subclassId: "fighter-champion__phb",
            skillProficiencies: ["athletics", "perception"],
            asiChoices: { "4": { type: "asi", asiMode: "2", asiAb1: "str" } },
          },
          {
            classId: "rogue__phb",
            level: 4,
            subclassId: "rogue-assassin__phb",
            skillProficiencies: ["stealth"],
            asiChoices: { "4": { type: "asi", asiMode: "2", asiAb1: "dex" } },
          },
        ],
      });
      const d44 = R.computeDerived(ftr4Rog4);
      expect(d44.abilities.str.total).toBe(16);
      expect(d44.abilities.dex.total).toBe(16);
      expect(R.isStepCompleted(4, ftr4Rog4, d44)).toBe(true);
    });

    it("aplica salvaguardas apenas da 1ª classe, proficiências parciais da 2ª e especialização combinada", () => {
      const longsword = R.getData().items.find((i) => i.name === "Longsword")!;
      // Wizard 1 (inicial) / Fighter 1 (secundário):
      // Saves: INT e WIS (não STR/CON)
      // Proficiências ganhas por Fighter secundário: light, medium, shield, simple, martial (NÃO heavy!)
      const wizFtr = createDefaultCharacter({
        classes: [
          { classId: "wizard__phb", level: 1, subclassId: "" },
          { classId: "fighter__phb", level: 1, subclassId: "" },
        ],
        equipment: [{ ...longsword, uid: "w1", qty: 1, equipped: true }],
      });
      const d = R.computeDerived(wizFtr);
      expect(d.saves.int.proficient).toBe(true);
      expect(d.saves.wis.proficient).toBe(true);
      expect(d.saves.str.proficient).toBe(false);
      expect(d.saves.con.proficient).toBe(false);
      expect(d.weapons[0].attack.proficient).toBe(true);
      expect(d.armorProficiencies).toContain("medium");
      expect(d.armorProficiencies).not.toContain("heavy");

      // Rogue 1 / Bard 3 -> 4 especializações + Jack of All Trades + 1 perícia de Bard
      const rogBard = createDefaultCharacter({
        classes: [
          { classId: "rogue__phb", level: 1, subclassId: "", skillProficiencies: ["stealth", "perception", "acrobatics", "deception"] },
          { classId: "bard__phb", level: 3, subclassId: "bard-college-of-lore__phb", skillProficiencies: ["persuasion"] },
        ],
      });
      const dRb = R.computeDerived(rogBard);
      expect(R.getExpertiseConfig(dRb.classes).maxExpertise).toBe(4);
      expect(dRb.skills.list.find((s) => s.key === "persuasion")?.proficient).toBe(true);
      expect(dRb.skills.list.find((s) => s.key === "athletics")?.jackOfAllTrades).toBe(true);
    });

    it("aplica proficiências secundárias das classes Xyleff", () => {
      const ftrXama = createDefaultCharacter({
        classes: [
          { classId: "fighter__phb", level: 2, subclassId: "" },
          { classId: "xam--xyleff", level: 1, subclassId: "" },
        ],
      });
      // fallback via name lookup caso id tenha grafia diferente
      const xama = R.getData().classes.find((c) => c.name === "Xamã")!;
      const ftrXamaReal = createDefaultCharacter({
        classes: [
          { classId: "fighter__phb", level: 2, subclassId: "" },
          { classId: xama.id, level: 1, subclassId: "" },
        ],
      });
      const d = R.computeDerived(ftrXamaReal);
      const fixedTools = R.getFixedTools(d.classes, d.bg);
      const toolSlots = R.getGrantedToolChoices(d.classes, d.bg);
      expect(fixedTools).toContain("Kit de herbalismo");
      expect(toolSlots.some((s) => s.category === "artisan")).toBe(true);
      expect(ftrXama.level).toBeGreaterThan(0);
    });
  });

  describe("Conjuração Multiclasse (PHB p. 164 e Pact Magic)", () => {
    const casterAbilities = { str: 14, dex: 12, con: 14, int: 16, wis: 18, cha: 16 };

    it("combina Cleric 3 / Wizard 2 pela tabela multiclasse mantendo atributos individuais", () => {
      const clrWiz = createDefaultCharacter({
        abilityMethod: "manual",
        baseAbilities: casterAbilities,
        classes: [
          { classId: "cleric__phb", level: 3, subclassId: "cleric-life-domain__phb" },
          { classId: "wizard__phb", level: 2, subclassId: "wizard-school-of-evocation__phb" },
        ],
      });
      const sc = R.computeDerived(clrWiz).spellcasting;
      expect(sc.enabled).toBe(true);
      expect(sc.combinedCasterLevel).toBe(5);
      expect(sc.slots).toEqual([4, 3, 2, 0, 0, 0, 0, 0, 0]);
      expect(sc.casters).toHaveLength(2);
      expect(sc.casters?.[0]).toMatchObject({
        className: "Cleric",
        ability: "wis",
        saveDC: 15, // 8 + 3 (prof Nv.5) + 4 (SAB 18)
        attackBonus: 7,
        maxClassSpellLevel: 2,
      });
      expect(sc.casters?.[1]).toMatchObject({
        className: "Wizard",
        ability: "int",
        saveDC: 14, // 8 + 3 + 3 (INT 16)
        attackBonus: 6,
        maxClassSpellLevel: 1,
        spellbookLimit: 8, // 6 + (2-1)*2
      });
    });

    it("calcula conjuradores parciais (Paladin 3/Cleric 2, Paladin 3/Fighter 2, Artificer 3/Wizard 2, EK 3/Wizard 2)", () => {
      // Paladin 3 / Cleric 2 -> floor(3/2) + 2 = 3
      const palClr = createDefaultCharacter({
        classes: [
          { classId: "paladin__phb", level: 3, subclassId: "" },
          { classId: "cleric__phb", level: 2, subclassId: "" },
        ],
      });
      expect(R.computeDerived(palClr).spellcasting.slots).toEqual([4, 2, 0, 0, 0, 0, 0, 0, 0]);

      // Paladin 3 / Fighter 2 -> apenas 1 classe com Conjuração -> usa tabela do Paladino (ceil(3/2)=2 -> [3,0,...])
      const palFtr = createDefaultCharacter({
        classes: [
          { classId: "paladin__phb", level: 3, subclassId: "" },
          { classId: "fighter__phb", level: 2, subclassId: "" },
        ],
      });
      expect(R.computeDerived(palFtr).spellcasting.slots).toEqual([3, 0, 0, 0, 0, 0, 0, 0, 0]);

      // Artificer 3 / Wizard 2 -> ceil(3/2) + 2 = 4 -> [4, 3, 0, ...]
      const artWiz = createDefaultCharacter({
        classes: [
          { classId: "artificer__tce", level: 3, subclassId: "" },
          { classId: "wizard__phb", level: 2, subclassId: "" },
        ],
      });
      expect(R.computeDerived(artWiz).spellcasting.slots).toEqual([4, 3, 0, 0, 0, 0, 0, 0, 0]);

      // Eldritch Knight 3 / Wizard 2 -> floor(3/3) + 2 = 3 -> [4, 2, 0, ...]
      const ekWiz = createDefaultCharacter({
        classes: [
          { classId: "fighter__phb", level: 3, subclassId: "fighter-eldritch-knight__phb" },
          { classId: "wizard__phb", level: 2, subclassId: "" },
        ],
      });
      expect(R.computeDerived(ekWiz).spellcasting.slots).toEqual([4, 2, 0, 0, 0, 0, 0, 0, 0]);
    });

    it("mantém Pact Magic (Warlock) separado dos espaços normais e combina Profane Soul (1/3)", () => {
      const clrLock = createDefaultCharacter({
        abilityMethod: "manual",
        baseAbilities: casterAbilities,
        classes: [
          { classId: "cleric__phb", level: 3, subclassId: "" },
          { classId: "warlock__phb", level: 2, subclassId: "" },
        ],
      });
      const sc = R.computeDerived(clrLock).spellcasting;
      expect(sc.slots).toEqual([4, 2, 0, 0, 0, 0, 0, 0, 0]);
      expect(sc.pact).toEqual({ slots: 2, slotLevel: 1 });

      const lockBh = createDefaultCharacter({
        classes: [
          { classId: "warlock__phb", level: 2, subclassId: "" },
          { classId: "blood-hunter__bh2022", level: 3, subclassId: "blood-hunter-order-of-the-profane-soul__bh2022" },
        ],
      });
      // 2 + floor(3/3) = 3 -> PACT_SLOTS[3] = { slots: 2, slotLevel: 2 }
      expect(R.computeDerived(lockBh).spellcasting.pact).toEqual({ slots: 2, slotLevel: 2 });
    });
  });

  describe("Renderização UI e Markdown", () => {
    it("renderiza Steps 1, 3, 5, 6, 8, FinalSheet e Markdown para personagem multiclasse", () => {
      const mcChar = createDefaultCharacter({
        name: "Vex'ahlia",
        abilityMethod: "manual",
        baseAbilities: { str: 14, dex: 12, con: 14, int: 14, wis: 16, cha: 14 },
        classes: [
          {
            classId: "cleric__phb",
            level: 3,
            subclassId: "cleric-life-domain__phb",
            skillProficiencies: ["medicine", "religion"],
          },
          {
            classId: "warlock__phb",
            level: 2,
            subclassId: "warlock-the-fiend__phb",
          },
        ],
      });

      const step1Html = renderStepHtml(mcChar, 1);
      expect(step1Html).toContain("Ajustar níveis na Etapa 4");

      const step4Html = renderStepHtml(mcChar, 4);
      expect(step4Html).toContain("Nível Total: 5 / 20");
      expect(step4Html).toContain("1ª Classe (Inicial)");
      expect(step4Html).toContain("Multiclasse");

      const step5Html = renderStepHtml(mcChar, 5);
      expect(step5Html).toContain("5d8");
      expect(renderStepHtml(mcChar, 6).length).toBeGreaterThan(0);

      const step8Html = renderStepHtml(mcChar, 8);
      expect(step8Html).toContain("Pact Magic: 2 espaço(s) de Nível 1");
      expect(step8Html).toContain("Nível 1: 4 espaço(s)");

      const derived = R.computeDerived(mcChar);
      const md = buildCharacterMarkdown(mcChar, derived);
      expect(md).toContain("5d8");
      expect(md).toContain("Clérigo");
      expect(md).toContain("Bruxo");

      const sheetHtml = renderToStaticMarkup(
        createElement(
          AppProvider,
          {
            initialStore: { activeId: mcChar.id, characters: [mcChar] },
            initialStep: 10,
            skipSideEffects: true,
          },
          createElement(FinalSheet)
        )
      );
      expect(sheetHtml).toContain("Vex&#x27;ahlia");
      expect(sheetHtml).toContain("Pact Slots:");
    });
  });
});
