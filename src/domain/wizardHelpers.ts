import * as I from "../i18n";
import { getCharacterRaceDisplay } from "./ancestryCulture";
import * as R from "./rules";
import { getCharacterClasses } from "./state";
import type { Character, DerivedCharacter, Race, RaceTrait } from "../types/dnd";

export interface WizardStepMeta {
  id: number;
  title: string;
  desc: string;
}

export const WIZARD_STEPS: WizardStepMeta[] = [
  { id: 1, title: "Conceito & Nível", desc: "Defina nome, nível (1–20), alinhamento e livros oficiais permitidos." },
  { id: 2, title: "Raça", desc: "Escolha sua raça/sub-raça (ou Ancestralidade & Cultura / Mestiço), bônus de atributos e perícias." },
  { id: 3, title: "Antecedente", desc: "Escolha o antecedente para ganhar perícias, ferramentas, idiomas e característica." },
  { id: 4, title: "Classe & Nível", desc: "Selecione classe, subclasse, perícias da classe, ASI e talentos (Feats)." },
  { id: 5, title: "Atributos", desc: "Defina seus 6 atributos por Point Buy, Standard Array, Rolagem 4d6 ou Manual." },
  { id: 6, title: "Proficiências", desc: "Confira suas perícias, especialização, idiomas e ferramentas." },
  { id: 7, title: "Equipamento", desc: "Escolha equipamento inicial ou ouro inicial, adicione itens e gerencie o inventário." },
  { id: 8, title: "Magias", desc: "Veja seus limites de truques/magias, espaços de magia e monte seu grimório." },
  { id: 9, title: "Personalidade", desc: "Registre traços, ideais, vínculos, defeitos, aparência e história (opcional)." },
  { id: 10, title: "Ficha Final", desc: "Visualize a ficha completa calculada automaticamente e imprima ou exporte em PDF." },
];

export function normSearch(str: string | null | undefined): string {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function debounce<T extends (...args: never[]) => void>(fn: T, delay = 150) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const wrapped = (...args: Parameters<T>) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
  wrapped.cancel = () => {
    if (timer) clearTimeout(timer);
  };
  return wrapped;
}

const RACE_BASE_FAMILY: Record<string, string> = {
  "Astral Elf": "Elf",
  "Sea Elf": "Elf",
  "Eladrin": "Elf",
  "Shadar-Kai": "Elf",
  "Duergar": "Dwarf",
  "Deep Gnome": "Gnome",
  "Githyanki": "Gith",
  "Githzerai": "Gith",
  "Yuan-Ti": "Yuan-ti",
  "Yuan-ti Pureblood": "Yuan-ti",
};

export function getRaceBaseKey(race: Race | null | undefined): string {
  if (!race) return "";
  const raw = String(race.baseName || race.name || "")
    .replace(/\s*\([^)]*\)\s*$/, "")
    .split(";")[0]
    .trim();
  return RACE_BASE_FAMILY[raw] || raw;
}

export function getSubraceLabel(race: Race | null | undefined, baseKey?: string): string {
  if (!race) return "";
  const display = I.tRaceName(race);
  const baseDisplay = I.tBaseRaceKey(baseKey || getRaceBaseKey(race));
  if (normSearch(display) === normSearch(baseDisplay)) {
    return I.isPt() ? "Padrão" : "Standard";
  }
  const match = display.match(/\(([^)]+)\)\s*$/);
  if (match) return match[1].trim();
  const semiIdx = display.indexOf(";");
  if (semiIdx !== -1) return display.slice(semiIdx + 1).trim();
  return display;
}

export function getSubraceCategory(race: Race | null | undefined, baseKey: string): string {
  if (!race) return "";
  if (baseKey === "Dragonborn") {
    if (race.source === "PHB") return I.isPt() ? "Padrão (PHB)" : "Standard (PHB)";
    if (race.name.includes("(Chromatic;")) return I.isPt() ? "Cromático (FTD)" : "Chromatic (FTD)";
    if (race.name.includes("(Metallic;")) return I.isPt() ? "Metálico (FTD)" : "Metallic (FTD)";
    if (race.name.includes("(Gem;")) return I.isPt() ? "Gema (FTD)" : "Gem (FTD)";
    if (race.name.includes("(Draconblood;")) return I.isPt() ? "Sangue Dracônico (EGW)" : "Draconblood (EGW)";
    if (race.name.includes("(Ravenite;")) return I.isPt() ? "Ravenita (EGW)" : "Ravenite (EGW)";
  }
  return race.source;
}

