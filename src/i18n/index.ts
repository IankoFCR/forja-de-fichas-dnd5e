import type {
  Background,
  ClassChoiceGroup,
  ClassChoiceOption,
  ClassDef,
  Feat,
  LangCode,
  NamedText,
  Race,
  Spell,
  SubclassChoiceGroup,
  SubclassChoiceOption,
  SubclassDef,
  UnlockedFeature,
} from "../types/dnd";
import raceTraitsData from "./data/race-traits.json";
import classFeaturesData from "./data/class-features.json";
import subclassFeaturesData from "./data/subclass-features.json";
import classChoicesData from "./data/class-choices.json";
import subclassChoicesData from "./data/subclass-choices.json";
import featsData from "./data/feats.json";

export interface TranslationEntry {
  name?: string;
  text?: string;
  prerequisite?: string;
  description?: string;
  time?: string;
  range?: string;
  components?: string;
  duration?: string;
}

const raceTraitsMap = raceTraitsData as Record<string, { name: string; text: string }>;
const classFeaturesMap = classFeaturesData as Record<string, { name: string; text: string }>;
const subclassFeaturesMap = subclassFeaturesData as Record<string, { name: string; text: string }>;
const classChoicesMap = classChoicesData as {
  groups: Record<string, { name: string; description?: string }>;
  options: Record<string, { name: string; text: string }>;
};
const subclassChoicesMap = subclassChoicesData as {
  groups: Record<string, { name: string; description?: string }>;
  options: Record<string, { name: string; text: string }>;
};
const featsMap = featsData as Record<string, { name?: string; prerequisite?: string; description?: string }>;

let itemsMap: Record<string, { name?: string; description?: string }> | null = null;
let spellsMap: Record<string, {
  name?: string;
  time?: string;
  range?: string;
  components?: string;
  duration?: string;
  description?: string;
}> | null = null;

export function setItemsTranslations(
  map: Record<string, { name?: string; description?: string }>
): void {
  itemsMap = map;
}

export function setSpellsTranslations(
  map: Record<string, {
    name?: string;
    time?: string;
    range?: string;
    components?: string;
    duration?: string;
    description?: string;
  }>
): void {
  spellsMap = map;
}

const LANG_STORAGE_KEY = "dnd5e_lang_v1";

let currentLang: LangCode = "pt";
try {
  if (typeof localStorage !== "undefined") {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === "en" || saved === "pt") currentLang = saved;
  }
} catch {
  // Ignore storage error
}

export function getLang(): LangCode {
  return currentLang;
}

export function setLang(lang: LangCode): LangCode {
  currentLang = lang === "en" ? "en" : "pt";
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(LANG_STORAGE_KEY, currentLang);
    }
  } catch {
    // Ignore storage error
  }
  return currentLang;
}

export function toggleLang(): LangCode {
  return setLang(currentLang === "pt" ? "en" : "pt");
}

export function isPt(): boolean {
  return currentLang === "pt";
}

// --- 130 Raças ---
export const PT_RACES: Record<string, string> = {
  "Aarakocra": "Aarakocra",
  "Aasimar": "Aasimar",
  "Aasimar (Fallen)": "Aasimar (Caído)",
  "Aasimar (Protector)": "Aasimar (Protetor)",
  "Aasimar (Scourge)": "Aasimar (Flagelo)",
  "Aasimar; Necrotic Shroud": "Aasimar; Mortalha Necrótica",
  "Aasimar; Radiant Consumption": "Aasimar; Consumo Radiante",
  "Amphibian": "Anfíbio",
  "Amphibian (Axylotl)": "Anfíbio (Axalote)",
  "Amphibian (Brekkek)": "Anfíbio (Brekkek)",
  "Amphibian (Salamander)": "Anfíbio (Salamandra)",
  "Aasimar; Radiant Soul": "Aasimar; Alma Radiante",
  "Astral Elf": "Elfo Astral",
  "Autognome": "Autognomo",
  "Bugbear": "Bugbear",
  "Bullywug": "Bullywug",
  "Centaur": "Centauro",
  "Changeling": "Transmorfo (Changeling)",
  "Custom Lineage": "Linhagem Personalizada",
  "Custom Lineage; Darkvision": "Linhagem Personalizada; Visão no Escuro",
  "Custom Lineage; Skill Proficiency": "Linhagem Personalizada; Proficiência em Perícia",
  "Deep Gnome": "Gnomo das Profundezas",
  "Dhampir": "Dampiro",
  "Dragonborn": "Draconato",
  "Dragonborn (Black)": "Draconato (Negro)",
  "Dragonborn (Blue)": "Draconato (Azul)",
  "Dragonborn (Brass)": "Draconato (Latão)",
  "Dragonborn (Bronze)": "Draconato (Bronze)",
  "Dragonborn (Copper)": "Draconato (Cobre)",
  "Dragonborn (Gold)": "Draconato (Ouro)",
  "Dragonborn (Green)": "Draconato (Verde)",
  "Dragonborn (Red)": "Draconato (Vermelho)",
  "Dragonborn (Silver)": "Draconato (Prata)",
  "Dragonborn (White)": "Draconato (Branco)",
  "Dragonborn (Chromatic)": "Draconato (Cromático)",
  "Dragonborn (Chromatic; Black)": "Draconato (Cromático; Negro)",
  "Dragonborn (Chromatic; Blue)": "Draconato (Cromático; Azul)",
  "Dragonborn (Chromatic; Green)": "Draconato (Cromático; Verde)",
  "Dragonborn (Chromatic; Red)": "Draconato (Cromático; Vermelho)",
  "Dragonborn (Chromatic; White)": "Draconato (Cromático; Branco)",
  "Dragonborn (Draconblood)": "Draconato (Sangue Dracônico)",
  "Dragonborn (Draconblood; Black)": "Draconato (Sangue Dracônico; Negro)",
  "Dragonborn (Draconblood; Blue)": "Draconato (Sangue Dracônico; Azul)",
  "Dragonborn (Draconblood; Brass)": "Draconato (Sangue Dracônico; Latão)",
  "Dragonborn (Draconblood; Bronze)": "Draconato (Sangue Dracônico; Bronze)",
  "Dragonborn (Draconblood; Copper)": "Draconato (Sangue Dracônico; Cobre)",
  "Dragonborn (Draconblood; Gold)": "Draconato (Sangue Dracônico; Ouro)",
  "Dragonborn (Draconblood; Green)": "Draconato (Sangue Dracônico; Verde)",
  "Dragonborn (Draconblood; Red)": "Draconato (Sangue Dracônico; Vermelho)",
  "Dragonborn (Draconblood; Silver)": "Draconato (Sangue Dracônico; Prata)",
  "Dragonborn (Draconblood; White)": "Draconato (Sangue Dracônico; Branco)",
  "Dragonborn (Gem)": "Draconato (Gema)",
  "Dragonborn (Gem; Amethyst)": "Draconato (Gema; Ametista)",
  "Dragonborn (Gem; Crystal)": "Draconato (Gema; Cristal)",
  "Dragonborn (Gem; Emerald)": "Draconato (Gema; Esmeralda)",
  "Dragonborn (Gem; Sapphire)": "Draconato (Gema; Safira)",
  "Dragonborn (Gem; Topaz)": "Draconato (Gema; Topázio)",
  "Dragonborn (Metallic)": "Draconato (Metálico)",
  "Dragonborn (Metallic; Brass)": "Draconato (Metálico; Latão)",
  "Dragonborn (Metallic; Bronze)": "Draconato (Metálico; Bronze)",
  "Dragonborn (Metallic; Copper)": "Draconato (Metálico; Cobre)",
  "Dragonborn (Metallic; Gold)": "Draconato (Metálico; Ouro)",
  "Dragonborn (Metallic; Silver)": "Draconato (Metálico; Prata)",
  "Dragonborn (Ravenite)": "Draconato (Ravenita)",
  "Dragonborn (Ravenite; Black)": "Draconato (Ravenita; Negro)",
  "Dragonborn (Ravenite; Blue)": "Draconato (Ravenita; Azul)",
  "Dragonborn (Ravenite; Brass)": "Draconato (Ravenita; Latão)",
  "Dragonborn (Ravenite; Bronze)": "Draconato (Ravenita; Bronze)",
  "Dragonborn (Ravenite; Copper)": "Draconato (Ravenita; Cobre)",
  "Dragonborn (Ravenite; Gold)": "Draconato (Ravenita; Ouro)",
  "Dragonborn (Ravenite; Green)": "Draconato (Ravenita; Verde)",
  "Dragonborn (Ravenite; Red)": "Draconato (Ravenita; Vermelho)",
  "Dragonborn (Ravenite; Silver)": "Draconato (Ravenita; Prata)",
  "Dragonborn (Ravenite; White)": "Draconato (Ravenita; Branco)",
  "Duergar": "Duergar",
  "Dwarf": "Anão",
  "Dwarf (Duergar)": "Anão (Duergar)",
  "Dwarf (Hill)": "Anão (Anão da Colina)",
  "Dwarf (Mark of Warding)": "Anão (Marca da Proteção)",
  "Dwarf (Mountain)": "Anão (Anão da Montanha)",
  "Eladrin": "Eladrin",
  "Elf": "Elfo",
  "Elf (Drow)": "Elfo (Drow / Negro)",
  "Elf (Eladrin)": "Elfo (Eladrin)",
  "Elf (High)": "Elfo (Alto Elfo)",
  "Elf (Mark of Shadow)": "Elfo (Marca das Sombras)",
  "Elf (Pallid)": "Elfo (Pálido)",
  "Elf (Sea)": "Elfo (Elfo do Mar)",
  "Elf (Shadar-kai)": "Elfo (Shadar-kai)",
  "Elf (Wood)": "Elfo (Elfo da Floresta)",
  "Fairy": "Fada",
  "Firbolg": "Firbolg",
  "Genasi": "Genasi",
  "Genasi (Air)": "Genasi (Ar)",
  "Genasi (Earth)": "Genasi (Terra)",
  "Genasi (Fire)": "Genasi (Fogo)",
  "Genasi (Water)": "Genasi (Água)",
  "Giff": "Giff",
  "Gith": "Gith",
  "Gith (Githyanki)": "Gith (Githyanki)",
  "Gith (Githzerai)": "Gith (Githzerai)",
  "Githyanki": "Githyanki",
  "Githzerai": "Githzerai",
  "Gnoll": "Gnoll",
  "Gnome": "Gnomo",
  "Gnome (Deep)": "Gnomo (das Profundezas)",
  "Gnome (Deep/Svirfneblin)": "Gnomo (das Profundezas / Svirfneblin)",
  "Gnome (Forest)": "Gnomo (Gnomo da Floresta)",
  "Gnome (Mark of Scribing)": "Gnomo (Marca da Escriba)",
  "Gnome (Rock)": "Gnomo (Gnomo das Rochas)",
  "Goblin": "Goblin",
  "Goliath": "Golias",
  "Grimlock": "Grimlock",
  "Grung": "Grung",
  "Hadozee": "Hadozee",
  "Half-Elf": "Meio-Elfo",
  "Half-Elf (Variant; Aquatic Elf Descent)": "Meio-Elfo (Variante; Descendência Elfo Aquático)",
  "Half-Elf (Variant; Aquatic Elf Descent; Skill Versatility)": "Meio-Elfo (Variante; Elfo Aquático; Versatilidade em Perícias)",
  "Half-Elf (Variant; Aquatic Elf Descent; Swim Speed)": "Meio-Elfo (Variante; Elfo Aquático; Deslocamento de Natação)",
  "Half-Elf (Variant; Drow Descent)": "Meio-Elfo (Variante; Descendência Drow)",
  "Half-Elf (Variant; Drow Descent; Drow Magic)": "Meio-Elfo (Variante; Descendência Drow; Magia Drow)",
  "Half-Elf (Variant; Drow Descent; Skill Versatility)": "Meio-Elfo (Variante; Descendência Drow; Versatilidade em Perícias)",
  "Half-Elf (Variant; Mark of Detection)": "Meio-Elfo (Variante; Marca da Detecção)",
  "Half-Elf (Variant; Mark of Storm)": "Meio-Elfo (Variante; Marca da Tempestade)",
  "Half-Elf (Variant; Moon Elf or Sun Elf Descent)": "Meio-Elfo (Variante; Descendência Elfo da Lua ou do Sol)",
  "Half-Elf (Variant; Moon Elf or Sun Elf Descent; Cantrip)": "Meio-Elfo (Variante; Elfo da Lua/Sol; Truque)",
  "Half-Elf (Variant; Moon Elf or Sun Elf Descent; Elf Weapon Training)": "Meio-Elfo (Variante; Elfo da Lua/Sol; Treinamento Élfico com Armas)",
  "Half-Elf (Variant; Moon Elf or Sun Elf Descent; Skill Versatility)": "Meio-Elfo (Variante; Elfo da Lua/Sol; Versatilidade em Perícias)",
  "Half-Elf (Variant; Wood Elf Descent)": "Meio-Elfo (Variante; Descendência Elfo da Floresta)",
  "Half-Elf (Variant; Wood Elf Descent; Elf Weapon Training)": "Meio-Elfo (Variante; Elfo da Floresta; Treinamento Élfico com Armas)",
  "Half-Elf (Variant; Wood Elf Descent; Fleet of Foot)": "Meio-Elfo (Variante; Elfo da Floresta; Pés Ligeiros)",
  "Half-Elf (Variant; Wood Elf Descent; Mask of the Wild)": "Meio-Elfo (Variante; Elfo da Floresta; Máscara da Natureza)",
  "Half-Elf (Variant; Wood Elf Descent; Skill Versatility)": "Meio-Elfo (Variante; Elfo da Floresta; Versatilidade em Perícias)",
  "Half-Orc": "Meio-Orc",
  "Half-Orc (Variant; Mark of Finding)": "Meio-Orc (Variante; Marca da Descoberta)",
  "Halfling": "Halfling",
  "Halfling (Ghostwise)": "Halfling (Sábio-Fantasma)",
  "Halfling (Lightfoot)": "Halfling (Pés-Leves)",
  "Halfling (Lotusden)": "Halfling (Toca de Lótus)",
  "Halfling (Mark of Healing)": "Halfling (Marca da Cura)",
  "Halfling (Mark of Hospitality)": "Halfling (Marca da Hospitalidade)",
  "Halfling (Stout)": "Halfling (Robusto)",
  "Harengon": "Harengon",
  "Hexblood": "Sangue-Bruxo (Hexblood)",
  "Hobgoblin": "Hobgoblin",
  "Human": "Humano",
  "Human (Mark of Handling)": "Humano (Marca do Manejo)",
  "Human (Mark of Making)": "Humano (Marca da Criação)",
  "Human (Mark of Passage)": "Humano (Marca da Passagem)",
  "Human (Mark of Sentinel)": "Humano (Marca da Sentinela)",
  "Human (Variant)": "Humano (Variante)",
  "Human (Variant; Mark of Finding)": "Humano (Variante; Marca da Descoberta)",
  "Kalashtar": "Kalashtar",
  "Kender": "Kender",
  "Kenku": "Kenku",
  "Kobold": "Kobold",
  "Kobold; Craftiness": "Kobold; Astúcia",
  "Kobold; Defiance": "Kobold; Desafio",
  "Kobold; Draconic Sorcery": "Kobold; Feitiçaria Dracônica",
  "Kuo-Toa": "Kuo-Toa",
  "Leonin": "Leonino",
  "Lizardfolk": "Povo-Lagarto",
  "Loxodon": "Loxodonte",
  "Merfolk": "Sirenídeo (Merfolk)",
  "Minotaur": "Minotauro",
  "Orc": "Orc",
  "Owlin": "Corujin (Owlin)",
  "Plasmoid": "Plasmoide",
  "Ratfolk": "Ratfolk (Povo-Rato)",
  "Reborn": "Renascido",
  "Satyr": "Sátiro",
  "Sea Elf": "Elfo do Mar",
  "Shadar-Kai": "Shadar-Kai",
  "Shifter": "Morfo (Shifter)",
  "Shifter (Beasthide)": "Morfo (Couro-Fera)",
  "Shifter (Longtooth)": "Morfo (Dente-Longo)",
  "Shifter (Swiftstride)": "Morfo (Passo-Veloz)",
  "Shifter (Wildhunt)": "Morfo (Caça-Selvagem)",
  "Shifter; Beasthide": "Morfo; Couro-Fera",
  "Shifter; Longtooth": "Morfo; Dente-Longo",
  "Shifter; Swiftstride": "Morfo; Passo-Veloz",
  "Shifter; Wildhunt": "Morfo; Caça-Selvagem",
  "Simic Hybrid": "Híbrido Simic",
  "Skeleton": "Esqueleto",
  "Tabaxi": "Tabaxi",
  "Thri-kreen": "Thri-kreen",
  "Tiefling": "Tiefling",
  "Tiefling (Asmodeus)": "Tiefling (Asmodeus)",
  "Tiefling (Baalzebul)": "Tiefling (Baalzebul)",
  "Tiefling (Dispater)": "Tiefling (Dispater)",
  "Tiefling (Fierna)": "Tiefling (Fierna)",
  "Tiefling (Glasya)": "Tiefling (Glasya)",
  "Tiefling (Levistus)": "Tiefling (Levistus)",
  "Tiefling (Mammon)": "Tiefling (Mammon)",
  "Tiefling (Mephistopheles)": "Tiefling (Mefistófeles)",
  "Tiefling (Variant; Devil's Tongue)": "Tiefling (Variante; Língua Diabólica)",
  "Tiefling (Variant; Hellfire)": "Tiefling (Variante; Fogo Infernal)",
  "Tiefling (Variant; Infernal Legacy)": "Tiefling (Variante; Legado Infernal)",
  "Tiefling (Variant; Winged)": "Tiefling (Variante; Alado)",
  "Tiefling (Zariel)": "Tiefling (Zariel)",
  "Tortle": "Tortle",
  "Triton": "Tritão",
  "Troglodyte": "Troglodita",
  "Vedalken": "Vedalken",
  "Verdan": "Verdan",
  "Warforged": "Forjado Bélico (Warforged)",
  "Yuan-ti": "Yuan-ti",
  "Yuan-Ti": "Yuan-Ti",
  "Yuan-ti Pureblood": "Yuan-ti Puro-Sangue",
  "Zombie": "Zumbi",
};

