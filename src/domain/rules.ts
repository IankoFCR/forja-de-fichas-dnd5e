import { getData } from "../data/catalog";
import { getChoiceGroupsForClass } from "../data/classChoices";
import { getChoiceGroupsForSubclass } from "../data/subclassChoices";
import { composeAncestryCultureRace } from "./ancestryCulture";
import { getCharacterClasses } from "./state";
import type {
  AbilityBreakdown,
  AbilityKey,
  AbilityScores,
  AsiChoice,
  Background,
  Character,
  CharacterClassEntry,
  ClassChoiceGroup,
  ClassDef,
  ComputedSkill,
  ComputedWeapon,
  Currency,
  DerivedCharacter,
  DerivedClassInfo,
  DmgWealthRoll,
  EquipmentItem,
  Feat,
  HitDiePool,
  Item,
  MaterialCategory,
  MulticlassPrereqCheck,
  Race,
  ResolvedClassChoice,
  ResolvedSubclassChoice,
  RollPoolEntry,
  SaveInfo,
  SkillDefinition,
  SpecialMaterial,
  Spell,
  SpellcastingCasterInfo,
  SpellcastingInfo,
  StartingWealthRoll,
  SubclassChoiceGroup,
  SubclassDef,
  UnlockedFeature,
  WeaponAttackInfo,
} from "../types/dnd";

export { getData };

export const ABILITY_KEYS: AbilityKey[] = ["str", "dex", "con", "int", "wis", "cha"];

export const ABILITY_LABELS: Record<AbilityKey, { short: string; en: string; pt: string }> = {
  str: { short: "FOR", en: "STR", pt: "Força" },
  dex: { short: "DES", en: "DEX", pt: "Destreza" },
  con: { short: "CON", en: "CON", pt: "Constituição" },
  int: { short: "INT", en: "INT", pt: "Inteligência" },
  wis: { short: "SAB", en: "WIS", pt: "Sabedoria" },
  cha: { short: "CAR", en: "CHA", pt: "Carisma" },
};

export const SKILLS: SkillDefinition[] = [
  { key: "acrobatics", en: "Acrobatics", pt: "Acrobacia", ability: "dex" },
  { key: "animal handling", en: "Animal Handling", pt: "Lidar com Animais", ability: "wis" },
  { key: "arcana", en: "Arcana", pt: "Arcanismo", ability: "int" },
  { key: "athletics", en: "Athletics", pt: "Atletismo", ability: "str" },
  { key: "deception", en: "Deception", pt: "Enganação", ability: "cha" },
  { key: "history", en: "History", pt: "História", ability: "int" },
  { key: "insight", en: "Insight", pt: "Intuição", ability: "wis" },
  { key: "intimidation", en: "Intimidation", pt: "Intimidação", ability: "cha" },
  { key: "investigation", en: "Investigation", pt: "Investigação", ability: "int" },
  { key: "medicine", en: "Medicine", pt: "Medicina", ability: "wis" },
  { key: "nature", en: "Nature", pt: "Natureza", ability: "int" },
  { key: "perception", en: "Perception", pt: "Percepção", ability: "wis" },
  { key: "performance", en: "Performance", pt: "Atuação", ability: "cha" },
  { key: "persuasion", en: "Persuasion", pt: "Persuasão", ability: "cha" },
  { key: "religion", en: "Religion", pt: "Religião", ability: "int" },
  { key: "sleight of hand", en: "Sleight of Hand", pt: "Prestidigitação", ability: "dex" },
  { key: "stealth", en: "Stealth", pt: "Furtividade", ability: "dex" },
  { key: "survival", en: "Survival", pt: "Sobrevivência", ability: "wis" },
];

export const WEAPON_MASTERY_DESCRIPTIONS: Record<string, string> = {
  "Trespassar": "1x/turno ao acertar, faz um ataque extra (sem modificador positivo no dano) contra outra criatura a até 1,5m do alvo (ou 6m atrás dele com armas à distância colossais).",
  "Garantido": "Ao errar um ataque, causa dano igual ao modificador do atributo usado no ataque (multiplica pelo nº de ataques perdidos em armas colossais).",
  "Ágil": "Faz o ataque extra de arma Leve como parte da ação Atacar (1x/turno), liberando a ação bônus.",
  "Empurrar": "Empurra alvos Grandes ou menores até 3 metros para longe (4,5m se colossal).",
  "Desarmar": "Concede +3 na CD para desarmar. Quando errarem um ataque corpo a corpo em você, usa reação para tentar desarmar o atacante.",
  "Drenar": "Impõe desvantagem no próximo ataque do alvo antes do início do seu próximo turno.",
  "Sangramento": "Alvo faz TR de Constituição (8 + Atributo + Proficiência) ou sofre Hemorragia (não acumula via esta maestria).",
  "Lentidão": "Reduz o deslocamento do alvo em 3 metros até o início do seu próximo turno (não acumulável).",
  "Derrubar": "Alvo faz TR de Constituição (8 + Atributo + Proficiência) ou fica Caído.",
  "Forma": "Em um acerto crítico, o dado base da arma torna-se 1d12 no cálculo do crítico.",
  "Afligir": "Concede vantagem na sua próxima jogada de ataque contra o alvo antes do fim do seu próximo turno.",
  "Defletir": "Usa reação contra ataque à distância para somar seu Bônus de Proficiência à CA.",
  "Aparar": "Usa reação ao ser atingido corpo a corpo para reduzir o dano em 2 × Bônus de Proficiência.",
  "Crítico": "Expande a margem de acerto crítico para 19–20 (cumulativo com outras expansões: 18–20, 17–20, 16–20).",
  "Estender": "Aumenta alcance corpo a corpo em +1,5m; em armas à distância, transforma o alcance longo em alcance normal.",
};

export const BOOK_NAMES: Record<string, string> = {
  AAG: "Astral Adventurer's Guide",
  AI: "Acquisitions Incorporated",
  BGDIA: "Baldur's Gate: Descent Into Avernus",
  BGG: "Bigby Presents: Glory of the Giants",
  BH2022: "Blood Hunter 2022 (Matthew Mercer)",
  BMT: "The Book of Many Things",
  DMG: "Dungeon Master's Guide",
  DMTuz: "DM Tuz (Homebrew)",
  DSotDQ: "Dragonlance: Shadow of the Dragon Queen",
  EEPC: "Elemental Evil Player's Companion",
  EGW: "Explorer's Guide to Wildemount",
  ERLW: "Eberron: Rising from the Last War",
  FTD: "Fizban's Treasury of Dragons",
  GGR: "Guildmasters' Guide to Ravnica",
  GoS: "Ghosts of Saltmarsh",
  HB: "Homebrew",
  IDRotF: "Icewind Dale: Rime of the Frostmaiden",
  KP: "Kobold Press (Midgard / Tome of Heroes)",
  LLK: "Lost Laboratory of Kwalish",
  MOT: "Mythic Odysseys of Theros",
  MPMM: "Mordenkainen Presents: Monsters of the Multiverse",
  MTF: "Mordenkainen's Tome of Foes",
  MercerGunslinger: "Gunslinger (Matthew Mercer)",
  OGA: "One Grung Above",
  PHB: "Player's Handbook",
  SCAG: "Sword Coast Adventurer's Guide",
  SCC: "Strixhaven: A Curriculum of Chaos",
  SatO: "Sigil and the Outlands",
  TCE: "Tasha's Cauldron of Everything",
  TTP: "The Tortle Package",
  ToA: "Tomb of Annihilation",
  VGM: "Volo's Guide to Monsters",
  VRGR: "Van Richten's Guide to Ravenloft",
  WBtW: "The Wild Beyond the Witchlight",
  XGE: "Xanathar's Guide to Everything",
  Xyleff: "Xyleff (Homebrew)",
};

export function getBookName(source: string | null | undefined): string {
  if (!source) return "";
  return BOOK_NAMES[source] || source;
}

export const LANGUAGES = {
  standard: [
    "Common", "Dwarvish", "Elvish", "Giant", "Gnomish", "Goblin", "Halfling", "Orc",
  ],
  exotic: [
    "Abyssal", "Celestial", "Draconic", "Deep Speech", "Infernal", "Primordial", "Sylvan", "Undercommon",
  ],
};

export const TOOLS = {
  artisan: [
    "Alchemist's supplies", "Brewer's supplies", "Calligrapher's supplies", "Carpenter's tools",
    "Cartographer's tools", "Cobbler's tools", "Cook's utensils", "Glassblower's tools",
    "Jeweler's tools", "Leatherworker's tools", "Mason's tools", "Painter's supplies",
    "Potter's tools", "Smith's tools", "Tinker's tools", "Weaver's tools", "Woodcarver's tools",
  ],
  gaming: [
    "Dice set", "Dragonchess set", "Playing card set", "Three-Dragon Ante set",
  ],
  instrument: [
    "Bagpipes", "Drum", "Dulcimer", "Flute", "Lute", "Lyre", "Horn", "Pan flute", "Shawm", "Viol",
  ],
  other: [
    "Disguise kit", "Forgery kit", "Herbalism kit", "Navigator's tools",
    "Poisoner's kit", "Thieves' tools", "Vehicles (land)", "Vehicles (water)",
  ],
};

export const STARTING_WEALTH: Record<string, { dice: number; sides: number; mult: number; avg: number; label: string }> = {
  Artificer: { dice: 5, sides: 4, mult: 10, avg: 125, label: "5d4 × 10 PO" },
  Aventureiro: { dice: 3, sides: 4, mult: 10, avg: 75, label: "3d4 × 10 PO" },
  Barbarian: { dice: 2, sides: 4, mult: 10, avg: 50, label: "2d4 × 10 PO" },
  Bard: { dice: 5, sides: 4, mult: 10, avg: 125, label: "5d4 × 10 PO" },
  "Blood Hunter": { dice: 4, sides: 4, mult: 10, avg: 100, label: "4d4 × 10 PO" },
  Cleric: { dice: 5, sides: 4, mult: 10, avg: 125, label: "5d4 × 10 PO" },
  Cozinheiro: { dice: 10, sides: 4, mult: 10, avg: 250, label: "10d4 × 10 PO" },
  Curandeiro: { dice: 5, sides: 4, mult: 10, avg: 125, label: "5d4 × 10 PO" },
  Druid: { dice: 2, sides: 4, mult: 10, avg: 50, label: "2d4 × 10 PO" },
  Fighter: { dice: 5, sides: 4, mult: 10, avg: 125, label: "5d4 × 10 PO" },
  Forjador: { dice: 9, sides: 4, mult: 10, avg: 225, label: "9d4 × 10 PO" },
  Infiltrador: { dice: 5, sides: 4, mult: 10, avg: 125, label: "5d4 × 10 PO" },
  Invocador: { dice: 5, sides: 4, mult: 10, avg: 125, label: "5d4 × 10 PO" },
  Lutador: { dice: 4, sides: 4, mult: 10, avg: 100, label: "4d4 × 10 PO" },
  Monk: { dice: 5, sides: 4, mult: 1, avg: 12, label: "5d4 PO" },
  "Mártir": { dice: 5, sides: 4, mult: 10, avg: 125, label: "5d4 × 10 PO" },
  Paladin: { dice: 5, sides: 4, mult: 10, avg: 125, label: "5d4 × 10 PO" },
  Ranger: { dice: 5, sides: 4, mult: 10, avg: 125, label: "5d4 × 10 PO" },
  Rogue: { dice: 4, sides: 4, mult: 10, avg: 100, label: "4d4 × 10 PO" },
  Runomante: { dice: 4, sides: 4, mult: 10, avg: 100, label: "4d4 × 10 PO" },
  Shinobi: { dice: 4, sides: 4, mult: 10, avg: 100, label: "4d4 × 10 PO" },
  Sorcerer: { dice: 3, sides: 4, mult: 10, avg: 75, label: "3d4 × 10 PO" },
  Warlock: { dice: 4, sides: 4, mult: 10, avg: 100, label: "4d4 × 10 PO" },
  Wizard: { dice: 4, sides: 4, mult: 10, avg: 100, label: "4d4 × 10 PO" },
  "Xamã": { dice: 2, sides: 4, mult: 10, avg: 50, label: "2d4 × 10 PO" },
};

export interface HigherLevelWealthTier {
  tier: string;
  labelTier: string;
  minLevel: number;
  maxLevel: number;
  baseGp: number;
  dice: number;
  sides: number;
  mult: number;
  avg: number;
  formulaLabel: string;
  magicSummary: string;
  defaultRarity: string;
  magicItems: Array<{ rarity: string; count: number; label: string }>;
}

export const HIGHER_LEVEL_WEALTH: HigherLevelWealthTier[] = [
  {
    tier: "5-10",
    labelTier: "Níveis 5–10",
    minLevel: 5,
    maxLevel: 10,
    baseGp: 500,
    dice: 1,
    sides: 10,
    mult: 25,
    avg: 638,
    formulaLabel: "500 PO + 1d10 × 25 PO",
    magicSummary: "1 item incomum",
    defaultRarity: "Incomum",
    magicItems: [{ rarity: "Incomum", count: 1, label: "1 item incomum" }],
  },
  {
    tier: "11-16",
    labelTier: "Níveis 11–16",
    minLevel: 11,
    maxLevel: 16,
    baseGp: 5000,
    dice: 1,
    sides: 10,
    mult: 250,
    avg: 6375,
    formulaLabel: "5.000 PO + 1d10 × 250 PO",
    magicSummary: "2 itens incomuns, 1 item raro",
    defaultRarity: "Incomum",
    magicItems: [
      { rarity: "Incomum", count: 2, label: "2 itens incomuns" },
      { rarity: "Raro", count: 1, label: "1 item raro" },
    ],
  },
  {
    tier: "17-20",
    labelTier: "Níveis 17–20",
    minLevel: 17,
    maxLevel: 20,
    baseGp: 20000,
    dice: 1,
    sides: 10,
    mult: 250,
    avg: 21375,
    formulaLabel: "20.000 PO + 1d10 × 250 PO",
    magicSummary: "2 itens incomuns, 1 item raro",
    defaultRarity: "Raro",
    magicItems: [
      { rarity: "Incomum", count: 2, label: "2 itens incomuns" },
      { rarity: "Raro", count: 1, label: "1 item raro" },
    ],
  },
];

export const POINT_BUY_COSTS: Record<number, number> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9,
};

export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];

export interface MulticlassRuleConfig {
  forbidden?: boolean;
  requires: AbilityKey[][];
  minScore?: number;
  armorProficiencies: string[];
  weaponProficiencies: string[];
  toolProficiencies: string[];
  skillCount: number;
  skillFromAny?: boolean;
}

export const MULTICLASS_RULES: Record<string, MulticlassRuleConfig> = {
  Artificer: {
    requires: [["int"]],
    armorProficiencies: ["light", "medium", "shield"],
    weaponProficiencies: [],
    toolProficiencies: ["thieves' tools", "tinker's tools"],
    skillCount: 0,
  },
  Barbarian: {
    requires: [["str"]],
    armorProficiencies: ["shield"],
    weaponProficiencies: ["simple", "martial"],
    toolProficiencies: [],
    skillCount: 0,
  },
  Bard: {
    requires: [["cha"]],
    armorProficiencies: ["light"],
    weaponProficiencies: [],
    toolProficiencies: ["one musical instrument of your choice"],
    skillCount: 1,
    skillFromAny: true,
  },
  "Blood Hunter": {
    requires: [["str", "dex"], ["int"]],
    armorProficiencies: ["light", "medium", "shield"],
    weaponProficiencies: ["simple", "martial"],
    toolProficiencies: ["alchemist's supplies"],
    skillCount: 1,
    skillFromAny: false,
  },
  Cleric: {
    requires: [["wis"]],
    armorProficiencies: ["light", "medium", "shield"],
    weaponProficiencies: [],
    toolProficiencies: [],
    skillCount: 0,
  },
  Druid: {
    requires: [["wis"]],
    armorProficiencies: ["light", "medium (nonmetal)", "shield (nonmetal)"],
    weaponProficiencies: [],
    toolProficiencies: [],
    skillCount: 0,
  },
  Fighter: {
    requires: [["str", "dex"]],
    armorProficiencies: ["light", "medium", "shield"],
    weaponProficiencies: ["simple", "martial"],
    toolProficiencies: [],
    skillCount: 0,
  },
  Monk: {
    requires: [["dex"], ["wis"]],
    armorProficiencies: [],
    weaponProficiencies: ["simple", "shortswords"],
    toolProficiencies: [],
    skillCount: 0,
  },
  Paladin: {
    requires: [["str"], ["cha"]],
    armorProficiencies: ["light", "medium", "shield"],
    weaponProficiencies: ["simple", "martial"],
    toolProficiencies: [],
    skillCount: 0,
  },
  Ranger: {
    requires: [["dex"], ["wis"]],
    armorProficiencies: ["light", "medium", "shield"],
    weaponProficiencies: ["simple", "martial"],
    toolProficiencies: [],
    skillCount: 1,
    skillFromAny: false,
  },
  Rogue: {
    requires: [["dex"]],
    armorProficiencies: ["light"],
    weaponProficiencies: [],
    toolProficiencies: ["thieves' tools"],
    skillCount: 1,
    skillFromAny: false,
  },
  Sorcerer: {
    requires: [["cha"]],
    armorProficiencies: [],
    weaponProficiencies: [],
    toolProficiencies: [],
    skillCount: 0,
  },
  Warlock: {
    requires: [["cha"]],
    armorProficiencies: ["light"],
    weaponProficiencies: ["simple"],
    toolProficiencies: [],
    skillCount: 0,
  },
  Wizard: {
    requires: [["int"]],
    armorProficiencies: [],
    weaponProficiencies: [],
    toolProficiencies: [],
    skillCount: 0,
  },
  // Classes Homebrew Xyleff
  Aventureiro: {
    forbidden: true,
    requires: [],
    armorProficiencies: [],
    weaponProficiencies: [],
    toolProficiencies: [],
    skillCount: 0,
  },
  Curandeiro: {
    requires: [["wis", "dex"]],
    armorProficiencies: ["Armaduras leves"],
    weaponProficiencies: [],
    toolProficiencies: ["choice of 1"],
    skillCount: 1,
    skillFromAny: true,
  },
  Cozinheiro: {
    requires: [["con"]],
    armorProficiencies: ["Armaduras leves"],
    weaponProficiencies: ["Armas simples"],
    toolProficiencies: ["choice of 1"],
    skillCount: 1,
    skillFromAny: true,
  },
  Forjador: {
    requires: [["str", "dex"]],
    armorProficiencies: [],
    weaponProficiencies: [],
    toolProficiencies: ["Todas as ferramentas de artesão"],
    skillCount: 0,
  },
  Invocador: {
    requires: [["int", "cha"]],
    armorProficiencies: [],
    weaponProficiencies: [],
    toolProficiencies: [],
    skillCount: 0,
  },
  Infiltrador: {
    requires: [["cha"]],
    armorProficiencies: ["Armaduras leves"],
    weaponProficiencies: ["Armas improvisadas"],
    toolProficiencies: ["Kit de falsificação", "Ferramentas de ladrão", "Kit de disfarce", "choice of 1"],
    skillCount: 0,
  },
  Lutador: {
    requires: [["str"], ["dex"]],
    armorProficiencies: [],
    weaponProficiencies: ["Todas as armas com propriedade Corporal (Armas Corporais)"],
    toolProficiencies: [],
    skillCount: 0,
  },
  "Mártir": {
    requires: [["str"], ["cha"]],
    armorProficiencies: ["Armaduras leves", "Armaduras médias", "Escudos"],
    weaponProficiencies: ["Armas simples", "Armas marciais"],
    toolProficiencies: [],
    skillCount: 0,
  },
  Runomante: {
    requires: [["int"]],
    armorProficiencies: [],
    weaponProficiencies: [],
    toolProficiencies: ["one type of artisan's tools of your choice"],
    skillCount: 0,
  },
  Shinobi: {
    requires: [["dex"], ["con"]],
    armorProficiencies: [],
    weaponProficiencies: ["Armas simples", "Armas marciais"],
    toolProficiencies: ["Ferramentas de ladrão"],
    skillCount: 0,
  },
  "Xamã": {
    requires: [["wis"]],
    armorProficiencies: ["Leves, médias e escudos não metálicos"],
    weaponProficiencies: [],
    toolProficiencies: ["Kit de herbalismo", "one type of artisan's tools of your choice"],
    skillCount: 0,
  },
};

