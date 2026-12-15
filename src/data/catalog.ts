import metaJson from "../../data/json/meta.json";
import racesJson from "../../data/json/races.json";
import classesJson from "../../data/json/classes.json";
import backgroundsJson from "../../data/json/backgrounds.json";
import featsJson from "../../data/json/feats.json";
import materialsJson from "../../data/json/materials.json";
import { setItemsTranslations, setSpellsTranslations } from "../i18n";
import type {
  Background,
  CatalogData,
  CatalogMeta,
  Character,
  ClassDef,
  Feat,
  Item,
  Race,
  SpecialMaterial,
  Spell,
} from "../types/dnd";

export const IS_OFFICIAL_ONLY =
  typeof import.meta !== "undefined" &&
  import.meta.env?.VITE_OFFICIAL_ONLY === "true";

export const HOMEBREW_SOURCES = new Set([
  "BH2022",
  "DMTuz",
  "KP",
  "MercerGunslinger",
  "Xyleff",
]);

export function filterOfficialCatalogData(data: CatalogData): CatalogData {
  const races = data.races.filter((r) => !r.homebrew);
  const classes = data.classes
    .filter((c) => !c.homebrew)
    .map((c) => ({
      ...c,
      subclasses: (c.subclasses || []).filter((sc) => !sc.homebrew),
    }));
  const backgrounds = data.backgrounds.filter((b) => !b.homebrew);
  const feats = data.feats.filter((f) => !f.homebrew);
  const items = data.items.filter((i) => !i.homebrew);
  const spells = data.spells.filter((s) => !s.homebrew);
  const materials = (data.materials || []).filter((m) => !m.homebrew);

  const sources = (data.meta?.sources || []).filter(
    (s) => !HOMEBREW_SOURCES.has(s)
  );

  return {
    meta: {
      sources,
      counts: {
        races: races.length,
        classes: classes.length,
        subclasses: classes.reduce((acc, c) => acc + c.subclasses.length, 0),
        backgrounds: backgrounds.length,
        feats: feats.length,
        items: items.length,
        spells: spells.length,
        materials: materials.length,
      },
    },
    races,
    classes,
    backgrounds,
    feats,
    items,
    spells,
    materials,
  };
}

export function detectMissingCatalogRefs(
  char: Character,
  catalog: CatalogData
): string[] {
  const missing: string[] = [];

  if (char.raceId && !catalog.races.some((r) => r.id === char.raceId)) {
    missing.push(`raça (${char.raceId})`);
  }

  const mainCls = char.classId
    ? catalog.classes.find((c) => c.id === char.classId)
    : undefined;
  if (char.classId && !mainCls) {
    missing.push(`classe (${char.classId})`);
  } else if (
    mainCls &&
    char.subclassId &&
    !mainCls.subclasses.some((sc) => sc.id === char.subclassId)
  ) {
    missing.push(`subclasse (${char.subclassId})`);
  }

  for (const mc of char.classes || []) {
    const mcCls = catalog.classes.find((c) => c.id === mc.classId);
    if (!mcCls) {
      missing.push(`classe (${mc.classId})`);
    } else if (
      mc.subclassId &&
      !mcCls.subclasses.some((sc) => sc.id === mc.subclassId)
    ) {
      missing.push(`subclasse (${mc.subclassId})`);
    }
    for (const asi of Object.values(mc.asiChoices || {})) {
      if (asi?.type === "feat" && asi.featId && !catalog.feats.some((f) => f.id === asi.featId)) {
        missing.push(`talento (${asi.featId})`);
      }
    }
  }

  if (
    char.backgroundId &&
    !catalog.backgrounds.some((b) => b.id === char.backgroundId)
  ) {
    missing.push(`antecedente (${char.backgroundId})`);
  }

  if (
    char.raceFeatChoice?.featId &&
    !catalog.feats.some((f) => f.id === char.raceFeatChoice!.featId)
  ) {
    missing.push(`talento (${char.raceFeatChoice.featId})`);
  }

  for (const asi of Object.values(char.asiChoices || {})) {
    if (asi?.type === "feat" && asi.featId && !catalog.feats.some((f) => f.id === asi.featId)) {
      missing.push(`talento (${asi.featId})`);
    }
  }

  for (const eq of char.equipment || []) {
    if (eq.materialId && !(catalog.materials || []).some((m) => m.id === eq.materialId)) {
      missing.push(`material (${eq.materialId})`);
    }
  }

  if (Array.isArray(char.sourceFilter)) {
    const hbSources = char.sourceFilter.filter((s) => HOMEBREW_SOURCES.has(s));
    if (hbSources.length > 0) {
      missing.push(`fontes (${hbSources.join(", ")})`);
    }
  }

  return missing;
}

