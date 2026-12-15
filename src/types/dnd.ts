export type AbilityKey = "str" | "dex" | "con" | "int" | "wis" | "cha";

export type AbilityScores = Record<AbilityKey, number>;

export type LangCode = "pt" | "en";
export type ThemeMode =
  | "dark"
  | "light"
  | "catppuccin-latte"
  | "catppuccin-frappe"
  | "catppuccin-macchiato"
  | "catppuccin-mocha";

export type Currency = {
  cp: number;
  sp: number;
  ep: number;
  gp: number;
  pp: number;
};

export interface RollPoolEntry {
  total: number;
  dice: number[];
}

export type AbilityMethod = "pointbuy" | "standard" | "roll" | "manual";
export type TashaMode = "2_1" | "1_1_1";
export type StartingGearMode = "equipment" | "gold";
export type HpMethod = "average" | "roll";

export interface TashaPicks {
  plus2: AbilityKey | "";
  plus1a: AbilityKey | "";
  plus1b: AbilityKey | "";
  plus1c: AbilityKey | "";
}

export interface AsiChoice {
  type?: "asi" | "feat";
  asiMode?: "2" | "1_1";
  asiAb1?: AbilityKey | "";
  asiAb2?: AbilityKey | "";
  abilities?: Partial<AbilityScores>;
  featId?: string;
  featAbility?: AbilityKey | "";
  featWeapons?: string[];
}

export interface EquipmentItem {
  uid: string;
  id: string;
  name: string;
  category: string;
  type?: string;
  rarity?: string;
  source?: string;
  weight?: number | string;
  value?: string;
  attunement?: boolean | string;
  armorType?: string;
  ac?: number;
  strength?: string | number;
  stealth?: boolean;
  description?: string;
  weaponCategory?: string;
  dmg1?: string;
  dmg2?: string;
  dmgType?: string;
  properties?: string[];
  range?: string;
  mastery?: string;
  bonusAc?: number | string;
  bonusWeapon?: number | string;
  bonusAttack?: number | string;
  bonusDamage?: number | string;
  qty: number;
  equipped: boolean;
  attuned?: boolean;
  custom?: boolean;
  homebrew?: boolean;
  magic?: boolean;
  dmgSlotKey?: string;
  purchasedQty?: number;
  unitCostCp?: number;
  materialIds?: string[];
  materialId?: string;
}

export type MaterialCategory = "metal" | "vegetal" | "geologico" | "organico";
export type MaterialTier = "D" | "C" | "B" | "A" | "S";

export interface SpecialMaterialCategoryEffects {
  extraDamageDice?: string;
  extraDamageType?: string;
  addedProperties?: string[];
  addedMastery?: string;
  removesStrReq?: boolean;
  strReqBonus?: number;
  removesStealthDisadvantage?: boolean;
  resistances?: string[];
  immunities?: string[];
  summary?: string;
}

export interface SpecialMaterial {
  id: string;
  name: string;
  source: string;
  homebrew?: boolean;
  category: MaterialCategory;
  tier: MaterialTier;
  costMultiplier: number;
  hardness: string;
  modifier: number;
  weightMultiplier?: number;
  isLiving?: boolean;
  maxEnchantmentRarity?: string;
  weaponEffects?: SpecialMaterialCategoryEffects;
  armorEffects?: SpecialMaterialCategoryEffects;
  shieldEffects?: SpecialMaterialCategoryEffects;
  ammoEffects?: SpecialMaterialCategoryEffects;
  focusEffects?: SpecialMaterialCategoryEffects;
  generalEffects?: string;
  description: string;
}

export interface CharacterNotes {
  personality: string;
  ideals: string;
  bonds: string;
  flaws: string;
  appearance: string;
  backstory: string;
}

export interface StartingWealthRoll {
  total: number;
  rolls: number[];
  label: string;
}

export interface DmgWealthRoll {
  tier: string;
  baseGp: number;
  rolls: number[];
  bonusGp: number;
  total: number;
  isAvg?: boolean;
  formulaLabel?: string;
}

export interface CharacterClassEntry {
  classId: string;
  level: number;
  subclassId: string;
  classChoices?: Record<string, string[]>;
  subclassChoices?: Record<string, string[]>;
  asiChoices?: Record<string, AsiChoice>;
  skillProficiencies?: string[];
}

export interface RaceFeatChoice {
  featId: string;
  featAbility?: AbilityKey | "";
  featWeapons?: string[];
}

export type AncestryCultureOriginSource = "primary" | "secondary";
export type AncestryCultureAbilitySource = "flexible" | "primary" | "secondary" | "culture";

