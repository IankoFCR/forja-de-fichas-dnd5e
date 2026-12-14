import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { FinalSheet } from "../src/components/sheet/FinalSheet";
import { WizardStepContent } from "../src/components/wizard/WizardContainer";
import { AppProvider } from "../src/context/AppContext";
import { SUBCLASS_CHOICE_GROUPS } from "../src/data/subclassChoices";
import { buildCharacterMarkdown } from "../src/domain/markdown";
import * as R from "../src/domain/rules";
import { createDefaultCharacter, normalizeCharacter } from "../src/domain/state";
import * as I from "../src/i18n";
import subclassChoicesTranslations from "../src/i18n/data/subclass-choices.json";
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

function renderSheetHtml(char: Character): string {
  return renderToStaticMarkup(
    createElement(
      AppProvider,
      {
        initialStore: { activeId: char.id, characters: [char] },
        initialStep: 10,
        skipSideEffects: true,
      },
      createElement(FinalSheet)
    )
  );
}

describe("Escolhas em Subclasses", () => {
  beforeAll(async () => {
    await ensureTestCatalogs();
  });

  afterEach(() => {
    I.setLang("pt");
  });

  it("normalizeCharacter preserva, deduplica e sanitiza subclassChoices", () => {
    const clean = normalizeCharacter({
      name: "Sanitize",
      subclassChoices: {
        "totem-spirit": ["bear", "bear", ""],
        "mutant-formulas": ["celerity", "potency"],
        invalid: "not-an-array" as unknown as string[],
      },
    });
    expect(clean.subclassChoices).toEqual({
      "totem-spirit": ["bear"],
      "mutant-formulas": ["celerity", "potency"],
    });

    const bad = normalizeCharacter({
      subclassChoices: ["wrong"] as unknown as Record<string, string[]>,
    });
    expect(bad.subclassChoices).toEqual({});
  });

  it("Bárbaro Totêmico resolve escolhas nos níveis 3, 6 e 14 e oculta escolhas ao reduzir o nível", () => {
    const char14 = createDefaultCharacter({
      name: "Korg",
      level: 14,
      raceId: "human__phb",
      classId: "barbarian__phb",
      subclassId: "barbarian-path-of-the-totem-warrior__phb",
      subclassChoices: {
        "totem-spirit": ["bear"],
        "aspect-of-the-beast": ["eagle"],
        "totemic-attunement": ["wolf"],
      },
    });

    const derived14 = R.computeDerived(char14);
    expect(derived14.subclassChoices.map((c) => `${c.groupId}:${c.option.id}`)).toEqual([
      "totem-spirit:bear",
      "aspect-of-the-beast:eagle",
      "totemic-attunement:wolf",
    ]);

    const choiceFeatures = derived14.features.filter((f) => f.isSubclassChoice);
    expect(choiceFeatures.length).toBe(3);

    const md14 = buildCharacterMarkdown(char14, derived14);
    const html14 = renderSheetHtml(char14);
    expect(md14).toContain("Espírito Totêmico: Urso");
    expect(md14).toContain("Aspecto da Fera: Águia");
    expect(md14).toContain("Sintonia Totêmica: Lobo");
    expect(html14).toContain("Espírito Totêmico: Urso");
    expect(html14).toContain("Sintonia Totêmica: Lobo");

    const char5 = { ...char14, level: 5 };
    const derived5 = R.computeDerived(char5);
    expect(derived5.subclassChoices.map((c) => `${c.groupId}:${c.option.id}`)).toEqual([
      "totem-spirit:bear",
    ]);
    expect(derived5.features.some((f) => f.choiceGroupId === "aspect-of-the-beast")).toBe(false);
    expect(derived5.features.some((f) => f.choiceGroupId === "totemic-attunement")).toBe(false);
  });

  it("Blood Hunter Order of the Mutant respeita progressão de quantidade (4->5->6->7->8) e minLevel", () => {
    const mutantGroup = SUBCLASS_CHOICE_GROUPS.find((g) => g.id === "mutant-formulas")!;
    expect(R.getSubclassChoiceCount(mutantGroup, 3)).toBe(4);
    expect(R.getSubclassChoiceCount(mutantGroup, 7)).toBe(5);
    expect(R.getSubclassChoiceCount(mutantGroup, 11)).toBe(6);
    expect(R.getSubclassChoiceCount(mutantGroup, 15)).toBe(7);
    expect(R.getSubclassChoiceCount(mutantGroup, 18)).toBe(8);

    const char3 = createDefaultCharacter({
      name: "Vex",
      level: 3,
      classId: "blood-hunter__bh2022",
      subclassId: "blood-hunter-order-of-the-mutant__bh2022",
      subclassChoices: {
        "mutant-formulas": [
          "aether", // requer nível 11
          "reconstruction", // requer nível 7
          "celerity",
          "potency",
          "sagacity",
          "rapidity",
          "embers", // excede o limite de 4 no nível 3
        ],
      },
    });
    const derived3 = R.computeDerived(char3);
    expect(derived3.subclassChoices.map((c) => c.option.id)).toEqual([
      "celerity",
      "potency",
      "sagacity",
      "rapidity",
    ]);

    const char11 = { ...char3, level: 11 };
    const derived11 = R.computeDerived(char11);
    expect(derived11.subclassChoices.map((c) => c.option.id)).toEqual([
      "aether",
      "reconstruction",
      "celerity",
      "potency",
      "sagacity",
      "rapidity",
    ]);
  });

  it("aplica efeitos mecânicos permanentes: resistências (Storm Herald & Genie), perícia (Arcane Archer), visão no escuro (Stone Rune), deslocamento (Armorer Infiltrator) e idioma (Draconic)", () => {
    // 1. Storm Herald: resistência só a partir do nível 6
    const storm3 = createDefaultCharacter({
      level: 3,
      raceId: "human__phb",
      classId: "barbarian__phb",
      subclassId: "barbarian-path-of-the-storm-herald__xge",
      subclassChoices: { "storm-aura": ["desert"] },
    });
    expect(R.computeDerived(storm3).resistances).toEqual([]);

    const storm6 = { ...storm3, level: 6 };
    const derivedStorm6 = R.computeDerived(storm6);
    expect(derivedStorm6.resistances).toEqual(["fire"]);
    expect(renderSheetHtml(storm6)).toContain("<span>Resistências</span><strong>Fogo</strong>");
    expect(buildCharacterMarkdown(storm6, derivedStorm6)).toContain("- **Resistências:** Fogo");

    // 2. Genie Warlock: resistência no nível 6
    const genie6 = createDefaultCharacter({
      level: 6,
      raceId: "human__phb",
      classId: "warlock__phb",
      subclassId: "warlock-the-genie__tce",
      subclassChoices: { "genie-kind": ["dao"] },
    });
    expect(R.computeDerived(genie6).resistances).toEqual(["bludgeoning"]);

    // 3. Arcane Archer Lore: perícia permanente sem gastar perícia da classe
    const arcaneArcher = createDefaultCharacter({
      level: 3,
      raceId: "human__phb",
      classId: "fighter__phb",
      subclassId: "fighter-arcane-archer__xge",
      subclassChoices: { "arcane-archer-lore": ["arcana"] },
    });
    const arcanaSkill = R.computeDerived(arcaneArcher).skills.list.find((s) => s.key === "arcana")!;
    expect(arcanaSkill.proficient).toBe(true);
    expect(arcanaSkill.sources).toContain("Arcane Archer");

    // 4. Rune Knight Stone Rune: visão no escuro 120 ft
    const runeKnight = createDefaultCharacter({
      level: 3,
      raceId: "human__phb",
      classId: "fighter__phb",
      subclassId: "fighter-rune-knight__tce",
      subclassChoices: { "rune-knight-runes": ["stone-rune", "cloud-rune"] },
    });
    const derivedRk = R.computeDerived(runeKnight);
    expect(derivedRk.darkvision).toBe(120);
    expect(renderSheetHtml(runeKnight)).toContain("Visão no Escuro");

    // 5. Artificer Armorer Infiltrator: +5 ft de deslocamento
    const armorer = createDefaultCharacter({
      level: 3,
      raceId: "human__phb",
      classId: "artificer__tce",
      subclassId: "artificer-armorer__tce",
      subclassChoices: { "armorer-model": ["infiltrator"] },
    });
    const derivedArmorer = R.computeDerived(armorer);
    expect(derivedArmorer.speed).toBe(35);
    expect(derivedArmorer.speedText).toBe("35 ft.");

    // 6. Sorcerer Draconic Bloodline: idioma Dracônico
    const draconicSorc = createDefaultCharacter({
      level: 1,
      raceId: "human__phb",
      classId: "sorcerer__phb",
      subclassId: "sorcerer-draconic-bloodline__phb",
      subclassChoices: { "dragon-ancestor": ["red"] },
    });
    const derivedSorc = R.computeDerived(draconicSorc);
    expect(R.getSubclassChoiceLanguages(derivedSorc.subclassChoices, 1)).toContain("Draconic");
    expect(buildCharacterMarkdown(draconicSorc, derivedSorc)).toContain("Dracônico");
  });

  it("respeita alternância de idioma PT/EN via i18n em grupos, opções e tClassFeature", () => {
    const char = createDefaultCharacter({
      level: 3,
      classId: "barbarian__phb",
      subclassId: "barbarian-path-of-the-totem-warrior__phb",
      subclassChoices: { "totem-spirit": ["bear"] },
    });
    const derived = R.computeDerived(char);
    const choiceFeat = derived.features.find((f) => f.isSubclassChoice)!;

    I.setLang("pt");
    expect(I.tClassFeature(choiceFeat).name).toBe("Espírito Totêmico: Urso");

    I.setLang("en");
    expect(I.tClassFeature(choiceFeat).name).toBe("Totem Spirit: Bear");
  });

  it("renderiza seletor de escolhas no Passo 3 para Bárbaro Totêmico e Order of the Mutant", () => {
    const totemChar = createDefaultCharacter({
      level: 6,
      classId: "barbarian__phb",
      subclassId: "barbarian-path-of-the-totem-warrior__phb",
      subclassChoices: {
        "totem-spirit": ["bear"],
        "aspect-of-the-beast": ["eagle"],
      },
    });
    const totemHtml = renderStepHtml(totemChar, 4);
    expect(totemHtml).toContain('data-subclass-choice-group="totem-spirit"');
    expect(totemHtml).toContain('data-subclass-choice-group="aspect-of-the-beast"');
    expect(totemHtml).not.toContain('data-subclass-choice-group="totemic-attunement"');

    const mutantChar = createDefaultCharacter({
      level: 3,
      classId: "blood-hunter__bh2022",
      subclassId: "blood-hunter-order-of-the-mutant__bh2022",
      subclassChoices: {
        "mutant-formulas": ["celerity", "aether"], // aether exige nível 11 -> dispara aviso de ajuste
      },
    });
    const mutantHtml = renderStepHtml(mutantChar, 4);
    expect(mutantHtml).toContain('data-subclass-choice-option="celerity"');
    expect(mutantHtml).toContain('data-subclass-choice-option="aether"');
    expect(mutantHtml).toContain("Ajustar ao nível atual");
  });

  it("garante integridade entre SUBCLASS_CHOICE_GROUPS, catálogo de classes e traduções PT-BR", () => {
    const allSubclassIds = new Set(
      R.getData().classes.flatMap((c) => (c.subclasses || []).map((sc) => sc.id))
    );
    const groupsMap = subclassChoicesTranslations.groups as Record<string, { name: string; description?: string }>;
    const optionsMap = subclassChoicesTranslations.options as Record<string, { name: string; text: string }>;

    for (const group of SUBCLASS_CHOICE_GROUPS) {
      expect(allSubclassIds.has(group.subclassId)).toBe(true);
      expect(groupsMap[group.id]?.name?.length).toBeGreaterThan(0);

      for (const opt of group.options) {
        const key = `${group.id}:${opt.id}`;
        expect(optionsMap[key]?.name?.length).toBeGreaterThan(0);
        expect(optionsMap[key]?.text?.length).toBeGreaterThan(0);
      }
    }
  });
});