const rawInitial = {
  meta: metaJson as CatalogMeta,
  races: racesJson as Race[],
  classes: classesJson as ClassDef[],
  backgrounds: backgroundsJson as Background[],
  feats: featsJson as Feat[],
  items: [] as Item[],
  spells: [] as Spell[],
  materials: materialsJson as SpecialMaterial[],
};

const initialCatalog = IS_OFFICIAL_ONLY
  ? filterOfficialCatalogData(rawInitial)
  : rawInitial;

let baseMeta: CatalogMeta = initialCatalog.meta;
let baseRaces: Race[] = initialCatalog.races;
let baseClasses: ClassDef[] = initialCatalog.classes;
let baseBackgrounds: Background[] = initialCatalog.backgrounds;
let baseFeats: Feat[] = initialCatalog.feats;
let baseMaterials: SpecialMaterial[] = initialCatalog.materials || [];

let loadedItems: Item[] = [];
let loadedSpells: Spell[] = [];
let itemsLoadedFlag = false;
let spellsLoadedFlag = false;
let itemsPromise: Promise<void> | null = null;
let spellsPromise: Promise<void> | null = null;
let idleScheduled = false;

export function getData(): CatalogData {
  return {
    meta: baseMeta,
    races: baseRaces,
    classes: baseClasses,
    backgrounds: baseBackgrounds,
    feats: baseFeats,
    items: loadedItems,
    spells: loadedSpells,
    materials: baseMaterials,
  };
}

export function isItemsLoaded(): boolean {
  return itemsLoadedFlag;
}

export function isSpellsLoaded(): boolean {
  return spellsLoadedFlag;
}

export async function ensureItemsLoaded(): Promise<void> {
  if (itemsLoadedFlag) return;
  if (!itemsPromise) {
    itemsPromise = Promise.all([
      import("../../data/json/items.json"),
      import("../i18n/data/items.json"),
    ])
      .then(([itemsMod, i18nMod]) => {
        const rawItems = (itemsMod.default ?? itemsMod) as Item[];
        loadedItems = IS_OFFICIAL_ONLY
          ? rawItems.filter((i) => !i.homebrew)
          : rawItems;
        const trans = (i18nMod.default ?? i18nMod) as Record<
          string,
          { name?: string; description?: string }
        >;
        setItemsTranslations(trans);
        itemsLoadedFlag = true;
      })
      .catch((err) => {
        itemsPromise = null;
        throw err;
      });
  }
  return itemsPromise;
}

export async function ensureSpellsLoaded(): Promise<void> {
  if (spellsLoadedFlag) return;
  if (!spellsPromise) {
    spellsPromise = Promise.all([
      import("../../data/json/spells.json"),
      import("../i18n/data/spells.json"),
    ])
      .then(([spellsMod, i18nMod]) => {
        const rawSpells = (spellsMod.default ?? spellsMod) as Spell[];
        loadedSpells = IS_OFFICIAL_ONLY
          ? rawSpells.filter((s) => !s.homebrew)
          : rawSpells;
        const trans = (i18nMod.default ?? i18nMod) as Record<
          string,
          {
            name?: string;
            time?: string;
            range?: string;
            components?: string;
            duration?: string;
            description?: string;
          }
        >;
        setSpellsTranslations(trans);
        spellsLoadedFlag = true;
      })
      .catch((err) => {
        spellsPromise = null;
        throw err;
      });
  }
  return spellsPromise;
}

export function scheduleIdlePreload(onReady?: () => void): void {
  if (idleScheduled || (itemsLoadedFlag && spellsLoadedFlag)) return;
  idleScheduled = true;

  const runPreload = () => {
    Promise.all([ensureItemsLoaded(), ensureSpellsLoaded()])
      .then(() => {
        if (typeof onReady === "function") onReady();
      })
      .catch(() => {});
  };

  if (typeof globalThis.requestIdleCallback === "function") {
    globalThis.requestIdleCallback(runPreload, { timeout: 1500 });
  } else {
    setTimeout(runPreload, 400);
  }
}

export async function loadAllCatalogsForTests(): Promise<void> {
  await Promise.all([ensureItemsLoaded(), ensureSpellsLoaded()]);
}

export function hydrateCatalogData(data: CatalogData): void {
  baseMeta = data.meta;
  baseRaces = data.races;
  baseClasses = data.classes;
  baseBackgrounds = data.backgrounds;
  baseFeats = data.feats;
  baseMaterials = data.materials || [];
  loadedItems = data.items;
  loadedSpells = data.spells;
  itemsLoadedFlag = true;
  spellsLoadedFlag = true;
  itemsPromise = Promise.resolve();
  spellsPromise = Promise.resolve();
}
