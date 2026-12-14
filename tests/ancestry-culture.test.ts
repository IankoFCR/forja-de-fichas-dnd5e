import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { SummarySidebar } from "../src/components/layout/SummarySidebar";
import { FinalSheet } from "../src/components/sheet/FinalSheet";
import { WizardStepContent } from "../src/components/wizard/WizardContainer";
import { AppProvider } from "../src/context/AppContext";
import {
  buildDefaultSelectedAncestryTraits,
  buildDefaultSelectedCultureTraits,
  classifyRaceTrait,
  composeAncestryCultureRace,
  extractTraitProficiencies,
  getRaceAncestryTraitEntries,
  getRaceCultureTraitEntries,
  makeTraitKey,
} from "../src/domain/ancestryCulture";
import { buildCharacterMarkdown } from "../src/domain/markdown";
import * as R from "../src/domain/rules";
import {
  createDefaultCharacter,
  exportSingleCharacter,
  normalizeCharacter,
  validateImportPayload,
} from "../src/domain/state";
import { formatRaceDisplayLabel } from "../src/domain/wizardHelpers";
import * as I from "../src/i18n";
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

function renderSummaryHtml(char: Character): string {
  return renderToStaticMarkup(
    createElement(
      AppProvider,
      {
        initialStore: { activeId: char.id, characters: [char] },
        initialStep: 2,
        skipSideEffects: true,
      },
      createElement(SummarySidebar)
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

describe("Ancestry & Culture / Personagens Mestiços (Issue #47)", () => {
  beforeAll(async () => {
    await ensureTestCatalogs();
  });

  afterEach(() => {
    I.setLang("pt");
  });

  it("classifica determinísticamente traços do catálogo em meta, ancestry e culture", () => {
    const allRaces = R.getData().races;
    expect(allRaces.length).toBeGreaterThan(200);

    for (const race of allRaces) {
      const anc = getRaceAncestryTraitEntries(race, "primary");
      const cult = getRaceCultureTraitEntries(race);
      expect(Array.isArray(anc)).toBe(true);
      expect(Array.isArray(cult)).toBe(true);

      if (race.darkvision > 0) {
        expect(anc.some((e) => (e.grantsDarkvision || 0) >= race.darkvision)).toBe(true);
      }
      if (race.resist?.length > 0) {
        expect(anc.some((e) => (e.grantsResistances?.length || 0) > 0)).toBe(true);
      }
    }

    const highElf = R.getRaceById("elf-high__phb")!;
    expect(
      classifyRaceTrait(highElf.traits.find((t) => t.name === "Age")!)
    ).toBe("meta");
    expect(
      classifyRaceTrait(highElf.traits.find((t) => t.name === "Fey Ancestry")!)
    ).toBe("ancestry");
    expect(
      classifyRaceTrait(highElf.traits.find((t) => t.name === "Elf Weapon Training")!)
    ).toBe("culture");
    expect(
      classifyRaceTrait(highElf.traits.find((t) => t.name === "Cantrip")!)
    ).toBe("culture");

    const mountainDwarf = R.getRaceById("dwarf-mountain__phb")!;
    const armorProfs = extractTraitProficiencies(
      mountainDwarf.traits.find((t) => t.name === "Dwarven Armor Training")!
    );
    expect(armorProfs.armor).toEqual(["light", "medium"]);
    const weaponProfs = extractTraitProficiencies(
      mountainDwarf.traits.find((t) => t.name === "Dwarven Combat Training")!
    );
    expect(weaponProfs.weapon).toEqual(["battleaxe", "handaxe", "light hammer", "warhammer"]);

    // Raças sem trait explícito de Darkvision sintetizam entrada biológica
    const kenkuDmg = R.getRaceById("kenku__dmg");
    if (kenkuDmg && kenkuDmg.darkvision > 0) {
      const kenkuAnc = getRaceAncestryTraitEntries(kenkuDmg, "primary");
      expect(kenkuAnc.some((e) => e.grantsDarkvision === kenkuDmg.darkvision)).toBe(true);
    }
  });

  it("permite combinar 1 Ancestralidade + Cultura diferente com reflexo completo nos cálculos", () => {
    const elfWood = R.getRaceById("elf-wood__phb")!;
    const dwarfMountain = R.getRaceById("dwarf-mountain__phb")!;

    const char = createDefaultCharacter({
      name: "Theren Forja-Pedra",
      level: 1,
      classId: "wizard__phb",
      tashaMode: "2_1",
      tashaPicks: { plus2: "int", plus1a: "con", plus1b: "", plus1c: "" },
      raceToolChoice: "Smith's tools",
      ancestryCulture: {
        enabled: true,
        isMixed: false,
        primaryAncestryId: elfWood.id,
        secondaryAncestryId: "",
        cultureRaceId: dwarfMountain.id,
        abilitySource: "flexible",
        selectedAncestryTraits: buildDefaultSelectedAncestryTraits(elfWood, null, false),
        selectedCultureTraits: buildDefaultSelectedCultureTraits(dwarfMountain),
      },
    });

    const derived = R.computeDerived(char);
    expect(derived.ancestryCulture?.enabled).toBe(true);
    expect(derived.ancestryCulture?.displayName).toBe("Elfo (Cultura: Anão)");
    expect(derived.speed).toBe(35); // Fleet of Foot / Wood Elf speed 35 ft.
    expect(derived.darkvision).toBe(60);
    expect(derived.abilities.int.race).toBe(2);
    expect(derived.abilities.con.race).toBe(1);
    expect(derived.armorProficiencies).toContain("light");
    expect(derived.armorProficiencies).toContain("medium");
    expect(derived.weaponProficiencies).toContain("warhammer");
    expect(derived.race?.languages.fixed).toEqual(["Common", "Dwarvish"]);
    expect(R.getResolvedRaceTool(char, derived.race)).toBe("Smith's tools");
    expect(derived.skills.list.find((s) => s.key === "perception")?.proficient).toBe(true);
    expect(R.isStepCompleted(2, char, derived)).toBe(true);
  });

  it("suporta personagem Mestiço (A + B + Cultura), seleção de tamanho/deslocamento, visão/resistência por traço e limite max(A, B)", () => {
    const tiefling = R.getRaceById("tiefling__phb")!;
    const drow = R.getRaceById("elf-drow__phb")!;
    const hillDwarf = R.getRaceById("dwarf-hill__phb")!;
    const goliath = R.getRaceById("goliath__vgm")!;
    const halfling = R.getRaceById("halfling-lightfoot__phb")!;

    // 1. Mestiço Tiefling + Drow (Cultura Anã da Colina) selecionando Superior Darkvision (120) e Hellish Resistance (fire)
    const primEntries = getRaceAncestryTraitEntries(tiefling, "primary");
    const secEntries = getRaceAncestryTraitEntries(drow, "secondary");
    const maxAllowed = Math.max(primEntries.length, secEntries.length);

    // Tenta passar mais traços que max(A, B) -> composição deve limitar ao maxAllowed
    const allAttempted = [
      ...primEntries.map((e) => e.key),
      ...secEntries.map((e) => e.key),
    ];

    const overCapChar = createDefaultCharacter({
      name: "Nyx",
      level: 2,
      classId: "fighter__phb",
      ancestryCulture: {
        enabled: true,
        isMixed: true,
        primaryAncestryId: tiefling.id,
        secondaryAncestryId: drow.id,
        cultureRaceId: hillDwarf.id,
        abilitySource: "flexible",
        sizeFrom: "primary",
        speedFrom: "secondary",
        selectedAncestryTraits: allAttempted,
        selectedCultureTraits: buildDefaultSelectedCultureTraits(hillDwarf),
      },
    });
    const overCapComposed = composeAncestryCultureRace(overCapChar, R.getRaceById)!;
    expect(overCapComposed.info.balance.maxAllowed).toBe(maxAllowed);
    expect(overCapComposed.info.ancestryTraits.length).toBeLessThanOrEqual(maxAllowed);

    // 2. Seleção explícita equilibrada: Hellish Resistance (A) + Superior Darkvision (B) + Fey Ancestry (B)
    const balancedChar = createDefaultCharacter({
      name: "Kaelith",
      level: 3,
      classId: "fighter__phb",
      tashaMode: "2_1",
      tashaPicks: { plus2: "dex", plus1a: "cha", plus1b: "", plus1c: "" },
      ancestryCulture: {
        enabled: true,
        isMixed: true,
        primaryAncestryId: tiefling.id,
        secondaryAncestryId: drow.id,
        cultureRaceId: hillDwarf.id,
        customLabel: "Meio-Tiefling / Drow",
        abilitySource: "flexible",
        sizeFrom: "primary",
        speedFrom: "secondary",
        selectedAncestryTraits: [
          makeTraitKey("primary", "Hellish Resistance"),
          makeTraitKey("secondary", "Superior Darkvision"),
          makeTraitKey("secondary", "Fey Ancestry"),
        ],
        selectedCultureTraits: buildDefaultSelectedCultureTraits(hillDwarf),
      },
    });

    const derived = R.computeDerived(balancedChar);
    expect(derived.darkvision).toBe(120);
    expect(derived.resistances).toEqual(["fire"]);
    expect(derived.ancestryCulture?.balance.status).toBe("balanced");
    expect(derived.ancestryCulture?.displayName).toBe("Meio-Tiefling / Drow");
    expect(derived.ancestryCulture?.autoLabel).toBe("Tiefling / Elfo (Cultura: Anão)");

    // Sem selecionar Hellish Resistance nem Darkvision, não herda resistência/visão
    const noDvChar = createDefaultCharacter({
      ...balancedChar,
      ancestryCulture: {
        ...balancedChar.ancestryCulture!,
        selectedAncestryTraits: [
          makeTraitKey("primary", "Infernal Legacy"),
          makeTraitKey("secondary", "Trance"),
        ],
      },
    });
    const noDvDerived = R.computeDerived(noDvChar);
    expect(noDvDerived.darkvision).toBe(0);
    expect(noDvDerived.resistances).toEqual([]);

    // 3. Tamanho e deslocamento vindos de Golias (M, 30 ft) vs Halfling (S, 25 ft) + alerta quando falta 1 de B
    const goliathHalfling = createDefaultCharacter({
      name: "Bram",
      level: 1,
      classId: "rogue__phb",
      ancestryCulture: {
        enabled: true,
        isMixed: true,
        primaryAncestryId: goliath.id,
        secondaryAncestryId: halfling.id,
        cultureRaceId: halfling.id,
        abilitySource: "secondary",
        sizeFrom: "secondary",
        speedFrom: "secondary",
        selectedAncestryTraits: [makeTraitKey("primary", "Stone's Endurance")],
        selectedCultureTraits: [],
      },
    });
    const ghDerived = R.computeDerived(goliathHalfling);
    expect(ghDerived.size).toBe("S");
    expect(ghDerived.speed).toBe(25);
    expect(ghDerived.abilities.dex.race).toBe(2); // Herdado de Halfling (secondary)
    expect(ghDerived.abilities.cha.race).toBe(1);
    expect(ghDerived.ancestryCulture?.balance.status).toBe("warning");
    expect(ghDerived.ancestryCulture?.balance.warnings.length).toBeGreaterThan(0);
  });

  it("suporta Dwarven Toughness, truque cultural, talento cultural e pré-requisitos de talentos para A e B", () => {
    const hillDwarf = R.getRaceById("dwarf-hill__phb")!;
    const highElf = R.getRaceById("elf-high__phb")!;
    const humanVar = R.getRaceById("human-variant__phb")!;
    const fireBolt = R.getData().spells.find((s) => s.name === "Fire Bolt")!;
    const tough = R.getData().feats.find((f) => f.name === "Tough")!;
    const elvenAccuracy = R.getData().feats.find((f) => f.name === "Elven Accuracy")!;
    const dwarvenFortitude = R.getData().feats.find((f) => f.name === "Dwarven Fortitude")!;

    const char = createDefaultCharacter({
      name: "Elowen",
      level: 3,
      classId: "fighter__phb",
      raceCantripChoice: fireBolt.id,
      raceSkillChoices: ["arcana"],
      raceFeatChoice: { featId: tough.id },
      tashaMode: "2_1",
      tashaPicks: { plus2: "con", plus1a: "dex", plus1b: "", plus1c: "" },
      ancestryCulture: {
        enabled: true,
        isMixed: true,
        primaryAncestryId: hillDwarf.id,
        secondaryAncestryId: highElf.id,
        cultureRaceId: humanVar.id,
        abilitySource: "flexible",
        sizeFrom: "primary",
        speedFrom: "secondary",
        selectedAncestryTraits: [
          makeTraitKey("primary", "Dwarven Toughness"),
          makeTraitKey("secondary", "Fey Ancestry"),
        ],
        selectedCultureTraits: buildDefaultSelectedCultureTraits(humanVar),
      },
    });

    const derived = R.computeDerived(char);
    // Fighter Nv3 CON 14 (+2): 12 + 8 + 8 = 28, + Tough(3*2=6) + Dwarven Toughness(3*1=3) = 37
    expect(derived.maxHp).toBe(37);
    expect(derived.feats.some((f) => f.feat.id === tough.id)).toBe(true);
    expect(derived.skills.list.find((s) => s.key === "arcana")?.proficient).toBe(true);

    // Pré-requisitos raciais: atende tanto Elven Accuracy (Elf) quanto Dwarven Fortitude (Dwarf)
    if (elvenAccuracy) {
      expect(R.evaluateFeatPrerequisite(elvenAccuracy, char, derived).status).toBe("met");
    }
    if (dwarvenFortitude) {
      expect(R.evaluateFeatPrerequisite(dwarvenFortitude, char, derived).status).toBe("met");
    }

    // Truque cultural via High Elf como Cultura
    const withElfCulture = createDefaultCharacter({
      ...char,
      raceFeatChoice: null,
      raceCantripChoice: fireBolt.id,
      ancestryCulture: {
        ...char.ancestryCulture!,
        cultureRaceId: highElf.id,
        selectedCultureTraits: buildDefaultSelectedCultureTraits(highElf),
      },
    });
    const derivedElfCult = R.computeDerived(withElfCulture);
    expect(derivedElfCult.raceCantrip?.id).toBe(fireBolt.id);
    expect(derivedElfCult.weaponProficiencies).toContain("longbow");
  });

  it("renderiza Etapa 2 (tradicional e Ancestry & Culture), Resumo, Ficha Final e Markdown", () => {
    const traditional = createDefaultCharacter({
      name: "Aria",
      raceId: "human__phb",
      classId: "fighter__phb",
    });
    const tradStepHtml = renderStepHtml(traditional, 2);
    expect(tradStepHtml.includes('data-race-mode="traditional"')).toBe(true);
    expect(tradStepHtml.includes('data-race-mode="ancestry-culture"')).toBe(true);
    expect(tradStepHtml.includes('id="race-base-list"')).toBe(true);

    const elf = R.getRaceById("elf-high__phb")!;
    const dwarf = R.getRaceById("dwarf-mountain__phb")!;
    const human = R.getRaceById("human__phb")!;

    const hybrid = createDefaultCharacter({
      name: "Dorian",
      level: 2,
      classId: "ranger__phb",
      tashaMode: "2_1",
      tashaPicks: { plus2: "dex", plus1a: "wis", plus1b: "", plus1c: "" },
      ancestryCulture: {
        enabled: true,
        isMixed: true,
        primaryAncestryId: elf.id,
        secondaryAncestryId: dwarf.id,
        cultureRaceId: human.id,
        customLabel: "Elfo-Anão de Waterdeep",
        abilitySource: "flexible",
        sizeFrom: "primary",
        speedFrom: "primary",
        selectedAncestryTraits: [
          makeTraitKey("primary", "Fey Ancestry"),
          makeTraitKey("secondary", "Dwarven Resilience"),
        ],
        selectedCultureTraits: buildDefaultSelectedCultureTraits(human),
      },
    });

    const derived = R.computeDerived(hybrid);
    expect(formatRaceDisplayLabel(hybrid, derived)).toBe("Elfo-Anão de Waterdeep");

    const acStepHtml = renderStepHtml(hybrid, 2);
    expect(acStepHtml.includes('data-ancestry-culture-panel="true"')).toBe(true);
    expect(acStepHtml.includes('data-ac-custom-label="true"')).toBe(true);
    expect(acStepHtml.includes("Elfo-Anão de Waterdeep")).toBe(true);

    const summaryHtml = renderSummaryHtml(hybrid);
    expect(summaryHtml.includes("Elfo-Anão de Waterdeep")).toBe(true);

    const sheetHtml = renderSheetHtml(hybrid);
    expect(sheetHtml.includes("Elfo-Anão de Waterdeep")).toBe(true);
    expect(sheetHtml.includes("Ancestralidade")).toBe(true);

    const md = buildCharacterMarkdown(hybrid, derived);
    expect(md.includes('raca: "Elfo-Anão de Waterdeep"')).toBe(true);
    expect(md.includes("*(Ancestralidade:")).toBe(true);
  });

  it("preserva 100% de retrocompatibilidade com JSON antigo e ciclo Exportar/Importar", () => {
    const legacyRaw = {
      name: "Personagem Legado",
      level: 4,
      raceId: "dwarf-hill__phb",
      classId: "cleric__phb",
      baseAbilities: { str: 14, dex: 10, con: 14, int: 10, wis: 15, cha: 8 },
    };

    const normalizedLegacy = normalizeCharacter(legacyRaw);
    expect(normalizedLegacy.ancestryCulture).toBeUndefined();
    const derivedLegacy = R.computeDerived(normalizedLegacy);
    expect(derivedLegacy.race?.id).toBe("dwarf-hill__phb");
    expect(derivedLegacy.ancestryCulture).toBeNull();
    expect(formatRaceDisplayLabel(normalizedLegacy, derivedLegacy)).toBe("Anão (Anão da Colina)");

    const hybrid = createDefaultCharacter({
      name: "Mestiço Exportado",
      ancestryCulture: {
        enabled: true,
        isMixed: true,
        primaryAncestryId: "elf-wood__phb",
        secondaryAncestryId: "tiefling__phb",
        cultureRaceId: "human__phb",
        customLabel: "  Fey-Tiefling  ",
        abilitySource: "primary",
        sizeFrom: "primary",
        speedFrom: "secondary",
        selectedAncestryTraits: [
          "primary::Fey Ancestry",
          "secondary::Hellish Resistance",
        ],
        selectedCultureTraits: [],
      },
    });

    const exported = exportSingleCharacter(hybrid);
    const parsed = JSON.parse(JSON.stringify(exported));
    const validation = validateImportPayload(parsed);
    expect(validation.ok).toBe(true);
    if (validation.ok) {
      const rehydrated = normalizeCharacter(validation.characters[0]);
      expect(rehydrated.ancestryCulture).toEqual({
        enabled: true,
        isMixed: true,
        primaryAncestryId: "elf-wood__phb",
        secondaryAncestryId: "tiefling__phb",
        cultureRaceId: "human__phb",
        customLabel: "Fey-Tiefling",
        abilitySource: "primary",
        sizeFrom: "primary",
        speedFrom: "secondary",
        selectedAncestryTraits: [
          "primary::Fey Ancestry",
          "secondary::Hellish Resistance",
        ],
        selectedCultureTraits: [],
      });
    }
  });
});