export function getMulticlassRule(cls: ClassDef | null | undefined): MulticlassRuleConfig | null {
  if (!cls) return null;
  return MULTICLASS_RULES[cls.name] || null;
}

export function evaluateClassMulticlassPrereq(
  cls: ClassDef,
  abilities: Record<AbilityKey, AbilityBreakdown> | AbilityScores
): MulticlassPrereqCheck {
  const rule = getMulticlassRule(cls);
  if (!rule) {
    return {
      classId: cls.id,
      className: cls.name,
      met: true,
      requirementText: "Sem pré-requisito",
      missingText: "",
    };
  }
  if (rule.forbidden) {
    return {
      classId: cls.id,
      className: cls.name,
      met: false,
      forbidden: true,
      requirementText: "Não pode fazer multiclasse",
      missingText: `${cls.name} não pode fazer multiclasse.`,
    };
  }
  const minScore = rule.minScore ?? 13;
  const getScore = (ab: AbilityKey): number => {
    const val = (abilities as Record<AbilityKey, AbilityBreakdown | number>)[ab];
    return typeof val === "number" ? val : (val?.total ?? 0);
  };

  const reqParts: string[] = [];
  const missingParts: string[] = [];
  let allMet = true;

  for (const group of rule.requires) {
    const groupText = group.map((ab) => `${ABILITY_LABELS[ab].short} ${minScore}+`).join(" ou ");
    reqParts.push(groupText);
    const groupMet = group.some((ab) => getScore(ab) >= minScore);
    if (!groupMet) {
      allMet = false;
      const curText = group.map((ab) => `${ABILITY_LABELS[ab].short} ${getScore(ab)}`).join(", ");
      missingParts.push(`${groupText} (atual: ${curText})`);
    }
  }

  return {
    classId: cls.id,
    className: cls.name,
    met: allMet,
    requirementText: reqParts.join(" e "),
    missingText: missingParts.length > 0 ? `${cls.name}: requer ${missingParts.join(" e ")}` : "",
  };
}

export function getCharacterLevelClassTimeline(
  char: Character
): Array<{ charLevel: number; classId: string; className: string; hd: number; classLevel: number }> {
  const entries = getCharacterClasses(char);
  const timeline: Array<{ charLevel: number; classId: string; className: string; hd: number; classLevel: number }> = [];
  let charLevel = 1;
  for (const entry of entries) {
    const cls = getClassById(entry.classId);
    if (!cls) continue;
    for (let cl = 1; cl <= entry.level && charLevel <= 20; cl++) {
      timeline.push({
        charLevel,
        classId: cls.id,
        className: cls.name,
        hd: cls.hd,
        classLevel: cl,
      });
      charLevel++;
    }
  }
  return timeline;
}

export function getClassSkillConfig(
  cls: ClassDef,
  isPrimary: boolean
): { count: number; allowedSkills: SkillDefinition[] } {
  if (isPrimary) {
    const allowedFrom = cls.skillChoices?.from || [];
    const allowAny = allowedFrom === "any";
    const allowedSkills = allowAny
      ? SKILLS
      : SKILLS.filter((sk) => (allowedFrom as string[]).map((s) => s.toLowerCase()).includes(sk.key));
    return {
      count: cls.skillChoices?.count ?? 2,
      allowedSkills,
    };
  }
  const rule = getMulticlassRule(cls);
  const count = rule?.skillCount || 0;
  if (count <= 0) return { count: 0, allowedSkills: [] };
  if (rule?.skillFromAny || cls.skillChoices?.from === "any") {
    return { count, allowedSkills: SKILLS };
  }
  const allowedFrom = Array.isArray(cls.skillChoices?.from) ? cls.skillChoices.from : [];
  const allowedSet = new Set(allowedFrom.map((s) => s.toLowerCase()));
  return {
    count,
    allowedSkills: SKILLS.filter((sk) => allowedSet.has(sk.key)),
  };
}

const FULL_CASTER_SLOTS: Record<number, number[]> = {
  1: [2, 0, 0, 0, 0, 0, 0, 0, 0],
  2: [3, 0, 0, 0, 0, 0, 0, 0, 0],
  3: [4, 2, 0, 0, 0, 0, 0, 0, 0],
  4: [4, 3, 0, 0, 0, 0, 0, 0, 0],
  5: [4, 3, 2, 0, 0, 0, 0, 0, 0],
  6: [4, 3, 3, 0, 0, 0, 0, 0, 0],
  7: [4, 3, 3, 1, 0, 0, 0, 0, 0],
  8: [4, 3, 3, 2, 0, 0, 0, 0, 0],
  9: [4, 3, 3, 3, 1, 0, 0, 0, 0],
  10: [4, 3, 3, 3, 2, 0, 0, 0, 0],
  11: [4, 3, 3, 3, 2, 1, 0, 0, 0],
  12: [4, 3, 3, 3, 2, 1, 0, 0, 0],
  13: [4, 3, 3, 3, 2, 1, 1, 0, 0],
  14: [4, 3, 3, 3, 2, 1, 1, 0, 0],
  15: [4, 3, 3, 3, 2, 1, 1, 1, 0],
  16: [4, 3, 3, 3, 2, 1, 1, 1, 0],
  17: [4, 3, 3, 3, 2, 1, 1, 1, 1],
  18: [4, 3, 3, 3, 3, 1, 1, 1, 1],
  19: [4, 3, 3, 3, 3, 2, 1, 1, 1],
  20: [4, 3, 3, 3, 3, 2, 2, 1, 1],
};

const PACT_SLOTS: Record<number, { slots: number; slotLevel: number }> = {
  1: { slots: 1, slotLevel: 1 },
  2: { slots: 2, slotLevel: 1 },
  3: { slots: 2, slotLevel: 2 },
  4: { slots: 2, slotLevel: 2 },
  5: { slots: 2, slotLevel: 3 },
  6: { slots: 2, slotLevel: 3 },
  7: { slots: 2, slotLevel: 4 },
  8: { slots: 2, slotLevel: 4 },
  9: { slots: 2, slotLevel: 5 },
  10: { slots: 2, slotLevel: 5 },
  11: { slots: 3, slotLevel: 5 },
  12: { slots: 3, slotLevel: 5 },
  13: { slots: 3, slotLevel: 5 },
  14: { slots: 3, slotLevel: 5 },
  15: { slots: 3, slotLevel: 5 },
  16: { slots: 3, slotLevel: 5 },
  17: { slots: 4, slotLevel: 5 },
  18: { slots: 4, slotLevel: 5 },
  19: { slots: 4, slotLevel: 5 },
  20: { slots: 4, slotLevel: 5 },
};

const THIRD_CASTER_SPELLS_KNOWN = [0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13];

export function getMod(score: number | string | null | undefined): number {
  return Math.floor((Number(score || 10) - 10) / 2);
}

export function formatMod(mod: number): string {
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

export function getProficiencyBonus(level: number): number {
  return Math.ceil(Math.max(1, Math.min(20, level)) / 4) + 1;
}

interface StartingGearMatcher {
  item: Item;
  nameLow: string;
  re: RegExp;
  reTwo: RegExp;
  reFour: RegExp;
  reFive: RegExp;
  re10: RegExp;
  re20: RegExp;
}

const catalogCache = {
  refs: {
    races: null as Race[] | null,
    classes: null as ClassDef[] | null,
    backgrounds: null as Background[] | null,
    feats: null as Feat[] | null,
    items: null as Item[] | null,
    spells: null as Spell[] | null,
    materials: null as SpecialMaterial[] | null,
  },
  racesById: new Map<string, Race>(),
  classesById: new Map<string, ClassDef>(),
  backgroundsById: new Map<string, Background>(),
  featsById: new Map<string, Feat>(),
  itemsById: new Map<string, Item>(),
  itemsByNameLow: new Map<string, Item>(),
  nonMagicalItems: [] as Item[],
  startingGearMatchers: [] as StartingGearMatcher[],
  spellsById: new Map<string, Spell>(),
  materialsById: new Map<string, SpecialMaterial>(),
};

function buildIdMap<T extends { id?: string }>(list: T[]): Map<string, T> {
  const map = new Map<string, T>();
  if (!Array.isArray(list)) return map;
  for (let i = 0; i < list.length; i++) {
    const entry = list[i];
    if (entry && entry.id) map.set(entry.id, entry);
  }
  return map;
}

function ensureCatalogIndexes() {
  const data = getData();
  const refs = catalogCache.refs;

  if (refs.races !== data.races) {
    refs.races = data.races;
    catalogCache.racesById = buildIdMap(data.races);
  }
  if (refs.classes !== data.classes) {
    refs.classes = data.classes;
    catalogCache.classesById = buildIdMap(data.classes);
  }
  if (refs.backgrounds !== data.backgrounds) {
    refs.backgrounds = data.backgrounds;
    catalogCache.backgroundsById = buildIdMap(data.backgrounds);
  }
  if (refs.feats !== data.feats) {
    refs.feats = data.feats;
    catalogCache.featsById = buildIdMap(data.feats);
  }
  if (refs.spells !== data.spells) {
    refs.spells = data.spells;
    catalogCache.spellsById = buildIdMap(data.spells);
  }
  if (refs.materials !== data.materials) {
    refs.materials = data.materials;
    catalogCache.materialsById = buildIdMap(data.materials || []);
  }
  if (refs.items !== data.items) {
    refs.items = data.items;
    const items = Array.isArray(data.items) ? data.items : [];
    const byId = new Map<string, Item>();
    const byNameLow = new Map<string, Item>();
    const nonMagical: Item[] = [];

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it) continue;
      if (it.id) byId.set(it.id, it);
      if (it.name) {
        const nameLow = it.name.toLowerCase();
        if (!byNameLow.has(nameLow)) byNameLow.set(nameLow, it);
      }
      if (!it.rarity || it.rarity === "none") {
        nonMagical.push(it);
      }
    }

    const sortedNonMagical = nonMagical.slice().sort((a, b) => b.name.length - a.name.length);
    const matchers: StartingGearMatcher[] = sortedNonMagical.map((it) => {
      const nameLow = it.name.toLowerCase();
      const escaped = nameLow.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return {
        item: it,
        nameLow,
        re: new RegExp(`(?:^|[^a-z])${escaped}s?(?:$|[^a-z])`, "i"),
        reTwo: new RegExp(`two\\s+${escaped}`, "i"),
        reFour: new RegExp(`four\\s+${escaped}`, "i"),
        reFive: new RegExp(`five\\s+${escaped}`, "i"),
        re10: new RegExp(`10\\s+${escaped}`, "i"),
        re20: new RegExp(`20\\s+${escaped}`, "i"),
      };
    });

    catalogCache.itemsById = byId;
    catalogCache.itemsByNameLow = byNameLow;
    catalogCache.nonMagicalItems = nonMagical;
    catalogCache.startingGearMatchers = matchers;
  }

  return catalogCache;
}

export function matchesSourceFilter(itemOrSource: { source?: string } | string, sourceFilter: "ALL" | string[] | null | undefined): boolean {
  if (!sourceFilter || sourceFilter === "ALL") return true;
  if (Array.isArray(sourceFilter)) {
    if (sourceFilter.length === 0) return true;
    const src = typeof itemOrSource === "string" ? itemOrSource : (itemOrSource?.source || "");
    return sourceFilter.includes(src);
  }
  return true;
}

const LEGACY_RACE_ID_MAP: Record<string, string> = {
  "dragonborn__phb": "dragonborn-gold__phb",
  "dragonborn-chromatic__ftd": "dragonborn-chromatic-red__ftd",
  "dragonborn-metallic__ftd": "dragonborn-metallic-gold__ftd",
  "dragonborn-gem__ftd": "dragonborn-gem-amethyst__ftd",
  "dragonborn-draconblood__egw": "dragonborn-draconblood-black__egw",
  "dragonborn-ravenite__egw": "dragonborn-ravenite-black__egw",
  "aasimar__mpmm": "aasimar-radiant-soul__mpmm",
  "shifter__mpmm": "shifter-beasthide__mpmm",
  "kobold__mpmm": "kobold-craftiness__mpmm",
  "custom-lineage__tce": "custom-lineage-darkvision__tce",
  "half-elf-variant-aquatic-elf-descent__scag": "half-elf-variant-aquatic-elf-descent-skill-versatility__scag",
  "half-elf-variant-drow-descent__scag": "half-elf-variant-drow-descent-drow-magic__scag",
  "half-elf-variant-moon-elf-or-sun-elf-descent__scag": "half-elf-variant-moon-elf-or-sun-elf-descent-cantrip__scag",
  "half-elf-variant-wood-elf-descent__scag": "half-elf-variant-wood-elf-descent-skill-versatility__scag",
};

export function getRaceById(id: string | null | undefined): Race | null {
  if (!id) return null;
  const { racesById } = ensureCatalogIndexes();
  const direct = racesById.get(id);
  if (direct) return direct;
  const mapped = LEGACY_RACE_ID_MAP[id];
  return mapped ? racesById.get(mapped) || null : null;
}

/** Resolve the effective Race for a character, composing Ancestry & Culture when enabled. */
export function resolveEffectiveRace(char: Character) {
  if (char.ancestryCulture?.enabled) {
    const composed = composeAncestryCultureRace(char, getRaceById);
    return {
      race: composed?.race ?? null,
      ancestryCulture: composed?.info ?? null,
    };
  }
  return {
    race: getRaceById(char.raceId),
    ancestryCulture: null,
  };
}

export function getClassById(id: string | null | undefined): ClassDef | null {
  if (!id) return null;
  return ensureCatalogIndexes().classesById.get(id) || null;
}

export function getSubclass(cls: ClassDef | null | undefined, subclassId: string | null | undefined): SubclassDef | null {
  if (!cls || !subclassId) return null;
  return (cls.subclasses || []).find((s) => s.id === subclassId) || null;
}

function resolveScaledChoiceCount(count: number | Record<number, number>, level: number): number {
  if (typeof count === "number") return count;
  const lvl = Number(level) || 1;
  let best = 0;
  for (const [k, v] of Object.entries(count)) {
    const req = Number(k);
    if (Number.isFinite(req) && lvl >= req && v > best) {
      best = v;
    }
  }
  return best;
}

export function getClassChoiceCount(group: ClassChoiceGroup, level: number): number {
  return resolveScaledChoiceCount(group.count, level);
}

export function getUnlockedClassChoiceGroups(
  cls: ClassDef | null | undefined,
  level: number,
  sourceFilter: Character["sourceFilter"] = "ALL"
): ClassChoiceGroup[] {
  if (!cls) return [];
  const lvl = Number(level) || 1;
  return getChoiceGroupsForClass(cls.id)
    .filter((g) => lvl >= g.level)
    .map((g) => ({
      ...g,
      options: g.options.filter((opt) => matchesSourceFilter({ source: opt.source }, sourceFilter)),
    }))
    .filter((g) => g.options.length > 0);
}

export function resolveClassChoicesForLevel(
  level: number,
  rawChoices: Record<string, string[]> | undefined,
  cls: ClassDef | null | undefined,
  sourceFilter: Character["sourceFilter"] = "ALL"
): ResolvedClassChoice[] {
  const lvl = Number(level) || 1;
  const groups = getUnlockedClassChoiceGroups(cls, lvl, sourceFilter);
  if (groups.length === 0 || !cls) return [];
  const choicesMap = rawChoices || {};
  const selectedPactBoon = Array.isArray(choicesMap["warlock-pact-boon"])
    ? choicesMap["warlock-pact-boon"][0] || ""
    : "";
  const resolved: ResolvedClassChoice[] = [];

  for (const group of groups) {
    const maxCount = getClassChoiceCount(group, lvl);
    if (maxCount <= 0) continue;
    const pickedIds = Array.isArray(choicesMap[group.id]) ? choicesMap[group.id] : [];
    const seen = new Set<string>();
    let added = 0;

    for (const optId of pickedIds) {
      if (added >= maxCount) break;
      if (seen.has(optId)) continue;
      const opt = group.options.find((o) => o.id === optId);
      if (!opt) continue;
      if ((opt.minLevel || group.level) > lvl) continue;
      if (opt.requiredPactBoon && opt.requiredPactBoon !== selectedPactBoon) continue;
      seen.add(optId);
      resolved.push({
        groupId: group.id,
        groupName: group.name,
        groupLevel: group.level,
        option: opt,
        classId: cls.id,
        classLevel: lvl,
      });
      added++;
    }
  }
  return resolved;
}

export function resolveClassChoices(
  char: Character,
  cls: ClassDef | null | undefined
): ResolvedClassChoice[] {
  return resolveClassChoicesForLevel(char.level, char.classChoices, cls, char.sourceFilter);
}

export function getSubclassChoiceCount(group: SubclassChoiceGroup, level: number): number {
  return resolveScaledChoiceCount(group.count, level);
}

export function getUnlockedSubclassChoiceGroups(
  cls: ClassDef | null | undefined,
  subclass: SubclassDef | null | undefined,
  level: number
): SubclassChoiceGroup[] {
  if (!cls || !subclass) return [];
  const lvl = Number(level) || 1;
  if (lvl < (cls.subclassLevel || 3)) return [];
  return getChoiceGroupsForSubclass(subclass.id).filter((g) => lvl >= g.level);
}

export function resolveSubclassChoicesForLevel(
  level: number,
  rawChoices: Record<string, string[]> | undefined,
  cls: ClassDef | null | undefined,
  subclass: SubclassDef | null | undefined
): ResolvedSubclassChoice[] {
  const lvl = Number(level) || 1;
  const groups = getUnlockedSubclassChoiceGroups(cls, subclass, lvl);
  if (groups.length === 0) return [];
  const choicesMap = rawChoices || {};
  const resolved: ResolvedSubclassChoice[] = [];

  for (const group of groups) {
    const maxCount = getSubclassChoiceCount(group, lvl);
    if (maxCount <= 0) continue;
    const pickedIds = Array.isArray(choicesMap[group.id]) ? choicesMap[group.id] : [];
    const seen = new Set<string>();
    let added = 0;

    for (const optId of pickedIds) {
      if (added >= maxCount) break;
      if (seen.has(optId)) continue;
      const opt = group.options.find((o) => o.id === optId);
      if (!opt) continue;
      if ((opt.minLevel || group.level) > lvl) continue;
      seen.add(optId);
      resolved.push({
        groupId: group.id,
        groupName: group.name,
        groupLevel: group.level,
        option: opt,
        classId: cls?.id,
        classLevel: lvl,
      });
      added++;
    }
  }
  return resolved;
}

export function resolveSubclassChoices(
  char: Character,
  cls: ClassDef | null | undefined,
  subclass: SubclassDef | null | undefined
): ResolvedSubclassChoice[] {
  return resolveSubclassChoicesForLevel(char.level, char.subclassChoices, cls, subclass);
}

