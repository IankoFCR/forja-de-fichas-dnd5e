import { PDFDocument } from "pdf-lib";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { FinalSheet } from "../src/components/sheet/FinalSheet";
import { AppProvider } from "../src/context/AppContext";
import {
  PDF_THEME_PALETTES,
  buildCharacterPdfBytes,
  getPdfThemePalette,
  toWinAnsiSafe,
} from "../src/domain/pdfExport";
import { THEMES } from "../src/domain/themes";
import * as R from "../src/domain/rules";
import { createDefaultCharacter } from "../src/domain/state";
import { ensureTestCatalogs } from "./setup";

describe("DND_PDF / Exportação de PDF editável (AcroForm)", () => {
  beforeAll(async () => {
    await ensureTestCatalogs();
  });

  it("toWinAnsiSafe normaliza caracteres especiais e preserva acentuação PT-BR", () => {
    expect(toWinAnsiSafe("“Lâmina” — Ação • ½")).toBe('"Lâmina" - Ação * ½');
    expect(toWinAnsiSafe("Dragão 🐉")).toBe("Dragão ");
  });

  it("gera PDF editável de 2 páginas para personagem não-conjurador com campos AcroForm preenchidos", async () => {
    const race = R.getRaceById("human__phb")!;
    const cls = R.getClassById("fighter__phb")!;
    const longsword = R.getData().items.find(
      (i) => i.id === "longsword__phb" || i.name === "Longsword"
    )!;

    const char = createDefaultCharacter({
      name: "Arthas",
      playerName: "Ianko",
      level: 3,
      raceId: race.id,
      classId: cls.id,
      currency: { pp: 0, gp: 15, ep: 0, sp: 5, cp: 0 },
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
      notes: {
        personality: "Corajoso",
        ideals: "Justiça",
        bonds: "Ordem",
        flaws: "Impulsivo",
        appearance: "Armadura prateada",
        backstory: "Guarda da fronteira",
      },
    });

    const derived = R.computeDerived(char);
    const bytes = await buildCharacterPdfBytes(char, derived);

    // Cabeçalho PDF válido
    const header = new TextDecoder().decode(bytes.slice(0, 5));
    expect(header).toBe("%PDF-");

    // Recarrega e inspeciona AcroForm
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(2);

    const form = doc.getForm();
    expect(form.getTextField("char_name").getText()).toBe("Arthas");
    expect(form.getTextField("player_name").getText()).toBe("Ianko");
    expect(form.getTextField("combat_ac").getText()).toBe(String(derived.ac));
    expect(form.getTextField("hp_max").getText()).toBe(String(derived.maxHp));
    expect(form.getTextField("hp_current").getText()).toBe(String(derived.maxHp));
    expect(form.getTextField("coin_gp").getText()).toBe("15");
    expect(form.getTextField("notes_personality").getText()).toBe("Corajoso");
    expect(form.getTextField("weapon_0_name").getText()).toBeTruthy();

    // Verifica que campos são editáveis
    form.getTextField("hp_current").setText("12");
    expect(form.getTextField("hp_current").getText()).toBe("12");
  });

  it("gera PDF de 3 páginas para conjurador incluindo Página 3 de Conjuração & Magias", async () => {
    const wizard = R.getClassById("wizard__phb")!;
    const spells = R.getData().spells.filter((sp) => sp.level <= 1).slice(0, 3);

    const char = createDefaultCharacter({
      name: "Lyra",
      level: 2,
      classId: wizard.id,
      spells: spells.map((s) => s.id),
    });

    const derived = R.computeDerived(char);
    const bytes = await buildCharacterPdfBytes(char, derived);
    const doc = await PDFDocument.load(bytes);

    expect(doc.getPageCount()).toBe(3);

    const form = doc.getForm();
    expect(form.getTextField("spell_save_dc").getText()).toBe(
      String(derived.spellcasting.saveDC)
    );
    expect(form.getTextField("spell_slot_1_total").getText()).toBe(
      String(derived.spellcasting.slots[0])
    );
    expect(form.getTextField("spells_list").getText()).toBeTruthy();
  });

  it("renderiza o botão Exportar PDF na Ficha Final", () => {
    const char = createDefaultCharacter({ name: "Teste PDF" });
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

    expect(html.includes('id="btn-sheet-export-pdf"')).toBe(true);
    expect(html.includes("Exportar PDF")).toBe(true);
  });

  it("gera PDF estilizado com a paleta de cada tema do aplicativo", async () => {
    const char = createDefaultCharacter({ name: "Eldrin" });
    const derived = R.computeDerived(char);

    for (const theme of THEMES) {
      expect(PDF_THEME_PALETTES[theme.id]).toBeDefined();
      expect(getPdfThemePalette(theme.id)).toEqual(PDF_THEME_PALETTES[theme.id]);
    }

    const darkBytes = await buildCharacterPdfBytes(char, derived, "dark");
    const lightBytes = await buildCharacterPdfBytes(char, derived, "light");
    const mochaBytes = await buildCharacterPdfBytes(char, derived, "catppuccin-mocha");

    expect(new TextDecoder().decode(darkBytes.slice(0, 5))).toBe("%PDF-");
    expect(new TextDecoder().decode(lightBytes.slice(0, 5))).toBe("%PDF-");
    expect(new TextDecoder().decode(mochaBytes.slice(0, 5))).toBe("%PDF-");
    const bytesEqual = (a: Uint8Array, b: Uint8Array) =>
      a.length === b.length && a.every((v, i) => v === b[i]);

    // Os bytes diferem devido às cores do tema aplicado
    expect(bytesEqual(darkBytes, lightBytes)).toBe(false);
    expect(bytesEqual(darkBytes, mochaBytes)).toBe(false);
  });
});