// --- 14 Classes ---
export const PT_CLASSES: Record<string, string> = {
  "Artificer": "Artífice",
  "Barbarian": "Bárbaro",
  "Bard": "Bardo",
  "Blood Hunter": "Caçador de Sangue",
  "Cleric": "Clérigo",
  "Druid": "Druida",
  "Fighter": "Guerreiro",
  "Monk": "Monge",
  "Paladin": "Paladino",
  "Ranger": "Patrulheiro",
  "Rogue": "Ladino",
  "Sorcerer": "Feiticeiro",
  "Warlock": "Bruxo",
  "Wizard": "Mago",
};

// --- 123 Subclasses ---
export const PT_SUBCLASSES: Record<string, string> = {
  "Aberrant Mind": "Mente Aberrante",
  "Alchemist": "Alquimista",
  "Arcana Domain": "Domínio da Arcana",
  "Arcane Archer": "Arqueiro Arcano",
  "Arcane Trickster": "Trapaceiro Arcano",
  "Armorer": "Armeiro",
  "Artillerist": "Artilheiro",
  "Assassin": "Assassino",
  "Battle Master": "Mestre de Batalha",
  "Battle Smith": "Ferreiro de Batalha",
  "Beast Master": "Mestre das Feras",
  "Bladesinging": "Cantor da Lâmina",
  "Cavalier": "Cavaleiro",
  "Champion": "Campeão",
  "Chronurgy Magic": "Magia da Cronurgia",
  "Circle of Dreams": "Círculo dos Sonhos",
  "Circle of Spores": "Círculo dos Esporos",
  "Circle of Stars": "Círculo das Estrelas",
  "Circle of Wildfire": "Círculo do Fogo Selvagem",
  "Circle of the Land": "Círculo da Terra",
  "Circle of the Moon": "Círculo da Lua",
  "Circle of the Shepherd": "Círculo do Pastor",
  "Clockwork Soul": "Alma Mecânica",
  "College of Creation": "Colégio da Criação",
  "College of Eloquence": "Colégio da Eloquência",
  "College of Glamour": "Colégio do Glamour",
  "College of Lore": "Colégio do Conhecimento",
  "College of Spirits": "Colégio dos Espíritos",
  "College of Swords": "Colégio das Espadas",
  "College of Valor": "Colégio da Bravura",
  "College of Whispers": "Colégio dos Sussurros",
  "Death Domain": "Domínio da Morte",
  "Divine Soul": "Alma Divina",
  "Draconic Bloodline": "Linhagem Dracônica",
  "Drakewarden": "Guardião do Draco",
  "Echo Knight": "Cavaleiro do Eco",
  "Eldritch Knight": "Cavaleiro Arcano",
  "Fey Wanderer": "Andarilho Feérico",
  "Forge Domain": "Domínio da Forja",
  "Gloom Stalker": "Perseguidor das Sombras",
  "Grave Domain": "Domínio da Sepultura",
  "Graviturgy Magic": "Magia da Graviturgia",
  "Gunslinger": "Pistoleiro (Gunslinger)",
  "Horizon Walker": "Andarilho do Horizonte",
  "Hunter": "Caçador",
  "Inquisitive": "Inquisitivo",
  "Knowledge Domain": "Domínio do Conhecimento",
  "Life Domain": "Domínio da Vida",
  "Light Domain": "Domínio da Luz",
  "Lunar Sorcery": "Feitiçaria Lunar",
  "Mastermind": "Mentor (Mastermind)",
  "Monster Slayer": "Matador de Monstros",
  "Nature Domain": "Domínio da Natureza",
  "Oath of Conquest": "Juramento da Conquista",
  "Oath of Devotion": "Juramento da Devoção",
  "Oath of Glory": "Juramento da Glória",
  "Oath of Redemption": "Juramento da Redenção",
  "Oath of Vengeance": "Juramento da Vingança",
  "Oath of the Ancients": "Juramento dos Anciões",
  "Oath of the Crown": "Juramento da Coroa",
  "Oath of the Watchers": "Juramento dos Vigilantes",
  "Oathbreaker": "Quebra-Juramento",
  "Order Domain": "Domínio da Ordem",
  "Order of Scribes": "Ordem dos Escribas",
  "Order of the Ghostslayer": "Ordem do Matador de Fantasmas",
  "Order of the Lycan": "Ordem do Licano",
  "Order of the Mutant": "Ordem do Mutante",
  "Order of the Profane Soul": "Ordem da Alma Profana",
  "Path of Wild Magic": "Caminho da Magia Selvagem",
  "Path of the Ancestral Guardian": "Caminho do Guardião Ancestral",
  "Path of the Battlerager": "Caminho do Furioso de Batalha",
  "Path of the Beast": "Caminho da Fera",
  "Path of the Berserker": "Caminho do Furioso",
  "Path of the Giant": "Caminho do Gigante",
  "Path of the Storm Herald": "Caminho do Arauto da Tempestade",
  "Path of the Totem Warrior": "Caminho do Guerreiro Totêmico",
  "Path of the Zealot": "Caminho do Fanático",
  "Peace Domain": "Domínio da Paz",
  "Phantom": "Fantasma",
  "Psi Warrior": "Guerreiro Psiônico",
  "Purple Dragon Knight (Banneret)": "Cavaleiro do Dragão Púrpura (Porta-Estandarte)",
  "Rune Knight": "Cavaleiro Rúnico",
  "Samurai": "Samurai",
  "School of Abjuration": "Escola de Abjuração",
  "School of Conjuration": "Escola de Conjuração",
  "School of Divination": "Escola de Adivinhação",
  "School of Enchantment": "Escola de Encantamento",
  "School of Evocation": "Escola de Evocação",
  "School of Illusion": "Escola de Ilusão",
  "School of Necromancy": "Escola de Necromancia",
  "School of Transmutation": "Escola de Transmutação",
  "Scout": "Batedor",
  "Shadow Magic": "Magia das Sombras",
  "Soulknife": "Lâmina da Alma",
  "Storm Sorcery": "Feitiçaria da Tempestade",
  "Swarmkeeper": "Guardião do Enxame",
  "Swashbuckler": "Espadachim (Swashbuckler)",
  "Tempest Domain": "Domínio da Tempestade",
  "The Archfey": "A Arquifada",
  "The Celestial": "O Celestial",
  "The Fathomless": "O Insondável",
  "The Fiend": "O Corruptor",
  "The Genie": "O Gênio",
  "The Great Old One": "O Grande Antigo",
  "The Hexblade": "A Lâmina Maldita",
  "The Undead": "O Morto-Vivo",
  "The Undying": "O Imortal",
  "Thief": "Ladrão",
  "Trickery Domain": "Domínio da Enganação",
  "Twilight Domain": "Domínio do Crepúsculo",
  "War Domain": "Domínio da Guerra",
  "War Magic": "Magia de Guerra",
  "Way of Mercy": "Caminho da Misericórdia",
  "Way of Shadow": "Caminho das Sombras",
  "Way of the Ascendant Dragon": "Caminho do Dragão Ascendente",
  "Way of the Astral Self": "Caminho do Eu Astral",
  "Way of the Drunken Master": "Caminho do Mestre Bêbado",
  "Way of the Four Elements": "Caminho dos Quatro Elementos",
  "Way of the Kensei": "Caminho do Kensei",
  "Way of the Long Death": "Caminho da Longa Morte",
  "Way of the Open Hand": "Caminho da Mão Aberta",
  "Way of the Sun Soul": "Caminho da Alma Solar",
  "Wild Magic": "Magia Selvagem",
};

