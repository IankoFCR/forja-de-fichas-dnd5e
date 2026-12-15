import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  HOMEBREW_SOURCES,
  detectMissingCatalogRefs,
  filterOfficialCatalogData,
  getData,
  hydrateCatalogData,
} from "../src/data/catalog";
import * as R from "../src/domain/rules";
import { createDefaultCharacter } from "../src/domain/state";
import type { CatalogData } from "../src/types/dnd";
import { ensureTestCatalogs } from "./setup";

describe("Modo Build Oficial (Regras 5e 2014)", () => {
  let fullCatalog: CatalogData;
  let officialCatalog: CatalogData;

  beforeAll(async () => {
    await ensureTestCatalogs();
    fullCatalog = getData();
    officialCatalog = filterOfficialCatalogData(fullCatalog);
  });

  afterAll(() => {
    hydrateCatalogData(fullCatalog);
  });

  it("remove todas as entradas homebrew de races, classes, subclasses, backgrounds, feats, items e spells", () => {
    expect(officialCatalog.races.length).toBeGreaterThan(0);
    expect(officialCatalog.classes.length).toBeGreaterThan(0);
    expect(officialCatalog.backgrounds.length).toBeGreaterThan(0);
    expect(officialCatalog.feats.length).toBeGreaterThan(0);
    expect(officialCatalog.items.length).toBeGreaterThan(0);
    expect(officialCatalog.spells.length).toBeGreaterThan(0);

    expect(officialCatalog.races.some((r) => r.homebrew || HOMEBREW_SOURCES.has(r.source))).toBe(false);
    expect(officialCatalog.classes.some((c) => c.homebrew || HOMEBREW_SOURCES.has(c.source))).toBe(false);
    expect(
      officialCatalog.classes.some((c) =>
        c.subclasses.some((sc) => sc.homebrew || HOMEBREW_SOURCES.has(sc.source))
      )
    ).toBe(false);
    expect(
      officialCatalog.backgrounds.some((b) => b.homebrew || HOMEBREW_SOURCES.has(b.source))
    ).toBe(false);
    expect(officialCatalog.feats.some((f) => f.homebrew || HOMEBREW_SOURCES.has(f.source))).toBe(false);
    expect(officialCatalog.items.some((i) => i.homebrew || HOMEBREW_SOURCES.has(i.source))).toBe(false);
    expect(officialCatalog.spells.some((s) => s.homebrew || HOMEBREW_SOURCES.has(s.source))).toBe(false);
  });

  it("remove fontes homebrew de meta.sources e preserva livros oficiais", () => {
    for (const hb of HOMEBREW_SOURCES) {
      expect(officialCatalog.meta.sources).not.toContain(hb);
    }
    expect(officialCatalog.meta.sources).toContain("PHB");
    expect(officialCatalog.meta.sources).toContain("XGE");
    expect(officialCatalog.meta.sources).toContain("TCE");
    expect(officialCatalog.meta.sources).toContain("MPMM");
  });

  it("mantém regras centrais e cálculo de ficha funcionais no catálogo oficial", () => {
    hydrateCatalogData(officialCatalog);

    const char = createDefaultCharacter();
    char.name = "Aelindra";
    char.level = 5;
    char.raceId = officialCatalog.races.find((r) => r.source === "PHB")?.id || "";
    char.classId = officialCatalog.classes.find((c) => c.name === "Fighter" && c.source === "PHB")?.id || "";
    const fighter = officialCatalog.classes.find((c) => c.id === char.classId);
    char.subclassId = fighter?.subclasses.find((sc) => sc.source === "PHB")?.id || "";
    char.backgroundId = officialCatalog.backgrounds.find((b) => b.source === "PHB")?.id || "";
    char.classes = [{ classId: char.classId, level: 5, subclassId: char.subclassId }];

    const derived = R.computeDerived(char);
    expect(derived.classes[0]?.level).toBe(5);
    expect(derived.profBonus).toBe(3);
    expect(derived.cls?.name).toBe("Fighter");
    expect(derived.maxHp).toBeGreaterThan(0);
    expect(detectMissingCatalogRefs(char, officialCatalog)).toEqual([]);
  });

  it("detecta referências homebrew ausentes ao importar ficha no catálogo oficial", () => {
    const hbChar = createDefaultCharacter();
    hbChar.raceId = "ratfolk-kp";
    hbChar.classId = "blood-hunter-bh2022";
    hbChar.subclassId = "order-of-the-lycan-bh2022";
    hbChar.classes = [
      {
        classId: "blood-hunter-bh2022",
        level: 3,
        subclassId: "order-of-the-lycan-bh2022",
      },
    ];
    hbChar.sourceFilter = ["PHB", "BH2022", "Xyleff"];

    const missing = detectMissingCatalogRefs(hbChar, officialCatalog);
    expect(missing.length).toBeGreaterThanOrEqual(3);
    expect(missing.some((m) => m.includes("raça"))).toBe(true);
    expect(missing.some((m) => m.includes("classe"))).toBe(true);
    expect(missing.some((m) => m.includes("fontes"))).toBe(true);
  });
});
