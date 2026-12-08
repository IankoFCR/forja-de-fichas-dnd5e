(function (global) {
  "use strict";

  const LANG_STORAGE_KEY = "dnd5e_lang_v1";

  let currentLang = "pt";
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === "en" || saved === "pt") currentLang = saved;
  } catch (e) {
    // Ignore storage error
  }

  function getLang() {
    return currentLang;
  }

  function setLang(lang) {
    currentLang = lang === "en" ? "en" : "pt";
    try {
      localStorage.setItem(LANG_STORAGE_KEY, currentLang);
    } catch (e) {
      // Ignore storage error
    }
    return currentLang;
  }

  function toggleLang() {
    return setLang(currentLang === "pt" ? "en" : "pt");
  }

  // --- 130 Raças ---
  const PT_RACES = {
    "Aarakocra": "Aarakocra",
    "Aasimar": "Aasimar",
    "Aasimar (Fallen)": "Aasimar (Caído)",
    "Aasimar (Protector)": "Aasimar (Protetor)",
    "Aasimar (Scourge)": "Aasimar (Flagelo)",
    "Aasimar; Necrotic Shroud": "Aasimar; Mortalha Necrótica",
    "Aasimar; Radiant Consumption": "Aasimar; Consumo Radiante",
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
  const PT_CLASSES = {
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
  const PT_SUBCLASSES = {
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
  const PT_BACKGROUNDS = {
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

  // --- Termos de Regras ---
  const PT_ALIGNMENTS = {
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

  const PT_SIZES = {
    T: "Miúdo",
    S: "Pequeno",
    M: "Médio",
    L: "Grande",
    H: "Enorme",
    G: "Imenso",
  };

  const PT_RESISTANCES = {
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

  const PT_LANGUAGES = {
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

  const PT_SUBCLASS_TITLES = {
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

  const PT_PROF_TERMS = {
    light: "Armaduras Leves",
    medium: "Armaduras Médias",
    heavy: "Armaduras Pesadas",
    shield: "Escudos",
    shields: "Escudos",
    simple: "Armas Simples",
    martial: "Armas Marciais",
    "firearms (optional)": "Armas de Fogo (opcional)",
    "corporal weapons": "Armas Corporais",
  };

  // --- Descrições PHB em PT-BR (Traços Raciais, Antecedentes, Características de Classe) ---
  const PT_PHB_RACE_TRAITS = {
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

  const PT_PHB_BG_FEATURES = {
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
  };

  const PT_PHB_CLASS_FEATURES = {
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

  // --- Helpers de Tradução ---
  function isPt() {
    return currentLang === "pt";
  }

  function tRaceName(race) {
    if (!race) return "";
    if (!isPt() || race.source === "Xyleff") return race.name;
    return PT_RACES[race.name] || race.name;
  }

  function tRaceBaseName(race) {
    if (!race) return "";
    if (!isPt() || race.source === "Xyleff") return race.baseName || race.name;
    return PT_RACES[race.baseName] || PT_RACES[race.name] || race.baseName || race.name;
  }

  function tBaseRaceKey(baseKey) {
    if (!baseKey) return "";
    if (!isPt()) return baseKey;
    return PT_RACES[baseKey] || baseKey;
  }

  function tClassName(cls) {
    if (!cls) return "";
    if (!isPt() || cls.source === "Xyleff") return cls.name;
    return PT_CLASSES[cls.name] || cls.name;
  }

  function tSubclassName(sc) {
    if (!sc) return "";
    if (!isPt() || sc.source === "Xyleff") return sc.name;
    return PT_SUBCLASSES[sc.name] || sc.name;
  }

  function tSubclassTitle(title) {
    if (!title || !isPt()) return title || "Subclass";
    return PT_SUBCLASS_TITLES[title] || title;
  }

  function tBgName(bg) {
    if (!bg) return "";
    if (!isPt() || bg.source === "Xyleff") return bg.name;
    return PT_BACKGROUNDS[bg.name] || bg.name;
  }

  function tAlignment(al) {
    if (!al || !isPt()) return al || "-";
    return PT_ALIGNMENTS[al] || al;
  }

  function tLanguage(lang) {
    if (!lang || !isPt()) return lang || "";
    return PT_LANGUAGES[lang] || lang;
  }

  function tResistance(res) {
    if (!res || !isPt()) return res || "";
    return PT_RESISTANCES[String(res).toLowerCase()] || res;
  }

  function tSize(sizeArr) {
    const arr = Array.isArray(sizeArr) ? sizeArr : [sizeArr || "M"];
    if (!isPt()) return arr.join("/");
    return arr.map((s) => PT_SIZES[s] || s).join("/");
  }

  function feetToMeters(ft) {
    const m = Math.round((Number(ft || 30) * 0.3) * 10) / 10;
    return String(m).replace(".", ",") + " m";
  }

  function tSpeedNum(ft) {
    if (!isPt()) return `${ft} ft`;
    return feetToMeters(ft);
  }

  function tSpeed(speedText) {
    if (!speedText || !isPt()) return speedText || "30 ft.";
    let out = speedText
      .replace(/(\d+)\s*ft\.?/gi, (_, num) => feetToMeters(num))
      .replace(/\bfly\b/gi, "voo")
      .replace(/\bswim\b/gi, "natação")
      .replace(/\bclimb\b/gi, "escalada")
      .replace(/\bburrow\b/gi, "escavação")
      .replace(/equal to walk/gi, "igual à caminhada");
    return out;
  }

  function tProfList(arr) {
    if (!Array.isArray(arr) || arr.length === 0) return [];
    if (!isPt()) return arr;
    return arr.map((item) => PT_PROF_TERMS[String(item).toLowerCase()] || item);
  }

  function tRaceTrait(tr) {
    if (!tr || !isPt()) return tr;
    const exactMap = global.DND_I18N_RACE_TRAITS;
    if (exactMap) {
      const exactKey = `${tr.name || ""}\u0000${tr.text || ""}`;
      if (exactMap[exactKey]) return exactMap[exactKey];
    }
    const hit = PT_PHB_RACE_TRAITS[tr.name];
    if (hit) return hit;
    return tr;
  }

  function tBgFeature(feat) {
    if (!feat || !isPt()) return feat;
    const hit = PT_PHB_BG_FEATURES[feat.name];
    if (hit) return hit;
    return feat;
  }

  function tClassFeature(f) {
    if (!f || !isPt() || f.source === "Xyleff") return f;
    // Direct match or match base name before ":" (e.g., "Fighting Style: Archery")
    const baseName = f.name.split(":")[0].trim();
    const hit = PT_PHB_CLASS_FEATURES[f.name] || PT_PHB_CLASS_FEATURES[baseName];
    if (hit) {
      return {
        ...f,
        name: f.name.includes(":") ? `${hit.name}: ${f.name.split(":")[1].trim()}` : hit.name,
        text: f.text ? `${hit.text}\n\n[Original EN]\n${f.text}` : hit.text,
      };
    }
    return f;
  }

  global.DND_I18N = {
    getLang,
    setLang,
    toggleLang,
    isPt,
    PT_RACES,
    PT_CLASSES,
    PT_SUBCLASSES,
    PT_BACKGROUNDS,
    tRaceName,
    tRaceBaseName,
    tBaseRaceKey,
    tClassName,
    tSubclassName,
    tSubclassTitle,
    tBgName,
    tAlignment,
    tLanguage,
    tResistance,
    tSize,
    tSpeed,
    tSpeedNum,
    tProfList,
    tRaceTrait,
    tBgFeature,
    tClassFeature,
  };
})(window);