// --- 96 Antecedentes ---
export const PT_BACKGROUNDS: Record<string, string> = {
  "Acolyte": "Acólito",
  "Anthropologist": "Antropólogo",
  "Archaeologist": "Arqueólogo",
  "Astral Drifter": "Andarilho Astral",
  "Athlete": "Atleta",
  "Augen Trust (Spy)": "Augen Trust (Espião)",
  "Azorius Functionary": "Funcionário Azorius",
  "Baldur's Gate Acolyte": "Acólito de Portal de Baldur",
  "Baldur's Gate Charlatan": "Charlatão de Portal de Baldur",
  "Baldur's Gate Criminal": "Criminoso de Portal de Baldur",
  "Baldur's Gate Entertainer": "Artista de Portal de Baldur",
  "Baldur's Gate Folk Hero": "Herói do Povo de Portal de Baldur",
  "Baldur's Gate Guild Artisan": "Artesão de Guilda de Portal de Baldur",
  "Baldur's Gate Hermit": "Eremita de Portal de Baldur",
  "Baldur's Gate Noble": "Nobre de Portal de Baldur",
  "Baldur's Gate Outlander": "Forasteiro de Portal de Baldur",
  "Baldur's Gate Sage": "Sábio de Portal de Baldur",
  "Baldur's Gate Sailor": "Marinheiro de Portal de Baldur",
  "Baldur's Gate Soldier": "Soldado de Portal de Baldur",
  "Baldur's Gate Urchin": "Órfão de Portal de Baldur",
  "Boros Legionnaire": "Legionario Boros",
  "Celebrity Adventurer's Scion": "Herdeiro de Aventureiro Célebre",
  "Charlatan": "Charlatão",
  "City Watch": "Guarda da Cidade",
  "Clan Crafter": "Artesão de Clã",
  "Cloistered Scholar": "Erudito Enclausurado",
  "Cobalt Scholar (Sage)": "Erudito Cobalto (Sábio)",
  "Courtier": "Cortesão",
  "Criminal": "Criminoso",
  "Custom Background": "Antecedente Personalizado",
  "Dimir Operative": "Agente Dimir",
  "Entertainer": "Artista",
  "Faceless": "Sem-Rosto",
  "Faction Agent": "Agente de Facção",
  "Failed Merchant": "Mercador Arruinado",
  "Far Traveler": "Viajante Distante",
  "Feylost": "Perdido nas Fadas",
  "Fisher": "Pescador",
  "Folk Hero": "Herói do Povo",
  "Gambler": "Apostador",
  "Gate Warden": "Guardião do Portal",
  "Giant Foundling": "Enjeitado dos Gigantes",
  "Golgari Agent": "Agente Golgari",
  "Grinner": "Sorridente (Grinner)",
  "Gruul Anarch": "Anarquista Gruul",
  "Guild Artisan": "Artesão de Guilda",
  "Haunted One": "Assombrado",
  "Hermit": "Eremita",
  "House Agent": "Agente de Casa",
  "Inheritor": "Herdeiro",
  "Investigator": "Investigador",
  "Izzet Engineer": "Engenheiro Izzet",
  "Knight of Solamnia": "Cavaleiro de Solamnia",
  "Knight of the Order": "Cavaleiro da Ordem",
  "Lorehold Student": "Estudante de Lorehold",
  "Luxonborn (Acolyte)": "Nascido do Luxon (Acólito)",
  "Mage of High Sorcery": "Mago da Alta Feitiçaria",
  "Marine": "Fuzileiro Naval",
  "Mercenary Veteran": "Veterano Mercenário",
  "Myriad Operative (Criminal)": "Agente da Miríade (Criminoso)",
  "Noble": "Nobre",
  "Orzhov Representative": "Representante Orzhov",
  "Outlander": "Forasteiro",
  "Plaintiff": "Querelante",
  "Planar Philosopher": "Filósofo Planar",
  "Prismari Student": "Estudante de Prismari",
  "Quandrix Student": "Estudante de Quandrix",
  "Rakdos Cultist": "Cultista Rakdos",
  "Revelry Pirate (Sailor)": "Pirata do Deleite (Marinheiro)",
  "Rewarded": "Recompensado",
  "Rival Intern": "Estagiário Rival",
  "Ruined": "Arruinado",
  "Rune Carver": "Entalhador de Runas",
  "Sage": "Sábio",
  "Sailor": "Marinheiro",
  "Selesnya Initiate": "Iniciado Selesnya",
  "Shipwright": "Construtor Naval",
  "Silverquill Student": "Estudante de Silverquill",
  "Simic Scientist": "Cientista Simic",
  "Smuggler": "Contrabandista",
  "Soldier": "Soldado",
  "Urban Bounty Hunter": "Caçador de Recompensas Urbano",
  "Urchin": "Órfão",
  "Uthgardt Tribe Member": "Membro da Tribo Uthgardt",
  "Variant City Watch (Investigator)": "Guarda da Cidade Variante (Investigador)",
  "Variant Criminal (Spy)": "Criminoso Variante (Espião)",
  "Variant Entertainer (Gladiator)": "Artista Variante (Gladiador)",
  "Variant Guild Artisan (Guild Merchant)": "Artesão de Guilda Variante (Mercador de Guilda)",
  "Variant Noble (Knight)": "Nobre Variante (Cavaleiro)",
  "Variant Noble (Retainers)": "Nobre Variante (Serviçais)",
  "Variant Sailor (Pirate)": "Marinheiro Variante (Pirata)",
  "Volstrucker Agent": "Agente Volstrucker",
  "Waterdhavian Noble": "Nobre de Águas Profundas",
  "Wildspacer": "Viajante do Espaço Selvagem",
  "Witchlight Hand": "Ajudante da Luz da Bruxa",
  "Witherbloom Student": "Estudante de Witherbloom",
};

const PT_ALIGNMENTS: Record<string, string> = {
  "Lawful Good": "Leal e Bom",
  "Neutral Good": "Neutro e Bom",
  "Chaotic Good": "Caótico e Bom",
  "Lawful Neutral": "Leal e Neutro",
  "True Neutral": "Neutro",
  "Chaotic Neutral": "Caótico e Neutro",
  "Lawful Evil": "Leal e Mau",
  "Neutral Evil": "Neutro e Mau",
  "Chaotic Evil": "Caótico e Mau",
  "Unaligned": "Sem Alinhamento",
};

const PT_SIZES: Record<string, string> = {
  T: "Miúdo",
  S: "Pequeno",
  M: "Médio",
  L: "Grande",
  H: "Enorme",
  G: "Imenso",
};

const PT_RESISTANCES: Record<string, string> = {
  acid: "Ácido",
  bludgeoning: "Concussão",
  cold: "Frio",
  fire: "Fogo",
  force: "Energia",
  lightning: "Elétrico",
  necrotic: "Necrótico",
  piercing: "Perfurante",
  poison: "Veneno",
  psychic: "Psíquico",
  radiant: "Radiante",
  slashing: "Cortante",
  thunder: "Trovejante",
};

const PT_LANGUAGES: Record<string, string> = {
  "Common": "Comum",
  "Dwarvish": "Anão",
  "Elvish": "Élfico",
  "Giant": "Gigante",
  "Gnomish": "Gnômico",
  "Goblin": "Goblin",
  "Halfling": "Halfling",
  "Orc": "Orc",
  "Abyssal": "Abissal",
  "Celestial": "Celestial",
  "Draconic": "Dracônico",
  "Deep Speech": "Dialeto Subterrâneo",
  "Infernal": "Infernal",
  "Primordial": "Primordial",
  "Sylvan": "Silvestre",
  "Undercommon": "Subcomum",
  "Auran": "Auran",
  "Aquan": "Aquan",
  "Ignan": "Ignan",
  "Terran": "Terran",
};

const PT_SUBCLASS_TITLES: Record<string, string> = {
  "Artificer Specialist": "Especialização de Artífice",
  "Primal Path": "Caminho Primitivo",
  "Bard College": "Colégio Bárdico",
  "Blood Hunter Order": "Ordem de Caçador de Sangue",
  "Divine Domain": "Domínio Divino",
  "Druid Circle": "Círculo Druídico",
  "Martial Archetype": "Arquétipo Marcial",
  "Monastic Tradition": "Tradição Monástica",
  "Sacred Oath": "Juramento Sagrado",
  "Ranger Archetype": "Arquétipo de Patrulheiro",
  "Roguish Archetype": "Arquétipo de Ladino",
  "Sorcerous Origin": "Origem de Feitiçaria",
  "Otherworldly Patron": "Patrono Transcendental",
  "Arcane Tradition": "Tradição Arcana",
  "Subclass": "Subclasse",
};

const PT_PROF_TERMS: Record<string, string> = {
  light: "Armaduras Leves",
  medium: "Armaduras Médias",
  heavy: "Armaduras Pesadas",
  shield: "Escudos",
  shields: "Escudos",
  simple: "Armas Simples",
  martial: "Armas Marciais",
  firearms: "Armas de Fogo",
  "firearms (optional)": "Armas de Fogo (opcional)",
  "corporal weapons": "Armas Corporais",
  battleaxe: "Machado de Batalha",
  handaxe: "Machadinha",
  "light hammer": "Martelo Leve",
  warhammer: "Martelo de Guerra",
  longsword: "Espada Longa",
  shortsword: "Espada Curta",
  greatsword: "Espada Grande",
  shortbow: "Arco Curto",
  longbow: "Arco Longo",
  rapier: "Rapieira",
  "hand crossbow": "Besta de Mão",
  "light crossbow": "Besta Leve",
  spear: "Lança",
  trident: "Tridente",
  net: "Rede",
};

