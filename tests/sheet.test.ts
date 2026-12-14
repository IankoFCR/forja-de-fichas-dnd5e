import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { FinalSheet } from "../src/components/sheet/FinalSheet";
import { AppProvider } from "../src/context/AppContext";
import { buildCharacterMarkdown, parseNumericOverride } from "../src/domain/markdown";
import * as R from "../src/domain/rules";
import { createDefaultCharacter } from "../src/domain/state";
import * as I from "../src/i18n";
import { ensureTestCatalogs } from "./setup";

describe("DND_SHEET / FinalSheet & Markdown", () => {
  beforeAll(async () => {
    await ensureTestCatalogs();
  });

  it("gera Markdown com frontmatter YAML, atributos, combate, perícias e equipamento", () => {
    const race = R.getRaceById("human__phb")!;
    const cls = R.getClassById("fighter__phb")!;
    const bg = R.getData().backgrounds.find((b) => b.name === "Soldier")!;
    const longsword = R.getData().items.find(
      (i) => i.id === "longsword__phb" || i.name === "Longsword"
    )!;

    const char = createDefaultCharacter({
      name: 'Kaelen "Lâmina" Vance',
      playerName: "Ianko",
      level: 3,
      raceId: race.id,
      classId: cls.id,
      backgroundId: bg.id,
      skillProficiencies: ["perception"],
      currency: { pp: 0, gp: 25, ep: 0, sp: 4, cp: 0 },
      equipment: [
        {
          uid: "eq1",
          id: longsword.id,
          name: longsword.name,
          category: "weapon",
          dmg1: "1d8",
          dmgType: "S",
          qty: 1,
          equipped: true,
        },
      ],
      notes: {
        personality: "Calmo em batalha",
        ideals: "Proteger os inocentes",
        bonds: "Minha companhia",
        flaws: "Teimoso",
        appearance: "Cicatriz no rosto",
        backstory: "Veterano de fronteira",
      },
    });

    const derived = R.computeDerived(char);
    const md = buildCharacterMarkdown(char, derived);

    expect(md.startsWith("---\n")).toBe(true);
    expect(md.includes('nome: "Kaelen \\"Lâmina\\" Vance"')).toBe(true);
    expect(md.includes("nivel: 3")).toBe(true);
    expect(md.includes("Nível 3")).toBe(true);
    expect(md.includes("## 🧾 Ficha de Personagem")).toBe(true);
    expect(md.includes("### Atributos")).toBe(true);
    expect(md.includes("### Salvaguardas e Perícias")).toBe(true);
    expect(md.includes("### Ações")).toBe(true);
    expect(md.includes("### Equipamento e Itens Mágicos")).toBe(true);
    expect(md.includes("- PO: 25")).toBe(true);
    expect(md.includes("- PP: 4")).toBe(true);
    expect(md.includes("### 🎭 Personalidade")).toBe(true);
    expect(md.includes("Calmo em batalha")).toBe(true);
  });

  it("inclui dados de Conjuração e descrições quando o personagem possui magias", () => {
    const wizard = R.getClassById("wizard__phb")!;
    const spells = R.getData().spells.filter((sp) => sp.level <= 1).slice(0, 2);

    const char = createDefaultCharacter({
      name: "Lyra",
      level: 1,
      classId: wizard.id,
      spells: spells.map((s) => s.id),
      bonusSpells: [spells[0].id],
    });

    const derived = R.computeDerived(char);
    const md = buildCharacterMarkdown(char, derived);
    const html = renderToStaticMarkup(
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

    expect(md.includes("### Conjuração")).toBe(true);
    expect(md.includes("- **CD de salvaguarda:**")).toBe(true);
    expect(md.includes("#### Descrições das Magias")).toBe(true);
    expect(md.includes(I.tSpell(spells[0]).name)).toBe(true);
    expect(md.includes("(Bônus)")).toBe(true);
    expect(html.includes("(Bônus)")).toBe(true);
  });

  it("sanitiza hpOverride e acOverride inválidos via parseNumericOverride", () => {
    expect(parseNumericOverride("abc")).toBeNull();
    expect(parseNumericOverride("-5")).toBeNull();
    expect(parseNumericOverride("")).toBeNull();
    expect(parseNumericOverride(null)).toBeNull();
    expect(parseNumericOverride("42")).toBe(42);
    expect(parseNumericOverride("19")).toBe(19);
    expect(parseNumericOverride("0")).toBe(0);
  });

  it("exibe carga e sintonização na Ficha Final e no Markdown", () => {
    const char = createDefaultCharacter({
      name: "Doran",
      baseAbilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      equipment: [
        {
          uid: "w1",
          id: "w1",
          name: "Martelo Pesado",
          category: "weapon",
          weight: 160,
          qty: 1,
          equipped: true,
          attunement: true,
          attuned: true,
        },
      ],
    });

    const derived = R.computeDerived(char);
    const md = buildCharacterMarkdown(char, derived);
    const html = renderToStaticMarkup(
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

    expect(html.includes("data-sheet-encumbrance")).toBe(true);
    expect(html.includes("160 lb (80 kg)")).toBe(true);
    expect(html.includes("150 lb (75 kg)")).toBe(true);
    expect(html.includes("Sobrecarga")).toBe(true);
    expect(html.includes("data-sheet-attunement")).toBe(true);
    expect(html.includes("1 / 3")).toBe(true);
    expect(md.includes("**Carga:** 160 lb (80 kg) / 150 lb (75 kg) *(Sobrecarga)*")).toBe(true);
    expect(md.includes("**Sintonização:** 1 / 3")).toBe(true);
  });

  it("renderiza controles interativos de sessão com .no-print na Ficha Final", () => {
    const wizard = R.getClassById("wizard__phb")!;
    const char = createDefaultCharacter({
      name: "Merlin",
      level: 2,
      classId: wizard.id,
    });

    const html = renderToStaticMarkup(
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

    expect(html.includes("data-session-vitality")).toBe(true);
    expect(html.includes("data-dice-roller")).toBe(true);
    expect(html.includes("data-session-spell-slots")).toBe(true);
    expect(html.includes('id="btn-short-rest"')).toBe(true);
    expect(html.includes('id="btn-long-rest"')).toBe(true);
    expect(html.includes("session-box no-print")).toBe(true);
    expect(html.includes("dice-roller-panel no-print")).toBe(true);
    expect(html.includes("session-slots-panel no-print")).toBe(true);
  });
});