function collectActiveSubclassChoiceEffects(resolved: ResolvedSubclassChoice[], level: number) {
  const fallbackLvl = Number(level) || 1;
  const resistances: string[] = [];
  const skills = new Set<string>();
  const languages: string[] = [];
  let speedBonus = 0;
  let darkvision = 0;

  for (const ch of resolved) {
    const eff = ch.option.effects;
    if (!eff) continue;
    const effLevel = ch.classLevel ?? fallbackLvl;
    const minLvl = eff.minLevel ?? ch.groupLevel;
    if (effLevel < minLvl) continue;
    if (Array.isArray(eff.resistances)) {
      for (const r of eff.resistances) {
        if (!resistances.includes(r)) resistances.push(r);
      }
    }
    if (Array.isArray(eff.skills)) {
      for (const sk of eff.skills) {
        skills.add(sk.toLowerCase());
      }
    }
    if (Array.isArray(eff.languages)) {
      for (const lang of eff.languages) {
        if (!languages.includes(lang)) languages.push(lang);
      }
    }
    if (typeof eff.speedBonus === "number") {
      speedBonus += eff.speedBonus;
    }
    if (typeof eff.darkvision === "number" && eff.darkvision > darkvision) {
      darkvision = eff.darkvision;
    }
  }

  return { resistances, skills, languages, speedBonus, darkvision };
}

export function getSubclassChoiceLanguages(resolved: ResolvedSubclassChoice[], level: number): string[] {
  return collectActiveSubclassChoiceEffects(resolved, level).languages;
}

export function getBackgroundById(id: string | null | undefined): Background | null {
  if (!id) return null;
  return ensureCatalogIndexes().backgroundsById.get(id) || null;
}

export function getFeatById(id: string | null | undefined): Feat | null {
  if (!id) return null;
  return ensureCatalogIndexes().featsById.get(id) || null;
}

export function getItemById(id: string | null | undefined): Item | null {
  if (!id) return null;
  return ensureCatalogIndexes().itemsById.get(id) || null;
}

export function getItemByName(name: string | null | undefined): Item | null {
  if (!name) return null;
  return ensureCatalogIndexes().itemsByNameLow.get(String(name).toLowerCase()) || null;
}

export function getSpellById(id: string | null | undefined): Spell | null {
  if (!id) return null;
  return ensureCatalogIndexes().spellsById.get(id) || null;
}

export const MAX_ITEM_MATERIALS = 4;

export const MATERIAL_CATEGORY_LABELS: Record<MaterialCategory, string> = {
  metal: "Metais",
  vegetal: "Vegetais",
  geologico: "Geológicos",
  organico: "Orgânicos",
};

const HARDNESS_ORDER: Record<string, number> = {
  d4: 1,
  d6: 2,
  d8: 3,
  d10: 4,
  d20: 5,
  d100: 6,
  "∞": 7,
};

export function getMaterialById(id: string | null | undefined): SpecialMaterial | null {
  if (!id) return null;
  return ensureCatalogIndexes().materialsById.get(id) || null;
}

export function getAvailableMaterials(
  sourceFilter: Character["sourceFilter"] = "ALL"
): SpecialMaterial[] {
  const list = getData().materials || [];
  return list.filter((m) => matchesSourceFilter(m, sourceFilter));
}

export function getItemMaterialIds(
  item: Pick<EquipmentItem, "materialIds" | "materialId"> | null | undefined
): string[] {
  if (!item) return [];
  const raw: string[] = [];
  if (Array.isArray(item.materialIds)) {
    for (const id of item.materialIds) {
      if (typeof id === "string" && id.trim()) raw.push(id.trim());
    }
  }
  if (typeof item.materialId === "string" && item.materialId.trim()) {
    raw.push(item.materialId.trim());
  }
  return Array.from(new Set(raw)).slice(0, MAX_ITEM_MATERIALS);
}

export function getItemMaterials(
  item: Pick<EquipmentItem, "materialIds" | "materialId"> | null | undefined,
  sourceFilter?: Character["sourceFilter"]
): SpecialMaterial[] {
  const ids = getItemMaterialIds(item);
  if (ids.length === 0) return [];
  const resolved: SpecialMaterial[] = [];
  for (const id of ids) {
    const mat = getMaterialById(id);
    if (!mat) continue;
    if (sourceFilter !== undefined && !matchesSourceFilter(mat, sourceFilter)) continue;
    resolved.push(mat);
  }
  return resolved;
}

export interface ResolvedItemMaterialEffects {
  materials: SpecialMaterial[];
  modifier: number;
  hardness: string;
  costMultiplier: number;
  weightMultiplier: number;
  isTierSS: boolean;
  extraDamageParts: { dice: string; type: string }[];
  addedProperties: string[];
  addedMasteries: string[];
  removesStrReq: boolean;
  strReqBonus: number;
  removesStealthDisadvantage: boolean;
  resistances: string[];
  immunities: string[];
  effectSummaries: string[];
}

export function resolveItemMaterialEffects(
  item: Pick<EquipmentItem, "category" | "type" | "armorType" | "materialIds" | "materialId"> | null | undefined,
  sourceFilter?: Character["sourceFilter"]
): ResolvedItemMaterialEffects | null {
  if (!item) return null;
  const materials = getItemMaterials(item, sourceFilter);
  if (materials.length === 0) return null;

  const isShield = item.category === "armor" && item.armorType === "S";
  const isArmor = item.category === "armor" && item.armorType !== "S";
  const isWeapon = item.category === "weapon";
  const typeUp = String(item.type || "").toUpperCase();
  const isAmmo = typeUp === "A" || typeUp === "AF";
  const isFocus = typeUp.includes("SCF") || item.category === "focus";

  let modifier = materials[0].modifier;
  let hardness = materials[0].hardness;
  let costMultiplier = 0;
  let weightMultiplier = 1;
  let tierSCount = 0;

  for (const m of materials) {
    if (m.modifier > modifier) modifier = m.modifier;
    if ((HARDNESS_ORDER[m.hardness] || 0) > (HARDNESS_ORDER[hardness] || 0)) {
      hardness = m.hardness;
    }
    costMultiplier += m.costMultiplier;
    if (typeof m.weightMultiplier === "number" && m.weightMultiplier > 0) {
      weightMultiplier *= m.weightMultiplier;
    }
    if (m.tier === "S") tierSCount += 1;
  }

  const isTierSS = tierSCount >= 2;
  const extraDamageParts: { dice: string; type: string }[] = [];
  const addedProperties: string[] = [];
  const addedMasteries: string[] = [];
  let removesStrReq = false;
  let strReqBonus = 0;
  let removesStealthDisadvantage = false;
  const resistances: string[] = [];
  const immunities: string[] = [];
  const effectSummaries: string[] = [];

  let usedTierSSPrimary = 0;
  for (const m of materials) {
    let allowCategoryEffects = true;
    if (isTierSS) {
      if (m.tier === "S" && usedTierSSPrimary < 2) {
        usedTierSSPrimary += 1;
      } else {
        allowCategoryEffects = false;
      }
    }

    if (m.generalEffects) {
      effectSummaries.push(`${m.name}: ${m.generalEffects}`);
    }

    if (!allowCategoryEffects) {
      if (m.isLiving && !m.generalEffects) {
        effectSummaries.push(`${m.name}: ${m.description}`);
      }
      continue;
    }

    const catEff = isWeapon
      ? m.weaponEffects
      : isShield
        ? m.shieldEffects
        : isArmor
          ? m.armorEffects
          : isAmmo
            ? m.ammoEffects
            : isFocus
              ? m.focusEffects
              : undefined;

    if (!catEff) continue;
    if (catEff.extraDamageDice && catEff.extraDamageType) {
      extraDamageParts.push({ dice: catEff.extraDamageDice, type: catEff.extraDamageType });
    }
    if (catEff.addedProperties?.length) {
      for (const p of catEff.addedProperties) {
        if (!addedProperties.includes(p)) addedProperties.push(p);
      }
    }
    if (catEff.addedMastery && !addedMasteries.includes(catEff.addedMastery)) {
      addedMasteries.push(catEff.addedMastery);
    }
    if (catEff.removesStrReq) removesStrReq = true;
    if (typeof catEff.strReqBonus === "number") strReqBonus += catEff.strReqBonus;
    if (catEff.removesStealthDisadvantage) removesStealthDisadvantage = true;
    if (catEff.resistances?.length) {
      for (const r of catEff.resistances) {
        if (!resistances.includes(r)) resistances.push(r);
      }
    }
    if (catEff.immunities?.length) {
      for (const im of catEff.immunities) {
        if (!immunities.includes(im)) immunities.push(im);
      }
    }
    if (catEff.summary) {
      effectSummaries.push(`${m.name}: ${catEff.summary}`);
    }
  }

  return {
    materials,
    modifier,
    hardness,
    costMultiplier,
    weightMultiplier,
    isTierSS,
    extraDamageParts,
    addedProperties,
    addedMasteries,
    removesStrReq,
    strReqBonus,
    removesStealthDisadvantage,
    resistances,
    immunities,
    effectSummaries,
  };
}

export function getEffectiveItemWeightLb(
  item: EquipmentItem,
  sourceFilter?: Character["sourceFilter"]
): number {
  const base = parseItemWeightLb(item.weight);
  const eff = resolveItemMaterialEffects(item, sourceFilter);
  if (!eff) return base;
  return Math.round(base * eff.weightMultiplier * 100) / 100;
}

export function getEffectiveItemStrengthReq(
  item: EquipmentItem,
  sourceFilter?: Character["sourceFilter"]
): number | null {
  const rawNum = Number(item.strength);
  const baseReq = Number.isFinite(rawNum) && rawNum > 0 ? rawNum : null;
  const eff = resolveItemMaterialEffects(item, sourceFilter);
  if (!eff) return baseReq;
  if (eff.removesStrReq) return null;
  if (eff.strReqBonus > 0) {
    return (baseReq ?? 11) + eff.strReqBonus;
  }
  return baseReq;
}

export function getEffectiveItemStealthDisadvantage(
  item: EquipmentItem,
  sourceFilter?: Character["sourceFilter"]
): boolean {
  const base = Boolean(item.stealth);
  if (!base) return false;
  const eff = resolveItemMaterialEffects(item, sourceFilter);
  if (eff?.removesStealthDisadvantage) return false;
  return true;
}

export function getEffectiveItemProperties(
  item: EquipmentItem,
  sourceFilter?: Character["sourceFilter"]
): string[] {
  const base = Array.isArray(item.properties) ? [...item.properties] : [];
  const eff = resolveItemMaterialEffects(item, sourceFilter);
  if (!eff) return base;
  for (const p of eff.addedProperties) {
    if (!base.some((bp) => bp.toLowerCase() === p.toLowerCase())) {
      base.push(p);
    }
  }
  return base;
}

export function getMaterialAdjustedCostCp(
  baseCostCp: number | null,
  materials: SpecialMaterial[]
): number | null {
  if (baseCostCp === null || !Number.isFinite(baseCostCp)) return null;
  if (!materials.length) return baseCostCp;
  const mult = materials.reduce((sum, m) => sum + (m.costMultiplier || 1), 0);
  return Math.max(0, Math.round(baseCostCp * mult));
}

export function formatMaterialNamesLabel(materials: SpecialMaterial[]): string {
  return materials.map((m) => m.name).join(" + ");
}

export function getPointBuySpent(abilities: Partial<AbilityScores>): number {
  let total = 0;
  for (const k of ABILITY_KEYS) {
    const val = Number(abilities[k] ?? 8);
    if (val in POINT_BUY_COSTS) {
      total += POINT_BUY_COSTS[val];
    } else if (val < 8) {
      total += 0;
    } else {
      total += 9 + (val - 15) * 2;
    }
  }
  return total;
}

export function roll4d6DropLowest(): RollPoolEntry {
  const dice = [1, 2, 3, 4].map(() => Math.floor(Math.random() * 6) + 1);
  const sorted = [...dice].sort((a, b) => a - b);
  const total = sorted[1] + sorted[2] + sorted[3];
  return { total, dice };
}

export function rollHitDie(hd: number): number {
  const sides = Math.max(4, Number(hd) || 8);
  return Math.floor(Math.random() * sides) + 1;
}

function getBaseAbilitiesForChar(char: Character): AbilityScores {
  const out: AbilityScores = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
  if (char.abilityMethod === "standard") {
    for (const k of ABILITY_KEYS) {
      out[k] = Number(char.standardAssignments?.[k] ?? 10);
    }
  } else if (char.abilityMethod === "roll") {
    for (const k of ABILITY_KEYS) {
      const idx = char.rolledAssignments?.[k];
      if (idx !== null && idx !== undefined && char.rolledPool?.[idx]) {
        out[k] = Number(char.rolledPool[idx].total);
      } else {
        out[k] = 10;
      }
    }
  } else {
    for (const k of ABILITY_KEYS) {
      out[k] = Number(char.baseAbilities?.[k] ?? 10);
    }
  }
  return out;
}

export function raceGrantsFeat(race: Race | null | undefined): boolean {
  if (!race) return false;
  if (
    race.id === "human-variant__phb" ||
    race.id === "custom-lineage-darkvision__tce" ||
    race.id === "custom-lineage-skill-proficiency__tce"
  ) {
    return true;
  }
  return (race.traits || []).some(
    (t) =>
      t.name.toLowerCase() === "feat" &&
      /gain one feat/i.test(t.text || "")
  );
}

export interface RaceCantripConfig {
  listClass?: string;
  fixedNames?: string[];
  abilityLabel: string;
}

export function getRaceCantripConfig(race: Race | null | undefined): RaceCantripConfig | null {
  if (!race) return null;
  switch (race.id) {
    case "elf-high__phb":
    case "half-elf-variant-moon-elf-or-sun-elf-descent-cantrip__scag":
      return { listClass: "Wizard", abilityLabel: "Inteligência" };
    case "kobold-draconic-sorcery__mpmm":
      return { listClass: "Sorcerer", abilityLabel: "INT, SAB ou CAR (à escolha)" };
    case "astral-elf__aag":
      return {
        fixedNames: ["Dancing Lights", "Light", "Sacred Flame"],
        abilityLabel: "INT, SAB ou CAR (à escolha)",
      };
    default:
      break;
  }
  if (race.id.startsWith("ancestry-culture:")) {
    for (const tr of race.traits || []) {
      const nameLow = (tr.name || "").trim().toLowerCase();
      const txtLow = (tr.text || "").toLowerCase();
      if (
        (nameLow === "cantrip" || nameLow === "variant feature; cantrip") &&
        txtLow.includes("wizard")
      ) {
        return { listClass: "Wizard", abilityLabel: "Inteligência" };
      }
      if (nameLow === "kobold legacy (draconic sorcery)") {
        return { listClass: "Sorcerer", abilityLabel: "INT, SAB ou CAR (à escolha)" };
      }
      if (nameLow === "astral fire") {
        return {
          fixedNames: ["Dancing Lights", "Light", "Sacred Flame"],
          abilityLabel: "INT, SAB ou CAR (à escolha)",
        };
      }
    }
  }
  return null;
}

