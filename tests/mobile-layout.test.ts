import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import App from "../src/App";
import { FinalSheet } from "../src/components/sheet/FinalSheet";
import { WizardStepContent } from "../src/components/wizard/WizardContainer";
import { AppProvider } from "../src/context/AppContext";
import * as R from "../src/domain/rules";
import { createDefaultCharacter } from "../src/domain/state";
import type { Character } from "../src/types/dnd";
import { ensureTestCatalogs } from "./setup";

function renderStep(char: Character, stepId: number): string {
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

describe("MOBILE_LAYOUT - Estrutura responsiva, abas e tabelas empilháveis", () => {
  beforeAll(async () => {
    await ensureTestCatalogs();
  });

  it("renderiza barra rápida de resumo (PV/CA/Inic/PP) e bottom-sheet handle no App", () => {
    const html = renderToStaticMarkup(createElement(App));
    expect(html.includes('id="summary-quick-bar"')).toBe(true);
    expect(html.includes("summary-sheet-handle")).toBe(true);
    expect(html.includes('id="btn-toggle-actions"')).toBe(true);
    expect(html.includes('id="btn-toggle-summary"')).toBe(true);
  });

  it("renderiza atalhos de inspetor no mobile nas Etapas 2, 3 e 4 quando há seleção", () => {
    const race = R.getRaceById("human__phb")!;
    const bg = R.getData().backgrounds.find((b) => b.name === "Soldier")!;
    const cls = R.getClassById("fighter__phb")!;
    const char = createDefaultCharacter({
      name: "Bram",
      raceId: race.id,
      backgroundId: bg.id,
      classId: cls.id,
    });

    for (const stepId of [2, 3, 4]) {
      const html = renderStep(char, stepId);
      expect(html.includes("mobile-inspector-jump")).toBe(true);
      expect(html.includes("mobile-back-to-list")).toBe(true);
    }
  });

  it("renderiza tabelas responsivas com data-label na Etapa 5, Etapa 7 e Ficha Final", () => {
    const fighter = R.getClassById("fighter__phb")!;
    const longsword = R.getData().items.find(
      (i) => i.id === "longsword__phb" || i.name === "Longsword"
    )!;
    const char = createDefaultCharacter({
      name: "Talia",
      level: 3,
      classId: fighter.id,
      equipment: [
        {
          uid: "w1",
          id: longsword.id,
          name: longsword.name,
          category: "weapon",
          dmg1: "1d8",
          dmgType: "S",
          qty: 1,
          equipped: true,
        },
      ],
    });

    const step5Html = renderStep(char, 5);
    expect(step5Html.includes("responsive-stack-table")).toBe(true);
    expect(step5Html.includes('data-label="Valor Base"')).toBe(true);
    expect(step5Html.includes('data-label="Modificador"')).toBe(true);

    const step7Html = renderStep(char, 7);
    expect(step7Html.includes("mobile-split-tabs")).toBe(true);
    expect(step7Html.includes('data-equipment-pane-tab="catalog"')).toBe(true);
    expect(step7Html.includes('data-equipment-pane-tab="inventory"')).toBe(true);
    expect(step7Html.includes('data-label="Preço"')).toBe(true);
    expect(step7Html.includes('data-label="Equipar"')).toBe(true);

    const step8Html = renderStep(char, 8);
    expect(step8Html.includes("mobile-split-tabs")).toBe(true);
    expect(step8Html.includes('data-spells-pane-tab="catalog"')).toBe(true);
    expect(step8Html.includes('data-spells-pane-tab="selected"')).toBe(true);

    const sheetHtml = renderToStaticMarkup(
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
    expect(sheetHtml.includes("responsive-stack-table")).toBe(true);
    expect(sheetHtml.includes('data-label="Acerto"')).toBe(true);
    expect(sheetHtml.includes('data-label="Dano"')).toBe(true);
  });
});