export interface AncestryCultureConfig {
  enabled: boolean;
  isMixed: boolean;
  primaryAncestryId: string;
  secondaryAncestryId: string;
  cultureRaceId: string;
  customLabel?: string;
  abilitySource?: AncestryCultureAbilitySource;
  sizeFrom?: AncestryCultureOriginSource;
  speedFrom?: AncestryCultureOriginSource;
  selectedAncestryTraits: string[];
  selectedCultureTraits: string[];
}

export interface DeathSaveState {
  successes: number;
  failures: number;
}

export interface CharacterSessionState {
  currentHp: number | null;
  tempHp: number;
  hitDiceSpent: Record<string, number>;
  deathSaves: DeathSaveState;
  spellSlotsSpent: Record<string, number>;
  pactSlotsSpent: number;
}

export interface Character {
  id: string;
  updatedAt: number;
  name: string;
  playerName: string;
  level: number;
  alignment: string;
  sourceFilter: "ALL" | string[];
  raceId: string;
  useTashaAbility: boolean;
  tashaMode: TashaMode;
  tashaPicks: TashaPicks;
  tashaBonuses: AbilityScores;
  raceChoiceBonuses: AbilityKey[];
  raceSkillChoices: string[];
  raceLanguageChoices: string[];
  raceFeatChoice: RaceFeatChoice | null;
  raceSizeChoice: string;
  raceCantripChoice: string;
  raceToolChoice: string;
  ancestryCulture?: AncestryCultureConfig;
  classId: string;
  subclassId: string;
  classChoices: Record<string, string[]>;
  subclassChoices: Record<string, string[]>;
  asiChoices: Record<string, AsiChoice>;
  classes: CharacterClassEntry[];
  backgroundId: string;
  abilityMethod: AbilityMethod;
  baseAbilities: AbilityScores;
  standardAssignments: AbilityScores;
  rolledPool: RollPoolEntry[];
  rolledAssignments: Record<AbilityKey, number | null>;
  skillProficiencies: string[];
  skillExpertise: string[];
  weaponMasteries: string[];
  languages: string[];
  extraLanguages: string[];
  toolProficiencies: string[];
  extraTools: string[];
  startingGearMode: StartingGearMode;
  startingGearChoices: Record<string, string>;
  startingGearSubPicks: Record<string, string>;
  lastWealthRoll: StartingWealthRoll | null;
  lastDmgWealthRoll: DmgWealthRoll | null;
  equipment: EquipmentItem[];
  currency: Currency;
  spells: string[];
  bonusSpells: string[];
  hpMethod: HpMethod;
  hpRolls: Record<string, number>;
  hpOverride: number | null;
  acOverride: number | null;
  notes: CharacterNotes;
  session?: CharacterSessionState;
}

export interface CharacterStore {
  schemaVersion?: number;
  activeId: string;
  characters: Character[];
}

export interface NamedText {
  name: string;
  text: string;
  source?: string;
}

export type RaceTraitOrigin = "base" | "subrace";

export interface RaceTrait extends NamedText {
  origin?: RaceTraitOrigin;
}

export interface RaceSkillConfig {
  fixed: string[];
  choices: Array<{ from?: string[] | "any"; count?: number }>;
}

export interface RaceLanguageConfig {
  fixed: string[];
  choose: number;
}

export type RaceAbilityEntry = Partial<Record<AbilityKey, number>> & {
  choose?: {
    from?: AbilityKey[];
    count?: number;
    amount?: number;
  };
};

export interface Race {
  id: string;
  name: string;
  baseName?: string;
  source: string;
  size: string[];
  speed: number;
  speedText?: string;
  ability: RaceAbilityEntry[];
  darkvision: number;
  skills: RaceSkillConfig;
  languages: RaceLanguageConfig;
  resist: string[];
  traits: RaceTrait[];
  armorProficiencies?: string[];
  weaponProficiencies?: string[];
  homebrew?: boolean;
}

export interface SubclassDef {
  id: string;
  name: string;
  shortName?: string;
  source: string;
  spellcastingAbility?: AbilityKey | null;
  casterProgression?: string | null;
  featuresByLevel?: Record<string, NamedText[]>;
  tableData?: {
    cantripsKnown?: number[];
    spellsKnown?: number[];
  };
  armorProficiencies?: string[];
  weaponProficiencies?: string[];
  homebrew?: boolean;
}

export interface ClassDef {
  id: string;
  name: string;
  source: string;
  hd: number;
  savingThrows: string[];
  spellcastingAbility: AbilityKey | null;
  casterProgression: string | null;
  armorProficiencies: string[];
  weaponProficiencies: string[];
  toolProficiencies: string[];
  skillChoices: {
    from: string[] | "any";
    count: number;
  };
  startingEquipment: string[];
  subclassTitle: string;
  subclassLevel: number;
  asiLevels: number[];
  featuresByLevel: Record<string, NamedText[]>;
  tableData?: {
    cantripsKnown?: number[];
    spellsKnown?: number[];
  };
  subclasses: SubclassDef[];
  homebrew?: boolean;
}