const PT_PHB_RACE_TRAITS: Record<string, { name: string; text: string }> = {
  "Age": { name: "Idade", text: "Consulte a expectativa de vida e maturidade típicas da sua raça no Livro do Jogador." },
  "Alignment": { name: "Tendência", text: "Reflete a inclinação cultural típica da raça; aventureiros podem escolher qualquer alinhamento." },
  "Size": { name: "Tamanho", text: "Seu tamanho determina o espaço ocupado em combate (Médio = 1,5 m × 1,5 m; Pequeno = 1,5 m × 1,5 m)." },
  "Speed": { name: "Deslocamento", text: "Distância base que você pode caminhar por turno." },
  "Languages": { name: "Idiomas", text: "Idiomas que seu personagem sabe falar, ler e escrever." },
  "Extra Language": { name: "Idioma Adicional", text: "Você sabe falar, ler e escrever um idioma adicional à sua escolha." },
  "Darkvision": { name: "Visão no Escuro", text: "Você enxerga na penumbra até 18 m (60 ft.) como se fosse luz plena, e no escuro como se fosse penumbra (em tons de cinza)." },
  "Superior Darkvision": { name: "Visão no Escuro Superior", text: "Sua visão no escuro possui alcance estendido de 36 m (120 ft.)." },
  "Fey Ancestry": { name: "Ancestralidade Feérica", text: "Você tem vantagem nos testes de resistência contra ser enfeitiçado e magia não pode fazê-lo dormir." },
  "Trance": { name: "Transe", text: "Elfos não dormem. Em vez disso, meditam profundamente por 4 horas por dia, obtendo o mesmo benefício de um descanso longo de 8 horas." },
  "Keen Senses": { name: "Sentidos Aguçados", text: "Você tem proficiência na perícia Percepção." },
  "Cantrip": { name: "Truque", text: "Você conhece um truque à sua escolha da lista de magias de Mago. Inteligência é seu atributo de conjuração para ele." },
  "Elf Weapon Training": { name: "Treinamento Élfico com Armas", text: "Você tem proficiência com espada longa, espada curta, arco curto e arco longo." },
  "Mask of the Wild": { name: "Máscara da Selva", text: "Você pode tentar se esconder mesmo quando estiver apenas levemente obscurecido por folhagem, chuva forte, neve, névoa ou outros fenômenos naturais." },
  "Fleet of Foot": { name: "Pés Ligeiros", text: "Seu deslocamento base de caminhada aumenta para 10,5 m (35 ft.)." },
  "Sunlight Sensitivity": { name: "Sensibilidade à Luz Solar", text: "Você tem desvantagem em jogadas de ataque e testes de Percepção baseados em visão quando você ou o alvo estiver sob luz solar direta." },
  "Drow Magic": { name: "Magia Drow", text: "Você conhece o truque Globos de Luz. No 3º nível, conjura Fogo das Fadas (1x/descanso longo); no 5º nível, Escuridão (1x/descanso longo). Carisma é seu atributo de conjuração." },
  "Drow Weapon Training": { name: "Treinamento Drow com Armas", text: "Você tem proficiência com rapieiras, espadas curtas e bestas de mão." },
  "Dwarven Resilience": { name: "Resiliência Anã", text: "Você tem vantagem nos testes de resistência contra veneno e resistência contra dano de veneno." },
  "Dwarven Combat Training": { name: "Treinamento Anão em Combate", text: "Você tem proficiência com machado de batalha, machadinha, martelo leve e martelo de guerra." },
  "Tool Proficiency": { name: "Proficiência com Ferramentas", text: "Você ganha proficiência com ferramentas de artesão à escolha (ferreiro, cervejeiro ou pedreiro)." },
  "Stonecunning": { name: "Especialização em Rochas", text: "Sempre que fizer um teste de Inteligência (História) relacionado à origem de um trabalho em pedra, você é considerado proficiente e adiciona o dobro do seu bônus de proficiência." },
  "Dwarven Toughness": { name: "Tenacidade Anã", text: "Seu máximo de pontos de vida aumenta em +1, e aumenta em +1 adicional toda vez que você sobe de nível." },
  "Dwarven Armor Training": { name: "Treinamento Anão com Armaduras", text: "Você tem proficiência com armaduras leves e médias." },
  "Lucky": { name: "Sortudo", text: "Quando rolar um 1 natural no d20 em uma jogada de ataque, teste de atributo ou teste de resistência, você pode rolar o dado novamente e deve usar o novo resultado." },
  "Brave": { name: "Bravura", text: "Você tem vantagem nos testes de resistência contra ficar amedrontado." },
  "Halfling Nimbleness": { name: "Agilidade Halfling", text: "Você pode se mover através do espaço de qualquer criatura que seja de um tamanho maior que o seu." },
  "Naturally Stealthy": { name: "Furtividade Natural", text: "Você pode tentar se esconder mesmo quando estiver obscurecido apenas por uma criatura que seja pelo menos um tamanho maior que você." },
  "Stout Resilience": { name: "Resiliência dos Robustos", text: "Você tem vantagem em testes de resistência contra veneno e resistência contra dano de veneno." },
  "Gnome Cunning": { name: "Esperteza Gnômica", text: "Você tem vantagem em todos os testes de resistência de Inteligência, Sabedoria e Carisma contra magia." },
  "Natural Illusionist": { name: "Ilusionista Natural", text: "Você conhece o truque Ilusão Menor. Inteligência é seu atributo de conjuração para ele." },
  "Speak with Small Beasts": { name: "Falar com Bestas Pequenas", text: "Através de sons e gestos, você pode comunicar ideias simples a bestas de tamanho Pequeno ou menor." },
  "Artificer's Lore": { name: "Conhecimento de Artífice", text: "Sempre que fizer um teste de Inteligência (História) relacionado a itens mágicos, objetos alquímicos ou dispositivos tecnológicos, adicione o dobro do seu bônus de proficiência." },
  "Tinker": { name: "Engenhoqueiro", text: "Você tem proficiência com ferramentas de artesão (ferramentas de funileiro) e pode criar pequenos dispositivos mecânicos." },
  "Skill Versatility": { name: "Versatilidade em Perícias", text: "Você ganha proficiência em duas perícias quaisquer à sua escolha." },
  "Menacing": { name: "Ameaçador", text: "Você tem proficiência na perícia Intimidação." },
  "Relentless Endurance": { name: "Tenacidade Implacável", text: "Quando você for reduzido a 0 pontos de vida mas não for morto instantaneamente, pode voltar a 1 ponto de vida em vez disso (1x por descanso longo)." },
  "Savage Attacks": { name: "Ataques Selvagens", text: "Quando conseguir um acerto crítico com um ataque corpo a corpo com arma, role um dos dados de dano da arma uma vez adicional e some ao dano extra do crítico." },
  "Draconic Ancestry": { name: "Ancestralidade Dracônica", text: "Escolha um tipo de dragão para determinar o tipo de dano e o formato do seu Sopro de Dragão e da sua Resistência a Dano." },
  "Breath Weapon": { name: "Arma de Sopro", text: "Com uma ação, exala energia destrutiva (CD 8 + mod. CON + proficiência). Causa 2d6 de dano (aumenta no 6º, 11º e 16º níveis) em falha ou metade no sucesso (1x por descanso curto ou longo)." },
  "Damage Resistance": { name: "Resistência a Dano", text: "Você tem resistência ao tipo de dano associado à sua ancestralidade dracônica." },
  "Hellish Resistance": { name: "Resistência Infernal", text: "Você tem resistência contra dano de fogo." },
  "Infernal Legacy": { name: "Legado Infernal", text: "Você conhece o truque Taumaturgia. No 3º nível, conjura Repreensão Infernal (2º círculo) 1x/dia; no 5º nível, Escuridão 1x/dia. Carisma é seu atributo de conjuração." },
  "Skills": { name: "Perícias", text: "Você ganha proficiência em uma perícia à sua escolha." },
  "Feat": { name: "Talento", text: "Você ganha um Talento (Feat) à sua escolha no 1º nível." },
};

