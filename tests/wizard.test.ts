import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { applyBackgroundSelection } from "../src/components/wizard/Step3Background";
import { WizardStepContent } from "../src/components/wizard/WizardContainer";
import { AppProvider } from "../src/context/AppContext";
import { createDefaultCharacter } from "../src/domain/state";
import * as R from "../src/domain/rules";
import { WIZARD_STEPS } from "../src/domain/wizardHelpers";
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

describe("DND_WIZARD - Componentes das Etapas", () => {
  beforeAll(async () => {
    await ensureTestCatalogs();
  });

  it("define todas as 10 etapas em ordem com título e descrição (Etapa 3 = Antecedente, Etapa 4 = Classe & Nível)", () => {
    expect(WIZARD_STEPS.length).toBe(10);
    WIZARD_STEPS.forEach((step, idx) => {
      expect(step.id).toBe(idx + 1);
      expect(step.title.length).toBeGreaterThan(0);
      expect(step.desc.length).toBeGreaterThan(0);
    });
    expect(WIZARD_STEPS[2].title).toBe("Antecedente");
    expect(WIZARD_STEPS[3].title).toBe("Classe & Nível");
  });

  it("renderiza todas as 9 etapas para personagem padrão sem erros", () => {
    const char = createDefaultCharacter({ name: "Teste" });
    for (let stepId = 1; stepId <= 9; stepId++) {
      const html = renderStepHtml(char, stepId);
      expect(typeof html).toBe("string");
      expect(html.length).toBeGreaterThan(0);
    }
  });

  it("renderiza etapa de antecedente (Step 3) com alertas de sobreposição e limpa conflitos da classe", () => {
    const soldier = R.getData().backgrounds.find((b) => b.name === "Soldier")!;
    const fighter = R.getClassById("fighter__phb")!;
    const char = createDefaultCharacter({
      name: "Teste Antecedente",
      classId: fighter.id,
      backgroundId: soldier.id,
      skillProficiencies: ["athletics", "perception"],
      classes: [
        {
          classId: fighter.id,
          level: 1,
          subclassId: "",
          skillProficiencies: ["athletics", "perception"],
        },
      ],
    });

    const step3Html = renderStepHtml(char, 3);
    expect(step3Html.includes('id="bg-list"')).toBe(true);
    expect(step3Html.includes('data-bg-class-overlap="true"')).toBe(true);

    const { nextChar, removedSkills } = applyBackgroundSelection(char, soldier);
    expect(removedSkills).toContain("athletics");
    expect(nextChar.skillProficiencies).toEqual(["perception"]);
    expect(nextChar.classes?.[0].skillProficiencies).toEqual(["perception"]);
    expect(R.isStepCompleted(3, nextChar, R.computeDerived(nextChar))).toBe(true);
  });

  it("renderiza etapa de classe e nível (Step 4) no nível 4+ com ASI desbloqueado e sinaliza perícias do antecedente", () => {
    const fighter = R.getClassById("fighter__phb")!;
    const soldier = R.getData().backgrounds.find((b) => b.name === "Soldier")!;
    const char = createDefaultCharacter({
      name: "Teste Nível 4",
      level: 4,
      classId: fighter.id,
      backgroundId: soldier.id,
      asiChoices: {
        "4": { type: "asi", asiMode: "1_1", asiAb1: "str", asiAb2: "con" },
      },
    });

    const html = renderStepHtml(char, 4);
    expect(html.includes('data-asi-slot="asiAb1"')).toBe(true);
    expect(html.includes('data-asi-slot="asiAb2"')).toBe(true);
    expect(html.includes("• Antecedente")).toBe(true);
  });

  it("Step 8 exibe paginação quando há mais de 60 magias e exclui bonusSpells dos limites", () => {
    const wizard = R.getClassById("wizard__phb")!;
    const wizLevel1 = R.getData().spells.filter(
      (sp) => sp.level === 1 && sp.classes.includes("Wizard")
    );
    expect(wizLevel1.length).toBeGreaterThanOrEqual(6);

    const char = createDefaultCharacter({
      name: "Arcana",
      level: 1,
      classId: wizard.id,
      baseAbilities: { str: 8, dex: 14, con: 14, int: 15, wis: 10, cha: 10 },
      spells: wizLevel1.slice(0, 5).map((s) => s.id),
      bonusSpells: wizLevel1.slice(3, 5).map((s) => s.id),
    });

    const html = renderStepHtml(char, 8);
    expect(html.includes('id="btn-load-more-spells"')).toBe(true);
    expect(html.includes('id="btn-show-all-spells"')).toBe(true);
    expect(html.includes("+2 bônus/sempre preparada(s) — fora do limite")).toBe(true);
    expect(html.includes("acima do limite de")).toBe(false);
  });

  it("Step 7 renderiza painel de itens mágicos (DMG) para nível 5+ sem erros", () => {
    const char = createDefaultCharacter({
      name: "Veterano",
      level: 5,
      classId: R.getClassById("fighter__phb")!.id,
    });

    const html = renderStepHtml(char, 7);
    expect(html.includes('id="item-catalog-tbody"')).toBe(true);
    expect(html.includes("data-dmg-slot-select")).toBe(true);
    expect(html.includes("data-encumbrance-box")).toBe(true);
    expect(html.includes("data-attunement-counter")).toBe(true);
    expect(html.includes('id="btn-toggle-custom-editor"')).toBe(true);
  });
});