export interface Background {
  id: string;
  name: string;
  source: string;
  skills: {
    fixed: string[];
    choices?: unknown[];
  };
  tools: string[];
  languageCount: number;
  languagesFixed: string[];
  equipment: string;
  feature: NamedText | null;
  homebrew?: boolean;
}

export interface Feat {
  id: string;
  name: string;
  source: string;
  prerequisite?: string;
  ability?: {
    options: AbilityKey[];
    amount: number;
  } | null;
  description: string;
  homebrew?: boolean;
}

export type ItemPriceSource = "official" | "dmg-xge" | "reference";

export interface Item {
  id: string;
  name: string;
  source: string;
  category: string;
  type: string;
  rarity: string;
  weight?: number | string;
  value?: string;
  suggestedValue?: string;
  suggestedValueCp?: number;
  priceRange?: string;
  priceSource?: ItemPriceSource;
  attunement?: boolean | string;
  armorType?: string;
  ac?: number;
  strength?: string | number;
  stealth?: boolean;
  description: string;
  weaponCategory?: string;
  dmg1?: string;
  dmg2?: string;
  dmgType?: string;
  properties?: string[];
  range?: string;
  mastery?: string;
  bonusAc?: number | string;
  bonusWeapon?: number | string;
  bonusAttack?: number | string;
  bonusDamage?: number | string;
  homebrew?: boolean;
}

export interface Spell {
  id: string;
  name: string;
  source: string;
  level: number;
  school: string;
  time: string;
  range: string;
  components: string;
  duration: string;
  concentration: boolean;
  ritual: boolean;
  classes: string[];
  description: string;
  homebrew?: boolean;
}

export interface CatalogMeta {
  sources: string[];
  counts: {
    races: number;
    classes: number;
    subclasses: number;
    backgrounds: number;
    feats: number;
    items: number;
    spells: number;
    materials?: number;
  };
}

export interface CatalogData {
  meta: CatalogMeta;
  races: Race[];
  classes: ClassDef[];
  backgrounds: Background[];
  feats: Feat[];
  items: Item[];
  spells: Spell[];
  materials: SpecialMaterial[];
}

export interface AbilityBreakdown {
  base: number;
  race: number;
  asi: number;
  total: number;
  mod: number;
}

export interface SaveInfo {
  proficient: boolean;
  bonus: number;
}

export interface SkillDefinition {
  key: string;
  en: string;
  pt: string;
  ability: AbilityKey;
}

export interface ComputedSkill extends SkillDefinition {
  proficient: boolean;
  expertise: boolean;
  jackOfAllTrades: boolean;
  sources: string[];
  bonus: number;
}

export interface SpellcastingCasterInfo {
  classId: string;
  className: string;
  subclassName: string | null;
  classLevel: number;
  spellListClass: string;
  progression: string;
  ability: AbilityKey;
  saveDC: number;
  attackBonus: number;
  cantripsLimit: number;
  spellsLimit: number;
  spellsLimitLabel: string;
  spellbookLimit: number;
  maxClassSpellLevel: number;
}

export interface SpellcastingInfo {
  enabled: boolean;
  progression?: string | null;
  ability: AbilityKey | null;
  saveDC: number | null;
  attackBonus: number | null;
  slots: number[];
  pact: { slots: number; slotLevel: number } | null;
  cantripsLimit: number;
  spellsLimit: number;
  spellsLimitLabel: string;
  spellbookLimit: number;
  maxSpellLevel: number;
  casters?: SpellcastingCasterInfo[];
  combinedCasterLevel?: number;
  isMulticlass?: boolean;
}

export interface SubclassChoiceMechanicalEffect {
  minLevel?: number;
  resistances?: string[];
  skills?: string[];
  languages?: string[];
  speedBonus?: number;
  darkvision?: number;
}

export interface ClassChoiceOption {
  id: string;
  name: string;
  text: string;
  source: string;
  minLevel?: number;
  fightingStyleId?: string;
  requiredPactBoon?: string;
  recommendedSpell?: string;
}

export interface ClassChoiceGroup {
  id: string;
  classId: string;
  name: string;
  description?: string;
  level: number;
  count: number | Record<number, number>;
  options: ClassChoiceOption[];
}

export interface ResolvedClassChoice {
  groupId: string;
  groupName: string;
  groupLevel: number;
  option: ClassChoiceOption;
  classId: string;
  classLevel: number;
}