const PT_PHB_BG_FEATURES: Record<string, { name: string; text: string }> = {
  "Shelter of the Faithful": { name: "Abrigo dos Fiéis", text: "Você e seus companheiros podem receber cura gratuita e abrigo em templos e santuários da sua fé." },
  "False Identity": { name: "Identidade Falsa", text: "Você criou uma segunda identidade completa com documentação, contatos e disfarces, além de poder forjar documentos oficiais." },
  "Criminal Contact": { name: "Contato Criminal", text: "Você possui um contato confiável que atua como seu elo com uma rede de criminosos e informantes locais." },
  "By Popular Demand": { name: "Pela Demanda Popular", text: "Você sempre encontra um local para se apresentar (estalagens, tavernas, praças), recebendo hospedagem e comida modestas gratuitamente em troca do show." },
  "Rustic Hospitality": { name: "Hospitalidade Rústica", text: "Pessoas comuns oferecem abrigo, comida e proteção contra a lei ou perseguidores para você e seus companheiros." },
  "Guild Membership": { name: "Associação de Guilda", text: "Sua guilda oferece hospedagem, apoio político/legal em cidades e acesso a outros membros ou salões de guilda." },
  "Discovery": { name: "Descoberta", text: "Seu isolamento revelou uma verdade única e poderosa sobre o cosmos, a natureza, os deuses ou uma ruína esquecida." },
  "Position of Privilege": { name: "Posição de Privilégio", text: "Pelo seu título nobre, pessoas comuns e outros nobres assumem que você tem direito de estar nos lugares e lhe dão tratamento preferencial." },
  "Wanderer": { name: "Andarilho", text: "Você tem excelente memória para mapas e geografia e sempre consegue encontrar comida e água fresca para até 6 pessoas por dia na natureza." },
  "Researcher": { name: "Pesquisador", text: "Quando não souber uma informação, você sabe exatamente onde ou com quem encontrá-la (bibliotecas, universidades, sábios)." },
  "Ship's Passage": { name: "Passagem de Navio", text: "Quando precisar, você consegue passagem gratuita em navios mercantes para você e seus companheiros em troca de trabalho na tripulação." },
  "Military Rank": { name: "Patente Militar", text: "Soldados leais à sua antiga organização reconhecem sua autoridade, concedem acesso a acampamentos e emprestam equipamentos simples." },
  "City Secrets": { name: "Segredos da Cidade", text: "Você conhece as passagens secretas e atalhos urbanos, permitindo viajar dentro das cidades pelo dobro da velocidade normal fora de combate." },
  "Choose a Feature": { name: "Escolha uma Característica", text: "Escolha qualquer característica de antecedente que melhor represente o passado personalizado do seu personagem." },
  "Adept Linguist": { name: "Linguista Adepto", text: "Você consegue se comunicar com humanoides que não falam nenhum idioma que você conheça. Você precisa observar os humanoides interagindo entre si por pelo menos 1 dia, após o qual aprende um punhado de palavras, expressões e gestos importantes — o suficiente para se comunicar em um nível rudimentar." },
  "Historical Knowledge": { name: "Conhecimento Histórico", text: "Quando você entra em uma ruína ou masmorra, consegue determinar corretamente seu propósito original e identificar seus construtores, fossem eles anões, elfos, humanos, yuan-ti ou alguma outra raça conhecida. Além disso, você consegue determinar o valor monetário de objetos de arte com mais de um século de idade." },
  "Divine Contact": { name: "Contato Divino", text: "Você recebe o talento Iniciado em Magia (Magic Initiate) do Livro do Jogador e deve escolher clérigo para o talento.\n\nNo Mar Astral, você cruzou o caminho de uma divindade errante. O encontro foi breve e pacífico, mas deixou uma impressão duradoura em você. Essa divindade decidiu compartilhar um segredo ou um fragmento obscuro de conhecimento cósmico com você. Trabalhe com seu Mestre para definir os detalhes desse conhecimento e seu impacto na campanha.\n\nRole na tabela Contato Divino para determinar qual divindade você encontrou, ou trabalhe com seu Mestre para escolher uma opção mais adequada.\n\n[Contato Divino]\nd10 | Divindade Errante\n1 | Corellon, deus da arte e da magia (caótico bom)\n2 | Tymora, deusa da boa sorte (caótico bom)\n3 | Fharlanghn, deus dos horizontes e viagens (neutro bom)\n4 | Istus, deusa do destino e da sina (neutro)\n5 | Nuada, deus da guerra e dos guerreiros (neutro)\n6 | Zivilyn, deus da sabedoria (neutro)\n7 | Arawn, deus da vida e da morte (neutro mau)\n8 | Hécate, deusa da magia e das luas (caótico mau)\n9 | Celestian, deus das estrelas e dos andarilhos (neutro)\n10 | Ptah, deus do conhecimento e dos segredos (leal neutro)" },
  "Echoes of Victory": { name: "Ecos da Vitória", text: "Você conquistou a admiração de espectadores, colegas atletas e treinadores na região que sediou suas vitórias atléticas passadas. Ao visitar qualquer assentamento a até 160 km (100 milhas) de onde você cresceu, há 50% de chance de encontrar alguém que o admire e esteja disposto a fornecer informações ou abrigo temporário.\n\nEntre aventuras, você pode competir em eventos atléticos o suficiente para manter um estilo de vida confortável, conforme as atividades de tempo livre do capítulo 8 do Livro do Jogador." },
  "Legal Authority": { name: "Autoridade Legal", text: "Você tem autoridade para fazer cumprir as leis de Ravnica, e esse status inspira certo respeito e até temor na população. As pessoas cuidam de suas maneiras em sua presença e evitam chamar sua atenção; elas presumem que você tem o direito de estar onde quer que esteja. Mostrar sua insígnia Azorius garante audiência com qualquer pessoa com quem você queira falar (embora isso possa causar mais problemas do que resolver ao lidar com infratores incorrigíveis). Se você abusar desse privilégio, porém, pode ter sérios problemas com seus superiores e até ser destituído do cargo." },
  "Legion Station": { name: "Estação da Legião", text: "Você possui um lugar estabelecido na hierarquia da Legião Boros. Você pode requisitar equipamentos simples para uso temporário e ter acesso a qualquer guarnição Boros em Ravnica, onde pode descansar em segurança e receber atendimento médico. Você também recebe um salário de 1 po (uma moeda de 1-zino cunhada pelos Boros) por semana, o que (combinado com hospedagem gratuita em sua guarnição) permite manter um estilo de vida pobre entre aventuras." },
  "Name Dropping": { name: "Citar Nomes", text: "Você conhece e já encontrou diversas pessoas poderosas por toda a terra — e algumas delas podem até se lembrar de você. Você pode conseguir ajuda menor de uma figura importante da campanha, a critério do Mestre. Além disso, o povo comum o trata com deferência, e sua linhagem e as histórias que você conta podem render uma refeição gratuita ou um lugar para dormir." },
  "Watcher's Eye": { name: "Olho da Vigília", text: "Sua experiência em aplicar a lei e lidar com infratores dá a você faro para leis locais e criminosos. Você consegue encontrar facilmente o posto local da guarda ou organização semelhante, e com a mesma facilidade identificar os antros de atividade criminosa em uma comunidade, embora seja mais provável que seja bem-vindo nos primeiros locais do que nos últimos." },
  "Respect of the Stout Folk": { name: "Respeito do Povo Robusto", text: "Por mais respeitados que os artesãos de clã sejam entre forasteiros, ninguém os estima tanto quanto os anões. Você sempre tem hospedagem e alimentação gratuitas em qualquer lugar onde vivam anões do escudo ou anões dourados, e os habitantes de tal assentamento podem competir entre si para decidir quem pode oferecer a você (e possivelmente aos seus companheiros) as melhores acomodações e assistência." },
  "Library Access": { name: "Acesso à Biblioteca", text: "Embora outros frequentemente precisem passar por longas entrevistas e pagar taxas significativas para ter acesso até aos arquivos mais comuns da sua biblioteca, você tem acesso livre e fácil à maior parte dela, embora ainda possa haver acervos valiosos, mágicos ou secretos demais para permitir acesso imediato a qualquer um.\n\nVocê conhece o funcionamento dos funcionários e da burocracia do seu claustro e sabe navegar por essas conexões com facilidade.\n\nAlém disso, é provável que você receba tratamento preferencial em outras bibliotecas pelos Reinos, como cortesia profissional a um colega erudito." },
  "Court Functionary": { name: "Funcionário da Corte", text: "Seu conhecimento de como as burocracias funcionam permite que você obtenha acesso aos registros e aos bastidores de qualquer corte nobre ou governo que encontrar. Você sabe quem são as figuras influentes, a quem recorrer pelos favores que busca e quais são as intrigas de interesse no grupo." },
  "Dual Personalities": { name: "Dupla Personalidade", text: "A maioria dos seus companheiros aventureiros e o mundo conhecem você pela sua persona. Aqueles que tentam descobrir mais sobre você — suas fraquezas, suas origens, seu propósito — ficam frustrados pelo seu disfarce. Ao vestir um disfarce e agir como sua persona, você não pode ser identificado como seu verdadeiro eu. Ao remover o disfarce e revelar seu rosto verdadeiro, você não é mais identificável como sua persona. Isso permite alternar aparências entre suas duas personalidades quantas vezes desejar, usando uma para ocultar a outra ou servir como camuflagem conveniente. Contudo, se alguém perceber a conexão entre sua persona e seu eu verdadeiro, seu engodo pode perder a eficácia." },
  "Safe Haven": { name: "Porto Seguro", text: "Como agente de facção, você tem acesso a uma rede secreta de apoiadores e operativos que podem fornecer ajuda em suas aventuras. Você conhece um conjunto de sinais secretos e senhas para identificar esses operativos, que podem fornecer acesso a um esconderijo seguro, hospedagem e comida gratuitas ou auxílio na busca de informações. Esses agentes nunca arriscam suas vidas por você nem arriscam revelar suas verdadeiras identidades." },
  "Supply Chain": { name: "Cadeia de Suprimentos", text: "Do seu tempo como mercador, você mantém conexões com atacadistas, fornecedores e outros comerciantes e empreendedores. Você pode recorrer a essas conexões quando estiver procurando itens ou informações." },
  "All Eyes on You": { name: "Todos os Olhos em Você", text: "Seu sotaque, maneirismos, expressões e talvez até sua aparência marcam você como estrangeiro. Olhares curiosos se voltam para você aonde quer que vá, o que pode ser um incômodo, mas você também desperta o interesse amigável de eruditos e outros intrigados por terras distantes, sem falar nas pessoas comuns ávidas por ouvir histórias de sua terra natal.\n\nVocê pode converter essa atenção em acesso a pessoas e lugares que de outra forma não teria, para você e seus companheiros de viagem. Lordes nobres, eruditos e príncipes mercadores, por exemplo, podem se interessar em ouvir sobre sua terra distante e seu povo." },
  "Feywild Connection": { name: "Conexão com a Faéria", text: "Seus maneirismos e conhecimento dos costumes feéricos são reconhecidos pelos nativos da Faéria, que o veem como um dos seus. Por isso, criaturas feéricas amigáveis tendem a vir em seu auxílio caso você esteja perdido ou precise de ajuda na Faéria." },
  "Harvest the Water": { name: "Colher das Águas", text: "Você recebe vantagem em testes de atributo feitos usando equipamento de pesca. Se tiver acesso a um corpo d'água que sustente vida marinha, você pode manter um estilo de vida modesto trabalhando como pescador e consegue pescar comida suficiente para alimentar a si mesmo e até dez outras pessoas por dia." },
  "Never Tell Me the Odds": { name: "Nunca Me Diga as Probabilidades", text: "Chances e probabilidades são o seu forte. Durante atividades de tempo livre que envolvam jogos de azar ou calcular as probabilidades do melhor plano, você consegue ter uma noção sólida de qual escolha tende a ser a melhor e quais oportunidades parecem boas demais para ser verdade, a critério do Mestre." },
  "Planar Infusion": { name: "Infusão Planar", text: "Viver em uma cidade-portal ou local semelhante imbuiu você com energia planar. Você recebe o talento Descendente dos Planos Exteriores (Scion of the Outer Planes). Além disso, você sabe onde encontrar hospedagem e alimentação modestas e gratuitas na comunidade onde cresceu." },
  "Strike of the Giants": { name: "Golpe dos Gigantes", text: "Você recebe o talento Golpe dos Gigantes (Strike of the Giants)." },
  "Undercity Paths": { name: "Caminhos da Cidade Subterrânea", text: "Você conhece passagens subterrâneas ocultas que pode usar para evitar multidões, obstáculos e vigilância ao se mover pela cidade. Fora de combate, você e os companheiros que você guiar podem viajar entre quaisquer dois pontos da cidade pelo dobro da velocidade normal. Os caminhos da cidade subterrânea são assombrados por perigos que raramente ousam enfrentar a luz da superfície, portanto sua jornada não tem garantia de ser segura." },
  "Ballad of the Grinning Fool": { name: "Balada do Tolo Sorridente", text: "Como todo Grinner, você sabe como encontrar um esconderijo. Em qualquer cidade com 10.000 habitantes ou mais na Costa da Menagerie ou nas terras do Império Dwendaliano, você pode tocar a \"Balada do Tolo Sorridente\" em uma taverna ou estalagem importante. Um membro do Sorriso Dourado irá encontrá-lo e oferecer abrigo a você e a quaisquer companheiros pelos quais você se responsabilize. Esse abrigo pode ser interrompido se se tornar perigoso demais escondê-lo, a critério do Mestre.\n\nEsta característica deve ser usada com cautela, pois nem todos que conhecem a balada são seus amigos. Alguns são traidores, contraespiões ou agentes da tirania." },
  "Rubblebelt Refuge": { name: "Refúgio do Cinturão de Escombros", text: "Você conhece intimamente áreas da cidade que a maioria das pessoas evita: bairros arruinados onde vermes destruíram tudo, parques tomados pelo mato que nenhuma mão cuidou em décadas e os vastos cinturões de escombros abandonados há muito tempo pelo povo civilizado. Você consegue encontrar um local adequado para você e seus aliados se esconderem ou descansarem nessas áreas. Além disso, você consegue encontrar comida e água fresca nessas áreas para si mesmo e até cinco outras pessoas por dia." },
  "Heart of Darkness": { name: "Coração das Trevas", text: "Aqueles que olham em seus olhos percebem que você enfrentou horrores inimagináveis e que não é estranho à escuridão. Embora possam temê-lo, plebeus lhe estenderão todas as cortesias e farão o possível para ajudá-lo. A menos que você tenha se mostrado um perigo para eles, eles até pegarão em armas para lutar ao seu lado caso você se veja enfrentando um inimigo sozinho." },
  "House Connections": { name: "Conexões da Casa", text: "Como agente de sua casa, você sempre consegue comida e hospedagem para você e seus amigos em um enclave da casa. Quando a casa designa uma missão para você, ela geralmente fornece os suprimentos e o transporte necessários. Além disso, você tem muitos velhos amigos, mentores e rivais em sua casa, e pode encontrar um deles ao interagir com negócios da casa. O grau em que esses conhecidos estão dispostos a ajudá-lo depende da sua posição atual na casa." },
  "Inheritance": { name: "Herança", text: "Escolha ou determine aleatoriamente sua herança entre as possibilidades da tabela abaixo. Trabalhe com seu Mestre para definir os detalhes: por que sua herança é tão importante e qual é sua história completa? Você pode preferir que o Mestre invente esses detalhes durante o jogo, permitindo que você descubra mais sobre sua herança conforme seu personagem avança.\n\nO Mestre é livre para usar sua herança como gancho de história, enviando-o em missões para descobrir mais sobre sua história ou verdadeira natureza, ou colocando-o diante de inimigos que querem tomá-la para si ou impedi-lo de descobrir o que procura. O Mestre também determina as propriedades de sua herança e como elas se encaixam na história e importância do item. Por exemplo, o objeto pode ser um item mágico menor, ou um que começa com uma habilidade modesta e ganha poder com o passar do tempo. Ou a verdadeira natureza da sua herança pode não ser aparente no início e só ser revelada quando certas condições forem cumpridas.\n\nAo iniciar sua carreira de aventureiro, você pode decidir se conta logo aos companheiros sobre sua herança. Em vez de atrair atenção para si, talvez prefira mantê-la em segredo até saber mais sobre o que ela significa e o que pode fazer por você.\n\nd8 | Objeto ou item:\n1 | Um documento como um mapa, uma carta ou um diário\n2-3 | Uma bugiganga (veja \"Bugigangas\" no capítulo 5 do Livro do Jogador)\n4 | Uma peça de vestuário\n5 | Uma joia\n6 | Um livro arcano ou formulário\n7 | Uma história escrita, canção, poema ou segredo\n8 | Uma tatuagem ou outra marca corporal" },
  "Official Inquiry": { name: "Inquérito Oficial", text: "Você tem experiência em conseguir acesso a pessoas e lugares para obter as informações de que precisa. Combinando lábia, determinação e documentação de aparência oficial, você consegue acesso a um local ou indivíduo relacionado a um crime que está investigando. Aqueles que não estão envolvidos na investigação evitam impedi-lo ou encaminham seus pedidos. Além disso, as forças da lei locais têm opiniões firmes sobre você, vendo-o como um incômodo ou como um dos seus." },
  "Urban Infrastructure": { name: "Infraestrutura Urbana", text: "A visão popular sobre a Liga Izzet se baseia em invenções malucas, experimentos perigosos e explosões. Boa parte dessa percepção é verdadeira, mas a liga também atua em tarefas mundanas de construção e arquitetura — principalmente criando a infraestrutura que permite aos ravnicanos desfrutar de água encanada, plataformas levitantes e outras maravilhas mágicas e tecnológicas.\n\nVocê tem conhecimento básico da estrutura de edifícios, incluindo o que há por trás das paredes. Também pode encontrar plantas de um edifício específico para descobrir detalhes de sua construção, o que pode revelar pontos de entrada, fraquezas estruturais ou espaços secretos. Seu acesso a essas informações não é ilimitado. Se obter ou usar tais informações lhe causar problemas com a lei, a guilda não poderá protegê-lo das consequências." },
  "Squire of Solamnia": { name: "Escudeiro de Solamnia", text: "Você recebe o talento Escudeiro de Solamnia (Squire of Solamnia).\n\nAlém disso, os Cavaleiros de Solamnia fornecem a você hospedagem e alimentação modestas e gratuitas em qualquer uma de suas fortalezas ou acampamentos." },
  "Knightly Regard": { name: "Consideração Cavalheiresca", text: "Você recebe abrigo e auxílio de membros de sua ordem de cavalaria e daqueles que simpatizam com seus objetivos. Se sua ordem for religiosa, você pode obter ajuda em templos e outras comunidades religiosas de sua divindade. Cavaleiros de ordens cívicas podem receber auxílio da comunidade — seja um assentamento isolado ou uma grande nação — que servem, e cavaleiros de ordens filosóficas podem encontrar ajuda naqueles que auxiliaram em busca de seus ideais e naqueles que compartilham esses ideais.\n\nEssa ajuda vem na forma de abrigo e refeições, e cura quando apropriado, bem como assistência ocasionalmente arriscada, como um grupo de cidadãos locais se reunindo para ajudar um cavaleiro em apuros, ou apoiadores da ordem ajudando a tirar um cavaleiro da cidade escondido quando ele está sendo caçado injustamente." },
  "Lorehold Initiate": { name: "Iniciado de Lorehold", text: "Você recebe o talento Iniciado de Strixhaven (Strixhaven Initiate) e deve escolher Lorehold nele.\n\nAlém disso, se você possuir a característica Conjuração ou Magia de Pacto, as magias da tabela Magias de Lorehold são adicionadas à lista de magias da sua classe conjuradora. (Se você for um personagem multiclasse com várias listas de magias, essas magias são adicionadas a todas elas.)\n\n[Magias de Lorehold]\nCírculo | Magias\n1º | Compreender Idiomas (Comprehend Languages), Identificação (Identify)\n2º | Conhecimento Emprestado (Borrowed Knowledge), Localizar Objeto (Locate Object)\n3º | Falar com os Mortos (Speak with Dead), Guardiões Espirituais (Spirit Guardians)\n4º | Olho Arcano (Arcane Eye), Moldar Rochas (Stone Shape)\n5º | Coluna de Chamas (Flame Strike), Conhecimento Lendário (Legend Lore)\n\nConsidere personalizar a aparência de suas magias ao conjurá-las. Suas magias de Lorehold podem criar manifestações de luz dourada. Você pode usar um tomo ou pergaminho como foco de conjuração, e os efeitos de suas magias podem refletir a aparência dos livros de referência que você estuda." },
  "Initiate of High Sorcery": { name: "Iniciado da Alta Feitiçaria", text: "Você recebe o talento Iniciado da Alta Feitiçaria (Initiate of High Sorcery).\n\nAlém disso, os Magos da Alta Feitiçaria fornecem a você hospedagem e alimentação modestas e gratuitas indefinidamente em qualquer Torre da Alta Feitiçaria ocupada e por uma noite na casa de um membro da organização." },
  "Steady": { name: "Firme", text: "Você pode se mover pelo dobro do tempo normal (até 16 horas) por dia antes de ficar sujeito aos efeitos de uma marcha forçada (veja \"Ritmo de Viagem\" no capítulo 8 do Livro do Jogador). Além disso, você consegue encontrar automaticamente uma rota segura para atracar um barco na costa, desde que tal rota exista." },
  "Mercenary Life": { name: "Vida Mercenária", text: "Você conhece a vida mercenária como apenas alguém que a viveu pode conhecer. Você é capaz de identificar companhias mercenárias por seus emblemas e sabe um pouco sobre qualquer companhia desse tipo, inclusive quem a contratou recentemente. Você consegue encontrar as tavernas e salões de festas onde mercenários se reúnem em qualquer região, desde que fale o idioma. Você pode encontrar trabalho mercenário entre aventuras suficiente para manter um estilo de vida confortável (veja \"Atividades de Tempo Livre\" no capítulo 8 do Livro do Jogador)." },
  "Leverage": { name: "Influência", text: "Você pode exercer influência sobre um ou mais indivíduos abaixo de você na hierarquia da guilda e exigir sua ajuda conforme a necessidade. Por exemplo, você pode mandar entregar uma mensagem por um bairro, conseguir uma viagem curta de carruagem sem pagar ou fazer outros limparem uma bagunça sangrenta que você deixou em um beco. O Mestre decide se suas exigências são razoáveis e se há subordinados disponíveis para cumpri-las. Conforme seu status na guilda melhora, você ganha influência sobre mais pessoas, inclusive algumas em posições maiores de poder." },
  "Legalese": { name: "Juridiquês", text: "Sua experiência com o sistema jurídico local deu a você um conhecimento sólido dos meandros desse sistema. Mesmo quando a lei não está do seu lado, você pode usar termos complexos como ex injuria jus non oritur e cogitationis poenam nemo patitur para intimidar as pessoas e fazê-las pensar que você sabe do que está falando. Com pessoas comuns que não entendem do assunto, você pode conseguir intimidar ou enganar para obter favores ou tratamento especial." },
  "Conviction": { name: "Convicção", text: "Você recebe o talento Descendente dos Planos Exteriores (Scion of the Outer Planes). Além disso, membros de sua organização fornecem a você hospedagem e alimentação modestas e gratuitas em qualquer uma de suas propriedades ou nas casas de outros membros da facção." },
  "Prismari Initiate": { name: "Iniciado de Prismari", text: "Você recebe o talento Iniciado de Strixhaven (Strixhaven Initiate) e deve escolher Prismari nele.\n\nAlém disso, se você possuir a característica Conjuração ou Magia de Pacto, as magias da tabela Magias de Prismari são adicionadas à lista de magias da sua classe conjuradora. (Se você for um personagem multiclasse com várias listas de magias, essas magias são adicionadas a todas elas.)\n\n[Magias de Prismari]\nCírculo | Magias\n1º | Orbe Cromática (Chromatic Orb), Onda Trovejante (Thunderwave)\n2º | Esfera Flamejante (Flaming Sphere), Ímpeto Cinético (Kinetic Jaunt)\n3º | Velocidade (Haste), Caminhar sobre as Águas (Water Walk)\n4º | Movimentação Livre (Freedom of Movement), Muralha de Fogo (Wall of Fire)\n5º | Cone de Frio (Cone of Cold), Conjurar Elemental (Conjure Elemental)\n\nConsidere personalizar a aparência de suas magias ao conjurá-las. Você pode conjurar suas magias de Prismari com movimentos dinâmicos e gestuais — tanto dança quanto componente somático. Mesmo uma rajada de fogo em suas mãos é uma obra de arte esculpida; forças elementais formam grandes desenhos enquanto você lança magias. Essas forças podem permanecer em seu corpo ou roupas como elementos decorativos após suas magias se dissiparem, com faíscas dançando em seus cabelos e seu toque deixando rastros de geada onde quer que toque." },
  "Quandrix Initiate": { name: "Iniciado de Quandrix", text: "Você recebe o talento Iniciado de Strixhaven (Strixhaven Initiate) e deve escolher Quandrix nele.\n\nAlém disso, se você possuir a característica Conjuração ou Magia de Pacto, as magias da tabela Magias de Quandrix são adicionadas à lista de magias da sua classe conjuradora. (Se você for um personagem multiclasse com várias listas de magias, essas magias são adicionadas a todas elas.)\n\n[Magias de Quandrix]\nCírculo | Magias\n1º | Constrição (Entangle), Raio Guiador (Guiding Bolt)\n2º | Aumentar/Reduzir (Enlarge/Reduce), Distorção de Vórtice (Vortex Warp)\n3º | Aura de Vitalidade (Aura of Vitality), Velocidade (Haste)\n4º | Controlar a Água (Control Water), Movimentação Livre (Freedom of Movement)\n5º | Círculo de Poder (Circle of Power), Criar Passagem (Passwall)\n\nConsidere personalizar a aparência de suas magias ao conjurá-las. Suas magias de Quandrix podem se manifestar em meio a redemoinhos caleidoscópicos de padrões fractais, amplificando os menores movimentos de seus componentes somáticos. Quando sua magia cria ou altera criaturas, ela pode cercar brevemente os alvos com desenhos fractais cintilantes ou padrões em mosaico." },
  "Fearsome Reputation": { name: "Reputação Temível", text: "As pessoas reconhecem você como membro do Culto de Rakdos e têm cuidado para não provocar sua raiva ou escárnio. Você consegue escapar impune de delitos menores, como se recusar a pagar pela comida em um restaurante ou arrombar a porta de uma loja local, caso nenhuma autoridade legal testemunhe o crime. A maioria das pessoas fica intimidada demais por você para denunciar suas ações aos Azorius." },
  "Fortune's Favor": { name: "Favor da Fortuna", text: "Sua boa sorte inesperada se reflete em uma dádiva menor. Você recebe o talento Sortudo (Lucky), Iniciado em Magia (Magic Initiate) ou Versado em Perícias (Skilled), à sua escolha. Sua escolha de talento reflete a transformação que mudou sua vida. Um encontro com um gênio que lhe concedeu três desejos pode ter resultado em poderes mágicos representados por Iniciado em Magia. Se você quitou todas as dívidas da família com uma rodada afortunada de aposta dos três dragões, pode ser Sortudo. Alternativamente, pode usar Versado em Perícias para refletir qualquer provação enfrentada para garantir seu novo destino e representar o conhecimento e as habilidades transmitidos pela força que transformou sua vida." },
  "Inside Informant": { name: "Informante Interno", text: "Você tem conexões com seu empregador anterior ou com outros grupos com os quais lidou durante seu emprego anterior. Você pode se comunicar com seus contatos, obtendo informações a critério do Mestre." },
  "Still Standing": { name: "Ainda de Pé", text: "Você resistiu a um infortúnio devastador e possui reservas ocultas que os outros não esperam. Você recebe o talento Alerta (Alert), Versado em Perícias (Skilled) ou Vigoroso (Tough), à sua escolha. Sua escolha reflete como você lidou com a perda terrível que mudou sua vida para sempre. Se manteve os sentidos aguçados para cada oportunidade e saiu da miséria aproveitando a menor fagulha de esperança, escolha Alerta. Se redobrou seus esforços para recuperar o que já foi seu, escolha Versado em Perícias. Se perseverou estoicamente diante do infortúnio, escolha Vigoroso." },
  "Rune Shaper": { name: "Moldador de Runas", text: "Você recebe o talento Moldador de Runas (Rune Shaper)." },
  "Conclave's Shelter": { name: "Abrigo do Conclave", text: "Como membro do Conclave Selesnya, você pode contar com seus colegas de guilda para fornecer abrigo e auxílio. Você e seus companheiros podem encontrar um lugar para se esconder ou descansar em qualquer enclave Selesnya da cidade, a menos que tenham se mostrado um perigo para eles. Os membros do enclave protegerão você da lei ou de qualquer pessoa que o procure, embora não arrisquem suas vidas nesse esforço.\n\nAlém disso, como membro da guilda, você pode receber cura e cuidados gratuitos em um enclave Selesnya, embora deva fornecer quaisquer componentes materiais necessários para as magias." },
  "I'll Patch It!": { name: "Eu Remendo!", text: "Desde que tenha ferramentas de carpinteiro e madeira, você pode realizar reparos em um veículo aquático. Ao usar esta habilidade, você restaura um número de pontos de vida ao casco de um veículo aquático igual a 5 × seu bônus de proficiência. Um veículo não pode ser remendado por você dessa maneira novamente até que tenha sido levado à costa e totalmente reparado." },
  "Silverquill Initiate": { name: "Iniciado de Silverquill", text: "Você recebe o talento Iniciado de Strixhaven (Strixhaven Initiate) e deve escolher Silverquill nele.\n\nAlém disso, se você possuir a característica Conjuração ou Magia de Pacto, as magias da tabela Magias de Silverquill são adicionadas à lista de magias da sua classe conjuradora. (Se você for um personagem multiclasse com várias listas de magias, essas magias são adicionadas a todas elas.)\n\n[Magias de Silverquill]\nCírculo | Magias\n1º | Sussurros Dissonantes (Dissonant Whispers), Farpas Prateadas (Silvery Barbs)\n2º | Acalmar Emoções (Calm Emotions), Escuridão (Darkness)\n3º | Sinal de Esperança (Beacon of Hope), Luz do Dia (Daylight)\n4º | Compulsão (Compulsion), Confusão (Confusion)\n5º | Dominar Pessoa (Dominate Person), Ligação Telepática de Rary (Rary's Telepathic Bond)\n\nConsidere personalizar a aparência de suas magias ao conjurá-las. Suas magias de Silverquill podem ser acompanhadas de efeitos visuais semelhantes a manchas de tinta ou ondulações radiantes de luz dourada. Quaisquer efeitos auditivos de suas magias frequentemente soam como ecos amplificados de sua própria voz pronunciando os componentes verbais — mesmo em meio ao estrondo de um relâmpago ou de uma erupção flamejante." },
  "Down Low": { name: "Na Surdina", text: "Você conhece uma rede de contrabandistas disposta a ajudá-lo a sair de situações difíceis. Enquanto estiver em uma vila, cidade ou comunidade de tamanho semelhante (a critério do Mestre), você e seus companheiros podem ficar gratuitamente em esconderijos seguros. Esses esconderijos oferecem um estilo de vida pobre. Enquanto estiver em um esconderijo seguro, você pode optar por manter sua presença (e a de seus companheiros) em segredo." },
  "Ear to the Ground": { name: "Ouvido no Chão", text: "Você está em contato frequente com pessoas do segmento da sociedade por onde circulam seus alvos escolhidos. Essas pessoas podem estar ligadas ao submundo do crime, ao povo rústico das ruas ou a membros da alta sociedade. Essa conexão se manifesta na forma de um contato em qualquer cidade que você visitar, uma pessoa que fornece informações sobre as pessoas e os lugares da região." },
  "Uthgardt Heritage": { name: "Herança Uthgardt", text: "Você possui um excelente conhecimento não apenas do território de sua tribo, mas também do terreno e dos recursos naturais do restante do Norte. Você é familiarizado o suficiente com qualquer área selvagem para encontrar o dobro de comida e água que normalmente encontraria ao forragear lá.\n\nAlém disso, você pode recorrer à hospitalidade do seu povo e dos aliados de sua tribo, o que frequentemente inclui membros de círculos druídicos, tribos de elfos nômades, os Harpistas e sacerdócios devotados aos deuses do Primeiro Círculo." },
  "Shadow Network": { name: "Rede das Sombras", text: "Você tem acesso à rede das sombras dos Volstrucker, que permite se comunicar com outros membros da ordem a longas distâncias. Se escrever uma carta com uma tinta arcana especial, endereçá-la a um membro dos Volstrucker e jogá-la no fogo, a carta queimará até virar cinzas e se materializará inteira novamente junto ao agente para quem você a endereçou.\n\nA tinta usada para enviar uma carta pela rede das sombras é a mesma usada por um mago para transcrever magias em um grimório. Escrever uma carta com essa tinta custa 10 po por página." },
  "Kept in Style": { name: "Mantido com Estilo", text: "Enquanto estiver em Águas Profundas ou em qualquer outro lugar do Norte, sua casa cuida de suas necessidades diárias. Seu nome e sinete são suficientes para cobrir a maioria de suas despesas; as estalagens, tavernas e salões de festas que você frequenta têm prazer em registrar sua dívida e enviar a conta à propriedade de sua família em Águas Profundas para quitar o que você deve.\n\nEssa vantagem permite que você viva um estilo de vida confortável sem precisar pagar 2 po por dia por ele, ou reduz o custo de um estilo de vida rico ou aristocrático por esse valor. Você não pode manter um estilo de vida menos abastado e usar a diferença como renda — o benefício é uma linha de crédito, não uma recompensa monetária real." },
  "Wildspace Adaptation": { name: "Adaptação ao Espaço Selvagem", text: "Você recebe o talento Vigoroso (Tough) do Livro do Jogador. Além disso, aprendeu a se adaptar à gravidade zero. Estar sem peso não impõe desvantagem em nenhuma das suas jogadas de ataque corpo a corpo." },
  "Carnival Fixture": { name: "Atração do Carnaval", text: "O Carnaval de Witchlight fornece a você hospedagem e alimentação modestas e gratuitas. Além disso, você pode passear pelo carnaval e desfrutar de suas muitas maravilhas sem custo algum, desde que não atrapalhe seus espetáculos nem cause outros problemas." },
  "Witherbloom Initiate": { name: "Iniciado de Witherbloom", text: "Você recebe o talento Iniciado de Strixhaven (Strixhaven Initiate) e deve escolher Witherbloom nele.\n\nAlém disso, se você possuir a característica Conjuração ou Magia de Pacto, as magias da tabela Magias de Witherbloom são adicionadas à lista de magias da sua classe conjuradora. (Se você for um personagem multiclasse com várias listas de magias, essas magias são adicionadas a todas elas.)\n\n[Magias de Witherbloom]\nCírculo | Magias\n1º | Curar Ferimentos (Cure Wounds), Infligir Ferimentos (Inflict Wounds)\n2º | Restauração Menor (Lesser Restoration), Murchar e Florescer (Wither and Bloom)\n3º | Revivificar (Revivify), Toque Vampírico (Vampiric Touch)\n4º | Praga (Blight), Proteção contra a Morte (Death Ward)\n5º | Cúpula Antivida (Antilife Shell), Restauração Maior (Greater Restoration)\n\nConsidere personalizar a aparência de suas magias ao conjurá-las. Suas magias de Witherbloom podem depender de componentes materiais ou de um foco de conjuração retirado do ambiente pantanoso de Witherbloom, e suas magias podem assumir uma aparência que remete a esses elementos naturais. Formas espectrais de animais ou plantas do pântano podem surgir em meio aos efeitos de suas magias." },
};