export interface RaceGroup {
  key: string;
  displayName: string;
  variants: Race[];
  sources: string[];
}

export function groupRacesByBase(races: Race[]): RaceGroup[] {
  const map = new Map<string, RaceGroup>();
  for (const r of races) {
    const key = getRaceBaseKey(r);
    let g = map.get(key);
    if (!g) {
      g = {
        key,
        displayName: I.tBaseRaceKey(key),
        variants: [],
        sources: [],
      };
      map.set(key, g);
    }
    g.variants.push(r);
    if (!g.sources.includes(r.source)) g.sources.push(r.source);
  }

  const groups = [...map.values()];
  for (const g of groups) {
    g.sources.sort((a, b) => (a === "PHB" ? -1 : b === "PHB" ? 1 : a.localeCompare(b)));
    g.variants.sort((a, b) => {
      const aPhb = a.source === "PHB" ? 0 : 1;
      const bPhb = b.source === "PHB" ? 0 : 1;
      if (aPhb !== bPhb) return aPhb - bPhb;
      const aPlain = a.name.includes("(") ? 1 : 0;
      const bPlain = b.name.includes("(") ? 1 : 0;
      if (aPlain !== bPlain) return aPlain - bPlain;
      const lblCmp = getSubraceLabel(a, g.key).localeCompare(getSubraceLabel(b, g.key), "pt-BR");
      if (lblCmp !== 0) return lblCmp;
      return a.source.localeCompare(b.source);
    });
  }
  groups.sort((a, b) => a.displayName.localeCompare(b.displayName, "pt-BR"));
  return groups;
}

export function getDuplicateSet<T>(values: T[]): Set<T> {
  const seen = new Set<T>();
  const dups = new Set<T>();
  for (const v of values) {
    if (!v) continue;
    if (seen.has(v)) dups.add(v);
    seen.add(v);
  }
  return dups;
}

export function formatRaceBonusesText(race: Race | null | undefined): string {
  const info = R.parseRaceAbilityInfo(race);
  if (info.isFlexibleOnly) return "+2/+1 ou +1/+1/+1 à escolha";
  const parts: string[] = [];
  for (const [k, v] of Object.entries(info.fixed)) {
    const label = R.ABILITY_LABELS[k as keyof typeof R.ABILITY_LABELS]?.short || k.toUpperCase();
    parts.push(`${label} ${v >= 0 ? `+${v}` : v}`);
  }
  if (info.choose) {
    parts.push(`+${info.choose.amount} em ${info.choose.count} atributo(s)`);
  }
  return parts.join(", ") || "Flexível";
}

const DESCRIPTIVE_SHEET_TRAIT_NAMES = new Set([
  "age",
  "alignment",
  "size",
  "language",
  "languages",
]);

const CARD_SKIP_TRAIT_NAMES = new Set([
  "age",
  "alignment",
  "size",
  "language",
  "languages",
  "speed",
  "trait",
]);

export function formatRaceLanguagesText(race: Race | null | undefined): string {
  if (!race?.languages) return "";
  const fixed = [...new Set((race.languages.fixed || []).filter(Boolean))].map((l) =>
    I.tLanguage(l)
  );
  const choose = race.languages.choose || 0;
  const parts: string[] = [];
  if (fixed.length > 0) parts.push(fixed.join(", "));
  if (choose > 0) {
    parts.push(
      I.isPt()
        ? `+${choose} idioma${choose > 1 ? "s" : ""} à escolha`
        : `+${choose} language${choose > 1 ? "s" : ""} of choice`
    );
  }
  return parts.join(" ");
}

