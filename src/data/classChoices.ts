import type { ClassChoiceGroup } from "../types/dnd";

export const CLASS_CHOICE_GROUPS: ClassChoiceGroup[] = [
  // =========================================================================
  // 1. Fighter (PHB / TCE) — Fighting Style
  // =========================================================================
  {
    id: "fighter-fighting-style",
    classId: "fighter__phb",
    name: "Fighting Style",
    description: "Choose a specialized fighting style at 1st level.",
    level: 1,
    count: 1,
    options: [
      {
        id: "archery",
        name: "Archery",
        source: "PHB",
        fightingStyleId: "archery",
        text: "You gain a +2 bonus to attack rolls you make with ranged weapons.",
      },
      {
        id: "defense",
        name: "Defense",
        source: "PHB",
        fightingStyleId: "defense",
        text: "While you are wearing armor, you gain a +1 bonus to AC.",
      },
      {
        id: "dueling",
        name: "Dueling",
        source: "PHB",
        fightingStyleId: "dueling",
        text: "When you are wielding a melee weapon in one hand and no other weapons, you gain a +2 bonus to damage rolls with that weapon.",
      },
      {
        id: "great-weapon-fighting",
        name: "Great Weapon Fighting",
        source: "PHB",
        fightingStyleId: "great-weapon-fighting",
        text: "When you roll a 1 or 2 on a damage die for an attack you make with a melee weapon that you are wielding with two hands, you can reroll the die and must use the new roll.",
      },
      {
        id: "protection",
        name: "Protection",
        source: "PHB",
        fightingStyleId: "protection",
        text: "When a creature you can see attacks a target other than you that is within 5 feet of you, you can use your reaction to impose disadvantage on the attack roll (requires a shield).",
      },
      {
        id: "two-weapon-fighting",
        name: "Two-Weapon Fighting",
        source: "PHB",
        fightingStyleId: "two-weapon-fighting",
        text: "When you engage in two-weapon fighting, you can add your ability modifier to the damage of the second attack.",
      },
      {
        id: "blind-fighting",
        name: "Blind Fighting",
        source: "TCE",
        fightingStyleId: "blind-fighting",
        text: "You have blindsight with a range of 10 feet, allowing you to effectively see anything not behind total cover within that range.",
      },
      {
        id: "interception",
        name: "Interception",
        source: "TCE",
        fightingStyleId: "interception",
        text: "When a creature you can see hits a target other than you within 5 feet, use your reaction to reduce the damage by 1d10 + your proficiency bonus (requires a shield or simple/martial weapon).",
      },
      {
        id: "superior-technique",
        name: "Superior Technique",
        source: "TCE",
        fightingStyleId: "superior-technique",
        text: "You learn one maneuver of your choice from the Battle Master archetype and gain one d6 superiority die (regained on a short or long rest).",
      },
      {
        id: "thrown-weapon-fighting",
        name: "Thrown Weapon Fighting",
        source: "TCE",
        fightingStyleId: "thrown-weapon-fighting",
        text: "You can draw a weapon with the thrown property as part of the attack, and you gain a +2 bonus to damage rolls with ranged attacks made using a thrown weapon.",
      },
      {
        id: "unarmed-fighting",
        name: "Unarmed Fighting",
        source: "TCE",
        fightingStyleId: "unarmed-fighting",
        text: "Your unarmed strikes deal 1d6 + STR bludgeoning damage (1d8 if not wielding any weapons or a shield). At the start of your turn, deal 1d4 bludgeoning damage to one creature grappled by you.",
      },
    ],
  },

  // =========================================================================
  // 2. Paladin (PHB / TCE) — Fighting Style
  // =========================================================================
  {
    id: "paladin-fighting-style",
    classId: "paladin__phb",
    name: "Fighting Style",
    description: "Choose a fighting style at 2nd level.",
    level: 2,
    count: 1,
    options: [
      {
        id: "defense",
        name: "Defense",
        source: "PHB",
        fightingStyleId: "defense",
        text: "While you are wearing armor, you gain a +1 bonus to AC.",
      },
      {
        id: "dueling",
        name: "Dueling",
        source: "PHB",
        fightingStyleId: "dueling",
        text: "When you are wielding a melee weapon in one hand and no other weapons, you gain a +2 bonus to damage rolls with that weapon.",
      },
      {
        id: "great-weapon-fighting",
        name: "Great Weapon Fighting",
        source: "PHB",
        fightingStyleId: "great-weapon-fighting",
        text: "When you roll a 1 or 2 on a damage die for an attack you make with a melee weapon that you are wielding with two hands, you can reroll the die and must use the new roll.",
      },
      {
        id: "protection",
        name: "Protection",
        source: "PHB",
        fightingStyleId: "protection",
        text: "When a creature you can see attacks a target other than you that is within 5 feet of you, you can use your reaction to impose disadvantage on the attack roll (requires a shield).",
      },
      {
        id: "blessed-warrior",
        name: "Blessed Warrior",
        source: "TCE",
        fightingStyleId: "blessed-warrior",
        text: "You learn two cantrips of your choice from the cleric spell list. They count as paladin spells for you, and Charisma is your spellcasting ability for them.",
      },
      {
        id: "blind-fighting",
        name: "Blind Fighting",
        source: "TCE",
        fightingStyleId: "blind-fighting",
        text: "You have blindsight with a range of 10 feet, allowing you to effectively see anything not behind total cover within that range.",
      },
      {
        id: "interception",
        name: "Interception",
        source: "TCE",
        fightingStyleId: "interception",
        text: "When a creature you can see hits a target other than you within 5 feet, use your reaction to reduce the damage by 1d10 + your proficiency bonus (requires a shield or simple/martial weapon).",
      },
    ],
  },

  // =========================================================================
  // 3. Ranger (PHB / TCE) — Fighting Style
  // =========================================================================
  {
    id: "ranger-fighting-style",
    classId: "ranger__phb",
    name: "Fighting Style",
    description: "Choose a fighting style at 2nd level.",
    level: 2,
    count: 1,
    options: [
      {
        id: "archery",
        name: "Archery",
        source: "PHB",
        fightingStyleId: "archery",
        text: "You gain a +2 bonus to attack rolls you make with ranged weapons.",
      },
      {
        id: "defense",
        name: "Defense",
        source: "PHB",
        fightingStyleId: "defense",
        text: "While you are wearing armor, you gain a +1 bonus to AC.",
      },
      {
        id: "dueling",
        name: "Dueling",
        source: "PHB",
        fightingStyleId: "dueling",
        text: "When you are wielding a melee weapon in one hand and no other weapons, you gain a +2 bonus to damage rolls with that weapon.",
      },
      {
        id: "two-weapon-fighting",
        name: "Two-Weapon Fighting",
        source: "PHB",
        fightingStyleId: "two-weapon-fighting",
        text: "When you engage in two-weapon fighting, you can add your ability modifier to the damage of the second attack.",
      },
      {
        id: "blind-fighting",
        name: "Blind Fighting",
        source: "TCE",
        fightingStyleId: "blind-fighting",
        text: "You have blindsight with a range of 10 feet, allowing you to effectively see anything not behind total cover within that range.",
      },
      {
        id: "druidic-warrior",
        name: "Druidic Warrior",
        source: "TCE",
        fightingStyleId: "druidic-warrior",
        text: "You learn two cantrips of your choice from the druid spell list. They count as ranger spells for you, and Wisdom is your spellcasting ability for them.",
      },
      {
        id: "thrown-weapon-fighting",
        name: "Thrown Weapon Fighting",
        source: "TCE",
        fightingStyleId: "thrown-weapon-fighting",
        text: "You can draw a weapon with the thrown property as part of the attack, and you gain a +2 bonus to damage rolls with ranged attacks made using a thrown weapon.",
      },
    ],
  },

  // =========================================================================
  // 4. Warlock (PHB / TCE) — Pact Boon
  // =========================================================================
  {
    id: "warlock-pact-boon",
    classId: "warlock__phb",
    name: "Pact Boon",
    description: "Choose the gift bestowed by your otherworldly patron at 3rd level.",
    level: 3,
    count: 1,
    options: [
      {
        id: "blade",
        name: "Pact of the Blade",
        source: "PHB",
        text: "Use an action to create a pact weapon in your empty hand (or bond with a magic weapon). You are proficient with it, and it counts as magical.",
      },
      {
        id: "chain",
        name: "Pact of the Chain",
        source: "PHB",
        text: "You learn Find Familiar (ritual). Your familiar can take special forms (imp, pseudodragon, quasit, or sprite) and attack using your reaction.",
      },
      {
        id: "tome",
        name: "Pact of the Tome",
        source: "PHB",
        text: "Your patron gives you a Book of Shadows containing three cantrips from any class spell list, which count as warlock cantrips for you.",
      },
      {
        id: "talisman",
        name: "Pact of the Talisman",
        source: "TCE",
        text: "Your patron gives you an amulet: when the wearer fails an ability check, they can add 1d4 to the roll (uses equal to your proficiency bonus per long rest).",
      },
    ],
  },

  // =========================================================================
  // 5. Warlock (PHB / XGE / TCE) — Eldritch Invocations
  // =========================================================================
  {
    id: "warlock-invocations",
    classId: "warlock__phb",
    name: "Eldritch Invocations",
    description: "Learn fragments of forbidden knowledge: 2 at 2nd level, 3 at 5th, 4 at 7th, 5 at 9th, 6 at 12th, 7 at 15th, and 8 at 18th.",
    level: 2,
    count: { 2: 2, 5: 3, 7: 4, 9: 5, 12: 6, 15: 7, 18: 8 },
    options: [
      { id: "agonizing-blast", name: "Agonizing Blast", source: "PHB", recommendedSpell: "eldritch blast", text: "Add your Charisma modifier to the damage dealt by Eldritch Blast on a hit." },
      { id: "armor-of-shadows", name: "Armor of Shadows", source: "PHB", text: "You can cast Mage Armor on yourself at will, without expending a spell slot or material components." },
      { id: "beast-speech", name: "Beast Speech", source: "PHB", text: "You can cast Speak with Animals at will, without expending a spell slot." },
      { id: "beguiling-influence", name: "Beguiling Influence", source: "PHB", text: "You gain proficiency in the Deception and Persuasion skills." },
      { id: "devils-sight", name: "Devil's Sight", source: "PHB", text: "You can see normally in darkness, both magical and nonmagical, to a distance of 120 feet." },
      { id: "eldritch-mind", name: "Eldritch Mind", source: "TCE", text: "You have advantage on Constitution saving throws made to maintain concentration on a spell." },
      { id: "eldritch-sight", name: "Eldritch Sight", source: "PHB", text: "You can cast Detect Magic at will, without expending a spell slot." },
      { id: "eldritch-spear", name: "Eldritch Spear", source: "PHB", recommendedSpell: "eldritch blast", text: "When you cast Eldritch Blast, its range is 300 feet." },
      { id: "eyes-of-the-rune-keeper", name: "Eyes of the Rune Keeper", source: "PHB", text: "You can read all writing." },
      { id: "fiendish-vigor", name: "Fiendish Vigor", source: "PHB", text: "You can cast False Life on yourself at will as a 1st-level spell, without expending a spell slot or material components." },
      { id: "gaze-of-two-minds", name: "Gaze of Two Minds", source: "PHB", text: "Use your action to touch a willing humanoid and perceive through its senses until the end of your next turn." },
      { id: "grasp-of-hadar", name: "Grasp of Hadar", source: "XGE", recommendedSpell: "eldritch blast", text: "Once on each of your turns when you hit a creature with Eldritch Blast, you can move it up to 10 feet closer to you." },
      { id: "lance-of-lethargy", name: "Lance of Lethargy", source: "XGE", recommendedSpell: "eldritch blast", text: "Once on each of your turns when you hit a creature with Eldritch Blast, you can reduce that creature's speed by 10 feet until the end of your next turn." },
      { id: "mask-of-many-faces", name: "Mask of Many Faces", source: "PHB", text: "You can cast Disguise Self at will, without expending a spell slot." },
      { id: "misty-visions", name: "Misty Visions", source: "PHB", text: "You can cast Silent Image at will, without expending a spell slot or material components." },
      { id: "repelling-blast", name: "Repelling Blast", source: "PHB", recommendedSpell: "eldritch blast", text: "When you hit a creature with Eldritch Blast, you can push the creature up to 10 feet away from you in a straight line." },
      { id: "thief-of-five-fates", name: "Thief of Five Fates", source: "PHB", text: "You can cast Bane once using a warlock spell slot (recharges on a long rest)." },
      { id: "aspect-of-the-moon", name: "Aspect of the Moon", source: "XGE", requiredPactBoon: "tome", text: "You no longer need to sleep and can't be forced to sleep by any means; you can gain the benefits of a long rest doing light activity." },
      { id: "book-of-ancient-secrets", name: "Book of Ancient Secrets", source: "PHB", requiredPactBoon: "tome", text: "Inscribe magical rituals in your Book of Shadows (start with two 1st-level ritual spells from any class) and cast them as rituals." },
      { id: "gift-of-the-ever-living-ones", name: "Gift of the Ever-Living Ones", source: "XGE", requiredPactBoon: "chain", text: "Whenever you regain hit points while your familiar is within 100 feet of you, treat any dice rolled to determine the hit points as having rolled their maximum value." },
      { id: "improved-pact-weapon", name: "Improved Pact Weapon", source: "XGE", requiredPactBoon: "blade", text: "Your pact weapon counts as a spellcasting focus, gains a +1 bonus to attack and damage rolls (if it lacks one), and can be a shortbow, longbow, light crossbow, or heavy crossbow." },
      { id: "investment-of-the-chain-master", name: "Investment of the Chain Master", source: "TCE", requiredPactBoon: "chain", text: "Your familiar gains a flying or swimming speed of 40 feet, can attack as a bonus action, deals magical damage, and uses your spell save DC." },
      { id: "rebuke-of-the-talisman", name: "Rebuke of the Talisman", source: "TCE", requiredPactBoon: "talisman", text: "When the wearer of your talisman is hit by an attacker you can see within 30 feet, use your reaction to deal psychic damage equal to your proficiency bonus and push it 10 feet." },
      { id: "voice-of-the-chain-master", name: "Voice of the Chain Master", source: "PHB", requiredPactBoon: "chain", text: "You can communicate telepathically with your familiar and perceive through its senses as long as you are on the same plane of existence." },
      { id: "cloak-of-flies", name: "Cloak of Flies", source: "XGE", minLevel: 5, text: "As a bonus action, surround yourself with a 5-foot aura of buzzing flies: advantage on Intimidation, disadvantage on other CHA checks, and CHA modifier poison damage to creatures starting their turn in the aura." },
      { id: "eldritch-smite", name: "Eldritch Smite", source: "XGE", minLevel: 5, requiredPactBoon: "blade", text: "Once per turn when you hit with your pact weapon, expend a warlock spell slot to deal 1d8 + 1d8 per slot level extra force damage and knock Huge or smaller targets prone." },
      { id: "far-scribe", name: "Far Scribe", source: "TCE", minLevel: 5, requiredPactBoon: "tome", text: "Creatures who write their names in your Book of Shadows can be targeted by Sending cast at will without a spell slot." },
      { id: "gift-of-the-depths", name: "Gift of the Depths", source: "XGE", minLevel: 5, text: "You can breathe underwater, gain a swimming speed equal to your walking speed, and can cast Water Breathing once per long rest without a spell slot." },
      { id: "maddening-hex", name: "Maddening Hex", source: "XGE", minLevel: 5, recommendedSpell: "hex", text: "As a bonus action, deal psychic damage equal to your Charisma modifier to a target cursed by your Hex spell (or warlock curse) and creatures within 5 feet of it." },
      { id: "mire-the-mind", name: "Mire the Mind", source: "PHB", minLevel: 5, text: "You can cast Slow once using a warlock spell slot (recharges on a long rest)." },
      { id: "one-with-shadows", name: "One with Shadows", source: "PHB", minLevel: 5, text: "When you are in an area of dim light or darkness, you can use your action to become invisible until you move or take an action or reaction." },
      { id: "sign-of-ill-omen", name: "Sign of Ill Omen", source: "PHB", minLevel: 5, text: "You can cast Bestow Curse once using a warlock spell slot (recharges on a long rest)." },
      { id: "thirsting-blade", name: "Thirsting Blade", source: "PHB", minLevel: 5, requiredPactBoon: "blade", text: "You can attack with your pact weapon twice, instead of once, whenever you take the Attack action on your turn." },
      { id: "tomb-of-levistus", name: "Tomb of Levistus", source: "XGE", minLevel: 5, text: "As a reaction when taking damage, entomb yourself in ice and gain temporary hit points equal to 10 × your warlock level (vulnerability to fire, speed 0, incapacitated until end of next turn; 1/short or long rest)." },
      { id: "undying-servitude", name: "Undying Servitude", source: "TCE", minLevel: 5, text: "You can cast Animate Dead without using a spell slot once per long rest." },
      { id: "bewitching-whispers", name: "Bewitching Whispers", source: "PHB", minLevel: 7, text: "You can cast Compulsion once using a warlock spell slot (recharges on a long rest)." },
      { id: "dreadful-word", name: "Dreadful Word", source: "PHB", minLevel: 7, text: "You can cast Confusion once using a warlock spell slot (recharges on a long rest)." },
      { id: "ghostly-gaze", name: "Ghostly Gaze", source: "XGE", minLevel: 7, text: "As an action, gain darkvision 30 ft and see through solid objects for 1 minute (concentration, 1/short or long rest)." },
      { id: "protection-of-the-talisman", name: "Protection of the Talisman", source: "TCE", minLevel: 7, requiredPactBoon: "talisman", text: "When the wearer of your talisman fails a saving throw, they can add 1d4 to the roll using a talisman use." },
      { id: "relentless-hex", name: "Relentless Hex", source: "XGE", minLevel: 7, recommendedSpell: "hex", text: "As a bonus action, magically teleport up to 30 feet to an unoccupied space within 5 feet of a target cursed by your Hex spell or warlock curse." },
      { id: "sculptor-of-flesh", name: "Sculptor of Flesh", source: "PHB", minLevel: 7, text: "You can cast Polymorph once using a warlock spell slot (recharges on a long rest)." },
      { id: "tricksters-escape", name: "Trickster's Escape", source: "XGE", minLevel: 7, text: "You can cast Freedom of Movement once on yourself without expending a spell slot (recharges on a long rest)." },
      { id: "ascendant-step", name: "Ascendant Step", source: "PHB", minLevel: 9, text: "You can cast Levitate on yourself at will, without expending a spell slot or material components." },
      { id: "gift-of-the-protectors", name: "Gift of the Protectors", source: "TCE", minLevel: 9, requiredPactBoon: "tome", text: "Once per long rest, when a creature whose name is written in your Book of Shadows drops to 0 hit points without being killed outright, it drops to 1 hit point instead." },
      { id: "minions-of-chaos", name: "Minions of Chaos", source: "PHB", minLevel: 9, text: "You can cast Conjure Elemental once using a warlock spell slot (recharges on a long rest)." },
      { id: "otherworldly-leap", name: "Otherworldly Leap", source: "PHB", minLevel: 9, text: "You can cast Jump on yourself at will, without expending a spell slot or material components." },
      { id: "whispers-of-the-grave", name: "Whispers of the Grave", source: "PHB", minLevel: 9, text: "You can cast Speak with Dead at will, without expending a spell slot." },
      { id: "bond-of-the-talisman", name: "Bond of the Talisman", source: "TCE", minLevel: 12, requiredPactBoon: "talisman", text: "As an action while someone else wears your talisman, teleport to the unoccupied space closest to them (or vice versa), usable proficiency bonus times per long rest." },
      { id: "lifedrinker", name: "Lifedrinker", source: "PHB", minLevel: 12, requiredPactBoon: "blade", text: "When you hit a creature with your pact weapon, the creature takes extra necrotic damage equal to your Charisma modifier (minimum 1)." },
      { id: "chains-of-carceri", name: "Chains of Carceri", source: "PHB", minLevel: 15, requiredPactBoon: "chain", text: "You can cast Hold Monster at will — targeting a celestial, fiend, or elemental — without expending a spell slot (1/long rest per target)." },
      { id: "master-of-myriad-forms", name: "Master of Myriad Forms", source: "PHB", minLevel: 15, text: "You can cast Alter Self at will, without expending a spell slot." },
      { id: "shroud-of-shadow", name: "Shroud of Shadow", source: "XGE", minLevel: 15, text: "You can cast Invisibility at will, without expending a spell slot." },
      { id: "visions-of-distant-realms", name: "Visions of Distant Realms", source: "PHB", minLevel: 15, text: "You can cast Arcane Eye at will, without expending a spell slot." },
      { id: "witch-sight", name: "Witch Sight", source: "PHB", minLevel: 15, text: "You can see the true form of any shapechanger or creature concealed by illusion or transmutation magic within 30 feet of you." },
    ],
  },

  // =========================================================================
  // 6. Sorcerer (PHB / TCE) — Metamagic
  // =========================================================================
  {
    id: "sorcerer-metamagic",
    classId: "sorcerer__phb",
    name: "Metamagic",
    description: "Twist spells to suit your needs: 2 options at 3rd level, 3 at 10th, and 4 at 17th.",
    level: 3,
    count: { 3: 2, 10: 3, 17: 4 },
    options: [
      { id: "careful-spell", name: "Careful Spell", source: "PHB", text: "Spend 1 sorcery point to choose up to CHA mod creatures (min 1) that automatically succeed on their saving throw against your spell." },
      { id: "distant-spell", name: "Distant Spell", source: "PHB", text: "Spend 1 sorcery point to double a spell's range (or turn Touch range into 30 feet)." },
      { id: "empowered-spell", name: "Empowered Spell", source: "PHB", text: "Spend 1 sorcery point to reroll up to CHA mod damage dice (min 1) on a spell; can be combined with another Metamagic option." },
      { id: "extended-spell", name: "Extended Spell", source: "PHB", text: "Spend 1 sorcery point to double a spell's duration (if 1 minute or longer), up to a maximum of 24 hours." },
      { id: "heightened-spell", name: "Heightened Spell", source: "PHB", text: "Spend 3 sorcery points to give one target disadvantage on its first saving throw against the spell." },
      { id: "quickened-spell", name: "Quickened Spell", source: "PHB", text: "Spend 2 sorcery points to change the casting time of a spell from 1 action to 1 bonus action." },
      { id: "subtle-spell", name: "Subtle Spell", source: "PHB", text: "Spend 1 sorcery point to cast a spell without any somatic or verbal components." },
      { id: "twinned-spell", name: "Twinned Spell", source: "PHB", text: "Spend sorcery points equal to the spell's level (1 for cantrips) to target a second creature with a single-target spell." },
      { id: "seeking-spell", name: "Seeking Spell", source: "TCE", text: "Spend 2 sorcery points when you miss with a spell attack roll to reroll the d20; can be combined with another Metamagic option." },
      { id: "transmuted-spell", name: "Transmuted Spell", source: "TCE", text: "Spend 1 sorcery point to change a spell's acid, cold, fire, lightning, poison, or thunder damage type to another from that list." },
    ],
  },

  // =========================================================================
  // 7. Artificer (TCE) — Infuse Item
  // =========================================================================
  {
    id: "artificer-infusions",
    classId: "artificer__tce",
    name: "Artificer Infusions",
    description: "Select infusions known: 4 at 2nd level, 6 at 6th, 8 at 10th, 10 at 14th, and 12 at 18th.",
    level: 2,
    count: { 2: 4, 6: 6, 10: 8, 14: 10, 18: 12 },
    options: [
      { id: "armor-of-magical-strength", name: "Armor of Magical Strength", source: "TCE", text: "Armor (requires attunement): 6 charges; add INT mod to STR checks/saves, or expend a charge as a reaction to avoid being knocked prone." },
      { id: "bag-of-holding", name: "Replicate Magic Item: Bag of Holding", source: "TCE", text: "Create a Bag of Holding capable of holding up to 500 pounds in an extradimensional space." },
      { id: "enhanced-arcane-focus", name: "Enhanced Arcane Focus", source: "TCE", text: "Rod, staff, or wand (requires attunement): +1 bonus to spell attack rolls (+2 at 10th level) and ignore half cover." },
      { id: "enhanced-defense", name: "Enhanced Defense", source: "TCE", text: "Armor or shield: +1 bonus to AC (+2 at 10th level)." },
      { id: "enhanced-weapon", name: "Enhanced Weapon", source: "TCE", text: "Simple or martial weapon: +1 bonus to attack and damage rolls (+2 at 10th level)." },
      { id: "goggles-of-night", name: "Replicate Magic Item: Goggles of Night", source: "TCE", text: "Create Goggles of Night granting darkvision 60 feet (or +60 feet if the wearer already has darkvision)." },
      { id: "homunculus-servant", name: "Homunculus Servant", source: "TCE", text: "Gem/heart worth 100+ gp: animate a mechanical homunculus servant that obeys your commands and can deliver touch spells." },
      { id: "mind-sharpener", name: "Mind Sharpener", source: "TCE", text: "Armor or robes: 4 charges; when the wearer fails a CON save to maintain concentration, use a reaction to succeed instead." },
      { id: "repeating-shot", name: "Repeating Shot", source: "TCE", text: "Weapon with ammunition property (requires attunement): +1 to attack/damage, ignores Loading, and creates its own magic ammunition." },
      { id: "returning-weapon", name: "Returning Weapon", source: "TCE", text: "Weapon with thrown property: +1 bonus to attack and damage rolls, and returns to the wielder's hand immediately after a ranged attack." },
      { id: "replicate-magic-item", name: "Replicate Magic Item (General)", source: "TCE", text: "Replicate an eligible common or level-appropriate magic item from the Artificer Replicable Items table." },
      { id: "boots-of-the-winding-path", name: "Boots of the Winding Path", source: "TCE", minLevel: 6, text: "Boots (requires attunement): use a bonus action to teleport up to 15 feet to an unoccupied space you occupied earlier this turn." },
      { id: "radiant-weapon", name: "Radiant Weapon", source: "TCE", minLevel: 6, text: "Simple or martial weapon (requires attunement): +1 to attack/damage, sheds bright light 30 ft, 4 charges to blind an attacker on reaction." },
      { id: "repulsion-shield", name: "Repulsion Shield", source: "TCE", minLevel: 6, text: "Shield (requires attunement): +1 bonus to AC; 4 charges to push a melee attacker up to 15 feet away as a reaction." },
      { id: "resistant-armor", name: "Resistant Armor", source: "TCE", minLevel: 6, text: "Armor (requires attunement): +1 bonus to AC and resistance to one chosen damage type (acid, cold, fire, force, lightning, necrotic, poison, psychic, radiant, or thunder)." },
      { id: "spell-refueling-ring", name: "Spell-Refueling Ring", source: "TCE", minLevel: 6, text: "Ring (requires attunement): once per dawn, use an action to recover one expended spell slot of 3rd level or lower." },
      { id: "helm-of-awareness", name: "Helm of Awareness", source: "TCE", minLevel: 10, text: "Helmet (requires attunement): advantage on initiative rolls, and the wearer can't be surprised while not incapacitated." },
      { id: "winged-boots", name: "Replicate Magic Item: Winged Boots", source: "TCE", minLevel: 10, text: "Create Winged Boots (requires attunement) granting a flying speed equal to your walking speed." },
      { id: "arcane-propulsion-armor", name: "Arcane Propulsion Armor", source: "TCE", minLevel: 14, text: "Armor (requires attunement): +5 ft walking speed, 1d8 force gauntlets (thrown 20/60), replaces missing limbs, and cannot be removed against your will." },
    ],
  },
];

export function getChoiceGroupsForClass(classId: string | null | undefined): ClassChoiceGroup[] {
  if (!classId) return [];
  return CLASS_CHOICE_GROUPS.filter((g) => g.classId === classId);
}