const PT_PHB_CLASS_FEATURES: Record<string, { name: string; text: string }> = {
  "Ability Score Improvement": { name: "Incremento no Valor de Habilidade", text: "Você pode aumentar um atributo em +2, dois atributos em +1 (máximo 20) ou escolher um Talento (Feat)." },
  "Spellcasting": { name: "Conjuração", text: "Você possui a capacidade de conjurar magias usando seus espaços de magia e atributo de conjuração." },
  "Pact Magic": { name: "Magia de Pacto", text: "Seus espaços de magia são todos do mesmo círculo e são recuperados em descansos curtos ou longos." },
  "Rage": { name: "Fúria", text: "Com ação bônus, entra em fúria: vantagem em testes/TR de Força, bônus de dano corpo a corpo com Força e resistência a dano cortante, perfurante e de concussão." },
  "Unarmored Defense": { name: "Defesa Sem Armadura", text: "Sem armadura, sua CA base aumenta com Constituição (Bárbaro: 10 + DES + CON) ou Sabedoria (Monge: 10 + DES + SAB)." },
  "Reckless Attack": { name: "Ataque Descuidado", text: "Você pode ganhar vantagem nos ataques corpo a corpo com Força neste turno, mas ataques contra você têm vantagem até seu próximo turno." },
  "Danger Sense": { name: "Sentido de Perigo", text: "Vantagem em testes de resistência de Destreza contra efeitos que você possa ver (como armadilhas e magias)." },
  "Extra Attack": { name: "Ataque Extra", text: "Você pode atacar mais de uma vez sempre que usar a ação Atacar no seu turno." },
  "Fast Movement": { name: "Movimento Rápido", text: "Seu deslocamento aumenta em +3 m (+10 ft.) enquanto não estiver usando armadura pesada." },
  "Feral Instinct": { name: "Instinto Feral", text: "Vantagem em jogadas de Iniciativa e pode agir normalmente se for surpreso ao entrar em Fúria no primeiro turno." },
  "Brutal Critical": { name: "Crítico Brutal", text: "Role dados de dano adicionais da arma ao conseguir um acerto crítico corpo a corpo." },
  "Bardic Inspiration": { name: "Inspiração Bárdica", text: "Com ação bônus, concede um dado de Inspiração a um aliado (a até 18 m) para somar em testes, ataques ou salvaguardas." },
  "Jack of All Trades": { name: "Versatilidade (Pau pra Toda Obra)", text: "Adicione metade do seu bônus de proficiência (arredondado para baixo) a qualquer teste de atributo que não inclua sua proficiência." },
  "Song of Rest": { name: "Canção do Descanso", text: "Aliados que gastarem Dados de Vida durante um descanso curto recuperam pontos de vida extras." },
  "Expertise": { name: "Especialização", text: "Seu bônus de proficiência é dobrado para as perícias escolhidas." },
  "Font of Inspiration": { name: "Fonte de Inspiração", text: "Você recupera todos os usos de Inspiração Bárdica em um descanso curto ou longo." },
  "Channel Divinity": { name: "Canalizar Divindade", text: "Canaliza energia divina para efeitos especiais da sua classe/subclasse (ex.: Expulsar Mortos-Vivos)." },
  "Destroy Undead": { name: "Destruir Mortos-Vivos", text: "Mortos-vivos de ND baixo que falharem contra seu Expulsar Mortos-Vivos são destruídos instantaneamente." },
  "Divine Intervention": { name: "Intervenção Divina", text: "Você pode implorar pela ajuda direta da sua divindade (chance percentual igual ao seu nível de Clérigo)." },
  "Druidic": { name: "Druídico", text: "Você conhece o idioma secreto dos druidas e sabe deixar mensagens ocultas." },
  "Wild Shape": { name: "Forma Selvagem", text: "Com uma ação, você se transforma magicamente em uma besta que já tenha visto." },
  "Fighting Style": { name: "Estilo de Luta", text: "Você adota uma especialidade marcial (Arquearia, Defesa, Duelismo, Combate com Armas Grandes, Proteção ou Combate com Duas Armas)." },
  "Second Wind": { name: "Retomar Fôlego", text: "Com ação bônus, recupera 1d10 + nível de Guerreiro em pontos de vida (1x por descanso curto ou longo)." },
  "Action Surge": { name: "Surto de Ação", text: "Você pode realizar uma ação adicional no seu turno (recupera em descanso curto ou longo)." },
  "Indomitable": { name: "Indomável", text: "Você pode rolar novamente um teste de resistência no qual tenha falhado." },
  "Martial Arts": { name: "Artes Marciais", text: "Usa Destreza no lugar de Força para ataques desarmados e armas de monge, com dado de dano crescente e ataque desarmado bônus." },
  "Ki": { name: "Ki", text: "Você recebe pontos de Ki iguais ao seu nível de Monge (recuperados em descanso curto/longo) para Rajada de Golpes, Defesa Paciente e Passo do Vento." },
  "Unarmored Movement": { name: "Movimento Sem Armadura", text: "Seu deslocamento aumenta enquanto você não usar armadura ou escudo." },
  "Deflect Missiles": { name: "Desviar Mísseis", text: "Com sua reação, reduz o dano de ataques à distância com arma e pode arremessar o projétil de volta." },
  "Slow Fall": { name: "Queda Lenta", text: "Com sua reação, reduz dano de queda em 5 × nível de Monge." },
  "Stunning Strike": { name: "Ataque Atordoante", text: "Ao acertar um ataque corpo a corpo, gaste 1 ponto de Ki para forçar um TR de Constituição ou deixar o alvo Atordoado." },
  "Evasion": { name: "Evasão", text: "Em TR de Destreza para metade do dano, você não sofre nenhum dano no sucesso e apenas metade na falha." },
  "Divine Sense": { name: "Sentido Divino", text: "Detecta a presença e direção de celestiais, corruptores e mortos-vivos a até 18 m." },
  "Lay on Hands": { name: "Cura pelas Mãos", text: "Reserva de cura igual a 5 × nível de Paladino; cura PV ou remove doenças/venenos com um toque." },
  "Divine Smite": { name: "Destruição Divina", text: "Ao acertar um ataque corpo a corpo, gasta um espaço de magia para causar 2d8 de dano radiante extra (+1d8 por círculo acima do 1º)." },
  "Divine Health": { name: "Saúde Divina", text: "Você se torna imune a todas as doenças." },
  "Aura of Protection": { name: "Aura de Proteção", text: "Você e aliados a até 3 m somam seu modificador de Carisma (mínimo +1) em todos os testes de resistência." },
  "Aura of Courage": { name: "Aura de Coragem", text: "Você e aliados a até 3 m não podem ficar amedrontados enquanto você estiver consciente." },
  "Favored Enemy": { name: "Inimigo Favorito", text: "Vantagem em testes de Sobrevivência para rastrear e Inteligência para lembrar informações sobre tipos de criatura escolhidos." },
  "Natural Explorer": { name: "Explorador Natural", text: "Você é especialista em viajar, forragear e navegar nos seus terrenos favoritos." },
  "Primeval Awareness": { name: "Consciência Primitiva", text: "Gasta um espaço de magia para sentir se aberrações, celestiais, dragões, elementais, fadas, corruptores ou mortos-vivos estão a até 1,5 km." },
  "Sneak Attack": { name: "Ataque Furtivo", text: "1x/turno, causa dados extras de d6 de dano ao atacar com vantagem ou com aliado adjacente ao alvo (armas acuidade ou à distância)." },
  "Thieves' Cant": { name: "Gíria de Ladrão", text: "Mistura secreta de dialetos, jargões e códigos para esconder mensagens em conversas normais." },
  "Cunning Action": { name: "Ação Ardilosa", text: "Você pode usar Disparada, Desengajar ou Esconder-se como ação bônus em todos os seus turnos." },
  "Uncanny Dodge": { name: "Esquiva Sobrenatural", text: "Com sua reação, reduz pela metade o dano de um ataque que acertou você de um atacante que você possa ver." },
  "Font of Magic": { name: "Fonte de Magia", text: "Pontos de Feitiçaria iguais ao seu nível para criar espaços de magia ou alimentar Metamagia." },
  "Metamagic": { name: "Metamagia", text: "Modifique suas magias ao conjurá-las gastando Pontos de Feitiçaria (ex.: Magia Acelerada, Duplicada, Sutil)." },
  "Eldritch Invocations": { name: "Invocações Místicas", text: "Fragmentos de conhecimento proibido que concedem habilidades mágicas passivas ou ativas permanentes." },
  "Pact Boon": { name: "Dádiva do Pacto", text: "Seu patrono concede o Pacto da Corrente (familiar), da Lâmina (arma mágica) ou do Tomo (grimório extra)." },
  "Mystic Arcanum": { name: "Arcano Místico", text: "Você recebe uma magia de 6º, 7º, 8º e 9º círculo que pode conjurar 1x/descanso longo sem espaço de magia." },
  "Arcane Recovery": { name: "Recuperação Arcana", text: "1x/dia durante um descanso curto, recupera espaços de magia gastos somando até metade do seu nível de Mago (arredondado para cima)." },
  "Spell Mastery": { name: "Maestria em Magia", text: "Escolha uma magia de 1º e uma de 2º círculo para conjurar à vontade sem gastar espaços." },
  "Signature Spells": { name: "Magias Assinatura", text: "Escolha duas magias de 3º círculo que estão sempre preparadas e podem ser conjuradas 1x cada sem gastar espaço por descanso curto/longo." },
  "Weapon Mastery": { name: "Maestria de Armas", text: "Você pode usar as propriedades de Maestria de um número determinado de tipos de armas nas quais seja proficiente (trocáveis após Descanso Longo)." },
  "Weapon Mastery (4th Level)": { name: "Maestria de Armas (4º Nível)", text: "Você pode usar a propriedade de Maestria de +1 tipo de arma adicional." },
  "Weapon Mastery (10th Level)": { name: "Maestria de Armas (10º Nível)", text: "Você pode usar a propriedade de Maestria de +1 tipo de arma adicional." },
  "Weapon Mastery (16th Level)": { name: "Maestria de Armas (16º Nível)", text: "Você pode usar a propriedade de Maestria de +1 tipo de arma adicional." },
};

