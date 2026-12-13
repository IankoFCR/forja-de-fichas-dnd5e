import metaJson from "../../data/json/meta.json";
import racesJson from "../../data/json/races.json";
import classesJson from "../../data/json/classes.json";
import backgroundsJson from "../../data/json/backgrounds.json";
import featsJson from "../../data/json/feats.json";
import { setItemsTranslations, setSpellsTranslations } from "../i18n";
import type {
  Background,
  CatalogData,
  CatalogMeta,
  ClassDef,
  Feat,
  Item,
  Race,
  Spell,
} from "../types/dnd";

const baseMeta = metaJson as CatalogMeta;
const baseRaces = racesJson as Race[];
const baseClasses = classesJson as ClassDef[];
const baseBackgrounds = backgroundsJson as Background[];
const baseFeats = featsJson as Feat[];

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
        loadedItems = (itemsMod.default ?? itemsMod) as Item[];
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
        loadedSpells = (spellsMod.default ?? spellsMod) as Spell[];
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
