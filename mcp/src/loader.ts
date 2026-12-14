import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { hydrateCatalogData } from "../../src/data/catalog";
import {
  getLang,
  setItemsTranslations,
  setLang,
  setSpellsTranslations,
} from "../../src/i18n";
import type {
  Background,
  CatalogData,
  CatalogMeta,
  ClassDef,
  Feat,
  Item,
  LangCode,
  Race,
  Spell,
} from "../../src/types/dnd";

export interface LoadMcpDataOptions {
  dataDir?: string;
  i18nDir?: string;
  force?: boolean;
}

let dataLoaded = false;
let resolvedRepoRoot: string | null = null;

function readJsonFile<T>(filePath: string): T {
  const raw = fs.readFileSync(filePath, "utf8");
  return JSON.parse(raw) as T;
}

function readOptionalJsonFile<T>(filePath: string, fallback: T): T {
  if (!fs.existsSync(filePath)) return fallback;
  return readJsonFile<T>(filePath);
}

/**
 * Walks up from the current module directory to locate the repository root
 * containing `data/json/meta.json`.
 */
export function findRepoRoot(startDir?: string): string {
  if (!startDir && resolvedRepoRoot) return resolvedRepoRoot;

  let current = path.resolve(
    startDir || path.dirname(fileURLToPath(import.meta.url))
  );
  for (let i = 0; i <= 5; i += 1) {
    if (fs.existsSync(path.join(current, "data", "json", "meta.json"))) {
      if (!startDir) resolvedRepoRoot = current;
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }

  const cwd = process.cwd();
  if (fs.existsSync(path.join(cwd, "data", "json", "meta.json"))) {
    if (!startDir) resolvedRepoRoot = cwd;
    return cwd;
  }

  throw new Error(
    "Não foi possível localizar a raiz do repositório (data/json/meta.json não encontrado)."
  );
}

/**
 * Loads catalog JSON files from `data/json/` and optional PT-BR translations
 * from `src/i18n/data/`, hydrating the shared domain catalog.
 */
export function loadMcpData(options: LoadMcpDataOptions = {}): CatalogData {
  if (dataLoaded && !options.force) {
    return hydrateCacheRef!;
  }

  const repoRoot = findRepoRoot();
  const dataDir = path.resolve(
    options.dataDir || process.env.DND_DATA_DIR || path.join(repoRoot, "data", "json")
  );
  const i18nDir = path.resolve(
    options.i18nDir || path.join(repoRoot, "src", "i18n", "data")
  );

  const catalog: CatalogData = {
    meta: readJsonFile<CatalogMeta>(path.join(dataDir, "meta.json")),
    races: readJsonFile<Race[]>(path.join(dataDir, "races.json")),
    classes: readJsonFile<ClassDef[]>(path.join(dataDir, "classes.json")),
    backgrounds: readJsonFile<Background[]>(path.join(dataDir, "backgrounds.json")),
    feats: readJsonFile<Feat[]>(path.join(dataDir, "feats.json")),
    items: readJsonFile<Item[]>(path.join(dataDir, "items.json")),
    spells: readJsonFile<Spell[]>(path.join(dataDir, "spells.json")),
  };

  const itemsTrans = readOptionalJsonFile<
    Record<string, { name?: string; description?: string }>
  >(path.join(i18nDir, "items.json"), {});
  const spellsTrans = readOptionalJsonFile<
    Record<
      string,
      {
        name?: string;
        time?: string;
        range?: string;
        components?: string;
        duration?: string;
        description?: string;
      }
    >
  >(path.join(i18nDir, "spells.json"), {});

  setItemsTranslations(itemsTrans);
  setSpellsTranslations(spellsTrans);
  hydrateCatalogData(catalog);

  dataLoaded = true;
  hydrateCacheRef = catalog;
  return catalog;
}

let hydrateCacheRef: CatalogData | null = null;

export function normalizeLang(lang?: string): LangCode {
  return lang === "en" ? "en" : "pt";
}

/**
 * Executes `fn` with the requested i18n language active and restores the
 * previous language afterwards.
 */
export function withLang<T>(lang: LangCode | undefined, fn: () => T): T {
  const prev = getLang();
  const target = normalizeLang(lang);
  setLang(target);
  try {
    return fn();
  } finally {
    setLang(prev);
  }
}