const PT_ITEM_RARITIES: Record<string, string> = {
  none: "Não mágico",
  common: "Comum",
  uncommon: "Incomum",
  rare: "Raro",
  "very rare": "Muito Raro",
  legendary: "Lendário",
  artifact: "Artefato",
  varies: "Variável",
  "unknown (magic)": "Mágico (Desconhecida)",
  unknown: "Desconhecida",
};

const PT_ITEM_TYPES: Record<string, string> = {
  "Melee Weapon": "Arma Corpo a Corpo",
  "Ranged Weapon": "Arma à Distância",
  "Light Armor": "Armadura Leve",
  "Medium Armor": "Armadura Média",
  "Heavy Armor": "Armadura Pesada",
  "Shield": "Escudo",
  "Ammunition": "Munição",
  "Ammunition (Firearm)": "Munição (Arma de Fogo)",
  "Artisan's Tools": "Ferramentas de Artesão",
  "Adventuring Gear": "Equipamento de Aventura",
  "Gaming Set": "Jogo",
  "Musical Instrument": "Instrumento Musical",
  "Spellcasting Focus": "Foco de Conjuração",
  "Tools": "Ferramentas",
  "Potion": "Poção",
  "Food & Drink": "Comida e Bebida",
  "Mount": "Montaria",
  "Vehicle": "Veículo",
  "Vehicle (Water)": "Veículo (Aquático)",
  "Vehicle (Air)": "Veículo (Aéreo)",
  "Vehicle (Space)": "Veículo (Espacial)",
  "Trade Good": "Bem Comercial",
  "Ring": "Anel",
  "Rod": "Bastão",
  "Wand": "Varinha",
  "Scroll": "Pergaminho",
  "Staff": "Cajado",
  "Wondrous Item": "Item Maravilhoso",
  "Wondrous Item (Tattoo)": "Item Maravilhoso (Tatuagem)",
  "Gemstone": "Gema",
  "Art Object": "Objeto de Arte",
  "Coinage": "Moeda",
  "Tack and Harness": "Arreios e Selas",
  "Explosive": "Explosivo",
  "Poison": "Veneno",
  "Other": "Outro",
  "Gear": "Equipamento",
  "Generic Variant": "Variante Genérica",
};