export function getEligibleRaceCantrips(
  race: Race | null | undefined,
  sourceFilter: Character["sourceFilter"] = "ALL"
): Spell[] {
  const cfg = getRaceCantripConfig(race);
  if (!cfg) return [];
  const spells = getData().spells || [];
  const fixedSet = cfg.fixedNames ? new Set(cfg.fixedNames.map((n) => n.toLowerCase())) : null;
  return spells
    .filter((sp) => {
      if (sp.level !== 0) return false;
      if (!matchesSourceFilter(sp, sourceFilter)) return false;
      if (fixedSet) return fixedSet.has((sp.name || "").toLowerCase());
      if (cfg.listClass) return (sp.classes || []).includes(cfg.listClass);
      return false;
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export interface RaceToolConfig {
  label: string;
  options: string[];
}

export function getRaceToolConfig(race: Race | null | undefined): RaceToolConfig | null {
  if (!race) return null;
  if (
    race.id === "dwarf-hill__phb" ||
    race.id === "dwarf-mountain__phb" ||
    race.id === "dwarf-duergar__mtf" ||
    race.id === "dwarf-mark-of-warding__erlw"
  ) {
    return {
      label: "Ferramenta de Artesão (Anão)",
      options: ["Smith's tools", "Brewer's supplies", "Mason's tools"],
    };
  }
  if (race.id === "human-mark-of-making__erlw") {
    return {
      label: "Ferramenta de Artesão (Marca da Criação)",
      options: TOOLS.artisan,
    };
  }
  if (race.id === "satyr__mot" || race.id === "satyr__mpmm") {
    return {
      label: "Instrumento Musical (Sátiro)",
      options: TOOLS.instrument,
    };
  }
  if (race.id.startsWith("ancestry-culture:")) {
    for (const tr of race.traits || []) {
      const nameLow = (tr.name || "").trim().toLowerCase();
      const txtLow = (tr.text || "").toLowerCase();
      if (nameLow === "tool proficiency" && txtLow.includes("smith's tools")) {
        return {
          label: "Ferramenta de Artesão (Anão)",
          options: ["Smith's tools", "Brewer's supplies", "Mason's tools"],
        };
      }
      if (nameLow === "maker's gift") {
        return {
          label: "Ferramenta de Artesão (Marca da Criação)",
          options: TOOLS.artisan,
        };
      }
      if (nameLow === "reveler") {
        return {
          label: "Instrumento Musical (Sátiro)",
          options: TOOLS.instrument,
        };
      }
    }
  }
  return null;
}

export function getResolvedRaceTool(char: Character, race: Race | null | undefined): string {
  const cfg = getRaceToolConfig(race);
  const picked = (char?.raceToolChoice || "").trim();
  if (!cfg || !picked) return "";
  const match = cfg.options.find((opt) => opt.toLowerCase() === picked.toLowerCase());
  return match || "";
}

export function resolveRaceSize(char: Character, race: Race | null | undefined): string {
  const sizes = Array.isArray(race?.size) ? race!.size.filter(Boolean) : [];
  if (sizes.length === 0) return "M";
  const picked = (char?.raceSizeChoice || "").trim();
  if (picked && sizes.includes(picked)) return picked;
  return sizes[0];
}

export function resolveRaceCantrip(char: Character, race: Race | null | undefined): Spell | null {
  const picked = (char?.raceCantripChoice || "").trim();
  if (!picked) return null;
  const eligible = getEligibleRaceCantrips(race, char?.sourceFilter ?? "ALL");
  return eligible.find((sp) => sp.id === picked) || null;
}

export interface ParsedRaceAbilityInfo {
  fixed: Partial<Record<AbilityKey, number>>;
  choose: { from: AbilityKey[]; count: number; amount: number } | null;
  isFlexibleOnly: boolean;
}

export function parseRaceAbilityInfo(race: Race | null | undefined): ParsedRaceAbilityInfo {
  const fixed: Partial<Record<AbilityKey, number>> = {};
  let choose: { from: AbilityKey[]; count: number; amount: number } | null = null;
  if (!race || !Array.isArray(race.ability) || race.ability.length === 0) {
    return { fixed, choose, isFlexibleOnly: true };
  }
  const primary = race.ability[0];
  if (primary && typeof primary === "object") {
    for (const [k, v] of Object.entries(primary)) {
      if (k === "choose" && v && typeof v === "object") {
        choose = {
          from: v.from || ABILITY_KEYS,
          count: v.count || 1,
          amount: v.amount || 1,
        };
      } else if (ABILITY_KEYS.includes(k as AbilityKey)) {
        const ak = k as AbilityKey;
        fixed[ak] = (fixed[ak] || 0) + Number(v);
      }
    }
  }
  if (race.ability.length > 1 && typeof race.ability[1] === "object" && "choose" in race.ability[1] && race.ability[1].choose) {
    const v = race.ability[1].choose;
    choose = {
      from: v.from || ABILITY_KEYS,
      count: v.count || 1,
      amount: v.amount || 1,
    };
  }
  return { fixed, choose, isFlexibleOnly: false };
}

function getRaceBonuses(char: Character, race: Race | null): AbilityScores {
  const bonuses: AbilityScores = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
  if (!race) return bonuses;

  const info = parseRaceAbilityInfo(race);
  const useFlex = char.useTashaAbility || info.isFlexibleOnly;

  if (useFlex) {
    const picks = char.tashaPicks || { plus2: "", plus1a: "", plus1b: "", plus1c: "" };
    if (char.tashaMode === "1_1_1") {
      const chosen = new Set<AbilityKey>();
      for (const slot of ["plus1a", "plus1b", "plus1c"] as const) {
        const ab = picks[slot];
        if (ab && ABILITY_KEYS.includes(ab) && !chosen.has(ab)) {
          chosen.add(ab);
          bonuses[ab] += 1;
        }
      }
    } else {
      const p2 = picks.plus2;
      const p1 = picks.plus1a;
      if (p2 && ABILITY_KEYS.includes(p2)) {
        bonuses[p2] += 2;
      }
      if (p1 && ABILITY_KEYS.includes(p1) && p1 !== p2) {
        bonuses[p1] += 1;
      }
    }
    const totalPicks = Object.values(bonuses).reduce((a, b) => a + b, 0);
    if (totalPicks === 0 && char.tashaBonuses) {
      let cap = 3;
      for (const k of ABILITY_KEYS) {
        const val = Math.min(2, Math.max(0, Number(char.tashaBonuses[k] || 0)));
        const take = Math.min(val, cap);
        bonuses[k] += take;
        cap -= take;
      }
    }
    return bonuses;
  }

  for (const [k, v] of Object.entries(info.fixed)) {
    bonuses[k as AbilityKey] += v || 0;
  }
  if (info.choose && Array.isArray(char.raceChoiceBonuses)) {
    const seen = new Set<AbilityKey>();
    for (let i = 0; i < info.choose.count; i++) {
      const ab = char.raceChoiceBonuses[i];
      if (ab && ABILITY_KEYS.includes(ab) && !seen.has(ab)) {
        seen.add(ab);
        bonuses[ab] += info.choose.amount;
      }
    }
  }
  return bonuses;
}

interface ResolvedClassEntry {
  index: number;
  isPrimary: boolean;
  entry: CharacterClassEntry;
  cls: ClassDef;
  subclass: SubclassDef | null;
  level: number;
  subclassUnlocked: boolean;
  classChoices: ResolvedClassChoice[];
  subclassChoices: ResolvedSubclassChoice[];
}

function getActiveFightingStyles(resolvedClasses: ResolvedClassEntry[] | undefined): Set<string> {
  const styles = new Set<string>();
  if (!resolvedClasses) return styles;
  for (const rc of resolvedClasses) {
    for (const cc of rc.classChoices) {
      if (cc.option.fightingStyleId) {
        styles.add(cc.option.fightingStyleId);
      }
    }
    for (const sc of rc.subclassChoices) {
      if (sc.groupId === "champion-fighting-style" || sc.groupId === "swords-fighting-style") {
        styles.add(sc.option.id);
      }
    }
  }
  return styles;
}

function resolveCharacterClassEntries(char: Character): ResolvedClassEntry[] {
  const rawEntries = getCharacterClasses(char);
  const out: ResolvedClassEntry[] = [];
  for (const entry of rawEntries) {
    const cls = getClassById(entry.classId);
    if (!cls) continue;
    const isPrimary = out.length === 0;
    const level = Math.max(1, Math.min(20, Number(entry.level) || 1));
    const subclass = getSubclass(cls, entry.subclassId);
    const subclassUnlocked = level >= (cls.subclassLevel || 3);
    const rawClassChoices =
      entry.classChoices && Object.keys(entry.classChoices).length > 0
        ? entry.classChoices
        : isPrimary
          ? char.classChoices
          : {};
    const classChoices = resolveClassChoicesForLevel(level, rawClassChoices, cls, char.sourceFilter);
    const rawSubChoices =
      entry.subclassChoices && Object.keys(entry.subclassChoices).length > 0
        ? entry.subclassChoices
        : isPrimary
          ? char.subclassChoices
          : {};
    const subclassChoices = resolveSubclassChoicesForLevel(level, rawSubChoices, cls, subclass);
    out.push({
      index: out.length,
      isPrimary,
      entry,
      cls,
      subclass,
      level,
      subclassUnlocked,
      classChoices,
      subclassChoices,
    });
  }
  return out;
}

export function getUnlockedAsiLevels(cls: ClassDef | null | undefined, level: number): number[] {
  if (!cls || !Array.isArray(cls.asiLevels)) return [];
  return cls.asiLevels.filter((lvl) => lvl <= level);
}

interface ComputedFeatEntry {
  level: number;
  feat: Feat;
  source?: "race" | "class";
  classId?: string;
  className?: string;
  choice?: AsiChoice;
}

function getAsiBonusesAndFeats(char: Character, race: Race | null, resolvedClasses: ResolvedClassEntry[]) {
  const bonuses: AbilityScores = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
  const feats: ComputedFeatEntry[] = [];

  if (raceGrantsFeat(race) && char.raceFeatChoice?.featId) {
    const feat = getFeatById(char.raceFeatChoice.featId);
    if (feat) {
      const choice: AsiChoice = {
        type: "feat",
        featId: feat.id,
        featAbility: char.raceFeatChoice.featAbility,
        featWeapons: char.raceFeatChoice.featWeapons,
      };
      feats.push({ level: 1, feat, source: "race", choice });
      if (feat.ability) {
        const ab = char.raceFeatChoice.featAbility || (feat.ability.options.length === 1 ? feat.ability.options[0] : "");
        if (ab && ABILITY_KEYS.includes(ab)) {
          bonuses[ab] += Number(feat.ability.amount || 1);
        }
      }
    }
  }

  for (const rc of resolvedClasses) {
    const unlocked = getUnlockedAsiLevels(rc.cls, rc.level);
    const choicesMap =
      rc.entry.asiChoices && Object.keys(rc.entry.asiChoices).length > 0
        ? rc.entry.asiChoices
        : rc.isPrimary
          ? char.asiChoices || {}
          : {};

    for (const lvl of unlocked) {
      const choice = choicesMap[String(lvl)];
      if (!choice) continue;
      if (choice.type === "feat" && choice.featId) {
        const feat = getFeatById(choice.featId);
        if (feat) {
          feats.push({ level: lvl, feat, source: "class", classId: rc.cls.id, className: rc.cls.name, choice });
          if (feat.ability) {
            const ab = choice.featAbility || (feat.ability.options.length === 1 ? feat.ability.options[0] : "");
            if (ab && ABILITY_KEYS.includes(ab)) {
              bonuses[ab] += Number(feat.ability.amount || 1);
            }
          }
        }
      } else if (choice.type !== "feat") {
        if (choice.asiMode === "1_1") {
          const a1 = choice.asiAb1;
          const a2 = choice.asiAb2;
          if (a1 && ABILITY_KEYS.includes(a1)) bonuses[a1] += 1;
          if (a2 && ABILITY_KEYS.includes(a2) && a2 !== a1) bonuses[a2] += 1;
        } else if (choice.asiAb1 && ABILITY_KEYS.includes(choice.asiAb1)) {
          bonuses[choice.asiAb1] += 2;
        } else if (choice.abilities) {
          let cap = 2;
          for (const k of ABILITY_KEYS) {
            const v = Math.min(2, Math.max(0, Number(choice.abilities[k] || 0)));
            const take = Math.min(v, cap);
            bonuses[k] += take;
            cap -= take;
          }
        }
      }
    }
  }
  return { bonuses, feats };
}

function computeAbilities(char: Character, race: Race | null, resolvedClasses: ResolvedClassEntry[]) {
  const base = getBaseAbilitiesForChar(char);
  const raceB = getRaceBonuses(char, race);
  const { bonuses: asiB, feats } = getAsiBonusesAndFeats(char, race, resolvedClasses);

  const barbLevel = resolvedClasses.find((rc) => rc.cls.name === "Barbarian")?.level || 0;
  const breakdown = {} as Record<AbilityKey, AbilityBreakdown>;
  for (const k of ABILITY_KEYS) {
    const rawTotal = base[k] + raceB[k] + asiB[k];
    const cap = barbLevel >= 20 && (k === "str" || k === "con") ? 24 : 20;
    const total = Math.min(cap, rawTotal);
    breakdown[k] = {
      base: base[k],
      race: raceB[k],
      asi: asiB[k],
      total,
      mod: getMod(total),
    };
  }
  return { breakdown, feats };
}

function computeHitDice(char: Character, resolvedClasses: ResolvedClassEntry[]): { hitDice: HitDiePool[]; hitDiceDisplay: string } {
  if (resolvedClasses.length === 0) {
    const lvl = Math.max(1, Math.min(20, Number(char.level) || 1));
    return { hitDice: [{ hd: 8, count: lvl }], hitDiceDisplay: `${lvl}d8` };
  }
  const byHd = new Map<number, number>();
  const order: number[] = [];
  for (const rc of resolvedClasses) {
    const hd = rc.cls.hd || 8;
    if (!byHd.has(hd)) order.push(hd);
    byHd.set(hd, (byHd.get(hd) || 0) + rc.level);
  }
  const hitDice = order.map((hd) => ({ hd, count: byHd.get(hd) || 0 }));
  const hitDiceDisplay = hitDice.map((d) => `${d.count}d${d.hd}`).join(" + ");
  return { hitDice, hitDiceDisplay };
}

function computeHitPoints(
  char: Character,
  race: Race | null,
  resolvedClasses: ResolvedClassEntry[],
  conMod: number,
  feats: ComputedFeatEntry[]
): number {
  if (char.hpOverride !== null && (char.hpOverride as unknown) !== "" && !isNaN(Number(char.hpOverride))) {
    return Number(char.hpOverride);
  }
  const levelHds: number[] = [];
  for (const rc of resolvedClasses) {
    for (let i = 0; i < rc.level; i++) {
      levelHds.push(rc.cls.hd || 8);
    }
  }
  if (levelHds.length === 0) {
    const lvl = Math.max(1, Math.min(20, Number(char.level) || 1));
    for (let i = 0; i < lvl; i++) levelHds.push(8);
  }

  const totalLvl = levelHds.length;
  const firstHd = levelHds[0];
  let hp = firstHd + conMod;
  for (let i = 1; i < totalLvl; i++) {
    const charLvl = i + 1;
    const hd = levelHds[i];
    const avgPerLevel = Math.floor(hd / 2) + 1;
    if (char.hpMethod === "roll") {
      const rawDie = Number(char.hpRolls?.[String(charLvl)]);
      const die = rawDie >= 1 ? Math.min(hd, rawDie) : avgPerLevel;
      hp += Math.max(1, die + conMod);
    } else {
      hp += Math.max(1, avgPerLevel + conMod);
    }
  }

  if (
    race &&
    (race.name.toLowerCase().includes("hill dwarf") ||
      (race.traits || []).some((t) => t.name.toLowerCase() === "dwarven toughness"))
  ) {
    hp += totalLvl;
  }
  const draconicSorc = resolvedClasses.find(
    (rc) =>
      rc.cls.name === "Sorcerer" &&
      rc.subclass &&
      rc.subclassUnlocked &&
      rc.subclass.name.toLowerCase().includes("draconic")
  );
  if (draconicSorc) {
    hp += draconicSorc.level;
  }
  if (feats.some((f) => f.feat.name === "Tough")) {
    hp += totalLvl * 2;
  }
  return Math.max(1, hp);
}

function getMagicBonusFromItem(item: Partial<EquipmentItem> | null | undefined, descPattern?: RegExp): number {
  if (!item) return 0;
  const nameMatch = String(item.name || "").match(/(?:^|\s|,)\+([1-3])(?:\s|$|,)/);
  if (nameMatch) return parseInt(nameMatch[1], 10);
  if (descPattern && item.description) {
    const descMatch = String(item.description).match(descPattern);
    if (descMatch) return parseInt(descMatch[1], 10);
  }
  return 0;
}

function getArmorMagicBonus(item: EquipmentItem): number {
  if (item && item.bonusAc !== undefined && item.bonusAc !== null && item.bonusAc !== "") {
    const n = Number(item.bonusAc);
    if (Number.isFinite(n)) return n;
  }
  return getMagicBonusFromItem(item, /\+([1-3])\s+bonus\s+to\s+AC/i);
}

function getEquippedGearProtectionBonuses(char: Character) {
  let acBonus = 0;
  let saveBonus = 0;
  let bracersAcBonus = 0;
  for (const item of char?.equipment || []) {
    if (!item.equipped || item.category === "weapon" || item.category === "armor") continue;
    const name = (item.name || "").toLowerCase();
    if (name === "ring of protection" || name === "cloak of protection") {
      acBonus += 1;
      saveBonus += 1;
    } else if (name === "bracers of defense") {
      bracersAcBonus += 2;
    } else if (item.bonusAc !== undefined && item.bonusAc !== null && item.bonusAc !== "") {
      const n = Number(item.bonusAc);
      if (Number.isFinite(n)) acBonus += n;
    }
  }
  return { acBonus, saveBonus, bracersAcBonus };
}

function computeArmorClass(
  char: Character,
  resolvedClasses: ResolvedClassEntry[],
  abilities: Record<AbilityKey, AbilityBreakdown>
): number {
  if (char.acOverride !== null && (char.acOverride as unknown) !== "" && !isNaN(Number(char.acOverride))) {
    return Number(char.acOverride);
  }
  const dex = abilities.dex.mod;
  const con = abilities.con.mod;
  const wis = abilities.wis.mod;

  const equippedArmor = (char.equipment || []).filter((e) => e.equipped && e.category === "armor" && e.armorType !== "S");
  const equippedShields = (char.equipment || []).filter((e) => e.equipped && e.category === "armor" && e.armorType === "S");
  const hasShield = equippedShields.length > 0;

  let baseAc = 10 + dex;
  if (equippedArmor.length > 0) {
    let best = 0;
    for (const arm of equippedArmor) {
      const acVal = Number(arm.ac || 10);
      const matEff = resolveItemMaterialEffects(arm, char.sourceFilter);
      const magicBonus = matEff ? matEff.modifier : getArmorMagicBonus(arm);
      let candidate = acVal;
      if (arm.armorType === "LA") candidate = acVal + dex;
      else if (arm.armorType === "MA") candidate = acVal + Math.min(2, dex);
      else if (arm.armorType === "HA") candidate = acVal;
      candidate += magicBonus;
      if (candidate > best) best = candidate;
    }
    baseAc = best;
  } else {
    let gainedUnarmoredDefense = false;
    for (const rc of resolvedClasses) {
      if (!gainedUnarmoredDefense && rc.cls.name === "Barbarian") {
        baseAc = Math.max(baseAc, 10 + dex + con);
        gainedUnarmoredDefense = true;
      } else if (!gainedUnarmoredDefense && rc.cls.name === "Monk") {
        if (!hasShield) {
          baseAc = Math.max(baseAc, 10 + dex + wis);
        }
        gainedUnarmoredDefense = true;
      } else if (
        rc.cls.name === "Sorcerer" &&
        rc.subclass &&
        rc.subclassUnlocked &&
        rc.subclass.name.toLowerCase().includes("draconic")
      ) {
        baseAc = Math.max(baseAc, 13 + dex);
      }
    }
  }

  if (hasShield) {
    let bestShieldBonus = 0;
    for (const sh of equippedShields) {
      const baseShield = typeof sh.ac === "number" && sh.ac > 0 ? sh.ac : 2;
      const matEff = resolveItemMaterialEffects(sh, char.sourceFilter);
      const shieldBonus = matEff ? matEff.modifier : getArmorMagicBonus(sh);
      bestShieldBonus = Math.max(bestShieldBonus, baseShield + shieldBonus);
    }
    baseAc += bestShieldBonus;
  }

  const gearBonuses = getEquippedGearProtectionBonuses(char);
  baseAc += gearBonuses.acBonus;
  if (equippedArmor.length === 0 && !hasShield) {
    baseAc += gearBonuses.bracersAcBonus;
  }
  const activeStyles = getActiveFightingStyles(resolvedClasses);
  if (activeStyles.has("defense") && equippedArmor.length > 0) {
    baseAc += 1;
  }
  return baseAc;
}

function computeSkills(
  char: Character,
  race: Race | null,
  resolvedClasses: ResolvedClassEntry[],
  bg: Background | null,
  abilities: Record<AbilityKey, AbilityBreakdown>,
  profBonus: number,
  subclassSkills: Set<string> = new Set(),
  subclassLabel?: string
) {
  const raceFixed = new Set((race?.skills?.fixed || []).map((s) => s.toLowerCase()));
  const racePicked = new Set((char.raceSkillChoices || []).map((s) => s.toLowerCase()));
  const bgFixed = new Set((bg?.skills?.fixed || []).map((s) => s.toLowerCase()));
  const classPicked = new Set<string>();
  for (const rc of resolvedClasses) {
    const picks =
      rc.entry.skillProficiencies && rc.entry.skillProficiencies.length > 0
        ? rc.entry.skillProficiencies
        : rc.isPrimary
          ? char.skillProficiencies || []
          : [];
    for (const s of picks) classPicked.add(s.toLowerCase());
  }
  if (resolvedClasses.length === 0) {
    for (const s of char.skillProficiencies || []) classPicked.add(s.toLowerCase());
  }
  const expertiseSet = new Set((char.skillExpertise || []).map((s) => s.toLowerCase()));

  const bardLevel = resolvedClasses.find((rc) => rc.cls.name === "Bard")?.level || 0;
  const jackOfAllTrades = bardLevel >= 2;

  const list: ComputedSkill[] = SKILLS.map((sk) => {
    const k = sk.key;
    const fromRace = raceFixed.has(k) || racePicked.has(k);
    const fromBg = bgFixed.has(k);
    const fromClass = classPicked.has(k);
    const fromSubclass = subclassSkills.has(k);
    const proficient = fromRace || fromBg || fromClass || fromSubclass;
    const expertise = proficient && expertiseSet.has(k);

    let bonus = abilities[sk.ability].mod;
    if (expertise) {
      bonus += profBonus * 2;
    } else if (proficient) {
      bonus += profBonus;
    } else if (jackOfAllTrades) {
      bonus += Math.floor(profBonus / 2);
    }

    return {
      ...sk,
      proficient,
      expertise,
      jackOfAllTrades: !proficient && jackOfAllTrades,
      sources: [
        fromRace ? "Raça" : null,
        fromBg ? "Antecedente" : null,
        fromClass ? "Classe" : null,
        fromSubclass ? (subclassLabel || "Subclasse") : null,
      ].filter((x): x is string => Boolean(x)),
      bonus,
    };
  });

  const perception = list.find((s) => s.key === "perception");
  const passivePerception = 10 + (perception ? perception.bonus : abilities.wis.mod);

  return { list, passivePerception };
}

export function getGrantedLanguageSlotCount(race: Race | null | undefined, bg: Background | null | undefined): number {
  return Number(race?.languages?.choose || 0) + Number(bg?.languageCount || 0);
}

export interface ToolChoiceSlot {
  category: "any" | "artisan" | "instrument" | "gaming";
  label: string;
}

type ClassOrDerivedList = ClassDef | DerivedClassInfo[] | ResolvedClassEntry[] | null | undefined;

function collectClassToolEntries(clsOrList: ClassOrDerivedList): Array<{ source: string; text: string }> {
  if (!clsOrList) return [];
  if (Array.isArray(clsOrList)) {
    const out: Array<{ source: string; text: string }> = [];
    for (const item of clsOrList) {
      const tools = item.isPrimary
        ? item.cls.toolProficiencies || []
        : getMulticlassRule(item.cls)?.toolProficiencies || [];
      for (const t of tools) {
        out.push({ source: item.cls.name, text: t });
      }
    }
    return out;
  }
  return (clsOrList.toolProficiencies || []).map((t) => ({ source: clsOrList.name, text: t }));
}

export function getGrantedToolChoices(clsOrList: ClassOrDerivedList, bg: Background | null | undefined): ToolChoiceSlot[] {
  const slots: ToolChoiceSlot[] = [];
  const entries = [
    ...collectClassToolEntries(clsOrList),
    ...(bg?.tools || []).map((t) => ({ source: bg!.name, text: t })),
  ];

  for (const item of entries) {
    const low = item.text.toLowerCase();
    if (low.includes("artisan") && low.includes("musical instrument")) {
      slots.push({ category: "any", label: `Ferramenta de Artesão ou Instrumento (${item.source})` });
    } else if (low.includes("ferramenta de artes") && low.includes("instrumento musical")) {
      slots.push({ category: "any", label: `Ferramenta de Artesão ou Instrumento (${item.source})` });
    } else if (low.includes("artisan")) {
      if (!low.includes("todas")) {
        slots.push({ category: "artisan", label: `Ferramenta de Artesão (${item.source})` });
      }
    } else if (low.includes("ferramenta de artes") && (low.includes("escolha") || low.includes("um tipo"))) {
      slots.push({ category: "artisan", label: `Ferramenta de Artesão (${item.source})` });
    } else if (low.includes("musical instrument") || (low.includes("instrumento musical") && low.includes("escolha"))) {
      const cnt = low.includes("three") ? 3 : low.includes("two") ? 2 : 1;
      for (let i = 0; i < cnt; i++) {
        slots.push({ category: "instrument", label: `Instrumento Musical #${i + 1} (${item.source})` });
      }
    } else if (low.includes("gaming set")) {
      slots.push({ category: "gaming", label: `Jogo / Gaming Set (${item.source})` });
    } else if (low.includes("choice of")) {
      const m = low.match(/choice of (\d+)/);
      const cnt = m ? parseInt(m[1], 10) : 1;
      for (let i = 0; i < cnt; i++) {
        slots.push({ category: "any", label: `Ferramenta à escolha (${item.source})` });
      }
    } else if (low.includes("outro à sua escolha") || low.includes("à escolha")) {
      slots.push({ category: "any", label: `Ferramenta à escolha (${item.source})` });
    }
  }
  return slots;
}

export function getFixedTools(clsOrList: ClassOrDerivedList, bg: Background | null | undefined): string[] {
  const fixed: string[] = [];
  const entries = [
    ...collectClassToolEntries(clsOrList).map((e) => e.text),
    ...(bg?.tools || []),
  ];
  for (const t of entries) {
    const low = t.toLowerCase();
    if (
      !low.includes("one type of") &&
      !low.includes("one musical") &&
      !low.includes("one gaming") &&
      !low.includes("of your choice") &&
      !low.includes("choice of") &&
      !low.includes("escolha um tipo") &&
      !low.includes("à escolha")
    ) {
      fixed.push(t);
    }
  }
  return [...new Set(fixed)];
}

export function getSpellListClassName(clsName: string, subclassName?: string | null): string {
  const sc = subclassName || "";
  if (
    sc.includes("Eldritch Knight") ||
    sc.includes("Arcane Trickster") ||
    sc.includes("Forja Arcana")
  ) {
    return "Wizard";
  }
  if (sc.includes("Profane Soul")) {
    return "Warlock";
  }
  if (clsName === "Runomante" || clsName === "Invocador") return "Wizard";
  if (clsName === "Mártir") return "Paladin";
  if (clsName === "Xamã") return "Druid";
  return clsName;
}

function getEffectiveMaxClassSpellLevel(progression: string, classLevel: number, slots: number[], pactLevel: number): number {
  if (progression === "pact") {
    if (classLevel >= 17) return 9;
    if (classLevel >= 15) return 8;
    if (classLevel >= 13) return 7;
    if (classLevel >= 11) return 6;
    return pactLevel;
  }
  if (progression === "pact-1/3") {
    return classLevel >= 19 ? 4 : classLevel >= 13 ? 3 : classLevel >= 7 ? 2 : classLevel >= 3 ? 1 : 0;
  }
  let eff = 0;
  if (progression === "full") eff = classLevel;
  else if (progression === "1/2") eff = classLevel >= 2 ? Math.ceil(classLevel / 2) : 0;
  else if (progression === "artificer") eff = Math.ceil(classLevel / 2);
  else if (progression === "1/3") eff = classLevel >= 3 ? Math.ceil(classLevel / 3) : 0;
  if (eff <= 0) return 0;
  const classSlots = FULL_CASTER_SLOTS[Math.min(20, eff)] || slots;
  let maxLvl = 0;
  for (let i = 0; i < classSlots.length; i++) {
    if (classSlots[i] > 0) maxLvl = i + 1;
  }
  return maxLvl;
}

function computeSingleCasterLimits(
  cls: ClassDef,
  subclass: SubclassDef | null,
  level: number,
  progression: string,
  mod: number
) {
  let cantripsLimit = cls?.tableData?.cantripsKnown?.[level - 1] || 0;
  if (subclass?.tableData?.cantripsKnown?.[level - 1] !== undefined) {
    cantripsLimit = subclass.tableData.cantripsKnown[level - 1];
  } else if (progression === "1/3" && subclass) {
    if (subclass.name.includes("Eldritch Knight")) {
      cantripsLimit = level >= 10 ? 3 : level >= 3 ? 2 : 0;
    } else if (subclass.name.includes("Arcane Trickster")) {
      cantripsLimit = level >= 10 ? 4 : level >= 3 ? 3 : 0;
    }
  }

  let spellsLimit = 0;
  let spellsLimitLabel = "Magias Conhecidas";
  let spellbookLimit = 0;
  const clsName = cls?.name || "";

  if (subclass?.tableData?.spellsKnown?.[level - 1] !== undefined) {
    spellsLimit = subclass.tableData.spellsKnown[level - 1];
    spellsLimitLabel = "Magias Conhecidas";
  } else if (progression === "1/3") {
    spellsLimit = THIRD_CASTER_SPELLS_KNOWN[level - 1] || 0;
    spellsLimitLabel = "Magias Conhecidas";
  } else if (["Bard", "Ranger", "Sorcerer", "Warlock", "Xamã"].includes(clsName)) {
    spellsLimit = cls?.tableData?.spellsKnown?.[level - 1] || 0;
    spellsLimitLabel = "Magias Conhecidas";
  } else if (["Cleric", "Druid", "Wizard", "Runomante", "Invocador"].includes(clsName)) {
    spellsLimit = Math.max(1, level + mod);
    spellsLimitLabel = clsName === "Runomante" ? "Magias Conhecidas" : "Magias Preparadas";
    if (clsName === "Wizard" || clsName === "Invocador") {
      spellbookLimit = 6 + (level - 1) * 2;
    }
  } else if (clsName === "Mártir") {
    spellsLimit = cls?.tableData?.spellsKnown?.[level - 1] || Math.max(1, Math.floor(level / 2) + mod);
    spellsLimitLabel = "Magias Preparadas";
  } else if (clsName === "Paladin") {
    spellsLimit = level >= 2 ? Math.max(1, Math.floor(level / 2) + mod) : 0;
    spellsLimitLabel = "Magias Preparadas";
  } else if (clsName === "Artificer") {
    spellsLimit = Math.max(1, Math.floor(level / 2) + mod);
    spellsLimitLabel = "Magias Preparadas";
  }

  return { cantripsLimit, spellsLimit, spellsLimitLabel, spellbookLimit };
}

function computeSpellcasting(
  resolvedClasses: ResolvedClassEntry[],
  abilities: Record<AbilityKey, AbilityBreakdown>,
  profBonus: number
): SpellcastingInfo {
  const activeCasters: Array<{
    rc: ResolvedClassEntry;
    progression: string;
    ability: AbilityKey;
    mod: number;
    saveDC: number;
    attackBonus: number;
    isPact: boolean;
  }> = [];

  for (const rc of resolvedClasses) {
    const cls = rc.cls;
    const subclass = rc.subclass;
    const lvl = rc.level;
    const subActive = Boolean(subclass && subclass.casterProgression && rc.subclassUnlocked);
    const progression = subActive ? subclass!.casterProgression! : cls.casterProgression;
    if (!progression) continue;
    // Paladin e Ranger (1/2) só desbloqueiam Conjuração no nível 2
    if (progression === "1/2" && lvl < 2) continue;
    if ((progression === "1/3" || progression === "pact-1/3") && !subActive) continue;

    const ability: AbilityKey = (subActive && subclass?.spellcastingAbility) || cls.spellcastingAbility || "int";
    const mod = abilities[ability]?.mod ?? 0;
    activeCasters.push({
      rc,
      progression,
      ability,
      mod,
      saveDC: 8 + profBonus + mod,
      attackBonus: profBonus + mod,
      isPact: progression === "pact" || progression === "pact-1/3",
    });
  }

  if (activeCasters.length === 0) {
    return {
      enabled: false,
      ability: null,
      saveDC: null,
      attackBonus: null,
      slots: [0, 0, 0, 0, 0, 0, 0, 0, 0],
      pact: null,
      cantripsLimit: 0,
      spellsLimit: 0,
      spellsLimitLabel: "",
      spellbookLimit: 0,
      maxSpellLevel: 0,
      casters: [],
      combinedCasterLevel: 0,
      isMulticlass: false,
    };
  }

  const standardCasters = activeCasters.filter((c) => !c.isPact);
  const pactCasters = activeCasters.filter((c) => c.isPact);

  let slots = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  let combinedCasterLevel = 0;

  if (standardCasters.length === 1) {
    const sc = standardCasters[0];
    const lvl = sc.rc.level;
    if (sc.progression === "full") {
      combinedCasterLevel = lvl;
    } else if (sc.progression === "1/2") {
      combinedCasterLevel = lvl >= 2 ? Math.ceil(lvl / 2) : 0;
    } else if (sc.progression === "artificer") {
      combinedCasterLevel = Math.ceil(lvl / 2);
    } else if (sc.progression === "1/3") {
      combinedCasterLevel = lvl >= 3 ? Math.ceil(lvl / 3) : 0;
    }
    if (combinedCasterLevel >= 1) {
      slots = [...FULL_CASTER_SLOTS[Math.min(20, combinedCasterLevel)]];
    }
  } else if (standardCasters.length >= 2) {
    for (const sc of standardCasters) {
      const lvl = sc.rc.level;
      if (sc.progression === "full") combinedCasterLevel += lvl;
      else if (sc.progression === "1/2") combinedCasterLevel += Math.floor(lvl / 2);
      else if (sc.progression === "artificer") combinedCasterLevel += Math.ceil(lvl / 2);
      else if (sc.progression === "1/3") combinedCasterLevel += Math.floor(lvl / 3);
    }
    combinedCasterLevel = Math.max(0, Math.min(20, combinedCasterLevel));
    if (combinedCasterLevel >= 1) {
      slots = [...FULL_CASTER_SLOTS[combinedCasterLevel]];
    }
  }

  let pact: { slots: number; slotLevel: number } | null = null;
  const fullPactCasters = pactCasters.filter((c) => c.progression === "pact");
  const thirdPactCasters = pactCasters.filter((c) => c.progression === "pact-1/3");

  if (fullPactCasters.length > 0) {
    let pactLevel = 0;
    for (const pc of fullPactCasters) {
      pactLevel += pc.rc.level;
      // Mystic Arcanum (slots 6-9) depende do nível individual na classe Warlock/Xamã
      if (pc.rc.level >= 11) slots[5] = Math.max(slots[5], 1);
      if (pc.rc.level >= 13) slots[6] = Math.max(slots[6], 1);
      if (pc.rc.level >= 15) slots[7] = Math.max(slots[7], 1);
      if (pc.rc.level >= 17) slots[8] = Math.max(slots[8], 1);
    }
    for (const tpc of thirdPactCasters) {
      pactLevel += Math.floor(tpc.rc.level / 3);
    }
    pactLevel = Math.max(1, Math.min(20, pactLevel));
    pact = { ...PACT_SLOTS[pactLevel] };
  } else if (thirdPactCasters.length > 0) {
    const lvl = thirdPactCasters[0].rc.level;
    if (lvl >= 3) {
      pact = {
        slots: lvl >= 6 ? 2 : 1,
        slotLevel: lvl >= 19 ? 4 : lvl >= 13 ? 3 : lvl >= 7 ? 2 : 1,
      };
    }
  }

  const casters: SpellcastingCasterInfo[] = activeCasters.map((ac) => {
    const limits = computeSingleCasterLimits(ac.rc.cls, ac.rc.subclass, ac.rc.level, ac.progression, ac.mod);
    const maxClassSpellLevel = getEffectiveMaxClassSpellLevel(
      ac.progression,
      ac.rc.level,
      slots,
      pact?.slotLevel || 0
    );
    return {
      classId: ac.rc.cls.id,
      className: ac.rc.cls.name,
      subclassName: ac.rc.subclass && ac.rc.subclassUnlocked ? ac.rc.subclass.name : null,
      classLevel: ac.rc.level,
      spellListClass: getSpellListClassName(ac.rc.cls.name, ac.rc.subclass?.name),
      progression: ac.progression,
      ability: ac.ability,
      saveDC: ac.saveDC,
      attackBonus: ac.attackBonus,
      cantripsLimit: limits.cantripsLimit,
      spellsLimit: limits.spellsLimit,
      spellsLimitLabel: limits.spellsLimitLabel,
      spellbookLimit: limits.spellbookLimit,
      maxClassSpellLevel,
    };
  });

  const primaryCaster = casters[0];
  let maxSpellLevel = pact ? pact.slotLevel : 0;
  for (let i = 0; i < slots.length; i++) {
    if (slots[i] > 0) maxSpellLevel = Math.max(maxSpellLevel, i + 1);
  }

  const cantripsLimit = casters.reduce((sum, c) => sum + c.cantripsLimit, 0);
  const spellsLimit = casters.reduce((sum, c) => sum + c.spellsLimit, 0);
  const spellbookLimit = casters.reduce((sum, c) => sum + c.spellbookLimit, 0);
  const spellsLimitLabel =
    casters.length === 1 ? primaryCaster.spellsLimitLabel : "Magias Conhecidas/Preparadas";

  return {
    enabled: true,
    progression: primaryCaster.progression,
    ability: primaryCaster.ability,
    saveDC: primaryCaster.saveDC,
    attackBonus: primaryCaster.attackBonus,
    slots,
    pact,
    cantripsLimit,
    spellsLimit,
    spellsLimitLabel,
    spellbookLimit,
    maxSpellLevel,
    casters,
    combinedCasterLevel,
    isMulticlass: standardCasters.length >= 2 || casters.length >= 2,
  };
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchesProficiencyList(profs: string[], weapon: Partial<Item>): boolean {
  const cat = (weapon.weaponCategory || "simple").toLowerCase();
  const name = (weapon.name || "").toLowerCase();
  const props = (weapon.properties || []).map((p) => p.toLowerCase());
  if (profs.some((p) => p.includes(cat))) return true;
  if (cat === "simple" && profs.some((p) => p.includes("simples"))) return true;
  if (cat === "martial" && profs.some((p) => p.includes("marcia"))) return true;
  if (props.includes("corporal") && profs.some((p) => p.includes("corporal"))) return true;
  if (name && profs.some((p) => p.includes(name))) return true;
  return false;
}

function hasRaceWeaponProficiency(race: Race | null | undefined, weapon: Partial<Item>): boolean {
  if (!race) return false;
  if (Array.isArray(race.weaponProficiencies) && matchesProficiencyList(race.weaponProficiencies.map((p) => p.toLowerCase()), weapon)) {
    return true;
  }
  const name = (weapon.name || "").toLowerCase();
  const props = (weapon.properties || []).map((p) => p.toLowerCase());
  const namePattern = name ? new RegExp(`\\b${escapeRegex(name)}s?\\b`, "i") : null;
  for (const trait of race.traits || []) {
    const txt = (trait.text || "").toLowerCase();
    if (!txt.includes("proficiency with")) continue;
    if (namePattern && namePattern.test(txt)) return true;
    if (txt.includes("firearms") && (props.includes("firearm") || (props.includes("ammunition") && (weapon.source === "DMG" || name.includes("pistol") || name.includes("rifle") || name.includes("musket"))))) {
      return true;
    }
  }
  return false;
}

function hasSubclassWeaponProficiency(
  char: Character | undefined,
  cls: ClassDef | null | undefined,
  subclass: SubclassDef | null | undefined,
  weapon: Partial<Item>,
  classLevel?: number
): boolean {
  if (!subclass) return false;
  const reqLevel = cls?.subclassLevel || 3;
  const effectiveLevel = classLevel ?? char?.level ?? 1;
  if (effectiveLevel < reqLevel) return false;
  if (Array.isArray(subclass.weaponProficiencies) && matchesProficiencyList(subclass.weaponProficiencies.map((p) => p.toLowerCase()), weapon)) {
    return true;
  }
  const scName = (subclass.name || "").toLowerCase();
  const cat = (weapon.weaponCategory || "simple").toLowerCase();
  const martialSubclasses = ["college of valor", "war domain", "tempest domain", "the hexblade"];
  if (cat === "martial" && martialSubclasses.some((s) => scName.includes(s))) {
    return true;
  }
  return false;
}

function hasFeatWeaponProficiency(
  char: Character | undefined,
  feats: ComputedFeatEntry[] | undefined,
  weapon: Partial<Item>
): boolean {
  if (!char || !Array.isArray(feats) || feats.length === 0) return false;
  const weaponId = weapon.id || "";
  const weaponName = (weapon.name || "").toLowerCase();
  for (const f of feats) {
    if (f.feat?.name !== "Weapon Master") continue;
    const chosen = f.choice?.featWeapons ?? char.asiChoices?.[String(f.level)]?.featWeapons;
    if (!Array.isArray(chosen)) continue;
    if (chosen.some((sel) => sel && (sel === weaponId || sel.toLowerCase() === weaponName))) {
      return true;
    }
  }
  return false;
}

interface WeaponProfExtra {
  char?: Character;
  race?: Race | null;
  subclass?: SubclassDef | null;
  feats?: ComputedFeatEntry[];
  resolvedClasses?: ResolvedClassEntry[];
  classLevel?: number;
}

function getClassEffectiveWeaponProficiencies(rc: ResolvedClassEntry): string[] {
  if (rc.isPrimary) return rc.cls.weaponProficiencies || [];
  return getMulticlassRule(rc.cls)?.weaponProficiencies || [];
}

function getClassEffectiveArmorProficiencies(rc: ResolvedClassEntry): string[] {
  if (rc.isPrimary) return rc.cls.armorProficiencies || [];
  return getMulticlassRule(rc.cls)?.armorProficiencies || [];
}

function isWeaponProficient(weapon: Partial<Item>, cls: ClassDef | null, extra: WeaponProfExtra = {}): boolean {
  if (extra.resolvedClasses && extra.resolvedClasses.length > 0) {
    for (const rc of extra.resolvedClasses) {
      const profs = getClassEffectiveWeaponProficiencies(rc).map((p) => p.toLowerCase());
      if (matchesProficiencyList(profs, weapon)) return true;
      if (hasSubclassWeaponProficiency(extra.char, rc.cls, rc.subclass, weapon, rc.level)) return true;
    }
    if (hasRaceWeaponProficiency(extra.race, weapon)) return true;
    if (hasFeatWeaponProficiency(extra.char, extra.feats, weapon)) return true;
    return false;
  }
  if (!cls) return true;
  const profs = (cls.weaponProficiencies || []).map((p) => p.toLowerCase());
  if (matchesProficiencyList(profs, weapon)) return true;
  if (hasRaceWeaponProficiency(extra.race, weapon)) return true;
  if (hasSubclassWeaponProficiency(extra.char, cls, extra.subclass, weapon, extra.classLevel)) return true;
  if (hasFeatWeaponProficiency(extra.char, extra.feats, weapon)) return true;
  return false;
}

function isCorporalWeapon(weapon: Partial<Item>): boolean {
  return (weapon.properties || []).some((p) => p.toLowerCase() === "corporal");
}

function isMonkWeapon(weapon: Partial<Item>): boolean {
  if (isCorporalWeapon(weapon)) return true;
  const name = (weapon.name || "").toLowerCase();
  if (name === "shortsword" || name === "espada curta") return true;
  const isSimple = (weapon.weaponCategory || "simple").toLowerCase() === "simple";
  const isMelee = (weapon.type || "").toLowerCase().includes("melee");
  const props = (weapon.properties || []).map((p) => p.toLowerCase());
  return isSimple && isMelee && !props.includes("heavy") && !props.includes("two-handed");
}

export interface WeaponMasteryConfig {
  maxCount: number;
  ruleLabel: string;
  isEligible: (w: Item) => boolean;
}

export function getWeaponMasteryConfig(
  char: Character,
  cls: ClassDef | null,
  subclass: SubclassDef | null,
  abilities: Record<AbilityKey, AbilityBreakdown>,
  extra: { race?: Race | null; feats?: ComputedFeatEntry[]; resolvedClasses?: ResolvedClassEntry[] } = {}
): WeaponMasteryConfig {
  if (!cls) return { maxCount: 0, ruleLabel: "", isEligible: () => false };
  const lvl = char.level || 1;
  const name = cls.name;
  const scName = (subclass?.shortName || subclass?.name || "").toLowerCase();
  const dexMod = abilities?.dex?.mod ?? 0;
  const strMod = abilities?.str?.mod ?? 0;
  const profExtra: WeaponProfExtra = {
    char,
    race: extra.race,
    subclass,
    feats: extra.feats,
    resolvedClasses: extra.resolvedClasses,
    classLevel: lvl,
  };

  if (name === "Artificer") {
    if (lvl < 2) return { maxCount: 0, ruleLabel: "Desbloqueia no 2º nível (2 armas)", isEligible: () => false };
    return { maxCount: 2, ruleLabel: "2 armas proficientes", isEligible: (w) => isWeaponProficient(w, cls, profExtra) };
  }
  if (name === "Barbarian") {
    const maxCount = lvl >= 10 ? 4 : lvl >= 4 ? 3 : 2;
    return {
      maxCount,
      ruleLabel: `${maxCount} armas corpo a corpo proficientes (2 no 1º, 3 no 4º, 4 no 10º)`,
      isEligible: (w) => isWeaponProficient(w, cls, profExtra) && (w.type || "").toLowerCase().includes("melee"),
    };
  }
  if (name === "Fighter") {
    const maxCount = lvl >= 16 ? 6 : lvl >= 10 ? 5 : lvl >= 4 ? 4 : 3;
    return {
      maxCount,
      ruleLabel: `${maxCount} armas proficientes (3 no 1º, 4 no 4º, 5 no 10º, 6 no 16º)`,
      isEligible: (w) => isWeaponProficient(w, cls, profExtra),
    };
  }
  if (name === "Monk") {
    const maxCount = Math.max(1, dexMod);
    return {
      maxCount,
      ruleLabel: `${maxCount} armas de monge ou Corporais (mod. DES, mín. 1)`,
      isEligible: (w) => isMonkWeapon(w),
    };
  }
  if (name === "Paladin" || name === "Ranger" || name === "Rogue") {
    return { maxCount: 2, ruleLabel: "2 armas proficientes", isEligible: (w) => isWeaponProficient(w, cls, profExtra) };
  }
  if (name === "Blood Hunter") {
    if (lvl < 2) return { maxCount: 0, ruleLabel: "Desbloqueia no 2º nível (2 armas)", isEligible: () => false };
    return { maxCount: 2, ruleLabel: "2 armas proficientes", isEligible: (w) => isWeaponProficient(w, cls, profExtra) };
  }
  if (name === "Cozinheiro") {
    if (scName.includes("ougueiro") && lvl >= 3) {
      return { maxCount: 2, ruleLabel: "2 armas proficientes (Açougueiro 3º nível)", isEligible: () => true };
    }
    return { maxCount: 0, ruleLabel: "", isEligible: () => false };
  }
  if (name === "Forjador") {
    return { maxCount: 3, ruleLabel: "Até 3 armas forjadas", isEligible: () => true };
  }
  if (name === "Infiltrador") {
    return {
      maxCount: 2,
      ruleLabel: lvl >= 5 ? "2 armas proficientes + Improvisar Maestria (5º nível)" : "2 armas proficientes",
      isEligible: (w) => isWeaponProficient(w, cls, profExtra),
    };
  }
  if (name === "Lutador") {
    const maxCount = Math.max(1, strMod);
    return {
      maxCount,
      ruleLabel: `${maxCount} armas Corporais (mod. FOR, mín. 1)`,
      isEligible: (w) => isCorporalWeapon(w),
    };
  }
  if (name === "Mártir" || name === "Shinobi") {
    return { maxCount: 2, ruleLabel: "2 armas proficientes", isEligible: (w) => isWeaponProficient(w, cls, profExtra) };
  }
  return { maxCount: 0, ruleLabel: "", isEligible: () => false };
}

function getCombinedWeaponMasteryConfig(
  char: Character,
  resolvedClasses: ResolvedClassEntry[],
  abilities: Record<AbilityKey, AbilityBreakdown>,
  extra: { race?: Race | null; feats?: ComputedFeatEntry[] } = {}
): WeaponMasteryConfig {
  if (resolvedClasses.length <= 1) {
    const rc = resolvedClasses[0];
    return getWeaponMasteryConfig(
      rc ? { ...char, level: rc.level } : char,
      rc?.cls || null,
      rc?.subclass || null,
      abilities,
      { ...extra, resolvedClasses }
    );
  }
  const configs = resolvedClasses.map((rc) => ({
    clsName: rc.cls.name,
    cfg: getWeaponMasteryConfig({ ...char, level: rc.level }, rc.cls, rc.subclass, abilities, {
      ...extra,
      resolvedClasses,
    }),
  }));
  const active = configs.filter((c) => c.cfg.maxCount > 0);
  const labeled = configs.filter((c) => c.cfg.ruleLabel);
  if (active.length === 0) {
    return {
      maxCount: 0,
      ruleLabel: labeled.map((c) => `${c.clsName}: ${c.cfg.ruleLabel}`).join(" • "),
      isEligible: () => false,
    };
  }
  return {
    maxCount: active.reduce((sum, c) => sum + c.cfg.maxCount, 0),
    ruleLabel: active.map((c) => `${c.clsName}: ${c.cfg.ruleLabel}`).join(" • "),
    isEligible: (w) => active.some((c) => c.cfg.isEligible(w)),
  };
}

export function getEligibleMasteryWeapons(
  char: Character,
  cls: ClassDef | null,
  subclass: SubclassDef | null,
  abilities: Record<AbilityKey, AbilityBreakdown>
): Item[] {
  const { race } = resolveEffectiveRace(char);
  const resolvedClasses = resolveCharacterClassEntries(char);
  const { feats } = computeAbilities(char, race, resolvedClasses);
  const config =
    resolvedClasses.length > 0
      ? getCombinedWeaponMasteryConfig(char, resolvedClasses, abilities, { race, feats })
      : getWeaponMasteryConfig(char, cls, subclass, abilities, { race, feats });
  if (config.maxCount <= 0) return [];
  const items = getData().items || [];
  return items
    .filter((it) => {
      if (it.category !== "weapon" || !it.mastery) return false;
      const allowSource = matchesSourceFilter(it.source || "", char.sourceFilter) || (it.source === "Xyleff" && isCorporalWeapon(it));
      return allowSource && config.isEligible(it);
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

function getMonkMartialArtsDieSides(level: number | undefined): number {
  const lvl = level || 1;
  if (lvl >= 17) return 10;
  if (lvl >= 11) return 8;
  if (lvl >= 5) return 6;
  return 4;
}

function getDiceMaxValue(diceStr: string): number {
  if (!diceStr) return 0;
  const m = String(diceStr).trim().match(/^(\d+)d(\d+)$/i);
  if (m) return parseInt(m[1], 10) * parseInt(m[2], 10);
  const flat = parseInt(diceStr, 10);
  return Number.isFinite(flat) ? flat : 0;
}

function getWeaponMagicBonus(weapon: EquipmentItem): number {
  if (weapon && weapon.bonusWeapon !== undefined && weapon.bonusWeapon !== null && weapon.bonusWeapon !== "") {
    const n = Number(weapon.bonusWeapon);
    if (Number.isFinite(n)) return n;
  }
  return getMagicBonusFromItem(weapon, /\+([1-3])\s+bonus\s+to\s+attack\s+and\s+damage/i);
}

function hasArmorOrShieldEquipped(char: Character | undefined) {
  const eq = char?.equipment || [];
  const hasArmor = eq.some((e) => e.equipped && e.category === "armor" && e.armorType !== "S");
  const hasShield = eq.some((e) => e.equipped && e.category === "armor" && e.armorType === "S");
  return { hasArmor, hasShield };
}

function computeWeaponAttack(
  weapon: EquipmentItem,
  cls: ClassDef | null,
  abilities: Record<AbilityKey, AbilityBreakdown>,
  profBonus: number,
  extra: WeaponProfExtra = {}
): WeaponAttackInfo {
  const props = (weapon.properties || []).map((p) => p.toLowerCase());
  const isRanged = (weapon.type || "").toLowerCase().includes("ranged");
  const isFinesse = props.includes("finesse");
  const { hasArmor, hasShield } = hasArmorOrShieldEquipped(extra.char);
  const monkEntry = extra.resolvedClasses?.find((rc) => rc.cls.name === "Monk");
  const hasMonk = Boolean(monkEntry) || cls?.name === "Monk";
  const monkLevel = monkEntry ? monkEntry.level : extra.char?.level;
  const monkMartialArts = hasMonk && !hasArmor && !hasShield && isMonkWeapon(weapon);

  let abMod = abilities.str.mod;
  if (isRanged) {
    abMod = abilities.dex.mod;
  } else if (isFinesse || monkMartialArts) {
    abMod = Math.max(abilities.str.mod, abilities.dex.mod);
  }

  const prof = isWeaponProficient(weapon, cls, extra);
  const matEff = resolveItemMaterialEffects(weapon, extra.char?.sourceFilter);
  const magicBonus = matEff ? matEff.modifier : getWeaponMagicBonus(weapon);
  const activeStyles = getActiveFightingStyles(extra.resolvedClasses);
  const archeryBonus = activeStyles.has("archery") && isRanged ? 2 : 0;

  const isTwoHanded = props.includes("two-handed");
  const equippedMeleeWeapons = (extra.char?.equipment || []).filter(
    (e) => e.equipped && e.category === "weapon" && !(e.type || "").toLowerCase().includes("ranged")
  );
  const hasOtherMeleeEquipped = equippedMeleeWeapons.some((e) =>
    weapon.uid && e.uid ? e.uid !== weapon.uid : e !== weapon
  );
  const duelingBonus =
    activeStyles.has("dueling") && !isRanged && !isTwoHanded && !hasOtherMeleeEquipped ? 2 : 0;

  const hitBonus = abMod + (prof ? profBonus : 0) + magicBonus + archeryBonus;
  const totalDmgMod1H = abMod + magicBonus + duelingBonus;
  const totalDmgMod2H = abMod + magicBonus;
  const formatSigned = (n: number) => (n === 0 ? "" : n > 0 ? ` + ${n}` : ` - ${Math.abs(n)}`);
  const dmgModStr = formatSigned(totalDmgMod1H);
  const versatileDmgModStr = formatSigned(totalDmgMod2H);

  let dmg1 = weapon.dmg1 || "";
  let dmg2 = weapon.dmg2 || "";
  if (monkMartialArts) {
    const maSides = getMonkMartialArtsDieSides(monkLevel);
    const maDie = `1d${maSides}`;
    if (dmg1 && maSides > getDiceMaxValue(dmg1)) dmg1 = maDie;
    if (dmg2 && maSides > getDiceMaxValue(dmg2)) dmg2 = maDie;
  }

  let dmgStr = "-";
  if (dmg1) {
    const basePart = `${dmg1}${dmgModStr}`;
    const versatilePart = dmg2 ? ` (2M: ${dmg2}${versatileDmgModStr})` : "";
    const extraMatDmg = matEff?.extraDamageParts.length
      ? ` ${matEff.extraDamageParts.map((p) => `${p.dice} ${p.type}`).join(" ")}`
      : "";
    dmgStr = `${basePart}${versatilePart} ${weapon.dmgType || ""}${extraMatDmg}`.trim();
  }

  return {
    hitBonus,
    dmgStr,
    proficient: prof,
  };
}

function getUnlockedFeaturesForClasses(resolvedClasses: ResolvedClassEntry[]): UnlockedFeature[] {
  const features: UnlockedFeature[] = [];
  for (const rc of resolvedClasses) {
    if (rc.cls.featuresByLevel) {
      for (let lvl = 1; lvl <= rc.level; lvl++) {
        const list = rc.cls.featuresByLevel[String(lvl)] || [];
        for (const f of list) {
          features.push({ level: lvl, source: rc.cls.name, classId: rc.cls.id, ...f });
        }
      }
    }
    for (const ch of rc.classChoices) {
      features.push({
        level: Math.max(ch.groupLevel, ch.option.minLevel || ch.groupLevel),
        source: rc.cls.name,
        classId: rc.cls.id,
        isClassChoice: true,
        choiceGroupId: ch.groupId,
        choiceOptionId: ch.option.id,
        name: `${ch.groupName}: ${ch.option.name}`,
        text: ch.option.text,
      });
    }
    if (rc.subclass && rc.subclass.featuresByLevel && rc.subclassUnlocked) {
      for (let lvl = 1; lvl <= rc.level; lvl++) {
        const list = rc.subclass.featuresByLevel[String(lvl)] || [];
        for (const f of list) {
          features.push({
            level: lvl,
            source: rc.subclass.shortName || rc.subclass.name,
            classId: rc.cls.id,
            isSubclass: true,
            ...f,
          });
        }
      }
      for (const ch of rc.subclassChoices) {
        features.push({
          level: Math.max(ch.groupLevel, ch.option.minLevel || ch.groupLevel),
          source: rc.subclass.shortName || rc.subclass.name,
          classId: rc.cls.id,
          isSubclass: true,
          isSubclassChoice: true,
          choiceGroupId: ch.groupId,
          choiceOptionId: ch.option.id,
          name: `${ch.groupName}: ${ch.option.name}`,
          text: ch.option.text,
        });
      }
    }
  }
  features.sort((a, b) => a.level - b.level);
  return features;
}

export interface WildcardPicker {
  suffix: string;
  kind: "martial" | "martial_melee" | "simple" | "simple_melee" | "instrument";
  label: string;
}

function detectWildcards(text: string): WildcardPicker[] {
  const low = (text || "").toLowerCase();
  const pickers: WildcardPicker[] = [];
  if (low.includes("two martial weapons") || low.includes("duas armas marciais")) {
    pickers.push({ suffix: "mw1", kind: "martial", label: "Arma Marcial #1" });
    pickers.push({ suffix: "mw2", kind: "martial", label: "Arma Marcial #2" });
  } else if (low.includes("any martial melee weapon")) {
    pickers.push({ suffix: "mmw1", kind: "martial_melee", label: "Arma Marcial Corpo-a-Corpo" });
  } else if (low.includes("a martial weapon") || low.includes("arma marcial")) {
    pickers.push({ suffix: "mw1", kind: "martial", label: "Arma Marcial" });
  }

  if (low.includes("two simple melee weapons")) {
    pickers.push({ suffix: "smw1", kind: "simple_melee", label: "Arma Simples Corpo-a-Corpo #1" });
    pickers.push({ suffix: "smw2", kind: "simple_melee", label: "Arma Simples Corpo-a-Corpo #2" });
  } else if (low.includes("any two simple weapons")) {
    pickers.push({ suffix: "sw1", kind: "simple", label: "Arma Simples #1" });
    pickers.push({ suffix: "sw2", kind: "simple", label: "Arma Simples #2" });
  } else if (low.includes("any simple melee weapon") || low.includes("arma simples corpo a corpo")) {
    pickers.push({ suffix: "smw1", kind: "simple_melee", label: "Arma Simples Corpo-a-Corpo" });
  } else if (low.includes("any simple weapon") || low.includes("uma arma simples") || low.includes("arma simples")) {
    pickers.push({ suffix: "sw1", kind: "simple", label: "Arma Simples" });
  }

  if (low.includes("any other musical instrument")) {
    pickers.push({ suffix: "ins1", kind: "instrument", label: "Instrumento Musical" });
  }
  return pickers;
}

export type ParsedStartingEquipmentEntry =
  | { index: number; type: "fixed"; text: string; pickers: WildcardPicker[] }
  | { index: number; type: "choice"; options: Array<{ key: string; text: string; pickers: WildcardPicker[] }> };

export function parseStartingEquipment(cls: ClassDef | null | undefined): ParsedStartingEquipmentEntry[] {
  if (!cls || !Array.isArray(cls.startingEquipment)) return [];
  return cls.startingEquipment.map((line, index) => {
    const hasChoices = /\(a\)/i.test(line) && /\(b\)/i.test(line);
    if (!hasChoices) {
      return {
        index,
        type: "fixed" as const,
        text: line,
        pickers: detectWildcards(line),
      };
    }
    const matches = [...line.matchAll(/\(([a-z])\)\s*([\s\S]*?)(?=(?:,?\s*(?:(?:or|ou)\s+)?\([a-z]\)\s)|$)/gi)];
    const options = matches.map((m) => {
      const optText = m[2].trim().replace(/,\s*(?:(?:or|ou)\s*)?$/i, "").replace(/^(?:(?:or|ou)\s+)/i, "").trim();
      return {
        key: m[1].toLowerCase(),
        text: optText,
        pickers: detectWildcards(optText),
      };
    });
    return {
      index,
      type: "choice" as const,
      options,
    };
  });
}

export function rollStartingWealth(clsName: string): StartingWealthRoll {
  const cfg = STARTING_WEALTH[clsName] || { dice: 4, sides: 4, mult: 10, avg: 100, label: "4d4 × 10 PO" };
  const rolls = Array.from({ length: cfg.dice }, () => Math.floor(Math.random() * cfg.sides) + 1);
  const sum = rolls.reduce((a, b) => a + b, 0);
  return {
    total: sum * cfg.mult,
    rolls,
    label: cfg.label,
  };
}

export function getHigherLevelWealthTier(level: number): HigherLevelWealthTier | null {
  const lvl = Number(level) || 1;
  return HIGHER_LEVEL_WEALTH.find((t) => lvl >= t.minLevel && lvl <= t.maxLevel) || null;
}

export function rollHigherLevelWealth(level: number): DmgWealthRoll | null {
  const tier = getHigherLevelWealthTier(level);
  if (!tier) return null;
  const rolls = Array.from({ length: tier.dice }, () => Math.floor(Math.random() * tier.sides) + 1);
  const sum = rolls.reduce((a, b) => a + b, 0);
  const bonusGp = sum * tier.mult;
  return {
    tier: tier.tier,
    baseGp: tier.baseGp,
    rolls,
    bonusGp,
    total: tier.baseGp + bonusGp,
    formulaLabel: tier.formulaLabel,
  };
}

export function getItemsForPickerKind(kind: string): Item[] {
  const items = ensureCatalogIndexes().nonMagicalItems;
  if (kind === "martial") {
    return items.filter((i) => i.category === "weapon" && i.weaponCategory === "martial");
  }
  if (kind === "martial_melee") {
    return items.filter((i) => i.category === "weapon" && i.weaponCategory === "martial" && (i.type || "").includes("Melee"));
  }
  if (kind === "simple") {
    return items.filter((i) => i.category === "weapon" && i.weaponCategory === "simple");
  }
  if (kind === "simple_melee") {
    return items.filter((i) => i.category === "weapon" && i.weaponCategory === "simple" && (i.type || "").includes("Melee"));
  }
  if (kind === "instrument") {
    return items.filter((i) => i.type === "Musical Instrument");
  }
  return [];
}

export function resolveEquipmentEntries(
  char: Character,
  cls: ClassDef | null,
  bg: Background | null
): { items: EquipmentItem[]; bgGp: number } {
  const parsed = parseStartingEquipment(cls);
  const { startingGearMatchers } = ensureCatalogIndexes();
  const resolved: EquipmentItem[] = [];

  const addItem = (itemObj: Partial<Item> & { id: string; name: string; category: string }, qty = 1) => {
    const existing = resolved.find((r) => r.id === itemObj.id && r.name === itemObj.name);
    if (existing) {
      existing.qty += qty;
    } else {
      resolved.push({
        ...(itemObj as Item),
        uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        qty,
        equipped: itemObj.category === "weapon" || itemObj.category === "armor",
      });
    }
  };

  const matchTextToCatalog = (txt: string, keyPrefix: string) => {
    const low = txt.toLowerCase();

    const pickers = detectWildcards(txt);
    for (const pk of pickers) {
      const pickedId = char.startingGearSubPicks?.[`${keyPrefix}_${pk.suffix}`];
      if (pickedId) {
        const found = getItemById(pickedId);
        if (found) addItem(found, 1);
      }
    }

    const consumedNames: string[] = [];
    for (let i = 0; i < startingGearMatchers.length; i++) {
      const m = startingGearMatchers[i];
      if (m.re.test(low)) {
        if (consumedNames.some((cn) => cn.includes(m.nameLow))) continue;
        consumedNames.push(m.nameLow);

        let qty = 1;
        if (m.reTwo.test(low)) qty = 2;
        else if (m.reFour.test(low)) qty = 4;
        else if (m.reFive.test(low)) qty = 5;
        else if (m.re10.test(low)) qty = 10;
        else if (m.re20.test(low)) qty = 20;

        addItem(m.item, qty);
      }
    }

    const specials = [
      { needle: "spellbook", name: "Spellbook" },
      { needle: "component pouch", name: "Component Pouch" },
      { needle: "arcane focus", name: "Arcane Focus" },
      { needle: "druidic focus", name: "Druidic Focus" },
      { needle: "holy symbol", name: "Holy Symbol" },
      { needle: "thieves' tools", name: "Thieves' Tools" },
      { needle: "wooden shield", name: "Shield", cat: "armor", armorType: "S", ac: 2 },
    ];
    for (const sp of specials) {
      if (low.includes(sp.needle) && !resolved.some((r) => r.name.toLowerCase().includes(sp.needle.replace("wooden ", "")))) {
        const found = getItemByName(sp.name);
        if (found) {
          addItem(found, 1);
        } else {
          addItem({
            id: "custom_" + sp.needle.replace(/\s+/g, "_"),
            name: sp.name,
            category: sp.cat || "gear",
            ...(sp.armorType ? { armorType: sp.armorType, ac: sp.ac } : {}),
            custom: true,
          } as Partial<Item> & { id: string; name: string; category: string }, 1);
        }
      }
    }
  };

  for (const grp of parsed) {
    if (grp.type === "fixed") {
      matchTextToCatalog(grp.text, String(grp.index));
    } else if (grp.type === "choice" && grp.options.length > 0) {
      const chosenKey = char.startingGearChoices?.[String(grp.index)] || grp.options[0].key;
      const opt = grp.options.find((o) => o.key === chosenKey) || grp.options[0];
      matchTextToCatalog(opt.text, `${grp.index}_${opt.key}`);
    }
  }

  let bgGp = 0;
  if (bg?.equipment) {
    const m = bg.equipment.match(/(\d+)\s*gp/i);
    if (m) bgGp = parseInt(m[1], 10) || 0;
    matchTextToCatalog(bg.equipment, "bg");
  }

  return { items: resolved, bgGp };
}

function collectCombinedArmorAndWeaponProfs(
  resolvedClasses: ResolvedClassEntry[],
  race: Race | null | undefined,
  feats: ComputedFeatEntry[]
) {
  const armor: string[] = [...(race?.armorProficiencies || [])];
  const weapon: string[] = [...(race?.weaponProficiencies || [])];

  for (const rc of resolvedClasses) {
    armor.push(...getClassEffectiveArmorProficiencies(rc));
    weapon.push(...getClassEffectiveWeaponProficiencies(rc));
    if (rc.subclass && rc.subclassUnlocked) {
      armor.push(...(rc.subclass.armorProficiencies || []));
      weapon.push(...(rc.subclass.weaponProficiencies || []));
      const scLow = (rc.subclass.name || "").toLowerCase();
      if (["college of valor", "the hexblade"].some((s) => scLow.includes(s))) {
        armor.push("light", "medium");
        weapon.push("martial");
      }
      if (["life domain", "nature domain", "tempest domain", "war domain", "order domain", "twilight domain", "forge domain"].some((s) => scLow.includes(s))) {
        armor.push("light", "medium", "heavy");
      }
      if (["war domain", "tempest domain"].some((s) => scLow.includes(s))) {
        weapon.push("martial");
      }
    }
  }

  const featNames = new Set(feats.map((f) => f.feat?.name));
  if (featNames.has("Heavily Armored")) armor.push("heavy");
  if (featNames.has("Moderately Armored")) armor.push("medium");
  if (featNames.has("Lightly Armored")) armor.push("light");

  return {
    armorProficiencies: [...new Set(armor.filter(Boolean))],
    weaponProficiencies: [...new Set(weapon.filter(Boolean))],
  };
}

export function getExpertiseConfig(classes: DerivedClassInfo[]): {
  canExpertise: boolean;
  maxExpertise: number;
  sources: string[];
} {
  let maxExpertise = 0;
  const sources: string[] = [];
  for (const dc of classes) {
    if (dc.cls.name === "Rogue") {
      const cnt = dc.level >= 6 ? 4 : 2;
      maxExpertise += cnt;
      sources.push(`Rogue Nv.${dc.level} (${cnt})`);
    } else if (dc.cls.name === "Bard" && dc.level >= 3) {
      const cnt = dc.level >= 10 ? 4 : 2;
      maxExpertise += cnt;
      sources.push(`Bard Nv.${dc.level} (${cnt})`);
    }
  }
  return {
    canExpertise: maxExpertise > 0,
    maxExpertise,
    sources,
  };
}

export const ATTUNEMENT_LIMIT = 3;

export function parseItemWeightLb(weight: number | string | undefined | null): number {
  if (typeof weight === "number") {
    return Number.isFinite(weight) && weight > 0 ? weight : 0;
  }
  if (typeof weight === "string") {
    const cleaned = weight.trim().replace(",", ".");
    const parsed = parseFloat(cleaned);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }
  return 0;
}

export function lbToKg(lb: number): number {
  return Math.round(lb * 0.5 * 100) / 100;
}

function formatDecimalPt(val: number): string {
  const rounded = Math.round(val * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded).replace(".", ",");
}

export function formatWeight(lb: number): string {
  const safeLb = Math.max(0, Math.round(lb * 100) / 100);
  const kg = lbToKg(safeLb);
  return `${formatDecimalPt(safeLb)} lb (${formatDecimalPt(kg)} kg)`;
}

export function getSizeCarryingMultiplier(size: string): number {
  const s = String(size || "M").trim().toUpperCase();
  if (s === "T" || s === "TINY") return 0.5;
  if (s === "L" || s === "LARGE") return 2;
  if (s === "H" || s === "HUGE") return 4;
  if (s === "G" || s === "GARGANTUAN") return 8;
  return 1;
}

export function hasOneSizeLargerCarryingTrait(race: Race | null | undefined): boolean {
  if (!race?.traits) return false;
  return race.traits.some((t) =>
    /count as one size larger when determining your carrying capacity/i.test(t.text || "")
  );
}

export function hasDoubledCarryingSubclassChoice(
  subclassChoices: ResolvedSubclassChoice[] | undefined
): boolean {
  if (!subclassChoices?.length) return false;
  return subclassChoices.some((sc) =>
    /carrying capacity is doubled/i.test(sc.option?.text || "")
  );
}

export function computeEncumbrance(
  char: Character,
  strScore: number,
  size: string,
  race: Race | null = null,
  subclassChoices: ResolvedSubclassChoice[] = []
) {
  let itemsWeightLb = 0;
  for (const item of char.equipment || []) {
    const w = getEffectiveItemWeightLb(item, char.sourceFilter);
    const qty = Math.max(1, Number(item.qty) || 1);
    itemsWeightLb += w * qty;
  }
  itemsWeightLb = Math.round(itemsWeightLb * 100) / 100;

  const c = char.currency || { pp: 0, gp: 0, ep: 0, sp: 0, cp: 0 };
  const totalCoins =
    Math.max(0, Number(c.pp) || 0) +
    Math.max(0, Number(c.gp) || 0) +
    Math.max(0, Number(c.ep) || 0) +
    Math.max(0, Number(c.sp) || 0) +
    Math.max(0, Number(c.cp) || 0);
  const coinsWeightLb = Math.round((totalCoins / 50) * 100) / 100;
  const totalWeightLb = Math.round((itemsWeightLb + coinsWeightLb) * 100) / 100;
  const traitMult =
    (hasOneSizeLargerCarryingTrait(race) ? 2 : 1) *
    (hasDoubledCarryingSubclassChoice(subclassChoices) ? 2 : 1);
  const capacityLb = Math.max(
    0,
    Math.round(strScore * 15 * getSizeCarryingMultiplier(size) * traitMult * 100) / 100
  );

  return {
    itemsWeightLb,
    coinsWeightLb,
    totalWeightLb,
    capacityLb,
    isOverencumbered: totalWeightLb > capacityLb,
  };
}

export function computeAttunement(char: Character) {
  const count = (char.equipment || []).filter(
    (item) => Boolean(item.attunement) && Boolean(item.attuned)
  ).length;
  return {
    count,
    limit: ATTUNEMENT_LIMIT,
    isOverLimit: count > ATTUNEMENT_LIMIT,
  };
}

export function computeDerived(char: Character): DerivedCharacter {
  const { race, ancestryCulture } = resolveEffectiveRace(char);
  const size = resolveRaceSize(char, race);
  const raceCantrip = resolveRaceCantrip(char, race);
  const resolvedClasses = resolveCharacterClassEntries(char);
  const primary = resolvedClasses[0] || null;
  const cls = primary?.cls || null;
  const subclass = primary?.subclass || null;
  const bg = getBackgroundById(char.backgroundId);

  const totalLevel =
    resolvedClasses.length > 0
      ? Math.max(1, Math.min(20, resolvedClasses.reduce((sum, rc) => sum + rc.level, 0)))
      : Math.max(1, Math.min(20, Number(char.level) || 1));
  const profBonus = getProficiencyBonus(totalLevel);

  const { breakdown: abilities, feats } = computeAbilities(char, race, resolvedClasses);
  const maxHp = computeHitPoints(char, race, resolvedClasses, abilities.con.mod, feats);
  const { hitDice, hitDiceDisplay } = computeHitDice(char, resolvedClasses);
  const ac = computeArmorClass(char, resolvedClasses, abilities);
  const { hasArmor, hasShield } = hasArmorOrShieldEquipped(char);
  const hasHeavyArmor = (char.equipment || []).some((e) => e.equipped && e.category === "armor" && e.armorType === "HA");

  const isMulticlass = resolvedClasses.length > 1;
  const derivedClasses: DerivedClassInfo[] = resolvedClasses.map((rc) => ({
    index: rc.index,
    isPrimary: rc.isPrimary,
    cls: rc.cls,
    level: rc.level,
    subclass: rc.subclass,
    subclassUnlocked: rc.subclassUnlocked,
    classChoices: rc.classChoices,
    subclassChoices: rc.subclassChoices,
    unlockedAsiLevels: getUnlockedAsiLevels(rc.cls, rc.level),
    prereq: evaluateClassMulticlassPrereq(rc.cls, abilities),
  }));

  const multiclassWarnings: string[] = [];
  if (isMulticlass) {
    for (const dc of derivedClasses) {
      if (!dc.prereq.met && dc.prereq.missingText) {
        multiclassWarnings.push(dc.prereq.missingText);
      }
    }
  }

  const bardLevel = resolvedClasses.find((rc) => rc.cls.name === "Bard")?.level || 0;
  const champEntry = resolvedClasses.find(
    (rc) =>
      rc.cls.name === "Fighter" &&
      rc.subclassUnlocked &&
      Boolean(rc.subclass?.name?.toLowerCase().includes("champion"))
  );
  const jackOfAllTrades = bardLevel >= 2;
  const remarkableAthlete = Boolean(champEntry && champEntry.level >= 7);
  let initiative = abilities.dex.mod + (feats.some((f) => f.feat.name === "Alert") ? 5 : 0);
  if (jackOfAllTrades) initiative += Math.floor(profBonus / 2);
  else if (remarkableAthlete) initiative += Math.ceil(profBonus / 2);

  const classChoices = resolvedClasses.flatMap((rc) => rc.classChoices);
  const subclassChoices = resolvedClasses.flatMap((rc) => rc.subclassChoices);
  const choiceEffects = collectActiveSubclassChoiceEffects(subclassChoices, totalLevel);

  const baseWalkSpeed = race?.speed || 30;
  let speed = baseWalkSpeed;
  const barbEntry = resolvedClasses.find((rc) => rc.cls.name === "Barbarian");
  if (barbEntry && barbEntry.level >= 5 && !hasHeavyArmor) {
    speed += 10;
  }
  const monkEntry = resolvedClasses.find((rc) => rc.cls.name === "Monk");
  if (monkEntry && monkEntry.level >= 2 && !hasArmor && !hasShield) {
    const lvl = monkEntry.level;
    if (lvl >= 18) speed += 30;
    else if (lvl >= 14) speed += 25;
    else if (lvl >= 10) speed += 20;
    else if (lvl >= 6) speed += 15;
    else speed += 10;
  }
  speed += choiceEffects.speedBonus;

  let speedText = race?.speedText || `${speed} ft.`;
  if (speed !== baseWalkSpeed) {
    if (race?.speedText && /^\d+\s*ft\.?/i.test(race.speedText.trim())) {
      speedText = race.speedText.replace(/^\d+(\s*ft\.?)/i, `${speed}$1`);
    } else {
      speedText = `${speed} ft.`;
    }
  }

  const darkvision = Math.max(race?.darkvision || 0, choiceEffects.darkvision);
  const armorMatResistances = (char.equipment || [])
    .filter((e) => e.equipped && e.category === "armor" && e.armorType !== "S")
    .flatMap((arm) => resolveItemMaterialEffects(arm, char.sourceFilter)?.resistances || []);
  const resistances = [
    ...new Set([...(race?.resist || []), ...choiceEffects.resistances, ...armorMatResistances]),
  ];

  const saves = {} as Record<AbilityKey, SaveInfo>;
  const classSaves = new Set((cls?.savingThrows || []).map((s) => s.toLowerCase()));
  const resilientAbilities = new Set<string>();
  for (const f of feats) {
    if (f.feat.name === "Resilient") {
      const ch = f.choice ?? char.asiChoices?.[String(f.level)];
      if (ch && ch.featAbility) resilientAbilities.add(ch.featAbility.toLowerCase());
    }
  }
  const diamondSoul = Boolean(monkEntry && monkEntry.level >= 14);
  const rogueEntry = resolvedClasses.find((rc) => rc.cls.name === "Rogue");
  const slipperyMind = Boolean(rogueEntry && rogueEntry.level >= 15);
  const paladinEntry = resolvedClasses.find((rc) => rc.cls.name === "Paladin");
  const auraOfProtection = paladinEntry && paladinEntry.level >= 6 ? Math.max(1, abilities.cha.mod) : 0;
  const gearSaveBonus = getEquippedGearProtectionBonuses(char).saveBonus;

  for (const k of ABILITY_KEYS) {
    const prof = classSaves.has(k) || resilientAbilities.has(k) || diamondSoul || (slipperyMind && k === "wis");
    saves[k] = {
      proficient: prof,
      bonus: abilities[k].mod + (prof ? profBonus : 0) + auraOfProtection + gearSaveBonus,
    };
  }

  const subclassLabels = resolvedClasses
    .filter((rc) => rc.subclass && rc.subclassUnlocked)
    .map((rc) => rc.subclass!.shortName || rc.subclass!.name);
  const skills = computeSkills(
    char,
    race,
    resolvedClasses,
    bg,
    abilities,
    profBonus,
    choiceEffects.skills,
    subclassLabels[0]
  );
  const spellcasting = computeSpellcasting(resolvedClasses, abilities, profBonus);
  const features = getUnlockedFeaturesForClasses(resolvedClasses);

  const masteryConfig = getCombinedWeaponMasteryConfig(char, resolvedClasses, abilities, { race, feats });
  const masterySelectedIds = masteryConfig.maxCount > 0
    ? (char.weaponMasteries || []).slice(0, masteryConfig.maxCount)
    : [];
  const masterySet = new Set(masterySelectedIds);
  const masteryWeapons = masterySelectedIds
    .map((id) => getItemById(id))
    .filter((it): it is Item => Boolean(it));
  const masteryNameSet = new Set(masteryWeapons.map((w) => w.name.toLowerCase()));

  const weapons: ComputedWeapon[] = (char.equipment || [])
    .filter((e) => e.category === "weapon")
    .map((w) => {
      const catalogItem = getItemById(w.id) || getItemByName(w.name);
      const matEff = resolveItemMaterialEffects(w, char.sourceFilter);
      const baseMastery = w.mastery || catalogItem?.mastery || "";
      const allMasteries = [
        ...(baseMastery ? [baseMastery] : []),
        ...(matEff?.addedMasteries || []).filter(
          (am) => am.toLowerCase() !== baseMastery.toLowerCase()
        ),
      ];
      const masteryName = allMasteries.join(", ");
      const masteryActive = masterySet.has(w.id) || masteryNameSet.has((w.name || "").toLowerCase());
      return {
        ...w,
        masteryName,
        masteryActive,
        attack: computeWeaponAttack(w, cls, abilities, profBonus, {
          char,
          race,
          subclass,
          feats,
          resolvedClasses,
        }),
      };
    });

  const { armorProficiencies, weaponProficiencies } = collectCombinedArmorAndWeaponProfs(
    resolvedClasses,
    race,
    feats
  );

  return {
    race,
    ancestryCulture,
    size,
    raceCantrip,
    cls,
    subclass,
    classes: derivedClasses,
    isMulticlass,
    multiclassWarnings,
    hitDice,
    hitDiceDisplay,
    armorProficiencies,
    weaponProficiencies,
    bg,
    profBonus,
    abilities,
    feats,
    maxHp,
    ac,
    initiative,
    speed,
    speedText,
    darkvision,
    resistances,
    classChoices,
    subclassChoices,
    saves,
    skills,
    spellcasting,
    features,
    weapons,
    weaponMastery: {
      maxCount: masteryConfig.maxCount,
      ruleLabel: masteryConfig.ruleLabel,
      selectedIds: masterySelectedIds,
      weapons: masteryWeapons,
    },
    encumbrance: computeEncumbrance(char, abilities.str.total, size, race, subclassChoices),
    attunement: computeAttunement(char),
  };
}

function hasArmorCategoryProficiency(category: "light" | "medium" | "heavy", _char: Character, derived: DerivedCharacter): boolean {
  const entries = derived?.armorProficiencies || [];
  const lowEntries = entries.map((e) => String(e).toLowerCase());
  const hasAll = lowEntries.some((e) => e.includes("todas as armaduras"));
  const hasHeavy = hasAll || lowEntries.some((e) => e.includes("heavy") || e.includes("pesad"));
  const hasMedium = hasHeavy || lowEntries.some((e) => e.includes("medium") || e.includes("média") || e.includes("media"));
  const hasLight = hasMedium || lowEntries.some((e) => e.includes("light") || e.includes("leve"));
  if (category === "heavy") return hasHeavy;
  if (category === "medium") return hasMedium;
  if (category === "light") return hasLight;
  return false;
}

function hasMartialWeaponProficiency(_char: Character, derived: DerivedCharacter): boolean {
  const entries = derived?.weaponProficiencies || [];
  return entries.some((e) => {
    const low = String(e).toLowerCase();
    return low.includes("martial") || low.includes("marcia");
  });
}

function matchesSingleRaceToken(token: string, race: Race): boolean | null {
  if (!race) return false;
  const base = String(race.baseName || race.name || "").toLowerCase();
  switch (token) {
    case "dragonborn": return base.includes("dragonborn");
    case "dwarf": return base.includes("dwarf") || base.includes("duergar");
    case "gnome": return base.includes("gnome");
    case "halfling": return base.includes("halfling");
    case "tiefling": return base.includes("tiefling");
    case "half-orc": return base.includes("half-orc");
    case "half-elf": return base.includes("half-elf");
    case "human": return /\bhuman\b/.test(base);
    case "elf":
      return !base.includes("half-elf") && (/\belf\b/.test(base) || base.includes("eladrin") || base.includes("shadar-kai"));
    case "small race": {
      const sizes = Array.isArray(race.size) ? race.size : [race.size];
      return sizes.some((s) => String(s || "").toUpperCase() === "S" || String(s || "").toLowerCase() === "small");
    }
    default:
      return null;
  }
}

export interface FeatPrerequisiteEvaluation {
  met: boolean | null;
  status: "met" | "unmet" | "unknown";
  text: string;
}

export function evaluateFeatPrerequisite(
  feat: Feat,
  char: Character,
  derived: DerivedCharacter
): FeatPrerequisiteEvaluation {
  const raw = String(feat?.prerequisite || "").trim();
  if (!raw) return { met: true, status: "met", text: "" };
  const low = raw.toLowerCase();

  if (/^(?:(?:str|dex|con|int|wis|cha)\s*\d+\+)(?:\s+or\s+(?:str|dex|con|int|wis|cha)\s*\d+\+)*$/i.test(raw)) {
    const parts = raw.split(/\s+or\s+/i);
    const met = parts.some((part) => {
      const m = part.trim().match(/^(str|dex|con|int|wis|cha)\s*(\d+)\+$/i);
      if (!m) return false;
      const ab = m[1].toLowerCase() as AbilityKey;
      const req = parseInt(m[2], 10);
      return (derived?.abilities?.[ab]?.total || 0) >= req;
    });
    return { met, status: met ? "met" : "unmet", text: raw };
  }

  const lvlMatch = raw.match(/^Level\s+(\d+)$/i);
  if (lvlMatch) {
    const reqLvl = parseInt(lvlMatch[1], 10);
    const met = (char?.level || 1) >= reqLvl;
    return { met, status: met ? "met" : "unmet", text: raw };
  }

  const classLevelMatches = [...raw.matchAll(/Level\s*\{\s*'level'\s*:\s*(\d+)\s*,\s*'class'\s*:\s*\{\s*'name'\s*:\s*'([^']+)'/gi)];
  if (classLevelMatches.length > 0) {
    const classes = derived?.classes || [];
    const met = classLevelMatches.some((m) => {
      const targetName = m[2].toLowerCase();
      const reqLvl = parseInt(m[1], 10);
      return classes.some((dc) => dc.cls.name.toLowerCase() === targetName && dc.level >= reqLvl);
    });
    return { met, status: met ? "met" : "unmet", text: raw };
  }

  if (low === "spellcasting or pact magic") {
    const met = Boolean(derived?.spellcasting?.enabled);
    return { met, status: met ? "met" : "unmet", text: raw };
  }

  if (low.startsWith("proficiency with ")) {
    if (low.includes("light armor")) {
      const met = hasArmorCategoryProficiency("light", char, derived);
      return { met, status: met ? "met" : "unmet", text: raw };
    }
    if (low.includes("medium armor")) {
      const met = hasArmorCategoryProficiency("medium", char, derived);
      return { met, status: met ? "met" : "unmet", text: raw };
    }
    if (low.includes("heavy armor")) {
      const met = hasArmorCategoryProficiency("heavy", char, derived);
      return { met, status: met ? "met" : "unmet", text: raw };
    }
    if (low.includes("martial weapon")) {
      const met = hasMartialWeaponProficiency(char, derived);
      return { met, status: met ? "met" : "unmet", text: raw };
    }
  }

  const raceTokens = low.split(/\s+or\s+/).map((t) => t.trim()).filter(Boolean);
  const knownRaceTokens = new Set(["dragonborn", "dwarf", "gnome", "halfling", "tiefling", "half-orc", "half-elf", "human", "elf", "small race"]);
  if (raceTokens.length > 0 && raceTokens.every((t) => knownRaceTokens.has(t))) {
    const candidateRaces = derived?.ancestryCulture?.enabled
      ? [
          derived.ancestryCulture.primaryAncestry,
          derived.ancestryCulture.secondaryAncestry,
        ].filter((r): r is Race => Boolean(r))
      : derived?.race
        ? [derived.race]
        : [];
    const met =
      candidateRaces.length > 0 &&
      raceTokens.some((t) => {
        if (t === "small race" && derived?.ancestryCulture?.enabled) {
          return derived.size === "S";
        }
        return candidateRaces.some((cr) => matchesSingleRaceToken(t, cr) === true);
      });
    return { met, status: met ? "met" : "unmet", text: raw };
  }

  return { met: null, status: "unknown", text: raw };
}

export function isStepCompleted(stepId: number, char: Character, derived: DerivedCharacter): boolean {
  switch (stepId) {
    case 1:
      return Boolean(char?.name && char.name.trim().length > 0);
    case 2:
      if (char?.ancestryCulture?.enabled) {
        const ac = derived?.ancestryCulture;
        return Boolean(
          derived?.race &&
            ac?.primaryAncestry &&
            (!char.ancestryCulture.isMixed || ac?.secondaryAncestry) &&
            ac?.cultureRace
        );
      }
      return Boolean(derived?.race);
    case 3:
      return Boolean(derived?.bg);
    case 4: {
      const derivedClasses = derived?.classes || [];
      if (derivedClasses.length === 0) return false;
      const charEntries = getCharacterClasses(char);

      const autoSkillSet = new Set([
        ...(derived.race?.skills?.fixed || []).map((s) => s.toLowerCase()),
        ...(char.raceSkillChoices || []).map((s) => s.toLowerCase()),
        ...(derived.bg?.skills?.fixed || []).map((s) => s.toLowerCase()),
      ]);

      for (const dc of derivedClasses) {
        if (dc.subclassUnlocked && !dc.subclass) return false;
        const entry = charEntries[dc.index];
        const { count: maxSkills, allowedSkills } = getClassSkillConfig(dc.cls, dc.isPrimary);
        if (maxSkills > 0) {
          const availableNonAutoCount = allowedSkills.filter((sk) => !autoSkillSet.has(sk.key)).length;
          const entrySkills =
            entry?.skillProficiencies && entry.skillProficiencies.length > 0
              ? entry.skillProficiencies
              : dc.isPrimary
                ? char.skillProficiencies || []
                : [];
          const pickedSkills = entrySkills.filter(
            (s) => allowedSkills.some((sk) => sk.key === s) && !autoSkillSet.has(s)
          );
          if (pickedSkills.length < Math.min(maxSkills, availableNonAutoCount)) return false;
        }
        // Inclui perícias já escolhidas desta classe como automáticas para classes seguintes não ficarem travadas
        const entrySkills =
          entry?.skillProficiencies && entry.skillProficiencies.length > 0
            ? entry.skillProficiencies
            : dc.isPrimary
              ? char.skillProficiencies || []
              : [];
        for (const s of entrySkills) autoSkillSet.add(s.toLowerCase());

        const asiMap =
          entry?.asiChoices && Object.keys(entry.asiChoices).length > 0
            ? entry.asiChoices
            : dc.isPrimary
              ? char.asiChoices || {}
              : {};
        for (const lvl of dc.unlockedAsiLevels) {
          const ch = asiMap[String(lvl)];
          if (!ch) return false;
          if (ch.type === "feat") {
            if (!ch.featId) return false;
            const feat = getFeatById(ch.featId);
            if (!feat) return false;
            if (feat.ability && Array.isArray(feat.ability.options) && feat.ability.options.length > 1 && !ch.featAbility) {
              return false;
            }
            if (feat.name === "Weapon Master") {
              const weapons = Array.isArray(ch.featWeapons) ? ch.featWeapons.filter(Boolean) : [];
              if (weapons.length < 4 || new Set(weapons).size < 4) return false;
            }
          } else {
            const mode = ch.asiMode || "2";
            if (mode === "1_1") {
              if (!ch.asiAb1 || !ch.asiAb2 || ch.asiAb1 === ch.asiAb2) return false;
            } else if (!ch.asiAb1) {
              return false;
            }
          }
        }
      }
      return true;
    }
    case 5: {
      const method = char?.abilityMethod || "pointbuy";
      if (method === "pointbuy") {
        return getPointBuySpent(char.baseAbilities) === 27;
      }
      if (method === "standard") {
        const vals = ABILITY_KEYS.map((k) => Number(char.standardAssignments?.[k]));
        return vals.every((v) => STANDARD_ARRAY.includes(v)) && new Set(vals).size === 6;
      }
      if (method === "roll") {
        if (!Array.isArray(char.rolledPool) || char.rolledPool.length < 6) return false;
        const picks = ABILITY_KEYS.map((k) => char.rolledAssignments?.[k]);
        if (picks.some((v) => v === null || v === undefined || (v as unknown) === "")) return false;
        const nums = picks.map((v) => Number(v));
        return nums.every((n) => Number.isInteger(n) && n >= 0 && n < char.rolledPool.length) && new Set(nums).size === 6;
      }
      return ABILITY_KEYS.every((k) => {
        const v = Number(char.baseAbilities?.[k]);
        return Number.isFinite(v) && v >= 3 && v <= 20;
      });
    }
    case 6: {
      const langSlots = getGrantedLanguageSlotCount(derived?.race, derived?.bg);
      const grantedLangs = Array.from({ length: langSlots }, (_, i) => char.languages?.[i] || "");
      if (grantedLangs.some((l) => !l)) return false;
      const allLangs = [...grantedLangs, ...(char.extraLanguages || [])].filter(Boolean);
      if (new Set(allLangs.map((l) => l.toLowerCase())).size !== allLangs.length) return false;

      const toolSlots = getGrantedToolChoices(derived?.classes?.length ? derived.classes : derived?.cls, derived?.bg);
      const grantedTools = toolSlots.map((_, i) => char.toolProficiencies?.[i] || "");
      if (grantedTools.some((t) => !t)) return false;
      const allTools = [...grantedTools, ...(char.extraTools || [])].filter(Boolean);
      if (new Set(allTools.map((t) => t.toLowerCase())).size !== allTools.length) return false;

      const masteryMax = derived?.weaponMastery?.maxCount || 0;
      if (masteryMax > 0) {
        const mSlots = Array.from({ length: masteryMax }, (_, i) => char.weaponMasteries?.[i] || "");
        if (mSlots.some((m) => !m) || new Set(mSlots).size !== mSlots.length) return false;
      }

      const expCfg = getExpertiseConfig(derived?.classes || []);
      if (expCfg.canExpertise) {
        const proficientCount = (derived?.skills?.list || []).filter((s) => s.proficient).length;
        if ((char.skillExpertise || []).length < Math.min(expCfg.maxExpertise, proficientCount)) return false;
      }
      return true;
    }
    case 7:
      return (char?.equipment || []).length > 0;
    case 8:
      return !derived?.spellcasting?.enabled || (char?.spells || []).length > 0;
    case 9:
      return Boolean(
        char?.notes?.personality ||
        char?.notes?.ideals ||
        char?.notes?.bonds ||
        char?.notes?.flaws ||
        char?.notes?.appearance ||
        char?.notes?.backstory
      );
    case 10:
      return Boolean(derived?.race && derived?.cls);
    default:
      return false;
  }
}

export const COIN_TO_CP: Record<keyof Currency, number> = { cp: 1, sp: 10, ep: 50, gp: 100, pp: 1000 };
const UNIT_TO_CP: Record<string, number> = {
  cp: 1, pc: 1,
  sp: 10,
  ep: 50, pe: 50,
  gp: 100, po: 100,
  pp: 1000, pl: 1000,
};

function normalizeCurrency(currency: Partial<Currency> | null | undefined): Currency {
  const out: Currency = { pp: 0, gp: 0, ep: 0, sp: 0, cp: 0 };
  (Object.keys(out) as Array<keyof Currency>).forEach((coin) => {
    out[coin] = Math.max(0, Math.floor(Number(currency?.[coin]) || 0));
  });
  return out;
}

function addDecomposedCoins(target: Currency, amountCp: number): Currency {
  let rem = Math.max(0, Math.floor(Number(amountCp) || 0));
  if (rem <= 0) return target;
  const gp = Math.floor(rem / 100);
  rem %= 100;
  const sp = Math.floor(rem / 10);
  const cp = rem % 10;
  target.gp += gp;
  target.sp += sp;
  target.cp += cp;
  return target;
}

export function parseItemCostCp(valueStr: string | null | undefined): number | null {
  if (valueStr == null) return null;
  const match = String(valueStr).match(/^\s*([\d.,]+)\s*(cp|sp|ep|gp|pp|pc|pe|po|pl)\s*$/i);
  if (!match) return null;
  const amount = Number(match[1].replace(",", "."));
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const mult = UNIT_TO_CP[match[2].toLowerCase()];
  if (!mult) return null;
  return Math.max(1, Math.round(amount * mult));
}

export function getTotalCurrencyCp(currency: Partial<Currency> | null | undefined): number {
  const norm = normalizeCurrency(currency);
  return (
    norm.pp * COIN_TO_CP.pp +
    norm.gp * COIN_TO_CP.gp +
    norm.ep * COIN_TO_CP.ep +
    norm.sp * COIN_TO_CP.sp +
    norm.cp * COIN_TO_CP.cp
  );
}

export function formatCpAsCoins(totalCp: number): string {
  let rem = Math.max(0, Math.floor(Number(totalCp) || 0));
  if (rem === 0) return "0 gp";
  const gp = Math.floor(rem / 100);
  rem %= 100;
  const sp = Math.floor(rem / 10);
  const cp = rem % 10;
  const parts: string[] = [];
  if (gp > 0) parts.push(`${gp.toLocaleString("pt-BR")} gp`);
  if (sp > 0) parts.push(`${sp} sp`);
  if (cp > 0) parts.push(`${cp} cp`);
  return parts.join(", ");
}

export function deductCurrencyCp(
  currency: Partial<Currency> | null | undefined,
  costCp: number
): { ok: true; currency: Currency } | { ok: false; missingCp: number } {
  const cost = Math.max(0, Math.floor(Number(costCp) || 0));
  const next = normalizeCurrency(currency);
  const totalCp = getTotalCurrencyCp(next);
  if (cost > totalCp) {
    return { ok: false, missingCp: cost - totalCp };
  }
  let remaining = cost;
  (["pp", "gp", "ep", "sp", "cp"] as const).forEach((coin) => {
    const unitVal = COIN_TO_CP[coin];
    if (remaining >= unitVal && next[coin] > 0) {
      const take = Math.min(next[coin], Math.floor(remaining / unitVal));
      next[coin] -= take;
      remaining -= take * unitVal;
    }
  });
  if (remaining > 0) {
    for (const coin of ["cp", "sp", "ep", "gp", "pp"] as const) {
      if (next[coin] > 0) {
        next[coin] -= 1;
        const change = COIN_TO_CP[coin] - remaining;
        addDecomposedCoins(next, change);
        remaining = 0;
        break;
      }
    }
  }
  return { ok: true, currency: next };
}

export function addCurrencyCp(currency: Partial<Currency> | null | undefined, amountCp: number): Currency {
  const next = normalizeCurrency(currency);
  return addDecomposedCoins(next, amountCp);
}

const CONSUMABLE_ITEM_TYPES = new Set(["potion", "scroll", "ammunition"]);

const RARITY_SUGGESTED_PRICING: Record<
  string,
  { gp: number; range: string; consumableGp: number; consumableRange: string }
> = {
  common: { gp: 100, range: "50–100 gp", consumableGp: 50, consumableRange: "25–50 gp" },
  uncommon: { gp: 500, range: "101–500 gp", consumableGp: 250, consumableRange: "50–250 gp" },
  rare: { gp: 5000, range: "501–5.000 gp", consumableGp: 2500, consumableRange: "250–2.500 gp" },
  "very rare": {
    gp: 50000,
    range: "5.001–50.000 gp",
    consumableGp: 25000,
    consumableRange: "2.500–25.000 gp",
  },
  legendary: {
    gp: 100000,
    range: "50.001+ gp",
    consumableGp: 50000,
    consumableRange: "25.000+ gp",
  },
};

export interface ItemPricingInfo {
  kind: "official" | "suggested" | "priceless" | "none";
  costCp: number | null;
  label: string;
  range: string | null;
  source: "official" | "dmg-xge" | "reference" | null;
  isConsumableDiscount: boolean;
}

export function isConsumableMagicItem(item: Pick<Item, "type">): boolean {
  const normalizedType = (item.type || "").trim().toLowerCase();
  return CONSUMABLE_ITEM_TYPES.has(normalizedType);
}

export function getItemPricingInfo(
  item: Pick<
    Item,
    "value" | "rarity" | "type" | "suggestedValue" | "suggestedValueCp" | "priceRange" | "priceSource"
  >
): ItemPricingInfo {
  const officialCp = parseItemCostCp(item.value);
  if (officialCp !== null) {
    return {
      kind: "official",
      costCp: officialCp,
      label: item.value || formatCpAsCoins(officialCp),
      range: null,
      source: "official",
      isConsumableDiscount: false,
    };
  }

  const rarity = (item.rarity || "none").trim().toLowerCase();
  const isConsumable = isConsumableMagicItem(item) && rarity in RARITY_SUGGESTED_PRICING;

  if (typeof item.suggestedValueCp === "number" && item.suggestedValueCp > 0) {
    return {
      kind: "suggested",
      costCp: item.suggestedValueCp,
      label: item.suggestedValue || formatCpAsCoins(item.suggestedValueCp),
      range: item.priceRange || null,
      source: item.priceSource || "dmg-xge",
      isConsumableDiscount: isConsumable,
    };
  }

  const tier = RARITY_SUGGESTED_PRICING[rarity];
  if (tier) {
    const gp = isConsumable ? tier.consumableGp : tier.gp;
    const range = isConsumable ? tier.consumableRange : tier.range;
    return {
      kind: "suggested",
      costCp: gp * 100,
      label: `${gp.toLocaleString("pt-BR")} gp`,
      range,
      source: "dmg-xge",
      isConsumableDiscount: isConsumable,
    };
  }

  if (rarity === "artifact") {
    return {
      kind: "priceless",
      costCp: null,
      label: "Inestimável",
      range: null,
      source: null,
      isConsumableDiscount: false,
    };
  }

  return {
    kind: "none",
    costCp: null,
    label: "Sem preço",
    range: null,
    source: null,
    isConsumableDiscount: false,
  };
}

export function parseFlexiblePriceCp(
  input: string | number | null | undefined,
  defaultUnit: "cp" | "sp" | "ep" | "gp" | "pp" = "gp"
): number | null {
  if (input == null) return null;
  const raw = String(input).trim();
  if (!raw) return null;
  const withUnit = parseItemCostCp(raw);
  if (withUnit !== null) return withUnit;
  const num = Number(raw.replace(",", "."));
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.max(1, Math.round(num * COIN_TO_CP[defaultUnit]));
}
