import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { WizardStepContent } from "../src/components/wizard/WizardContainer";
import { AppProvider } from "../src/context/AppContext";
import * as R from "../src/domain/rules";
import { createDefaultCharacter } from "../src/domain/state";
import {
  groupRacesByBase,
  pickRandomItem,
  pickRandomRaceFromGroups,
  type RaceGroup,
} from "../src/domain/wizardHelpers";
import type { Character, Race } from "../src/types/dnd";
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

describe("Aleatorizador — helpers e renderização", () => {
  beforeAll(async () => {
    await ensureTestCatalogs();
  });

  it("pickRandomItem retorna null para lista vazia e permite repetição", () => {
    expect(pickRandomItem([])).toBeNull();
    expect(pickRandomItem(["a", "b", "c"], () => 0)).toBe("a");
    expect(pickRandomItem(["a", "b", "c"], () => 0)).toBe("a");
    expect(pickRandomItem(["a", "b", "c"], () => 0.99)).toBe("c");
    expect(pickRandomItem(["a", "b", "c"], () => 1)).toBe("c");
    expect(pickRandomItem(["a", "b", "c"], () => -0.5)).toBe("a");
  });

  it("pickRandomRaceFromGroups aplica peso igual por raça base e sorteia sub-raça dentro dela", () => {
    const allRaces = R.getData().races;
    const dwarf = allRaces.filter((r) => r.name.startsWith("Dwarf")).slice(0, 1);
    const elfVariants = allRaces.filter((r) => r.name.startsWith("Elf")).slice(0, 4);
    expect(dwarf.length).toBe(1);
    expect(elfVariants.length).toBeGreaterThanOrEqual(2);

    const groups: RaceGroup[] = [
      { key: "Dwarf", displayName: "Anão", variants: dwarf, sources: ["PHB"] },
      { key: "Elf", displayName: "Elfo", variants: elfVariants, sources: ["PHB"] },
    ];

    let call = 0;
    const seq = (vals: number[]) => () => vals[call++] ?? 0;

    call = 0;
    const pick1 = pickRandomRaceFromGroups(groups, "", seq([0.49, 0]));
    expect(pick1?.group.key).toBe("Dwarf");
    expect(pick1?.race.id).toBe(dwarf[0].id);

    call = 0;
    const pick2 = pickRandomRaceFromGroups(groups, "", seq([0.51, 0.99]));
    expect(pick2?.group.key).toBe("Elf");
    expect(pick2?.race.id).toBe(elfVariants[elfVariants.length - 1].id);
  });

  it("pickRandomRaceFromGroups respeita busca por sub-raça específica", () => {
    const elfRaces = R.getData().races.filter((r) => r.name.includes("Elf"));
    const groups = groupRacesByBase(elfRaces);
    expect(groups.length).toBeGreaterThan(0);

    const picked = pickRandomRaceFromGroups(groups, "drow", () => 0);
    expect(picked).not.toBeNull();
    expect(picked!.race.name.toLowerCase()).toContain("drow");
  });

  it("pickRandomRaceFromGroups retorna null quando não há grupos válidos", () => {
    const emptyGroup: RaceGroup = {
      key: "Empty",
      displayName: "Vazio",
      variants: [] as Race[],
      sources: [],
    };
    expect(pickRandomRaceFromGroups([])).toBeNull();
    expect(pickRandomRaceFromGroups([emptyGroup])).toBeNull();
  });

  it("renderiza botões de aleatorizador nas etapas de Raça (Step 2), Antecedente (Step 3) e Classe (Step 4)", () => {
    const fighter = R.getClassById("fighter__phb")!;
    const charLvl1 = createDefaultCharacter({
      name: "Teste Nv1",
      level: 1,
      classId: fighter.id,
    });

    const htmlStep2 = renderStepHtml(charLvl1, 2);
    expect(htmlStep2.includes('id="btn-random-race"')).toBe(true);

    const htmlStep3 = renderStepHtml(charLvl1, 3);
    expect(htmlStep3.includes('id="btn-random-background"')).toBe(true);

    const htmlStep4Lvl1 = renderStepHtml(charLvl1, 4);
    expect(htmlStep4Lvl1.includes('id="btn-random-class"')).toBe(true);
    expect(htmlStep4Lvl1.includes('id="btn-random-subclass"')).toBe(false);

    const charLvl3 = createDefaultCharacter({
      name: "Teste Nv3",
      level: 3,
      classId: fighter.id,
    });
    const htmlStep4Lvl3 = renderStepHtml(charLvl3, 4);
    expect(htmlStep4Lvl3.includes('id="btn-random-class"')).toBe(true);
    expect(htmlStep4Lvl3.includes('id="btn-random-subclass"')).toBe(true);

    const cleric = R.getClassById("cleric__phb")!;
    const clericLvl1 = createDefaultCharacter({
      name: "Clérigo Nv1",
      level: 1,
      classId: cleric.id,
    });
    const htmlClericLvl1 = renderStepHtml(clericLvl1, 4);
    expect(htmlClericLvl1.includes('id="btn-random-subclass"')).toBe(true);
  });
});