export function formatRaceSkillsText(race: Race | null | undefined): string {
  if (!race?.skills) return "";
  const parts: string[] = [];
  const fixed = [...new Set((race.skills.fixed || []).map((s) => s.toLowerCase()))].map((key) => {
    const def = R.SKILLS.find((s) => s.key === key);
    return def ? (I.isPt() ? def.pt : def.en) : key;
  });
  if (fixed.length > 0) parts.push(fixed.join(", "));

  for (const ch of race.skills.choices || []) {
    const count = ch.count || 1;
    if (ch.from === "any") {
      parts.push(
        I.isPt()
          ? `${count} perícia${count > 1 ? "s" : ""} à escolha`
          : `${count} skill${count > 1 ? "s" : ""} of choice`
      );
    } else if (Array.isArray(ch.from) && ch.from.length > 0) {
      const names = ch.from.map((k) => {
        const def = R.SKILLS.find((s) => s.key === k.toLowerCase());
        return def ? (I.isPt() ? def.pt : def.en) : k;
      });
      parts.push(
        I.isPt()
          ? `${count} entre ${names.join(", ")}`
          : `${count} from ${names.join(", ")}`
      );
    }
  }
  return parts.join(" • ");
}

export function formatRaceProficienciesText(race: Race | null | undefined): {
  armor: string;
  weapons: string;
} {
  return {
    armor: I.tProfList(race?.armorProficiencies).join(", "),
    weapons: I.tProfList(race?.weaponProficiencies).join(", "),
  };
}

