import * as I from "../i18n";
import * as R from "./rules";
import type { Race } from "../types/dnd";

export interface WizardStepMeta {
  id: number;
  title: string;
  desc: string;
}

export const WIZARD_STEPS: WizardStepMeta[] = [
  { id: 1, title: "Conceito & Nível", desc: "Defina nome, nível (1–20), alinhamento e livros oficiais permitidos." },
  { id: 2, title: "Raça", desc: "Escolha sua raça/sub-raça, bônus de atributos (tradicional ou Tasha) e perícias raciais." },
  { id: 3, title: "Classe & Nível", desc: "Selecione classe, subclasse, perícias da classe, ASI e talentos (Feats)." },
  { id: 4, title: "Antecedente", desc: "Escolha o antecedente para ganhar perícias, ferramentas, idiomas e característica." },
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
    parts.push(`${label} +${v}`);
  }
  if (info.choose) {
    parts.push(`+${info.choose.amount} em ${info.choose.count} atributo(s)`);
  }
  return parts.join(", ") || "Flexível";
}