const PT_SPELL_SCHOOLS: Record<string, string> = {
  Abjuration: "Abjuração",
  Conjuration: "Conjuração",
  Divination: "Adivinhação",
  Enchantment: "Encantamento",
  Evocation: "Evocação",
  Illusion: "Ilusão",
  Necromancy: "Necromancia",
  Transmutation: "Transmutação",
};

export function tRaceName(race: Race | null | undefined): string {
  if (!race) return "";
  if (!isPt() || race.source === "Xyleff") return race.name;
  return PT_RACES[race.name] || race.name;
}

export function tRaceBaseName(race: Race | null | undefined): string {
  if (!race) return "";
  if (!isPt() || race.source === "Xyleff") return race.baseName || race.name;
  return (race.baseName && PT_RACES[race.baseName]) || PT_RACES[race.name] || race.baseName || race.name;
}

export function tBaseRaceKey(baseKey: string | null | undefined): string {
  if (!baseKey) return "";
  if (!isPt()) return baseKey;
  return PT_RACES[baseKey] || baseKey;
}

export function tClassName(cls: ClassDef | null | undefined): string {
  if (!cls) return "";
  if (!isPt() || cls.source === "Xyleff") return cls.name;
  return PT_CLASSES[cls.name] || cls.name;
}

export function tSubclassName(sc: SubclassDef | null | undefined): string {
  if (!sc) return "";
  if (!isPt() || sc.source === "Xyleff") return sc.name;
  return PT_SUBCLASSES[sc.name] || sc.name;
}

export function tSubclassTitle(title: string | null | undefined): string {
  if (!title || !isPt()) return title || "Subclass";
  return PT_SUBCLASS_TITLES[title] || title;
}

export function tBgName(bg: Background | null | undefined): string {
  if (!bg) return "";
  if (!isPt() || bg.source === "Xyleff") return bg.name;
  return PT_BACKGROUNDS[bg.name] || bg.name;
}

export function tAlignment(al: string | null | undefined): string {
  if (!al || !isPt()) return al || "-";
  return PT_ALIGNMENTS[al] || al;
}

export function tLanguage(lang: string | null | undefined): string {
  if (!lang || !isPt()) return lang || "";
  return PT_LANGUAGES[lang] || lang;
}

export function tResistance(res: string | null | undefined): string {
  if (!res || !isPt()) return res || "";
  return PT_RESISTANCES[String(res).toLowerCase()] || res;
}

export function tSize(sizeArr: string[] | string | null | undefined): string {
  const arr = Array.isArray(sizeArr) ? sizeArr : [sizeArr || "M"];
  if (!isPt()) return arr.join("/");
  return arr.map((s) => PT_SIZES[s] || s).join("/");
}

function feetToMeters(ft: number | string): string {
  const m = Math.round(Number(ft || 30) * 0.3 * 10) / 10;
  return String(m).replace(".", ",") + " m";
}

export function tSpeedNum(ft: number): string {
  if (!isPt()) return `${ft} ft`;
  return feetToMeters(ft);
}

export function tSpeed(speedText: string | null | undefined): string {
  if (!speedText || !isPt()) return speedText || "30 ft.";
  return speedText
    .replace(/(\d+)\s*ft\.?/gi, (_, num) => feetToMeters(num))
    .replace(/\bfly\b/gi, "voo")
    .replace(/\bswim\b/gi, "natação")
    .replace(/\bclimb\b/gi, "escalada")
    .replace(/\bburrow\b/gi, "escavação")
    .replace(/equal to walk/gi, "igual à caminhada");
}

export function tProfList(arr: string[] | null | undefined): string[] {
  if (!Array.isArray(arr) || arr.length === 0) return [];
  if (!isPt()) return arr;
  return arr.map((item) => PT_PROF_TERMS[String(item).toLowerCase()] || item);
}

export function tRaceTrait<T extends NamedText>(tr: T): T {
  if (!tr || !isPt()) return tr;
  const exactKey = `${tr.name || ""}\u0000${tr.text || ""}`;
  const mapped = raceTraitsMap[exactKey] || PT_PHB_RACE_TRAITS[tr.name];
  if (mapped) {
    return { ...tr, name: mapped.name, text: mapped.text };
  }
  return tr;
}

export function tBgFeature(feat: NamedText | null | undefined): NamedText | null | undefined {
  if (!feat || !isPt()) return feat;
  const hit = PT_PHB_BG_FEATURES[feat.name];
  if (hit) return hit;
  return feat;
}

export function tClassChoiceGroup(group: ClassChoiceGroup): { name: string; description: string } {
  if (!group || !isPt()) {
    return { name: group?.name || "", description: group?.description || "" };
  }
  const hit = classChoicesMap.groups[group.id];
  return {
    name: hit?.name || group.name,
    description: hit?.description || group.description || "",
  };
}

export function tClassChoiceOption(groupId: string, opt: ClassChoiceOption): { name: string; text: string } {
  if (!opt || !isPt()) {
    return { name: opt?.name || "", text: opt?.text || "" };
  }
  const hit = classChoicesMap.options[`${groupId}:${opt.id}`];
  return {
    name: hit?.name || opt.name,
    text: hit?.text || opt.text,
  };
}

export function tSubclassChoiceGroup(group: SubclassChoiceGroup): { name: string; description: string } {
  if (!group || !isPt()) {
    return { name: group?.name || "", description: group?.description || "" };
  }
  const hit = subclassChoicesMap.groups[group.id];
  return {
    name: hit?.name || group.name,
    description: hit?.description || group.description || "",
  };
}

export function tSubclassChoiceOption(groupId: string, opt: SubclassChoiceOption): { name: string; text: string } {
  if (!opt || !isPt()) {
    return { name: opt?.name || "", text: opt?.text || "" };
  }
  const hit = subclassChoicesMap.options[`${groupId}:${opt.id}`];
  return {
    name: hit?.name || opt.name,
    text: hit?.text || opt.text,
  };
}

export function tClassFeature<T extends NamedText>(f: T): T {
  if (!f || !isPt() || f.source === "Xyleff") return f;
  const uf = f as unknown as UnlockedFeature;
  if (uf.isClassChoice && uf.choiceGroupId && uf.choiceOptionId) {
    const grpHit = classChoicesMap.groups[uf.choiceGroupId];
    const optHit = classChoicesMap.options[`${uf.choiceGroupId}:${uf.choiceOptionId}`];
    if (grpHit || optHit) {
      const colonIdx = f.name.indexOf(":");
      const origGroup = colonIdx >= 0 ? f.name.slice(0, colonIdx).trim() : "";
      const origOpt = colonIdx >= 0 ? f.name.slice(colonIdx + 1).trim() : f.name;
      const gName = grpHit?.name || origGroup;
      const oName = optHit?.name || origOpt;
      return {
        ...f,
        name: gName ? `${gName}: ${oName}` : oName,
        text: optHit?.text || f.text,
      };
    }
  }
  if (uf.isSubclassChoice && uf.choiceGroupId && uf.choiceOptionId) {
    const grpHit = subclassChoicesMap.groups[uf.choiceGroupId];
    const optHit = subclassChoicesMap.options[`${uf.choiceGroupId}:${uf.choiceOptionId}`];
    if (grpHit || optHit) {
      const colonIdx = f.name.indexOf(":");
      const origGroup = colonIdx >= 0 ? f.name.slice(0, colonIdx).trim() : "";
      const origOpt = colonIdx >= 0 ? f.name.slice(colonIdx + 1).trim() : f.name;
      const gName = grpHit?.name || origGroup;
      const oName = optHit?.name || origOpt;
      return {
        ...f,
        name: gName ? `${gName}: ${oName}` : oName,
        text: optHit?.text || f.text,
      };
    }
  }
  const exactKey = `${f.name || ""}\u0000${f.text || ""}`;
  const exactHit = classFeaturesMap[exactKey] || subclassFeaturesMap[exactKey];
  if (exactHit) {
    return {
      ...f,
      name: exactHit.name,
      text: exactHit.text,
    };
  }
  const baseName = (f.name || "").split(":")[0].trim();
  const hit = PT_PHB_CLASS_FEATURES[f.name] || PT_PHB_CLASS_FEATURES[baseName];
  if (hit) {
    return {
      ...f,
      name: f.name.includes(":") ? `${hit.name}: ${f.name.split(":")[1].trim()}` : hit.name,
      text: hit.text,
    };
  }
  return f;
}

export function tFeat(feat: Feat): Feat {
  if (!feat || !isPt()) return feat;
  const hit = featsMap[feat.id];
  if (hit) {
    return {
      ...feat,
      name: hit.name || feat.name,
      prerequisite: hit.prerequisite !== undefined ? hit.prerequisite : feat.prerequisite,
      description: hit.description || feat.description,
    };
  }
  return feat;
}

export function tItemRarity(rarity: string | null | undefined): string {
  const key = (rarity || "none").toLowerCase();
  if (!isPt()) return rarity || "none";
  return PT_ITEM_RARITIES[key] || rarity || "Não mágico";
}

export function tItemType(type: string | null | undefined): string {
  if (!type || !isPt()) return type || "";
  return PT_ITEM_TYPES[type] || type;
}

export function tItem<T extends { id: string; name: string; description?: string; source?: string }>(item: T): T {
  if (!item || !isPt() || item.source === "Xyleff") return item;
  const hit = itemsMap?.[item.id];
  if (hit) {
    return {
      ...item,
      name: hit.name || item.name,
      description: hit.description || item.description,
    };
  }
  return item;
}

export function tSpellSchool(school: string | null | undefined): string {
  if (!school || !isPt()) return school || "";
  return PT_SPELL_SCHOOLS[school] || school;
}

export function tSpell(spell: Spell): Spell {
  if (!spell) return spell;
  if (!isPt() || spell.source === "Xyleff") return spell;
  const hit = spellsMap?.[spell.id];
  const school = tSpellSchool(spell.school);
  if (hit) {
    return {
      ...spell,
      name: hit.name || spell.name,
      school,
      time: hit.time || spell.time,
      range: hit.range || spell.range,
      components: hit.components || spell.components,
      duration: hit.duration || spell.duration,
      description: hit.description || spell.description,
    };
  }
  return {
    ...spell,
    school,
  };
}
