import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { FinalSheet } from "../src/components/sheet/FinalSheet";
import { WizardStepContent } from "../src/components/wizard/WizardContainer";
import { AppProvider } from "../src/context/AppContext";
import { buildCharacterMarkdown } from "../src/domain/markdown";
import * as R from "../src/domain/rules";
import {
  formatRaceBonusesText,
  formatRaceLanguagesText,
  getSheetRaceTraits,
  normSearch,
  partitionRaceTraits,
} from "../src/domain/wizardHelpers";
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

  it("Homebrews Ratfolk (KP) e Amphibian / Axalote (DMTuz) carregam com mecânicas, busca, tradução PT-BR e Markdown", () => {
    const ratfolk = R.getRaceById("ratfolk__kp")!;
    const axylotl = R.getRaceById("amphibian-axylotl__dmtuz")!;
    const brekkek = R.getRaceById("amphibian-brekkek__dmtuz")!;
    const salamander = R.getRaceById("amphibian-salamander__dmtuz")!;

    expect(ratfolk).toBeDefined();
    expect(axylotl).toBeDefined();
    expect(brekkek).toBeDefined();
    expect(salamander).toBeDefined();

    // Fontes registradas em BOOK_NAMES
    expect(R.getBookName("KP")).toContain("Kobold Press");
    expect(R.getBookName("DMTuz")).toContain("DM Tuz");

    // Traduções PT-BR e compatibilidade de busca (Axalote / Amphibian / Ratfolk / Povo-Rato)
    I.setLang("pt");
    expect(I.tRaceName(ratfolk)).toBe("Ratfolk (Povo-Rato)");
    expect(I.tRaceName(axylotl)).toBe("Anfíbio (Axalote)");
    expect(I.tRaceName(brekkek)).toBe("Anfíbio (Brekkek)");
    expect(I.tRaceName(salamander)).toBe("Anfíbio (Salamandra)");

    expect(normSearch(I.tRaceName(axylotl))).toContain("axalote");
    expect(normSearch(axylotl.name)).toContain("amphibian");
    expect(normSearch(I.tRaceName(ratfolk))).toContain("ratfolk");
    expect(normSearch(I.tRaceName(ratfolk))).toContain("povo-rato");

    // Formatação de bônus negativo no Ratfolk (FOR -2, não FOR +-2)
    const ratBonusText = formatRaceBonusesText(ratfolk);
    expect(ratBonusText).toContain("DES +2");
    expect(ratBonusText).toContain("INT +1");
    expect(ratBonusText).toContain("FOR -2");
    expect(ratBonusText).not.toContain("+-");

    // Cálculo tradicional do Ratfolk (DES +2, INT +1, FOR -2)
    const ratChar = createDefaultCharacter({
      name: "Vex",
      raceId: ratfolk.id,
      classId: "rogue__phb",
      baseAbilities: { str: 10, dex: 14, con: 12, int: 12, wis: 10, cha: 8 },
    });
    const ratDerived = R.computeDerived(ratChar);
    expect(ratDerived.abilities.dex.total).toBe(16);
    expect(ratDerived.abilities.int.total).toBe(13);
    expect(ratDerived.abilities.str.total).toBe(8);
    expect(ratDerived.speed).toBe(25);
    expect(ratDerived.darkvision).toBe(60);

    // Modo Tasha no Ratfolk sobrescreve penalidade e aplica +2/+1
    const ratTasha = createDefaultCharacter({
      ...ratChar,
      useTashaAbility: true,
      tashaMode: "2_1",
      tashaPicks: { plus2: "dex", plus1a: "con", plus1b: "", plus1c: "" },
    });
    const ratTashaDerived = R.computeDerived(ratTasha);
    expect(ratTashaDerived.abilities.str.total).toBe(10);
    expect(ratTashaDerived.abilities.dex.total).toBe(16);
    expect(ratTashaDerived.abilities.con.total).toBe(13);

    const ratMd = buildCharacterMarkdown(ratChar, ratDerived);
    expect(ratMd).toContain("Ratfolk (Povo-Rato)");
    expect(ratMd).toContain("Táticas de Matilha");

    // Amphibian (Axylotl): CON +2, SAB +1, tamanho S/M, natação 30 ft., perícia racial e Markdown
    const axoChar = createDefaultCharacter({
      name: "Loti",
      raceId: axylotl.id,
      raceSizeChoice: "S",
      raceSkillChoices: ["medicine"],
      classId: "druid__phb",
      baseAbilities: { str: 8, dex: 14, con: 14, int: 10, wis: 15, cha: 10 },
    });
    const axoDerived = R.computeDerived(axoChar);
    expect(axoDerived.abilities.con.total).toBe(16);
    expect(axoDerived.abilities.wis.total).toBe(16);
    expect(axoDerived.speed).toBe(30);
    expect(axoDerived.darkvision).toBe(60);
    expect(R.resolveRaceSize(axoChar, axylotl)).toBe("S");
    expect(axoDerived.skills.list.find((s) => s.key === "medicine")?.proficient).toBe(true);
    expect(renderStepHtml(axoChar, 2)).toContain('data-race-size-choice="S"');

    const axoSheet = renderSheetHtml(axoChar);
    expect(axoSheet).toContain("Anfíbio (Axalote)");
    expect(axoSheet).toContain("Muco Curativo");

    const axoMd = buildCharacterMarkdown(axoChar, axoDerived);
    expect(axoMd).toContain("Anfíbio (Axalote)");
    expect(axoMd).toContain("Muco Curativo");

    // Salamander: resistência a fogo e CON +2, CAR +1
    const salaChar = createDefaultCharacter({
      name: "Ignis",
      raceId: salamander.id,
      classId: "sorcerer__phb",
      baseAbilities: { str: 8, dex: 14, con: 14, int: 10, wis: 10, cha: 15 },
    });
    const salaDerived = R.computeDerived(salaChar);
    expect(salaDerived.abilities.con.total).toBe(16);
    expect(salaDerived.abilities.cha.total).toBe(16);
    expect(salaDerived.resistances).toContain("fire");
  });

  it("Integridade de sub-raças: dados completos da raça base + sub-raça, origin, idiomas VRGR, _copy._mod e proficiências", () => {
    const allRaces = R.getData().races;
    expect(allRaces.length).toBeGreaterThanOrEqual(230);

    // 1. Nenhuma raça/sub-raça possui nomes de traços duplicados nem idiomas vazios fora dos templates DMG de monstros
    const allowedEmptyLangIds = new Set(["gnoll__dmg", "skeleton__dmg", "zombie__dmg"]);
    for (const r of allRaces) {
      const traitNames = r.traits.map((t) => t.name.toLowerCase());
      expect(new Set(traitNames).size, `Traços duplicados em ${r.id}`).toBe(traitNames.length);
      if (!allowedEmptyLangIds.has(r.id)) {
        const hasLang = (r.languages?.fixed?.length || 0) > 0 || (r.languages?.choose || 0) > 0;
        expect(hasLang, `Idiomas vazios em ${r.id}`).toBe(true);
      }
    }

    // 2. Sub-raças PHB preservam traços base + sub-raça com origin e proficiências estruturadas
    const mountainDwarf = R.getRaceById("dwarf-mountain__phb")!;
    const mdPart = partitionRaceTraits(mountainDwarf);
    expect(mdPart.hasOriginSplit).toBe(true);
    expect(mdPart.baseTraits.some((t) => t.name === "Dwarven Resilience")).toBe(true);
    expect(mdPart.subraceTraits.some((t) => t.name === "Dwarven Armor Training")).toBe(true);
    expect(mountainDwarf.armorProficiencies).toEqual(expect.arrayContaining(["light", "medium"]));
    expect(mountainDwarf.weaponProficiencies).toEqual(
      expect.arrayContaining(["battleaxe", "handaxe", "light hammer", "warhammer"])
    );

    const wizMountainDwarf = createDefaultCharacter({
      name: "Bruenor",
      raceId: mountainDwarf.id,
      classId: "wizard__phb",
      level: 1,
    });
    const derivedMd = R.computeDerived(wizMountainDwarf);
    expect(derivedMd.armorProficiencies).toEqual(expect.arrayContaining(["light", "medium"]));
    expect(derivedMd.weaponProficiencies).toEqual(expect.arrayContaining(["warhammer"]));

    // 3. Sub-raças MTF (Duergar, Tiefling Zariel) sobrescrevem apenas os traços substituídos sem perder os herdados
    const duergar = R.getRaceById("dwarf-duergar__mtf")!;
    const duergarPart = partitionRaceTraits(duergar);
    expect(duergarPart.hasOriginSplit).toBe(true);
    expect(duergarPart.baseTraits.some((t) => t.name === "Stonecunning")).toBe(true);
    expect(duergarPart.subraceTraits.some((t) => t.name === "Superior Darkvision")).toBe(true);
    expect(duergarPart.subraceTraits.some((t) => t.name === "Duergar Resilience")).toBe(true);
    expect(duergar.traits.some((t) => t.name === "Darkvision")).toBe(false);
    expect(duergar.traits.some((t) => t.name === "Dwarven Resilience")).toBe(false);

    const zariel = R.getRaceById("tiefling-zariel__mtf")!;
    const zarielPart = partitionRaceTraits(zariel);
    expect(zarielPart.hasOriginSplit).toBe(true);
    expect(zarielPart.baseTraits.some((t) => t.name === "Hellish Resistance")).toBe(true);
    expect(zarielPart.subraceTraits.some((t) => t.name === "Legacy of Avernus")).toBe(true);
    expect(zariel.traits.some((t) => t.name === "Infernal Legacy")).toBe(false);

    // 4. FTD Dragonborn e MPMM (lineage VRGR) têm idiomas completos + split base/subrace
    const chromaticBlack = R.getRaceById("dragonborn-chromatic-black__ftd")!;
    expect(chromaticBlack.languages).toEqual({ fixed: ["Common"], choose: 1 });
    expect(chromaticBlack.resist).toEqual(["acid"]);
    const cbPart = partitionRaceTraits(chromaticBlack);
    expect(cbPart.hasOriginSplit).toBe(true);
    expect(cbPart.baseTraits.map((t) => t.name)).toContain("Chromatic Warding");
    expect(cbPart.subraceTraits.map((t) => t.name)).toEqual(
      expect.arrayContaining(["Breath Weapon", "Draconic Resistance"])
    );

    const airGenasi = R.getRaceById("genasi-air__mpmm")!;
    expect(airGenasi.languages).toEqual({ fixed: ["Common"], choose: 1 });
    expect(partitionRaceTraits(airGenasi).hasOriginSplit).toBe(true);

    // 5. SCAG _versions aplicam weaponProficiencies somente nas variantes corretas
    const halfElfWeapon = R.getRaceById(
      "half-elf-variant-moon-elf-or-sun-elf-descent-elf-weapon-training__scag"
    )!;
    const halfElfCantrip = R.getRaceById(
      "half-elf-variant-moon-elf-or-sun-elf-descent-cantrip__scag"
    )!;
    expect(halfElfWeapon.weaponProficiencies).toEqual(
      expect.arrayContaining(["longsword", "shortsword", "shortbow", "longbow"])
    );
    expect(halfElfCantrip.weaponProficiencies).toBeUndefined();

    // 6. _copy._mod aplicado corretamente (Orc EGW e Centaur MOT)
    const orcEgw = R.getRaceById("orc__egw")!;
    const primalIntuition = orcEgw.traits.find((t) => t.name === "Primal Intuition")!;
    expect(primalIntuition.text).toContain("Animal Handling");
    expect(primalIntuition.text).toContain("Medicine");

    const centaurMot = R.getRaceById("centaur__mot")!;
    const centaurLangTrait = centaurMot.traits.find((t) => t.name === "Languages")!;
    expect(centaurLangTrait.text).toContain("Common and Sylvan");

    // 7. Homebrews com sub-raças (DMTuz Amphibian e Xyleff Omnimorfo/Petralith)
    const salamander = R.getRaceById("amphibian-salamander__dmtuz")!;
    const salaPart = partitionRaceTraits(salamander);
    expect(salaPart.hasOriginSplit).toBe(true);
    expect(salaPart.baseTraits.map((t) => t.name)).toContain("Amphibious");
    expect(salaPart.subraceTraits.map((t) => t.name)).toEqual(
      expect.arrayContaining(["Fire Dependency", "Greater Fire Resistance", "Salamander Oil"])
    );
    expect(salamander.traits.some((t) => t.name === "Water Dependency")).toBe(false);

    const aromorfo = R.getRaceById("omnimorfo-aromorfo__xyleff")!;
    expect(partitionRaceTraits(aromorfo).hasOriginSplit).toBe(true);
    expect(aromorfo.speedText).toContain("fly 15 ft.");
  });

  it("Etapa 2, Ficha Final e Markdown diferenciam traços da Raça Base vs Sub-raça sem duplicações", () => {
    I.setLang("pt");

    // Alto Elfo: traços agrupados na Etapa 2, origem real na Ficha Final e no Markdown
    const highElf = R.getRaceById("elf-high__phb")!;
    const elfChar = createDefaultCharacter({
      name: "Aelar",
      raceId: highElf.id,
      classId: "wizard__phb",
      level: 1,
    });
    const step2Elf = renderStepHtml(elfChar, 2);
    expect(step2Elf).toContain('data-trait-group="base"');
    expect(step2Elf).toContain('data-trait-group="subrace"');
    expect(step2Elf).toContain("Traços da Raça Base");
    expect(step2Elf).toContain("Traços da Sub-raça / Variante");
    expect(step2Elf).toContain('data-race-summary-meta="true"');
    expect(step2Elf).toContain(formatRaceLanguagesText(highElf));
    expect(step2Elf).toContain("Espada Longa");

    const sheetElf = renderSheetHtml(elfChar);
    expect(sheetElf).toContain('data-race-trait-origin="base"');
    expect(sheetElf).toContain('data-race-trait-origin="subrace"');
    expect(sheetElf).toContain("Visão no Escuro <span class=\"muted\">(Elfo)</span>");
    expect(sheetElf).toContain("Truque <span class=\"muted\">(Alto Elfo)</span>");
    expect(sheetElf).not.toContain("<h4>Idiomas");

    const mdElf = buildCharacterMarkdown(elfChar, R.computeDerived(elfChar));
    expect(mdElf).toContain("**Visão no Escuro** *(Elfo)*:");
    expect(mdElf).toContain("**Truque** *(Alto Elfo)*:");
    expect(mdElf).not.toContain("**Idiomas**");

    // Draconato Cromático (FTD): idiomas, resistências e origem base vs variante
    const chromaticChar = createDefaultCharacter({
      name: "Rhogar",
      raceId: "dragonborn-chromatic-black__ftd",
      classId: "fighter__phb",
      level: 1,
    });
    const step2Db = renderStepHtml(chromaticChar, 2);
    expect(step2Db).toContain('data-trait-group="base"');
    expect(step2Db).toContain('data-trait-group="subrace"');
    expect(step2Db).toContain("Comum +1 idioma à escolha");

    const sheetDb = renderSheetHtml(chromaticChar);
    expect(sheetDb).toContain("Comum");
    expect(sheetDb).toContain('data-race-trait-origin="base"');
    expect(sheetDb).toContain('data-race-trait-origin="subrace"');

    // Raça sem sub-raça (Humano PHB): não divide em seções base/sub-raça
    const humanChar = createDefaultCharacter({
      name: "Alden",
      raceId: "human__phb",
      classId: "fighter__phb",
    });
    const step2Human = renderStepHtml(humanChar, 2);
    expect(step2Human).not.toContain('data-trait-group="subrace"');

    // getSheetRaceTraits deduplica e remove traços descritivos de cabeçalho
    const salaEntries = getSheetRaceTraits(R.getRaceById("amphibian-salamander__dmtuz"));
    const salaNames = salaEntries.map((e) => e.trait.name);
    expect(salaNames).not.toContain("Size");
    expect(salaNames).not.toContain("Languages");
    expect(salaNames).not.toContain("Water Dependency");
    expect(salaNames).toContain("Amphibious");
    expect(salaNames).toContain("Fire Dependency");
  });
});