export interface SubclassChoiceOption {
  id: string;
  name: string;
  text: string;
  minLevel?: number;
  source?: string;
  effects?: SubclassChoiceMechanicalEffect;
}

export interface SubclassChoiceGroup {
  id: string;
  subclassId: string;
  name: string;
  description?: string;
  level: number;
  count: number | Record<number, number>;
  options: SubclassChoiceOption[];
}

export interface ResolvedSubclassChoice {
  groupId: string;
  groupName: string;
  groupLevel: number;
  option: SubclassChoiceOption;
  classId?: string;
  classLevel?: number;
}

export interface UnlockedFeature {
  level: number;
  source: string;
  classId?: string;
  isSubclass?: boolean;
  isClassChoice?: boolean;
  isSubclassChoice?: boolean;
  choiceGroupId?: string;
  choiceOptionId?: string;
  name: string;
  text: string;
}

export interface MulticlassPrereqCheck {
  classId: string;
  className: string;
  met: boolean;
  forbidden?: boolean;
  requirementText: string;
  missingText: string;
}

export interface DerivedClassInfo {
  index: number;
  isPrimary: boolean;
  cls: ClassDef;
  level: number;
  subclass: SubclassDef | null;
  subclassUnlocked: boolean;
  classChoices: ResolvedClassChoice[];
  subclassChoices: ResolvedSubclassChoice[];
  unlockedAsiLevels: number[];
  prereq: MulticlassPrereqCheck;
}

export interface HitDiePool {
  hd: number;
  count: number;
}

export interface WeaponAttackInfo {
  hitBonus: number;
  dmgStr: string;
  proficient: boolean;
}

export interface ComputedWeapon extends EquipmentItem {
  masteryName: string;
  masteryActive: boolean;
  attack: WeaponAttackInfo;
}

export interface AncestryCultureTraitEntry {
  key: string;
  origin: "primary" | "secondary" | "culture";
  originLabel: string;
  category: "ancestry" | "culture";
  trait: NamedText;
  grantsDarkvision?: number;
  grantsResistances?: string[];
}

export interface DerivedAncestryCultureInfo {
  enabled: boolean;
  isMixed: boolean;
  displayName: string;
  autoLabel: string;
  customLabel: string;
  primaryAncestry: Race | null;
  secondaryAncestry: Race | null;
  cultureRace: Race | null;
  abilitySource: AncestryCultureAbilitySource;
  sizeFrom: AncestryCultureOriginSource;
  speedFrom: AncestryCultureOriginSource;
  ancestryTraits: AncestryCultureTraitEntry[];
  cultureTraits: AncestryCultureTraitEntry[];
  balance: {
    selectedCount: number;
    primarySelectedCount: number;
    secondarySelectedCount: number;
    primaryAvailableCount: number;
    secondaryAvailableCount: number;
    maxAllowed: number;
    recommendedMin: number;
    recommendedMax: number;
    status: "balanced" | "warning";
    warnings: string[];
  };
}

export interface DerivedCharacter {
  race: Race | null;
  ancestryCulture?: DerivedAncestryCultureInfo | null;
  size: string;
  raceCantrip: Spell | null;
  cls: ClassDef | null;
  subclass: SubclassDef | null;
  classes: DerivedClassInfo[];
  isMulticlass: boolean;
  multiclassWarnings: string[];
  hitDice: HitDiePool[];
  hitDiceDisplay: string;
  armorProficiencies: string[];
  weaponProficiencies: string[];
  bg: Background | null;
  profBonus: number;
  abilities: Record<AbilityKey, AbilityBreakdown>;
  feats: Array<{ level: number; feat: Feat; source?: "race" | "class"; classId?: string; className?: string; choice?: AsiChoice }>;
  maxHp: number;
  ac: number;
  initiative: number;
  speed: number;
  speedText: string;
  darkvision: number;
  resistances: string[];
  classChoices: ResolvedClassChoice[];
  subclassChoices: ResolvedSubclassChoice[];
  saves: Record<AbilityKey, SaveInfo>;
  skills: {
    list: ComputedSkill[];
    passivePerception: number;
  };
  spellcasting: SpellcastingInfo;
  features: UnlockedFeature[];
  weapons: ComputedWeapon[];
  weaponMastery: {
    maxCount: number;
    ruleLabel: string;
    selectedIds: string[];
    weapons: Item[];
  };
  encumbrance: {
    itemsWeightLb: number;
    coinsWeightLb: number;
    totalWeightLb: number;
    capacityLb: number;
    isOverencumbered: boolean;
  };
  attunement: {
    count: number;
    limit: number;
    isOverLimit: boolean;
  };
}
