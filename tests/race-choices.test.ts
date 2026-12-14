import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { FinalSheet } from "../src/components/sheet/FinalSheet";
import { WizardStepContent } from "../src/components/wizard/WizardContainer";
import { AppProvider } from "../src/context/AppContext";
import { buildCharacterMarkdown } from "../src/domain/markdown";
import * as R from "../src/domain/rules";
import { createDefaultCharacter, normalizeCharacter } from "../src/domain/state";
import * as I from "../src/i18n";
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

describe("Escolhas Raciais (Talento, Tamanho, Truque e Ferramenta)", () => {
  beforeAll(async () => {
    await ensureTestCatalogs();
  });

  afterEach(() => {
    I.setLang("pt");
  });

  it("normalizeCharacter preserva e sanitiza raceFeatChoice, raceSizeChoice, raceCantripChoice e raceToolChoice", () => {
    const clean = normalizeCharacter({
      name: "Sanitize Race",
      raceId: "human-variant__phb",
      raceFeatChoice: {
        featId: "tough__phb",
        featAbility: "con",
        featWeapons: ["longsword__phb", "longsword__phb", ""],
      },
      raceSizeChoice: " S ",
      raceCantripChoice: " fire-bolt__phb ",
      raceToolChoice: " Smith's tools ",
    });
    expect(clean.raceFeatChoice).toEqual({
      featId: "tough__phb",
      featAbility: "con",
      featWeapons: ["longsword__phb"],
    });
    expect(clean.raceSizeChoice).toBe("S");
    expect(clean.raceCantripChoice).toBe("fire-bolt__phb");
    expect(clean.raceToolChoice).toBe("Smith's tools");

    const legacy = normalizeCharacter({ name: "Legacy", raceId: "human__phb" });
    expect(legacy.raceFeatChoice).toBeNull();
    expect(legacy.raceSizeChoice).toBe("");
    expect(legacy.raceCantripChoice).toBe("");
    expect(legacy.raceToolChoice).toBe("");

    const invalid = normalizeCharacter({
      raceFeatChoice: { featId: "" },
      raceSizeChoice: 123 as unknown as string,
    });
    expect(invalid.raceFeatChoice).toBeNull();
    expect(invalid.raceSizeChoice).toBe("");
  });

  it("Humano Variante e Custom Lineage concedem talento no Nv. 1 com efeitos mecânicos completos", () => {
    expect(R.raceGrantsFeat(R.getRaceById("human-variant__phb"))).toBe(true);
    expect(R.raceGrantsFeat(R.getRaceById("custom-lineage-darkvision__tce"))).toBe(true);
    expect(R.raceGrantsFeat(R.getRaceById("custom-lineage-skill-proficiency__tce"))).toBe(true);
    expect(R.raceGrantsFeat(R.getRaceById("human__phb"))).toBe(false);

    const allFeats = R.getData().feats;
    const tough = allFeats.find((f) => f.name === "Tough")!;
    const alert = allFeats.find((f) => f.name === "Alert")!;
    const resilient = allFeats.find((f) => f.name === "Resilient")!;
    const weaponMaster = allFeats.find((f) => f.name === "Weapon Master")!;
    const longbow = R.getItemByName("Longbow")!;

    // 1. Tough (+2 PV/nível) em Humano Variante
    const vHumanTough = createDefaultCharacter({
      name: "Varian",
      level: 3,
      raceId: "human-variant__phb",
      raceChoiceBonuses: ["str", "con"],
      raceFeatChoice: { featId: tough.id },
      classId: "fighter__phb",
      baseAbilities: { str: 15, dex: 10, con: 13, int: 10, wis: 10, cha: 10 },
    });
    const derivedTough = R.computeDerived(vHumanTough);
    expect(derivedTough.feats).toHaveLength(1);
    expect(derivedTough.feats[0].source).toBe("race");
    expect(derivedTough.feats[0].feat.id).toBe(tough.id);
    // CON 14 (+2): Nv1 = 12, Nv2 = +8, Nv3 = +8 => 28 + Tough(3*2=6) = 34
    expect(derivedTough.maxHp).toBe(34);

    // 2. Alert (+5 iniciativa) em Custom Lineage
    const customAlert = createDefaultCharacter({
      level: 1,
      raceId: "custom-lineage-darkvision__tce",
      raceChoiceBonuses: ["dex"],
      raceFeatChoice: { featId: alert.id },
      classId: "rogue__phb",
      baseAbilities: { str: 8, dex: 14, con: 14, int: 10, wis: 10, cha: 10 },
    });
    const derivedAlert = R.computeDerived(customAlert);
    // DEX 16 (+3) + Alert (+5) = +8
    expect(derivedAlert.initiative).toBe(8);

    // 3. Resilient (half-feat +1 atributo e proficiência em salvaguarda)
    const vHumanRes = createDefaultCharacter({
      level: 1,
      raceId: "human-variant__phb",
      raceChoiceBonuses: ["str", "con"],
      raceFeatChoice: { featId: resilient.id, featAbility: "wis" },
      classId: "fighter__phb",
      baseAbilities: { str: 15, dex: 10, con: 14, int: 10, wis: 13, cha: 10 },
    });
    const derivedRes = R.computeDerived(vHumanRes);
    expect(derivedRes.abilities.wis.total).toBe(14);
    expect(derivedRes.abilities.wis.mod).toBe(2);
    expect(derivedRes.saves.wis.proficient).toBe(true);
    expect(derivedRes.saves.wis.bonus).toBe(4); // +2 mod + 2 prof

    // 4. Weapon Master (proficiência com arma escolhida)
    const vHumanWm = createDefaultCharacter({
      level: 1,
      raceId: "human-variant__phb",
      raceFeatChoice: {
        featId: weaponMaster.id,
        featAbility: "dex",
        featWeapons: [longbow.id],
      },
      classId: "wizard__phb",
      equipment: [{ ...longbow, uid: "w1", qty: 1, equipped: true } as EquipmentItem],
    });
    const derivedWm = R.computeDerived(vHumanWm);
    expect(derivedWm.weapons[0].attack.proficient).toBe(true);

    // 5. Renderização na Etapa 2, Ficha Final e Markdown
    const step2Html = renderStepHtml(vHumanTough, 2);
    expect(step2Html).toContain('data-race-feat-select="true"');
    expect(step2Html).toContain("Talento Racial (Nv. 1)");

    const sheetHtml = renderSheetHtml(vHumanTough);
    expect(sheetHtml).toContain("Talento (Raça):");
    expect(sheetHtml).toContain(I.tFeat(tough).name);

    const md = buildCharacterMarkdown(vHumanTough, derivedTough);
    expect(md).toContain(`**${I.tFeat(tough).name}** (Raça)`);
  });

  it("Tamanho à escolha (S/M) funciona para Custom Lineage e Aasimar MPMM", () => {
    const customSmall = createDefaultCharacter({
      raceId: "custom-lineage-darkvision__tce",
      raceSizeChoice: "S",
      classId: "rogue__phb",
    });
    const derivedCustom = R.computeDerived(customSmall);
    expect(derivedCustom.size).toBe("S");
    expect(renderStepHtml(customSmall, 2)).toContain('data-race-size-choice="S"');
    expect(buildCharacterMarkdown(customSmall, derivedCustom)).toContain("Tamanho Pequeno");

    const aasimar = createDefaultCharacter({
      raceId: "aasimar-radiant-soul__mpmm",
      raceSizeChoice: "S",
      classId: "paladin__phb",
    });
    expect(R.computeDerived(aasimar).size).toBe("S");
  });

  it("Truque racial funciona para Alto Elfo, Kobold Draconic Sorcery e Elfo Astral (inclusive em não-conjurador)", () => {
    const allSpells = R.getData().spells;
    const fireBolt = allSpells.find((s) => s.name === "Fire Bolt" && s.level === 0)!;
    const sacredFlame = allSpells.find((s) => s.name === "Sacred Flame" && s.level === 0)!;

    // Alto Elfo: lista de Mago
    const highElfCantrips = R.getEligibleRaceCantrips(R.getRaceById("elf-high__phb"));
    expect(highElfCantrips.some((s) => s.id === fireBolt.id)).toBe(true);
    expect(highElfCantrips.some((s) => s.id === sacredFlame.id)).toBe(false);

    // Elfo Astral: exatamente Dancing Lights, Light e Sacred Flame
    const astralCantrips = R.getEligibleRaceCantrips(R.getRaceById("astral-elf__aag"));
    expect(astralCantrips.map((s) => s.name).sort()).toEqual([
      "Dancing Lights",
      "Light",
      "Sacred Flame",
    ]);

    // Kobold Draconic Sorcery: lista de Feiticeiro
    const koboldCantrips = R.getEligibleRaceCantrips(R.getRaceById("kobold-draconic-sorcery__mpmm"));
    expect(koboldCantrips.some((s) => s.id === fireBolt.id)).toBe(true);

    // Guerreiro Alto Elfo exibe o truque racial na Etapa 2, Ficha Final e Markdown
    const fighterHighElf = createDefaultCharacter({
      name: "Aerendyl",
      raceId: "elf-high__phb",
      raceCantripChoice: fireBolt.id,
      classId: "fighter__phb",
      level: 1,
    });
    const derived = R.computeDerived(fighterHighElf);
    expect(derived.raceCantrip?.id).toBe(fireBolt.id);
    expect(renderStepHtml(fighterHighElf, 2)).toContain('data-race-cantrip-select="true"');

    const sheetHtml = renderSheetHtml(fighterHighElf);
    expect(sheetHtml).toContain("Conjuração &amp; Magias");
    expect(sheetHtml).toContain(`${I.tSpell(fireBolt).name} (Raça)`);

    const md = buildCharacterMarkdown(fighterHighElf, derived);
    expect(md).toContain(`${I.tSpell(fireBolt).name} (Raça)`);
  });

  it("Ferramenta racial funciona para Anão, Sátiro e Humano Marca da Criação (Etapa 2, Etapa 6, Ficha Final e Markdown)", () => {
    const hillDwarf = createDefaultCharacter({
      name: "Thorin",
      raceId: "dwarf-hill__phb",
      raceToolChoice: "Smith's tools",
      classId: "fighter__phb",
      level: 1,
    });
    expect(R.getResolvedRaceTool(hillDwarf, R.getRaceById("dwarf-hill__phb"))).toBe("Smith's tools");
    expect(renderStepHtml(hillDwarf, 2)).toContain('data-race-tool-select="true"');
    expect(renderStepHtml(hillDwarf, 6)).toContain("Smith&#x27;s tools");
    expect(renderSheetHtml(hillDwarf)).toContain("Smith&#x27;s tools");
    expect(buildCharacterMarkdown(hillDwarf, R.computeDerived(hillDwarf))).toContain("Smith's tools");

    const satyr = createDefaultCharacter({
      raceId: "satyr__mpmm",
      raceToolChoice: "Lute",
      classId: "bard__phb",
    });
    expect(R.getResolvedRaceTool(satyr, R.getRaceById("satyr__mpmm"))).toBe("Lute");

    const markMaking = createDefaultCharacter({
      raceId: "human-mark-of-making__erlw",
      raceToolChoice: "Tinker's tools",
      classId: "artificer__tce",
    });
    expect(R.getResolvedRaceTool(markMaking, R.getRaceById("human-mark-of-making__erlw"))).toBe("Tinker's tools");
  });
});
