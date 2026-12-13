import type { SubclassChoiceGroup } from "../types/dnd";

export const SUBCLASS_CHOICE_GROUPS: SubclassChoiceGroup[] = [
  // =========================================================================
  // 1. Barbarian — Path of the Totem Warrior (PHB)
  // =========================================================================
  {
    id: "totem-spirit",
    subclassId: "barbarian-path-of-the-totem-warrior__phb",
    name: "Totem Spirit",
    description: "Choose a totem animal spirit whose blessing empowers your rage at 3rd level.",
    level: 3,
    count: 1,
    options: [
      {
        id: "bear",
        name: "Bear",
        text: "While raging, you have resistance to all damage except psychic damage.",
      },
      {
        id: "eagle",
        name: "Eagle",
        text: "While raging without heavy armor, opportunity attacks against you have disadvantage, and you can Dash as a bonus action.",
      },
      {
        id: "elk",
        name: "Elk",
        text: "While raging without heavy armor, your walking speed increases by 15 feet.",
      },
      {
        id: "tiger",
        name: "Tiger",
        text: "While raging, you add 10 feet to your long jump distance and 3 feet to your high jump distance.",
      },
      {
        id: "wolf",
        name: "Wolf",
        text: "While raging, your allies have advantage on melee attack rolls against any hostile creature within 5 feet of you.",
      },
    ],
  },
  {
    id: "aspect-of-the-beast",
    subclassId: "barbarian-path-of-the-totem-warrior__phb",
    name: "Aspect of the Beast",
    description: "Choose a totem animal to gain a permanent supernatural benefit at 6th level.",
    level: 6,
    count: 1,
    options: [
      {
        id: "bear",
        name: "Bear",
        text: "Your carrying capacity is doubled, and you have advantage on Strength checks to push, pull, lift, or break objects.",
      },
      {
        id: "eagle",
        name: "Eagle",
        text: "You can see clearly up to 1 mile away, and dim light does not impose disadvantage on Wisdom (Perception) checks.",
      },
      {
        id: "elk",
        name: "Elk",
        text: "Your travel pace is doubled for yourself and up to ten companions while traveling on foot.",
      },
      {
        id: "tiger",
        name: "Tiger",
        text: "You gain proficiency in two skills chosen from Athletics, Acrobatics, Stealth, and Survival.",
      },
      {
        id: "wolf",
        name: "Wolf",
        text: "You can track creatures while traveling at a fast pace, and you can move stealthily while traveling at a normal pace.",
      },
    ],
  },
  {
    id: "totemic-attunement",
    subclassId: "barbarian-path-of-the-totem-warrior__phb",
    name: "Totemic Attunement",
    description: "Choose a totem animal whose attunement enhances your rage at 14th level.",
    level: 14,
    count: 1,
    options: [
      {
        id: "bear",
        name: "Bear",
        text: "While raging, hostile creatures within 5 feet have disadvantage on attack rolls against targets other than you.",
      },
      {
        id: "eagle",
        name: "Eagle",
        text: "While raging, you gain a flying speed equal to your current walking speed, falling if you end your turn aloft.",
      },
      {
        id: "elk",
        name: "Elk",
        text: "While raging, you can use a bonus action to pass through a Large or smaller creature's space, knocking it prone and dealing 1d12 + STR bludgeoning damage on a failed Strength save.",
      },
      {
        id: "tiger",
        name: "Tiger",
        text: "While raging, if you move at least 20 feet straight toward a creature and hit it with a melee weapon attack, you can make one additional melee weapon attack as a bonus action.",
      },
      {
        id: "wolf",
        name: "Wolf",
        text: "While raging, you can use a bonus action on your turn to knock a Large or smaller creature prone when you hit it with a melee weapon attack.",
      },
    ],
  },

  // =========================================================================
  // 2. Barbarian — Path of the Storm Herald (XGE)
  // =========================================================================
  {
    id: "storm-aura",
    subclassId: "barbarian-path-of-the-storm-herald__xge",
    name: "Storm Aura",
    description: "Choose the environment of your storm aura (Desert, Sea, or Tundra). Grants permanent elemental resistance at 6th level.",
    level: 3,
    count: 1,
    options: [
      {
        id: "desert",
        name: "Desert",
        text: "Storm Aura deals fire damage to creatures in your 10-foot aura. At 6th level, you gain fire resistance and immunity to extreme heat.",
        effects: { minLevel: 6, resistances: ["fire"] },
      },
      {
        id: "sea",
        name: "Sea",
        text: "Storm Aura strikes one creature in your 10-foot aura with lightning. At 6th level, you gain lightning resistance, underwater breathing, and a 30 ft swimming speed.",
        effects: { minLevel: 6, resistances: ["lightning"] },
      },
      {
        id: "tundra",
        name: "Tundra",
        text: "Storm Aura grants temporary hit points to allies in your 10-foot aura. At 6th level, you gain cold resistance and immunity to extreme cold.",
        effects: { minLevel: 6, resistances: ["cold"] },
      },
    ],
  },

  // =========================================================================
  // 3. Blood Hunter — Order of the Mutant (BH2022)
  // =========================================================================
  {
    id: "mutant-formulas",
    subclassId: "blood-hunter-order-of-the-mutant__bh2022",
    name: "Mutagen Formulas",
    description: "Select mutagen formulas known: 4 at 3rd level, 5 at 7th, 6 at 11th, 7 at 15th, and 8 at 18th.",
    level: 3,
    count: { 3: 4, 7: 5, 11: 6, 15: 7, 18: 8 },
    options: [
      {
        id: "aether",
        name: "Aether",
        minLevel: 11,
        text: "Requires 11th level. Gain a 20 ft flying speed for 1 hour, but suffer disadvantage on Strength and Dexterity ability checks.",
      },
      {
        id: "alluring",
        name: "Alluring",
        text: "Gain advantage on Charisma checks, but suffer disadvantage on initiative rolls.",
      },
      {
        id: "celerity",
        name: "Celerity",
        text: "Dexterity score and maximum increase by +3 (+4 at 11th level, +5 at 18th level), but you have disadvantage on Wisdom saving throws.",
      },
      {
        id: "conversant",
        name: "Conversant",
        text: "Gain advantage on Intelligence checks, but suffer disadvantage on Wisdom checks.",
      },
      {
        id: "cruelty",
        name: "Cruelty",
        minLevel: 11,
        text: "Requires 11th level. Make one additional weapon attack as a bonus action after using the Attack action, but suffer disadvantage on INT, WIS, and CHA saves.",
      },
      {
        id: "deftness",
        name: "Deftness",
        text: "Gain advantage on Dexterity checks, but suffer disadvantage on Wisdom checks.",
      },
      {
        id: "embers",
        name: "Embers",
        text: "Gain resistance to fire damage, but suffer vulnerability to cold damage.",
      },
      {
        id: "gelid",
        name: "Gelid",
        text: "Gain resistance to cold damage, but suffer vulnerability to fire damage.",
      },
      {
        id: "impermeable",
        name: "Impermeable",
        text: "Gain resistance to piercing damage, but suffer vulnerability to slashing damage.",
      },
      {
        id: "mobile",
        name: "Mobile",
        text: "Gain immunity to grappled and restrained (and paralyzed at 11th level), but suffer disadvantage on Strength checks.",
      },
      {
        id: "nighteye",
        name: "Nighteye",
        text: "Gain 60 ft darkvision (or +60 ft if you already have it), but suffer Sunlight Sensitivity.",
      },
      {
        id: "percipient",
        name: "Percipient",
        text: "Gain advantage on Wisdom checks, but suffer disadvantage on Charisma checks.",
      },
      {
        id: "potency",
        name: "Potency",
        text: "Strength score and maximum increase by +3 (+4 at 11th level, +5 at 18th level), but you have disadvantage on Dexterity saving throws.",
      },
      {
        id: "precision",
        name: "Precision",
        minLevel: 11,
        text: "Requires 11th level. Weapon attacks score a critical hit on 19-20, but you have disadvantage on Strength saving throws.",
      },
      {
        id: "rapidity",
        name: "Rapidity",
        text: "Speed increases by 10 ft (15 ft at 15th level), but you have disadvantage on Intelligence checks.",
      },
      {
        id: "reconstruction",
        name: "Reconstruction",
        minLevel: 7,
        text: "Requires 7th level. For 1 hour, regain HP equal to your proficiency bonus at the start of your turn while below half HP (minimum 1 HP), but speed is reduced by 10 ft.",
      },
      {
        id: "sagacity",
        name: "Sagacity",
        text: "Intelligence score and maximum increase by +3 (+4 at 11th level, +5 at 18th level), but you have disadvantage on Charisma saving throws.",
      },
      {
        id: "shielded",
        name: "Shielded",
        text: "Gain resistance to slashing damage, but suffer vulnerability to bludgeoning damage.",
      },
      {
        id: "unbreakable",
        name: "Unbreakable",
        text: "Gain resistance to bludgeoning damage, but suffer vulnerability to piercing damage.",
      },
      {
        id: "vermillion",
        name: "Vermillion",
        text: "Gain one additional use of Blood Maledict, but suffer disadvantage on death saving throws.",
      },
    ],
  },

  // =========================================================================
  // 4. Blood Hunter — Order of the Profane Soul (BH2022)
  // =========================================================================
  {
    id: "profane-soul-patron",
    subclassId: "blood-hunter-order-of-the-profane-soul__bh2022",
    name: "Otherworldly Patron",
    description: "Choose your Warlock patron, determining your Rite Focus (3rd), Revealed Arcana (7th), and Unsealed Arcana (15th) benefits.",
    level: 3,
    count: 1,
    options: [
      {
        id: "archfey",
        name: "The Archfey",
        text: "Rite Focus: Rite-damaged foes shed dim light and lose cover/invisibility benefits until your next turn. Revealed Arcana (7th): Blur. Unsealed Arcana (15th): Slow.",
      },
      {
        id: "celestial",
        name: "The Celestial",
        text: "Rite Focus: Bonus action + Blood Maledict use heals a creature within 60 ft for 1 hemocraft die + Hemocraft mod. Revealed Arcana (7th): Lesser Restoration. Unsealed Arcana (15th): Revivify.",
      },
      {
        id: "fathomless",
        name: "The Fathomless",
        text: "Rite Focus: Breathe underwater and reduce speed by 10 ft once per turn on a rite hit. Revealed Arcana (7th): Gust of Wind. Unsealed Arcana (15th): Lightning Bolt.",
      },
      {
        id: "fiend",
        name: "The Fiend",
        text: "Rite Focus: Reroll 1s and 2s on Rite of the Flame extra damage dice. Revealed Arcana (7th): Scorching Ray. Unsealed Arcana (15th): Fireball.",
      },
      {
        id: "genie",
        name: "The Genie",
        text: "Rite Focus: Bonus action + Blood Maledict use grants 30 ft flying speed for Hemocraft mod rounds. Revealed Arcana (7th): Phantasmal Force. Unsealed Arcana (15th): Protection from Energy.",
      },
      {
        id: "great-old-one",
        name: "The Great Old One",
        text: "Rite Focus: Critical hits frighten the target and chosen creatures within 10 ft until your next turn. Revealed Arcana (7th): Detect Thoughts. Unsealed Arcana (15th): Haste.",
      },
      {
        id: "hexblade",
        name: "The Hexblade",
        text: "Rite Focus: Next attack hit on a blood-cursed target deals extra damage equal to proficiency bonus. Revealed Arcana (7th): Branding Smite. Unsealed Arcana (15th): Blink.",
      },
      {
        id: "undead",
        name: "The Undead",
        text: "Rite Focus: Reaction to halve necrotic damage taken; appearance reflects patron during active rite. Revealed Arcana (7th): Blindness/Deafness. Unsealed Arcana (15th): Speak with Dead.",
      },
      {
        id: "undying",
        name: "The Undying",
        text: "Rite Focus: Regain 1 hemocraft die of HP when reducing a hostile threat to 0 HP. Revealed Arcana (7th): Silence. Unsealed Arcana (15th): Bestow Curse.",
      },
    ],
  },

  // =========================================================================
  // 5. Bard — College of Swords (XGE)
  // =========================================================================
  {
    id: "swords-fighting-style",
    subclassId: "bard-college-of-swords__xge",
    name: "Fighting Style",
    description: "Choose a Fighting Style at 3rd level.",
    level: 3,
    count: 1,
    options: [
      {
        id: "dueling",
        name: "Dueling",
        text: "When wielding a melee weapon in one hand and no other weapons, gain a +2 bonus to damage rolls with that weapon.",
      },
      {
        id: "two-weapon-fighting",
        name: "Two-Weapon Fighting",
        text: "When engaging in two-weapon fighting, add your ability modifier to the damage of the bonus-action attack.",
      },
    ],
  },

  // =========================================================================
  // 6. Druid — Circle of the Land (PHB)
  // =========================================================================
  {
    id: "land-terrain",
    subclassId: "druid-circle-of-the-land__phb",
    name: "Circle Spells (Land)",
    description: "Choose the terrain where you became a druid to determine your always-prepared Circle Spells.",
    level: 3,
    count: 1,
    options: [
      {
        id: "arctic",
        name: "Arctic",
        text: "3rd: Hold Person, Spike Growth | 5th: Sleet Storm, Slow | 7th: Freedom of Movement, Ice Storm | 9th: Commune with Nature, Cone of Cold.",
      },
      {
        id: "coast",
        name: "Coast",
        text: "3rd: Mirror Image, Misty Step | 5th: Water Breathing, Water Walk | 7th: Control Water, Freedom of Movement | 9th: Conjure Elemental, Scrying.",
      },
      {
        id: "desert",
        name: "Desert",
        text: "3rd: Blur, Silence | 5th: Create Food and Water, Protection from Energy | 7th: Blight, Hallucinatory Terrain | 9th: Insect Plague, Wall of Stone.",
      },
      {
        id: "forest",
        name: "Forest",
        text: "3rd: Barkskin, Spider Climb | 5th: Call Lightning, Plant Growth | 7th: Divination, Freedom of Movement | 9th: Commune with Nature, Tree Stride.",
      },
      {
        id: "grassland",
        name: "Grassland",
        text: "3rd: Invisibility, Pass without Trace | 5th: Daylight, Haste | 7th: Divination, Freedom of Movement | 9th: Dream, Insect Plague.",
      },
      {
        id: "mountain",
        name: "Mountain",
        text: "3rd: Spider Climb, Spike Growth | 5th: Lightning Bolt, Meld into Stone | 7th: Stone Shape, Stoneskin | 9th: Passwall, Wall of Stone.",
      },
      {
        id: "swamp",
        name: "Swamp",
        text: "3rd: Darkness, Melf's Acid Arrow | 5th: Water Walk, Stinking Cloud | 7th: Freedom of Movement, Locate Creature | 9th: Insect Plague, Scrying.",
      },
      {
        id: "underdark",
        name: "Underdark",
        text: "3rd: Spider Climb, Web | 5th: Gaseous Form, Stinking Cloud | 7th: Greater Invisibility, Stone Shape | 9th: Cloudkill, Insect Plague.",
      },
    ],
  },

  // =========================================================================
  // 7. Fighter — Battle Master (PHB + TCE)
  // =========================================================================
  {
    id: "battle-master-maneuvers",
    subclassId: "fighter-battle-master__phb",
    name: "Maneuvers",
    description: "Select Battle Master maneuvers: 3 at 3rd level, 5 at 7th, 7 at 10th, and 9 at 15th.",
    level: 3,
    count: { 3: 3, 7: 5, 10: 7, 15: 9 },
    options: [
      { id: "ambush", name: "Ambush", text: "Expend 1 superiority die to add its roll to a Stealth check or initiative roll." },
      { id: "bait-and-switch", name: "Bait and Switch", text: "Swap places with a willing ally within 5 ft; expend 1 die to add to AC until your next turn." },
      { id: "brace", name: "Brace", text: "Reaction + 1 die to make a melee attack with extra die damage when a creature enters your reach." },
      { id: "commanders-strike", name: "Commander's Strike", text: "Forgo one attack and use bonus action + 1 die so an ally can make a reaction weapon attack with extra damage." },
      { id: "commanding-presence", name: "Commanding Presence", text: "Expend 1 superiority die to add its roll to an Intimidation, Performance, or Persuasion check." },
      { id: "disarming-attack", name: "Disarming Attack", text: "Add 1 die to weapon damage; target makes a STR save or drops one held item." },
      { id: "distracting-strike", name: "Distracting Strike", text: "Add 1 die to weapon damage; next attack roll against the target by another creature has advantage." },
      { id: "evasive-footwork", name: "Evasive Footwork", text: "Expend 1 die while moving to add the die roll to your AC until you stop moving." },
      { id: "feinting-attack", name: "Feinting Attack", text: "Bonus action + 1 die for advantage on your next attack roll against a target within 5 ft and extra die damage." },
      { id: "goading-attack", name: "Goading Attack", text: "Add 1 die to weapon damage; target makes a WIS save or has disadvantage on attacks against others." },
      { id: "grappling-strike", name: "Grappling Strike", text: "After hitting with a melee attack, bonus action + 1 die to grapple the target, adding the die to Athletics." },
      { id: "lunging-attack", name: "Lunging Attack", text: "Expend 1 die to increase melee weapon reach by 5 ft for one attack and add the die to damage." },
      { id: "maneuvering-attack", name: "Maneuvering Attack", text: "Add 1 die to weapon damage; one ally moves up to half speed as a reaction without provoking opportunity attacks from the target." },
      { id: "menacing-attack", name: "Menacing Attack", text: "Add 1 die to weapon damage; target makes a WIS save or becomes frightened of you until the end of your next turn." },
      { id: "parry", name: "Parry", text: "Reaction + 1 die when hit by a melee attack to reduce damage by the die roll + DEX modifier." },
      { id: "precision-attack", name: "Precision Attack", text: "Expend 1 die to add its roll to a weapon attack roll." },
      { id: "pushing-attack", name: "Pushing Attack", text: "Add 1 die to weapon damage; Large or smaller target makes a STR save or is pushed up to 15 ft." },
      { id: "quick-toss", name: "Quick Toss", text: "Bonus action + 1 die to draw and make a thrown weapon attack, adding the die to damage." },
      { id: "rally", name: "Rally", text: "Bonus action + 1 die to grant an ally temporary HP equal to the die roll + CHA modifier." },
      { id: "riposte", name: "Riposte", text: "Reaction + 1 die when a creature misses you with a melee attack to make a melee attack with extra die damage." },
      { id: "sweeping-attack", name: "Sweeping Attack", text: "On a melee hit, expend 1 die to deal the die roll in damage to another creature within 5 ft if the original roll would hit it." },
      { id: "tactical-assessment", name: "Tactical Assessment", text: "Expend 1 die to add its roll to a History, Insight, or Investigation check." },
      { id: "trip-attack", name: "Trip Attack", text: "Add 1 die to weapon damage; Large or smaller target makes a STR save or is knocked prone." },
    ],
  },

  // =========================================================================
  // 8. Fighter — Arcane Archer (XGE)
  // =========================================================================
  {
    id: "arcane-archer-lore",
    subclassId: "fighter-arcane-archer__xge",
    name: "Arcane Archer Lore",
    description: "Gain proficiency in either Arcana or Nature (plus Prestidigitation or Druidcraft cantrip).",
    level: 3,
    count: 1,
    options: [
      {
        id: "arcana",
        name: "Arcana (+ Prestidigitation)",
        text: "You gain proficiency in the Arcana skill and learn the Prestidigitation cantrip.",
        effects: { skills: ["arcana"] },
      },
      {
        id: "nature",
        name: "Nature (+ Druidcraft)",
        text: "You gain proficiency in the Nature skill and learn the Druidcraft cantrip.",
        effects: { skills: ["nature"] },
      },
    ],
  },
  {
    id: "arcane-shots",
    subclassId: "fighter-arcane-archer__xge",
    name: "Arcane Shot Options",
    description: "Select Arcane Shot options: 2 at 3rd level, 3 at 7th, 4 at 10th, 5 at 15th, and 6 at 18th.",
    level: 3,
    count: { 3: 2, 7: 3, 10: 4, 15: 5, 18: 6 },
    options: [
      { id: "banishing-arrow", name: "Banishing Arrow", text: "CHA save or target is banished to a harmless demiplane until the end of its next turn (2d6 force damage at 18th level)." },
      { id: "beguiling-arrow", name: "Beguiling Arrow", text: "+2d6 psychic damage (+4d6 at 18th) and target makes a WIS save or is charmed by a chosen ally until your next turn." },
      { id: "bursting-arrow", name: "Bursting Arrow", text: "Target and all creatures within 10 ft take 2d6 force damage (4d6 at 18th level)." },
      { id: "enfeebling-arrow", name: "Enfeebling Arrow", text: "+2d6 necrotic damage (+4d6 at 18th) and CON save or target deals half weapon damage until your next turn." },
      { id: "grasping-arrow", name: "Grasping Arrow", text: "+2d6 poison damage (+4d6 at 18th), speed reduced by 10 ft, and target takes 2d6 slashing damage on movement until removed." },
      { id: "piercing-arrow", name: "Piercing Arrow", text: "Arrow fires in a 30-ft line; creatures make a DEX save or take weapon damage + 1d6 piercing (+2d6 at 18th)." },
      { id: "seeking-arrow", name: "Seeking Arrow", text: "Homing arrow ignores half/three-quarters cover; DEX save or takes weapon damage + 1d6 force (+2d6 at 18th) and is revealed." },
      { id: "shadow-arrow", name: "Shadow Arrow", text: "+2d6 psychic damage (+4d6 at 18th) and WIS save or target cannot see beyond 5 ft until your next turn." },
    ],
  },

  // =========================================================================
  // 9. Fighter — Rune Knight (TCE)
  // =========================================================================
  {
    id: "rune-knight-runes",
    subclassId: "fighter-rune-knight__tce",
    name: "Runes Known (Rune Carver)",
    description: "Select runes known: 2 at 3rd level, 3 at 7th, 4 at 10th, and 5 at 15th.",
    level: 3,
    count: { 3: 2, 7: 3, 10: 4, 15: 5 },
    options: [
      {
        id: "cloud-rune",
        name: "Cloud Rune",
        text: "Passive: Advantage on Sleight of Hand and Deception. Active (Reaction): Redirect an attack hit within 30 ft to another creature.",
      },
      {
        id: "fire-rune",
        name: "Fire Rune",
        text: "Passive: Double proficiency bonus for proficient tools. Active (Hit): +2d6 fire damage and STR save or target is restrained and takes 2d6 fire damage each turn.",
      },
      {
        id: "frost-rune",
        name: "Frost Rune",
        text: "Passive: Advantage on Animal Handling and Intimidation. Active (Bonus Action): Gain +2 to Strength and Constitution checks and saves for 10 minutes.",
      },
      {
        id: "stone-rune",
        name: "Stone Rune",
        text: "Passive: Advantage on Insight and gain 120 ft darkvision. Active (Reaction): Charm a creature within 30 ft (WIS save) and incapacitate it.",
        effects: { darkvision: 120 },
      },
      {
        id: "hill-rune",
        name: "Hill Rune",
        minLevel: 7,
        text: "Requires 7th level. Passive: Advantage on saves vs poisoned and poison resistance. Active (Bonus Action): Gain resistance to bludgeoning, piercing, and slashing damage for 1 minute.",
      },
      {
        id: "storm-rune",
        name: "Storm Rune",
        minLevel: 7,
        text: "Requires 7th level. Passive: Advantage on Arcana and cannot be surprised while conscious. Active (Bonus Action): Enter prophetic state for 1 minute to grant advantage/disadvantage as a reaction.",
      },
    ],
  },

  // =========================================================================
  // 10. Fighter — Champion (PHB)
  // =========================================================================
  {
    id: "champion-fighting-style",
    subclassId: "fighter-champion__phb",
    name: "Additional Fighting Style",
    description: "Choose a second Fighting Style at 10th level.",
    level: 10,
    count: 1,
    options: [
      { id: "archery", name: "Archery", text: "Gain a +2 bonus to attack rolls you make with ranged weapons." },
      { id: "defense", name: "Defense", text: "While wearing armor, gain a +1 bonus to AC." },
      { id: "dueling", name: "Dueling", text: "When wielding a melee weapon in one hand and no other weapons, gain +2 to damage rolls with it." },
      { id: "great-weapon-fighting", name: "Great Weapon Fighting", text: "Reroll 1s and 2s on damage dice for melee weapons wielded with two hands." },
      { id: "protection", name: "Protection", text: "Use reaction with a shield to impose disadvantage on an attack against an ally within 5 ft." },
      { id: "two-weapon-fighting", name: "Two-Weapon Fighting", text: "Add your ability modifier to the damage of the bonus-action off-hand attack." },
    ],
  },

  // =========================================================================
  // 11. Fighter — Gunslinger (MercerGunslinger)
  // =========================================================================
  {
    id: "gunslinger-trick-shots",
    subclassId: "fighter-gunslinger__mercergunslinger",
    name: "Trick Shots",
    description: "Select Trick Shots known: 2 at 3rd level, 3 at 7th, 4 at 10th, 5 at 15th, and 6 at 18th.",
    level: 3,
    count: { 3: 2, 7: 3, 10: 4, 15: 5, 18: 6 },
    options: [
      { id: "bullying-shot", name: "Bullying Shot", text: "Expend 1 grit point to gain advantage on a Charisma (Intimidation) check." },
      { id: "dazing-shot", name: "Dazing Shot", text: "Expend 1 grit point on a firearm attack; on hit, CON save or target has disadvantage on attacks until the end of its next turn." },
      { id: "deadeye-shot", name: "Deadeye Shot", text: "Expend 1 grit point to gain advantage on a firearm attack roll." },
      { id: "disarming-shot", name: "Disarming Shot", text: "Expend 1 grit point on a firearm attack; on hit, STR save or target drops 1 held object pushed 10 ft away." },
      { id: "forceful-shot", name: "Forceful Shot", text: "Expend 1 grit point on a firearm attack; on hit, STR save or target is pushed 15 ft away." },
      { id: "piercing-shot", name: "Piercing Shot", text: "Expend 1 grit point (+1 misfire); on hit, make disadvantaged attacks against creatures in a line behind the target." },
      { id: "winging-shot", name: "Winging Shot", text: "Expend 1 grit point on a firearm attack; on hit, STR save or target is knocked prone." },
      { id: "violent-shot", name: "Violent Shot", text: "Expend 1+ grit points (+2 misfire per grit) to add 1 extra weapon damage die per grit spent on a hit." },
    ],
  },

  // =========================================================================
  // 12. Monk — Way of the Four Elements (PHB)
  // =========================================================================
  {
    id: "four-elements-disciplines",
    subclassId: "monk-way-of-the-four-elements__phb",
    name: "Elemental Disciplines",
    description: "In addition to Elemental Attunement, select Elemental Disciplines: 1 at 3rd level, 2 at 6th, 3 at 11th, and 4 at 17th.",
    level: 3,
    count: { 3: 1, 6: 2, 11: 3, 17: 4 },
    options: [
      { id: "fangs-of-the-fire-snake", name: "Fangs of the Fire Snake", text: "1 ki: unarmed strikes gain +10 ft reach and deal fire damage (+1d10 fire on hit for 1 extra ki)." },
      { id: "fist-of-four-thunders", name: "Fist of Four Thunders", text: "2 ki: cast Thunderwave." },
      { id: "fist-of-unbroken-air", name: "Fist of Unbroken Air", text: "2+ ki: action, 30 ft range, STR save or 3d10 bludgeoning (+1d10/ki), pushed 20 ft, knocked prone." },
      { id: "rush-of-the-gale-spirits", name: "Rush of the Gale Spirits", text: "2 ki: cast Gust of Wind." },
      { id: "shape-the-flowing-river", name: "Shape the Flowing River", text: "1 ki: freeze, thaw, or reshape water/ice within 120 ft (30-ft cube)." },
      { id: "sweeping-cinder-strike", name: "Sweeping Cinder Strike", text: "2 ki: cast Burning Hands." },
      { id: "water-whip", name: "Water Whip", text: "2+ ki: action, 30 ft range, DEX save or 3d10 bludgeoning (+1d10/ki) and pulled 25 ft or knocked prone." },
      { id: "clench-of-the-north-wind", name: "Clench of the North Wind", minLevel: 6, text: "Requires 6th level. 3 ki: cast Hold Person." },
      { id: "gong-of-the-summit", name: "Gong of the Summit", minLevel: 6, text: "Requires 6th level. 3 ki: cast Shatter." },
      { id: "flames-of-the-phoenix", name: "Flames of the Phoenix", minLevel: 11, text: "Requires 11th level. 4 ki: cast Fireball." },
      { id: "mist-stance", name: "Mist Stance", minLevel: 11, text: "Requires 11th level. 4 ki: cast Gaseous Form on yourself." },
      { id: "ride-the-wind", name: "Ride the Wind", minLevel: 11, text: "Requires 11th level. 4 ki: cast Fly on yourself." },
      { id: "breath-of-winter", name: "Breath of Winter", minLevel: 17, text: "Requires 17th level. 6 ki: cast Cone of Cold." },
      { id: "eternal-mountain-defense", name: "Eternal Mountain Defense", minLevel: 17, text: "Requires 17th level. 5 ki: cast Stoneskin on yourself." },
      { id: "river-of-hungry-flame", name: "River of Hungry Flame", minLevel: 17, text: "Requires 17th level. 5 ki: cast Wall of Fire." },
      { id: "wave-of-rolling-earth", name: "Wave of Rolling Earth", minLevel: 17, text: "Requires 17th level. 6 ki: cast Wall of Stone." },
    ],
  },

  // =========================================================================
  // 13. Ranger — Hunter (PHB)
  // =========================================================================
  {
    id: "hunters-prey",
    subclassId: "ranger-hunter__phb",
    name: "Hunter's Prey",
    description: "Choose one Hunter's Prey feature at 3rd level.",
    level: 3,
    count: 1,
    options: [
      { id: "colossus-slayer", name: "Colossus Slayer", text: "Once per turn, deal an extra 1d8 weapon damage if the target is below its hit point maximum." },
      { id: "giant-killer", name: "Giant Killer", text: "When a Large or larger creature within 5 ft hits or misses you, use your reaction to attack it." },
      { id: "horde-breaker", name: "Horde Breaker", text: "Once per turn when making a weapon attack, make another attack with the same weapon against a different creature within 5 ft." },
    ],
  },
  {
    id: "defensive-tactics",
    subclassId: "ranger-hunter__phb",
    name: "Defensive Tactics",
    description: "Choose one Defensive Tactics feature at 7th level.",
    level: 7,
    count: 1,
    options: [
      { id: "escape-the-horde", name: "Escape the Horde", text: "Opportunity attacks against you are made with disadvantage." },
      { id: "multiattack-defense", name: "Multiattack Defense", text: "When a creature hits you, gain +4 AC against all subsequent attacks made by that creature this turn." },
      { id: "steel-will", name: "Steel Will", text: "You have advantage on saving throws against being frightened." },
    ],
  },
  {
    id: "multiattack",
    subclassId: "ranger-hunter__phb",
    name: "Multiattack",
    description: "Choose one Multiattack feature at 11th level.",
    level: 11,
    count: 1,
    options: [
      { id: "volley", name: "Volley", text: "Use your action to make a ranged attack against any number of creatures within 10 feet of a point you can see." },
      { id: "whirlwind-attack", name: "Whirlwind Attack", text: "Use your action to make a melee attack against any number of creatures within 5 feet of you." },
    ],
  },
  {
    id: "superior-hunters-defense",
    subclassId: "ranger-hunter__phb",
    name: "Superior Hunter's Defense",
    description: "Choose one Superior Hunter's Defense feature at 15th level.",
    level: 15,
    count: 1,
    options: [
      { id: "evasion", name: "Evasion", text: "Take no damage on a successful DEX save for half damage, and only half damage on a failure." },
      { id: "stand-against-the-tide", name: "Stand Against the Tide", text: "When a hostile creature misses you with a melee attack, use your reaction to force it to repeat that attack against another creature." },
      { id: "uncanny-dodge", name: "Uncanny Dodge", text: "Use your reaction to halve the damage of an attack that hits you from an attacker you can see." },
    ],
  },

  // =========================================================================
  // 14. Sorcerer — Draconic Bloodline (PHB)
  // =========================================================================
  {
    id: "dragon-ancestor",
    subclassId: "sorcerer-draconic-bloodline__phb",
    name: "Dragon Ancestor",
    description: "Choose the dragon type of your ancestry, setting the damage type for Elemental Affinity.",
    level: 1,
    count: 1,
    options: [
      { id: "black", name: "Black (Acid)", text: "Damage type: Acid. You speak, read, and write Draconic; double proficiency on CHA checks with dragons.", effects: { languages: ["Draconic"] } },
      { id: "blue", name: "Blue (Lightning)", text: "Damage type: Lightning. You speak, read, and write Draconic; double proficiency on CHA checks with dragons.", effects: { languages: ["Draconic"] } },
      { id: "brass", name: "Brass (Fire)", text: "Damage type: Fire. You speak, read, and write Draconic; double proficiency on CHA checks with dragons.", effects: { languages: ["Draconic"] } },
      { id: "bronze", name: "Bronze (Lightning)", text: "Damage type: Lightning. You speak, read, and write Draconic; double proficiency on CHA checks with dragons.", effects: { languages: ["Draconic"] } },
      { id: "copper", name: "Copper (Acid)", text: "Damage type: Acid. You speak, read, and write Draconic; double proficiency on CHA checks with dragons.", effects: { languages: ["Draconic"] } },
      { id: "gold", name: "Gold (Fire)", text: "Damage type: Fire. You speak, read, and write Draconic; double proficiency on CHA checks with dragons.", effects: { languages: ["Draconic"] } },
      { id: "green", name: "Green (Poison)", text: "Damage type: Poison. You speak, read, and write Draconic; double proficiency on CHA checks with dragons.", effects: { languages: ["Draconic"] } },
      { id: "red", name: "Red (Fire)", text: "Damage type: Fire. You speak, read, and write Draconic; double proficiency on CHA checks with dragons.", effects: { languages: ["Draconic"] } },
      { id: "silver", name: "Silver (Cold)", text: "Damage type: Cold. You speak, read, and write Draconic; double proficiency on CHA checks with dragons.", effects: { languages: ["Draconic"] } },
      { id: "white", name: "White (Cold)", text: "Damage type: Cold. You speak, read, and write Draconic; double proficiency on CHA checks with dragons.", effects: { languages: ["Draconic"] } },
    ],
  },

  // =========================================================================
  // 15. Sorcerer — Divine Soul (XGE)
  // =========================================================================
  {
    id: "divine-magic-affinity",
    subclassId: "sorcerer-divine-soul__xge",
    name: "Divine Magic Affinity",
    description: "Choose the alignment affinity of your divine source, determining your extra known spell.",
    level: 1,
    count: 1,
    options: [
      { id: "good", name: "Good", text: "You learn the Cure Wounds spell, which counts as a sorcerer spell and does not count against spells known." },
      { id: "evil", name: "Evil", text: "You learn the Inflict Wounds spell, which counts as a sorcerer spell and does not count against spells known." },
      { id: "law", name: "Law", text: "You learn the Bless spell, which counts as a sorcerer spell and does not count against spells known." },
      { id: "chaos", name: "Chaos", text: "You learn the Bane spell, which counts as a sorcerer spell and does not count against spells known." },
      { id: "neutrality", name: "Neutrality", text: "You learn the Protection from Evil and Good spell, which counts as a sorcerer spell and does not count against spells known." },
    ],
  },

  // =========================================================================
  // 16. Warlock — The Genie (TCE)
  // =========================================================================
  {
    id: "genie-kind",
    subclassId: "warlock-the-genie__tce",
    name: "Genie Kind",
    description: "Choose your genie patron's kind. Grants bonus elemental damage, expanded spells, and permanent damage resistance at 6th level.",
    level: 1,
    count: 1,
    options: [
      {
        id: "dao",
        name: "Dao (Earth)",
        text: "Genie's Wrath deals bludgeoning damage. Expanded spells include Sanctuary, Spike Growth, Meld into Stone, Stone Shape, Wall of Stone. At 6th level, gain resistance to bludgeoning damage.",
        effects: { minLevel: 6, resistances: ["bludgeoning"] },
      },
      {
        id: "djinni",
        name: "Djinni (Air)",
        text: "Genie's Wrath deals thunder damage. Expanded spells include Thunderwave, Gust of Wind, Wind Wall, Greater Invisibility, Seeming. At 6th level, gain resistance to thunder damage.",
        effects: { minLevel: 6, resistances: ["thunder"] },
      },
      {
        id: "efreeti",
        name: "Efreeti (Fire)",
        text: "Genie's Wrath deals fire damage. Expanded spells include Burning Hands, Scorching Ray, Fireball, Fire Shield, Flame Strike. At 6th level, gain resistance to fire damage.",
        effects: { minLevel: 6, resistances: ["fire"] },
      },
      {
        id: "marid",
        name: "Marid (Water)",
        text: "Genie's Wrath deals cold damage. Expanded spells include Fog Cloud, Blur, Sleet Storm, Control Water, Cone of Cold. At 6th level, gain resistance to cold damage.",
        effects: { minLevel: 6, resistances: ["cold"] },
      },
    ],
  },

  // =========================================================================
  // 17. Artificer — Armorer (TCE)
  // =========================================================================
  {
    id: "armorer-model",
    subclassId: "artificer-armorer__tce",
    name: "Armor Model",
    description: "Choose the active configuration for your Arcane Armor (Guardian or Infiltrator).",
    level: 3,
    count: 1,
    options: [
      {
        id: "guardian",
        name: "Guardian",
        text: "Thunder Gauntlets (1d8 thunder, imposes disadvantage on attacks against others) and Defensive Field (bonus action temporary HP equal to artificer level).",
      },
      {
        id: "infiltrator",
        name: "Infiltrator",
        text: "Lightning Launcher (1d6 lightning, +1d6 once per turn), +5 ft walking speed, and advantage on Stealth checks.",
        effects: { speedBonus: 5 },
      },
    ],
  },
];

export function getChoiceGroupsForSubclass(subclassId: string | null | undefined): SubclassChoiceGroup[] {
  if (!subclassId) return [];
  return SUBCLASS_CHOICE_GROUPS.filter((g) => g.subclassId === subclassId);
}