export function deduplicateRaceTraits(traits: RaceTrait[] | null | undefined): RaceTrait[] {
  if (!Array.isArray(traits) || traits.length === 0) return [];
  const seen = new Set<string>();
  const out: RaceTrait[] = [];
  for (const tr of traits) {
    if (!tr || (!tr.name && !tr.text)) continue;
    const key = `${String(tr.name || "").trim().toLowerCase()}\u0000${String(tr.text || "").trim()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(tr);
  }
  return out;
}

export interface PartitionedRaceTraits {
  allTraits: RaceTrait[];
  baseTraits: RaceTrait[];
  subraceTraits: RaceTrait[];
  hasOriginSplit: boolean;
}

export function partitionRaceTraits(race: Race | null | undefined): PartitionedRaceTraits {
  const allTraits = deduplicateRaceTraits(race?.traits);
  const baseTraits = allTraits.filter((t) => t.origin === "base");
  const subraceTraits = allTraits.filter((t) => t.origin === "subrace");
  return {
    allTraits,
    baseTraits,
    subraceTraits,
    hasOriginSplit: baseTraits.length > 0 && subraceTraits.length > 0,
  };
}

export function getSubraceCardHighlights(race: Race, maxItems = 3): {
  names: string[];
  extraCount: number;
} {
  const { subraceTraits, hasOriginSplit } = partitionRaceTraits(race);
  if (!hasOriginSplit) return { names: [], extraCount: 0 };
  const meaningful = subraceTraits.filter(
    (t) => !CARD_SKIP_TRAIT_NAMES.has(String(t.name || "").trim().toLowerCase())
  );
  const translated = meaningful.map((t) => I.tRaceTrait(t).name).filter(Boolean);
  return {
    names: translated.slice(0, maxItems),
    extraCount: Math.max(0, translated.length - maxItems),
  };
}

export interface SheetRaceTraitEntry {
  trait: RaceTrait;
  originLabel: string;
  isSubraceOrigin: boolean;
}

export function getSheetRaceTraits(race: Race | null | undefined): SheetRaceTraitEntry[] {
  if (!race) return [];
  const deduped = deduplicateRaceTraits(race.traits).filter(
    (t) => !DESCRIPTIVE_SHEET_TRAIT_NAMES.has(String(t.name || "").trim().toLowerCase())
  );
  const baseDisplay = I.tRaceBaseName(race);
  const subLabel = getSubraceLabel(race);
  const hasDistinctSubLabel =
    Boolean(subLabel) &&
    subLabel !== "Padrão" &&
    subLabel !== "Standard" &&
    normSearch(subLabel) !== normSearch(baseDisplay);

  return deduped.map((trait) => {
    const isSubraceOrigin = trait.origin === "subrace" && hasDistinctSubLabel;
    return {
      trait,
      originLabel: isSubraceOrigin ? subLabel : baseDisplay,
      isSubraceOrigin,
    };
  });
}

export function formatClassesLabel(
  derived: Pick<DerivedCharacter, "classes" | "cls" | "subclass">,
  totalLevel: number,
  emptyFallback = "Sem Classe"
): string {
  const list = derived.classes || [];
  if (list.length === 0) {
    if (!derived.cls) return emptyFallback;
    const clsName = I.tClassName(derived.cls);
    const subName =
      derived.subclass && totalLevel >= (derived.cls.subclassLevel || 3)
        ? ` (${I.tSubclassName(derived.subclass)})`
        : "";
    return `${clsName}${subName}`;
  }
  if (list.length === 1) {
    const dc = list[0];
    const clsName = I.tClassName(dc.cls);
    const subName = dc.subclass && dc.subclassUnlocked ? ` (${I.tSubclassName(dc.subclass)})` : "";
    return `${clsName}${subName}`;
  }
  return list
    .map((dc) => {
      const clsName = I.tClassName(dc.cls);
      const subName = dc.subclass && dc.subclassUnlocked ? ` (${I.tSubclassName(dc.subclass)})` : "";
      return `${clsName}${subName} ${dc.level}`;
    })
    .join(" / ");
}

export function formatCharClassesRaw(char: Character, emptyFallback = "Sem Classe"): string {
  const entries = getCharacterClasses(char);
  if (entries.length === 0) return emptyFallback;
  const parts: string[] = [];
  for (const e of entries) {
    const cls = R.getClassById(e.classId);
    if (!cls) continue;
    const sub = R.getSubclass(cls, e.subclassId);
    const subLabel = sub && e.level >= (cls.subclassLevel || 3) ? ` (${I.tSubclassName(sub)})` : "";
    parts.push(entries.length > 1 ? `${I.tClassName(cls)}${subLabel} ${e.level}` : `${I.tClassName(cls)}${subLabel}`);
  }
  return parts.length > 0 ? parts.join(" / ") : emptyFallback;
}

/** Format the character's displayed race/lineage label for traditional or Ancestry & Culture mode. */
export function formatRaceDisplayLabel(
  char: Pick<Character, "raceId" | "ancestryCulture">,
  derived?: Pick<DerivedCharacter, "race" | "ancestryCulture"> | null,
  emptyFallback = ""
): string {
  if (derived?.ancestryCulture?.enabled) {
    return derived.ancestryCulture.displayName || emptyFallback;
  }
  if (char.ancestryCulture?.enabled) {
    return getCharacterRaceDisplay(char, R.getRaceById, emptyFallback);
  }
  if (derived?.race) {
    return I.tRaceName(derived.race) || emptyFallback;
  }
  return getCharacterRaceDisplay(char, R.getRaceById, emptyFallback);
}

/** Pick one item uniformly at random from a list (repeats allowed). */
export function pickRandomItem<T>(items: readonly T[], rng: () => number = Math.random): T | null {
  if (!items || items.length === 0) return null;
  const raw = Math.floor(rng() * items.length);
  const idx = Math.min(items.length - 1, Math.max(0, raw));
  return items[idx] ?? null;
}

/**
 * Pick a race with equal weight per base race group, then pick a random variant
 * within that group. When `searchQuery` is provided and does not match the base
 * race itself, restricts the variant pool to variants matching the search query.
 */
export function pickRandomRaceFromGroups(
  groups: readonly RaceGroup[],
  searchQuery = "",
  rng: () => number = Math.random
): { group: RaceGroup; race: Race } | null {
  const nonEmpty = groups.filter((g) => g.variants.length > 0);
  const group = pickRandomItem(nonEmpty, rng);
  if (!group) return null;

  const q = normSearch(searchQuery).trim();
  let pool = group.variants;
  if (q && !normSearch(group.displayName).includes(q) && !normSearch(group.key).includes(q)) {
    const matching = group.variants.filter(
      (v) => normSearch(v.name).includes(q) || normSearch(I.tRaceName(v)).includes(q)
    );
    if (matching.length > 0) pool = matching;
  }

  const race = pickRandomItem(pool, rng);
  if (!race) return null;
  return { group, race };
}
