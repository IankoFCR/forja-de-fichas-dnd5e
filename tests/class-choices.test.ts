import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { FinalSheet } from "../src/components/sheet/FinalSheet";
import { WizardStepContent } from "../src/components/wizard/WizardContainer";
import { AppProvider } from "../src/context/AppContext";
import { CLASS_CHOICE_GROUPS } from "../src/data/classChoices";
import { buildCharacterMarkdown } from "../src/domain/markdown";
import * as R from "../src/domain/rules";
import { createDefaultCharacter, normalizeCharacter } from "../src/domain/state";
import * as I from "../src/i18n";
import classChoicesTranslations from "../src/i18n/data/class-choices.json";
import type { Character, EquipmentItem } from "../src/types/dnd";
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

describe("Escolhas Estruturais de Classe", () => {
  beforeAll(async () => {
    await ensureTestCatalogs();
  });

  afterEach(() => {
    I.setLang("pt");
  });

  it("normalizeCharacter preserva, deduplica e sanitiza classChoices em classe única e multiclasse", () => {
    const clean = normalizeCharacter({
      name: "Sanitize Class Choices",
      classId: "warlock__phb",
      level: 5,
      classChoices: {
        "warlock-pact-boon": ["tome"],
        "warlock-invocations": ["agonizing-blast", "agonizing-blast", ""],
        invalid: "not-an-array" as unknown as string[],
      },
    });
    expect(clean.classChoices).toEqual({
      "warlock-pact-boon": ["tome"],
      "warlock-invocations": ["agonizing-blast"],
    });
    expect(clean.classes[0].classChoices).toEqual(clean.classChoices);

    const legacy = normalizeCharacter({
      name: "Legacy",
      classId: "fighter__phb",
      level: 3,
    });
    expect(legacy.classChoices).toEqual({});

    const bad = normalizeCharacter({
      classChoices: ["wrong"] as unknown as Record<string, string[]>,
    });
    expect(bad.classChoices).toEqual({});

    const mc = normalizeCharacter({
      name: "MC",
      classes: [
        {
          classId: "fighter__phb",
          level: 2,
          subclassId: "",
          classChoices: { "fighter-fighting-style": ["defense", "defense"] },
        },
        {
          classId: "warlock__phb",
          level: 3,
          subclassId: "warlock-the-fiend__phb",
          classChoices: {
            "warlock-pact-boon": ["blade"],
            "warlock-invocations": ["eldritch-sight", "eldritch-sight"],
          },
        },
      ],
    });
    expect(mc.classes[0].classChoices).toEqual({ "fighter-fighting-style": ["defense"] });
    expect(mc.classes[1].classChoices).toEqual({
      "warlock-pact-boon": ["blade"],
      "warlock-invocations": ["eldritch-sight"],
    });
  });

  it("Estilos de Luta são desbloqueados no nível correto para Guerreiro, Paladino e Patrulheiro", () => {
    const f1 = R.getUnlockedClassChoiceGroups(R.getClassById("fighter__phb"), 1);
    expect(f1.map((g) => g.id)).toEqual(["fighter-fighting-style"]);

    const p1 = R.getUnlockedClassChoiceGroups(R.getClassById("paladin__phb"), 1);
    const p2 = R.getUnlockedClassChoiceGroups(R.getClassById("paladin__phb"), 2);
    expect(p1).toEqual([]);
    expect(p2.map((g) => g.id)).toEqual(["paladin-fighting-style"]);

    const r1 = R.getUnlockedClassChoiceGroups(R.getClassById("ranger__phb"), 1);
    const r2 = R.getUnlockedClassChoiceGroups(R.getClassById("ranger__phb"), 2);
    expect(r1).toEqual([]);
    expect(r2.map((g) => g.id)).toEqual(["ranger-fighting-style"]);
  });

  it("aplica efeitos mecânicos de Defense (+1 CA com armadura), Archery (+2 ataque à distância) e Dueling (+2 dano 1M)", () => {
    const chainMail = R.getItemByName("Chain Mail")!;
    const shield = R.getItemByName("Shield")!;
    const longsword = R.getItemByName("Longsword")!;
    const shortsword = R.getItemByName("Shortsword")!;
    const greatsword = R.getItemByName("Greatsword")!;
    const longbow = R.getItemByName("Longbow")!;

    // 1. Defense: +1 CA somente com armadura equipada
    const defWithArmor = createDefaultCharacter({
      raceId: "human__phb",
      classId: "fighter__phb",
      level: 1,
      baseAbilities: { str: 16, dex: 14, con: 14, int: 10, wis: 10, cha: 10 },
      classChoices: { "fighter-fighting-style": ["defense"] },
      equipment: [{ ...chainMail, uid: "a1", qty: 1, equipped: true } as EquipmentItem],
    });
    expect(R.computeDerived(defWithArmor).ac).toBe(17); // 16 + 1

    const defNoArmor = createDefaultCharacter({
      ...defWithArmor,
      equipment: [{ ...shield, uid: "s1", qty: 1, equipped: true } as EquipmentItem],
    });
    expect(R.computeDerived(defNoArmor).ac).toBe(14); // 10 + 2 (DEX) + 2 (shield), sem +1 Defense

    // 2. Archery: +2 no acerto com arma à distância, +0 corpo a corpo
    const archer = createDefaultCharacter({
      raceId: "human__phb",
      classId: "ranger__phb",
      level: 2,
      baseAbilities: { str: 10, dex: 16, con: 14, int: 10, wis: 14, cha: 10 },
      classChoices: { "ranger-fighting-style": ["archery"] },
      equipment: [
        { ...longbow, uid: "w1", qty: 1, equipped: true } as EquipmentItem,
        { ...shortsword, uid: "w2", qty: 1, equipped: true } as EquipmentItem,
      ],
    });
    const archerDerived = R.computeDerived(archer);
    const bowAttack = archerDerived.weapons.find((w) => w.name === "Longbow")!.attack;
    const swordAttack = archerDerived.weapons.find((w) => w.name === "Shortsword")!.attack;
    // Prof (+2) + DEX (+3) + Archery (+2) = +7
    expect(bowAttack.hitBonus).toBe(7);
    // Prof (+2) + DEX (+3) = +5 (sem Archery)
    expect(swordAttack.hitBonus).toBe(5);

    // 3. Dueling: +2 no dano 1M com escudo e arco equipados; +0 em 2M de versátil
    const duelist = createDefaultCharacter({
      raceId: "human__phb",
      classId: "paladin__phb",
      level: 2,
      baseAbilities: { str: 16, dex: 12, con: 14, int: 10, wis: 10, cha: 14 },
      classChoices: { "paladin-fighting-style": ["dueling"] },
      equipment: [
        { ...longsword, uid: "w1", qty: 1, equipped: true } as EquipmentItem,
        { ...shield, uid: "s1", qty: 1, equipped: true } as EquipmentItem,
        { ...longbow, uid: "w2", qty: 1, equipped: true } as EquipmentItem,
      ],
    });
    const duelistLongsword = R.computeDerived(duelist).weapons.find((w) => w.name === "Longsword")!;
    // STR (+3) + Dueling (+2) = +5 em 1M; +3 em 2M
    expect(duelistLongsword.attack.dmgStr).toBe("1d8 + 5 (2M: 1d10 + 3) Slashing");

    // 4. Dueling NÃO aplica com 2 armas corpo a corpo equipadas
    const dualWielder = createDefaultCharacter({
      ...duelist,
      equipment: [
        { ...longsword, uid: "w1", qty: 1, equipped: true } as EquipmentItem,
        { ...shortsword, uid: "w2", qty: 1, equipped: true } as EquipmentItem,
      ],
    });
    const dualLongsword = R.computeDerived(dualWielder).weapons.find((w) => w.name === "Longsword")!;
    expect(dualLongsword.attack.dmgStr).toBe("1d8 + 3 (2M: 1d10 + 3) Slashing");

    // 5. Dueling NÃO aplica em arma two-handed
    const greatswordUser = createDefaultCharacter({
      ...duelist,
      equipment: [{ ...greatsword, uid: "w1", qty: 1, equipped: true } as EquipmentItem],
    });
    expect(R.computeDerived(greatswordUser).weapons[0].attack.dmgStr).toBe("2d6 + 3 Slashing");

    // 6. Unificação com Campeão (subclasse) e Colégio das Espadas (subclasse)
    const champDefense = createDefaultCharacter({
      raceId: "human__phb",
      classId: "fighter__phb",
      level: 10,
      subclassId: "fighter-champion__phb",
      classChoices: { "fighter-fighting-style": ["archery"] },
      subclassChoices: { "champion-fighting-style": ["defense"] },
      equipment: [{ ...chainMail, uid: "a1", qty: 1, equipped: true } as EquipmentItem],
    });
    expect(R.computeDerived(champDefense).ac).toBe(17);

    const swordsBard = createDefaultCharacter({
      raceId: "human__phb",
      classId: "bard__phb",
      level: 3,
      subclassId: "bard-college-of-swords__xge",
      baseAbilities: { str: 10, dex: 16, con: 12, int: 10, wis: 10, cha: 16 },
      subclassChoices: { "swords-fighting-style": ["dueling"] },
      equipment: [{ ...shortsword, uid: "w1", qty: 1, equipped: true } as EquipmentItem],
    });
    expect(R.computeDerived(swordsBard).weapons[0].attack.dmgStr).toBe("1d6 + 5 Piercing");
  });

  it("Bruxo valida Dádiva do Pacto, nível mínimo de Invocações e exibe aviso suave sem Eldritch Blast", () => {
    const warlockCls = R.getClassById("warlock__phb")!;
    const invGroup = R.getUnlockedClassChoiceGroups(warlockCls, 5).find((g) => g.id === "warlock-invocations")!;
    expect(R.getClassChoiceCount(invGroup, 2)).toBe(2);
    expect(R.getClassChoiceCount(invGroup, 5)).toBe(3);

    // Thirsting Blade exige Nv.5 e Pacto da Lâmina; Book of Ancient Secrets exige Pacto do Tomo
    const warlockWrongPact = createDefaultCharacter({
      level: 5,
      classId: "warlock__phb",
      subclassId: "warlock-the-fiend__phb",
      classChoices: {
        "warlock-pact-boon": ["tome"],
        "warlock-invocations": ["agonizing-blast", "thirsting-blade", "book-of-ancient-secrets"],
      },
      spells: [],
    });
    const derivedWrong = R.computeDerived(warlockWrongPact);
    expect(derivedWrong.classChoices.map((c) => c.option.id)).toEqual([
      "tome",
      "agonizing-blast",
      "book-of-ancient-secrets",
    ]);

    // SSR Step4 exibe aviso suave de Eldritch Blast + botão de ajuste para thirsting-blade incompatível
    const html = renderStepHtml(warlockWrongPact, 4);
    expect(html).toContain('data-class-choice-group="warlock-pact-boon"');
    expect(html).toContain('data-class-choice-group="warlock-invocations"');
    expect(html).toContain("Eldritch Blast");
    expect(html).toContain("Ajustar ao nível atual");
  });

  it("Feiticeiro (Metamagia), Artífice (Infusões) e filtro de fontes (sourceFilter) funcionam corretamente", () => {
    const sorc = createDefaultCharacter({
      level: 10,
      classId: "sorcerer__phb",
      subclassId: "sorcerer-draconic-bloodline__phb",
      classChoices: {
        "sorcerer-metamagic": ["quickened-spell", "twinned-spell", "seeking-spell"],
      },
    });
    expect(R.computeDerived(sorc).classChoices.map((c) => c.option.id)).toEqual([
      "quickened-spell",
      "twinned-spell",
      "seeking-spell",
    ]);

    // Com sourceFilter apenas PHB, Seeking Spell (TCE) é filtrado
    const sorcPhbOnly = createDefaultCharacter({
      ...sorc,
      sourceFilter: ["PHB"],
    });
    expect(R.computeDerived(sorcPhbOnly).classChoices.map((c) => c.option.id)).toEqual([
      "quickened-spell",
      "twinned-spell",
    ]);

    // Artífice Nv.6: libera 6 infusões, incluindo opções Nv.6, mas bloqueia Nv.10 (helm-of-awareness)
    const art = createDefaultCharacter({
      level: 6,
      classId: "artificer__tce",
      subclassId: "artificer-armorer__tce",
      classChoices: {
        "artificer-infusions": [
          "enhanced-defense",
          "enhanced-weapon",
          "bag-of-holding",
          "repeating-shot",
          "radiant-weapon",
          "helm-of-awareness",
        ],
      },
    });
    expect(R.computeDerived(art).classChoices.map((c) => c.option.id)).toEqual([
      "enhanced-defense",
      "enhanced-weapon",
      "bag-of-holding",
      "repeating-shot",
      "radiant-weapon",
    ]);
  });

  it("exibe escolhas traduzidas na Ficha Final e no Markdown exportado, respeitando PT/EN", () => {
    const char = createDefaultCharacter({
      name: "Vaelen",
      level: 3,
      raceId: "human__phb",
      classId: "warlock__phb",
      subclassId: "warlock-the-fiend__phb",
      classChoices: {
        "warlock-pact-boon": ["chain"],
        "warlock-invocations": ["devils-sight", "eldritch-mind"],
      },
    });
    const derived = R.computeDerived(char);
    const sheetHtml = renderSheetHtml(char);
    const md = buildCharacterMarkdown(char, derived);

    expect(sheetHtml).toContain("Dádiva do Pacto: Pacto da Corrente");
    expect(sheetHtml).toContain("Invocações Místicas: Visão Diabólica");
    expect(md).toContain("Dádiva do Pacto: Pacto da Corrente");
    expect(md).toContain("Invocações Místicas: Mente Mística");

    const choiceFeat = derived.features.find((f) => f.isClassChoice && f.choiceOptionId === "devils-sight")!;
    I.setLang("pt");
    expect(I.tClassFeature(choiceFeat).name).toBe("Invocações Místicas: Visão Diabólica");
    I.setLang("en");
    expect(I.tClassFeature(choiceFeat).name).toBe("Eldritch Invocations: Devil's Sight");
  });

  it("garante integridade entre CLASS_CHOICE_GROUPS, catálogo de classes e traduções PT-BR", () => {
    const allClassIds = new Set(R.getData().classes.map((c) => c.id));
    const groupsMap = classChoicesTranslations.groups as Record<string, { name: string; description?: string }>;
    const optionsMap = classChoicesTranslations.options as Record<string, { name: string; text: string }>;

    for (const group of CLASS_CHOICE_GROUPS) {
      expect(allClassIds.has(group.classId)).toBe(true);
      expect(groupsMap[group.id]?.name?.length).toBeGreaterThan(0);

      for (const opt of group.options) {
        const key = `${group.id}:${opt.id}`;
        expect(optionsMap[key]?.name?.length).toBeGreaterThan(0);
        expect(optionsMap[key]?.text?.length).toBeGreaterThan(0);
      }
    }
  });
});
