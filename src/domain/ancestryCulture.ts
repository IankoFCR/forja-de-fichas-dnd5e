import * as I from "../i18n";
import type {
  AncestryCultureAbilitySource,
  AncestryCultureConfig,
  AncestryCultureOriginSource,
  AncestryCultureTraitEntry,
  Character,
  DerivedAncestryCultureInfo,
  NamedText,
  Race,
  RaceAbilityEntry,
  RaceSkillConfig,
} from "../types/dnd";
import { getRaceBaseKey } from "./wizardHelpers";

const TRAIT_KEY_SEP = "::";

const META_TRAIT_NAMES = new Set([
  "age",
  "alignment",
  "size",
  "languages",
  "language",
  "appearance",
  "fey",
  "faq dos petralith",
  "uma raça de dois jogadores",
  "traços raciais dos geminar",
  "traços raciais dos gênios",
  "traços raciais dos omnimorfos",
  "traços raciais dos petraliths",
  "características compartilhadas",
  "características individuais",
  "características revezadas",
]);

const CULTURE_TRAIT_NAMES = new Set([
  "ancestral legacy",
  "artificer's lore",
  "artisan's intuition",
  "astral knowledge",
  "bestial instincts",
  "cantrip",
  "changeling instincts",
  "cunning artisan",
  "cunning intuition",
  "decadent mastery",
  "deductive intuition",
  "drow weapon training",
  "dwarven armor training",
  "dwarven combat training",
  "elf weapon training",
  "ever hospitable",
  "expert duplication",
  "expert forgery",
  "extra language",
  "feat",
  "finder's magic",
  "firearms mastery",
  "fortune from the many",
  "gifted scribe",
  "graceful",
  "hex magic",
  "hunter's instincts",
  "hunter's intuition",
  "hunter's lore",
  "imposing presence",
  "innkeeper's magic",
  "kender curiosity",
  "kenku recall",
  "kenku training",
  "knowledge from a past life",
  "kobold legacy (craftiness)",
  "kobold legacy (draconic sorcery)",
  "magical detection",
  "magical passage",
  "maker's gift",
  "martial prodigy",
  "martial training",
  "medical intuition",
  "menacing",
  "natural affinity",
  "natural tracker",
  "nature's intuition",
  "persuasive",
  "primal intuition",
  "reveler",
  "sage",
  "saving face",
  "scribe's insight",
  "sea elf training",
  "sentinel's intuition",
  "skill versatility",
  "skills",
  "specialized design",
  "spellsmith",
  "stonecunning",
  "survivor",
  "taunt",
  "tinker",
  "tireless precision",
  "tool proficiency",
  "variable trait; skill proficiency",
  "variant feature; cantrip",
  "variant feature; elf weapon training",
  "variant feature; skill versatility",
  "warder's intuition",
  "wards and seals",
  "wild intuition",
  "windwright's intuition",
]);

const ANCESTRY_OVERRIDE_NAMES = new Set([
  "acid resistance",
  "arboreal alertness",
  "astral fire",
  "astral trance",
  "brave",
  "breath weapon",
  "cat's talent",
  "cat's talents",
  "celestial resistance",
  "constructed resilience",
  "damage resistance",
  "darkvision",
  "draconic resistance",
  "duergar resilience",
  "dwarven resilience",
  "dwarven toughness",
  "fey ancestry",
  "fierce",
  "fire resistance",
  "feline agility",
  "greater fire resistance",
  "guardian of the depths",
  "guardians of the depths",
  "halfling nimbleness",
  "hellish resistance",
  "keen hearing and smell",
  "keen senses",
  "keen smell",
  "kobold legacy (defiance)",
  "leporine senses",
  "lightning resistance",
  "little giant",
  "lucky",
  "magic resistance",
  "mental discipline",
  "mountain born",
  "natural armor",
  "natural athlete",
  "natural illusionist",
  "natural resilience",
  "necrotic resistance",
  "poison immunity",
  "poison resilience",
  "powerful build",
  "psychic resilience",
  "relentless endurance",
  "savage attacks",
  "silent feathers",
  "sneaky",
  "speak with small beasts",
  "stout resilience",
  "sunlight sensitivity",
  "superior darkvision",
  "survival instinct",
  "trance",
  "variable trait; darkvision",
]);

const FIXED_SKILL_BY_TRAIT: Record<string, string[]> = {
  "arboreal alertness": ["perception"],
  "cat's talent": ["perception", "stealth"],
  "cat's talents": ["perception", "stealth"],
  "fierce": ["intimidation"],
  "graceful": ["acrobatics"],
  "keen senses": ["perception"],
  "leporine senses": ["perception"],
  "little giant": ["athletics"],
  "menacing": ["intimidation"],
  "mountain born": ["athletics"],
  "natural athlete": ["athletics"],
  "natural tracker": ["survival"],
  "persuasive": ["persuasion"],
  "reveler": ["performance", "persuasion"],
  "silent feathers": ["stealth"],
  "sneaky": ["stealth"],
  "survival instinct": ["survival"],
};

const SKILL_CHOICE_TRAIT_NAMES = new Set([
  "astral knowledge",
  "bestial instincts",
  "changeling instincts",
  "decadent mastery",
  "hunter's instincts",
  "hunter's lore",
  "imposing presence",
  "kenku recall",
  "kenku training",
  "kobold legacy (craftiness)",
  "natural affinity",
  "nature's intuition",
  "primal intuition",
  "sage",
  "skill versatility",
  "skills",
  "specialized design",
  "survivor",
  "tireless precision",
  "variable trait; skill proficiency",
  "variant feature; skill versatility",
]);

/** Build a collision-free trait selection key scoped by origin. */
export function makeTraitKey(
  origin: "primary" | "secondary" | "culture",
  traitName: string
): string {
  return `${origin}${TRAIT_KEY_SEP}${traitName}`;
}

/** Parse a scoped or bare trait selection key. */
export function parseTraitKey(key: string): {
  origin: "primary" | "secondary" | "culture" | null;
  traitName: string;
} {
  const idx = key.indexOf(TRAIT_KEY_SEP);
  if (idx === -1) return { origin: null, traitName: key };
  const rawOrigin = key.slice(0, idx);
  const traitName = key.slice(idx + TRAIT_KEY_SEP.length);
  if (rawOrigin === "primary" || rawOrigin === "secondary" || rawOrigin === "culture") {
    return { origin: rawOrigin, traitName };
  }
  return { origin: null, traitName: key };
}

/** Classify a race trait deterministically as meta, ancestry (biological), or culture (learned). */
export function classifyRaceTrait(trait: NamedText): "meta" | "ancestry" | "culture" {
  const nameLow = String(trait?.name || "").trim().toLowerCase();
  const textLow = String(trait?.text || "").trim().toLowerCase();
  if (!nameLow) return "meta";
  if (META_TRAIT_NAMES.has(nameLow)) return "meta";

  if (nameLow === "speed") {
    if (
      /heavy armor|armadura pesada|swim|natação|climb|escalada|fly|voo|burrow|escavação/i.test(
        textLow
      )
    ) {
      return "ancestry";
    }
    return "meta";
  }

  if (nameLow === "creature type") {
    if (
      /\b(fey|construct|ooze|monstrosity|undead|aberration|elemental|fiend|celestial)\b/i.test(
        textLow
      )
    ) {
      return "ancestry";
    }
    return "meta";
  }

  if (nameLow === "trait") {
    if (
      /instead of choosing one of the game's races|custom lineage/i.test(textLow)
    ) {
      return "meta";
    }
    return "ancestry";
  }

  if (CULTURE_TRAIT_NAMES.has(nameLow)) return "culture";
  if (ANCESTRY_OVERRIDE_NAMES.has(nameLow)) return "ancestry";

  if (
    /you have proficiency with (?:the )?(?:battleaxe|longsword|shortsword|shortbow|longbow|rapier|hand crossbow|spear|trident|net|light armor|medium armor|artisan's tools|musical instrument)/i.test(
      textLow
    ) ||
    /proficiency (?:in|with) .* skill(?:s)? of your choice/i.test(textLow) ||
    /gain proficiency (?:with|in) .* of your choice/i.test(textLow) ||
    /you learn one language|speak, read, and write one extra language/i.test(textLow) ||
    /you gain one feat/i.test(textLow)
  ) {
    return "culture";
  }

  return "ancestry";
}

function isDarkvisionTrait(trait: NamedText): boolean {
  const low = `${trait.name || ""}`.toLowerCase();
  return low.includes("darkvision") || low.includes("visão no escuro");
}

function isResistanceTrait(trait: NamedText): boolean {
  const combined = `${trait.name || ""} ${trait.text || ""}`.toLowerCase();
  return (
    combined.includes("resistance") ||
    combined.includes("resilience") ||
    combined.includes("resistência") ||
    combined.includes("resistencia")
  );
}

/** Extract armor and weapon proficiencies granted by a cultural trait. */
export function extractTraitProficiencies(trait: NamedText): {
  armor: string[];
  weapon: string[];
} {
  const nameLow = (trait.name || "").trim().toLowerCase();
  const txtLow = (trait.text || "").trim().toLowerCase();
  const armor: string[] = [];
  const weapon: string[] = [];

  if (nameLow === "dwarven armor training") {
    armor.push("light", "medium");
  } else if (nameLow === "dwarven combat training") {
    weapon.push("battleaxe", "handaxe", "light hammer", "warhammer");
  } else if (
    nameLow === "elf weapon training" ||
    nameLow === "variant feature; elf weapon training"
  ) {
    weapon.push("longsword", "shortsword", "shortbow", "longbow");
  } else if (nameLow === "drow weapon training") {
    weapon.push("rapier", "shortsword", "hand crossbow");
  } else if (nameLow === "sea elf training") {
    weapon.push("spear", "trident", "light crossbow", "net");
  } else if (nameLow === "martial prodigy") {
    armor.push("light", "medium");
    weapon.push("shortsword", "longsword", "greatsword");
  } else if (nameLow === "martial training") {
    armor.push("light");
    weapon.push("martial");
  } else if (nameLow === "firearms mastery") {
    weapon.push("firearms");
  } else if (txtLow.includes("proficiency with") || txtLow.includes("proficient with")) {
    if (/\blight armor\b/.test(txtLow)) armor.push("light");
    if (/\bmedium armor\b/.test(txtLow)) armor.push("medium");
    if (/\bheavy armor\b/.test(txtLow)) armor.push("heavy");
    if (/\bshields?\b/.test(txtLow)) armor.push("shield");
    if (/\bmartial weapons?\b/.test(txtLow)) weapon.push("martial");
    if (/\bsimple weapons?\b/.test(txtLow)) weapon.push("simple");
  }

  return { armor, weapon };
}

/** Extract selectable biological (ancestry) traits for a race, synthesizing darkvision/resistance if missing. */
export function getRaceAncestryTraitEntries(
  race: Race | null | undefined,
  origin: AncestryCultureOriginSource
): AncestryCultureTraitEntry[] {
  if (!race) return [];
  const originLabel = I.tRaceName(race);
  const out: AncestryCultureTraitEntry[] = [];
  let hasDarkvisionTrait = false;
  let hasResistanceTrait = false;

  for (const tr of race.traits || []) {
    const category = classifyRaceTrait(tr);
    if (category !== "ancestry") continue;

    const dv = isDarkvisionTrait(tr)
      ? race.darkvision || (/superior/i.test(tr.name || "") ? 120 : 60)
      : undefined;
    if (dv) hasDarkvisionTrait = true;

    const res =
      race.resist?.length && isResistanceTrait(tr) ? [...race.resist] : undefined;
    if (res?.length) hasResistanceTrait = true;

    out.push({
      key: makeTraitKey(origin, tr.name),
      origin,
      originLabel,
      category: "ancestry",
      trait: tr,
      ...(dv ? { grantsDarkvision: dv } : {}),
      ...(res?.length ? { grantsResistances: res } : {}),
    });
  }

  if (race.darkvision > 0 && !hasDarkvisionTrait) {
    const synth: NamedText = {
      name: "Darkvision",
      text: `You can see in dim light within ${race.darkvision} feet of you as if it were bright light, and in darkness as if it were dim light.`,
      source: race.source,
    };
    out.push({
      key: makeTraitKey(origin, synth.name),
      origin,
      originLabel,
      category: "ancestry",
      trait: synth,
      grantsDarkvision: race.darkvision,
    });
  }

  if (race.resist?.length > 0 && !hasResistanceTrait) {
    const synth: NamedText = {
      name: "Damage Resistance",
      text: `You have resistance to ${race.resist.join(", ")} damage.`,
      source: race.source,
    };
    out.push({
      key: makeTraitKey(origin, synth.name),
      origin,
      originLabel,
      category: "ancestry",
      trait: synth,
      grantsResistances: [...race.resist],
    });
  }

  return out;
}

/** Extract selectable cultural traits for a race. */
export function getRaceCultureTraitEntries(
  race: Race | null | undefined
): AncestryCultureTraitEntry[] {
  if (!race) return [];
  const originLabel = I.tRaceName(race);
  const out: AncestryCultureTraitEntry[] = [];

  for (const tr of race.traits || []) {
    if (classifyRaceTrait(tr) !== "culture") continue;
    out.push({
      key: makeTraitKey("culture", tr.name),
      origin: "culture",
      originLabel,
      category: "culture",
      trait: tr,
    });
  }
  return out;
}

/** Build sensible default trait selections when enabling or changing origins. */
export function buildDefaultSelectedAncestryTraits(
  primary: Race | null | undefined,
  secondary: Race | null | undefined,
  isMixed: boolean
): string[] {
  const primEntries = getRaceAncestryTraitEntries(primary, "primary");
  if (!isMixed || !secondary) {
    return primEntries.map((e) => e.key);
  }
  const secEntries = getRaceAncestryTraitEntries(secondary, "secondary");
  const maxAllowed = Math.max(primEntries.length, secEntries.length);
  const target = Math.min(4, maxAllowed);
  if (target <= 0) return [];

  const picked: string[] = [];
  let i = 0;
  let j = 0;
  while (picked.length < target && (i < primEntries.length || j < secEntries.length)) {
    if (i < primEntries.length) {
      picked.push(primEntries[i].key);
      i++;
      if (picked.length >= target) break;
    }
    if (j < secEntries.length) {
      picked.push(secEntries[j].key);
      j++;
    }
  }
  return picked;
}

/** Build default cultural trait selection (all cultural traits checked by default). */
export function buildDefaultSelectedCultureTraits(culture: Race | null | undefined): string[] {
  return getRaceCultureTraitEntries(culture).map((e) => e.key);
}

function getShortOriginLabel(race: Race): string {
  return I.tRaceBaseName(race) || I.tRaceName(race);
}

/** Build automatic and display labels for an Ancestry & Culture configuration. */
export function formatAncestryCultureLabel(
  primary: Race | null | undefined,
  secondary: Race | null | undefined,
  culture: Race | null | undefined,
  isMixed: boolean,
  customLabel?: string
): { autoLabel: string; displayName: string } {
  const custom = (customLabel || "").trim();
  if (!primary && !culture) {
    return { autoLabel: "", displayName: custom };
  }

  let basePart = "";
  if (isMixed && primary && secondary) {
    const lblA = getShortOriginLabel(primary);
    const lblB = getShortOriginLabel(secondary);
    if (lblA.toLowerCase() === lblB.toLowerCase()) {
      basePart = `${I.tRaceName(primary)} / ${I.tRaceName(secondary)}`;
    } else {
      basePart = `${lblA} / ${lblB}`;
    }
  } else if (primary) {
    basePart = getShortOriginLabel(primary);
  }

  let autoLabel = basePart;
  if (culture) {
    const cultLbl = getShortOriginLabel(culture);
    const sameAsSinglePrimary = !isMixed && primary?.id === culture.id;
    if (!sameAsSinglePrimary) {
      const cultPrefix = I.isPt() ? "Cultura" : "Culture";
      autoLabel = basePart ? `${basePart} (${cultPrefix}: ${cultLbl})` : `${cultPrefix}: ${cultLbl}`;
    } else if (primary) {
      autoLabel = I.tRaceName(primary);
    }
  }

  return {
    autoLabel,
    displayName: custom || autoLabel,
  };
}

function matchesSelectedKey(entry: AncestryCultureTraitEntry, selectedSet: Set<string>): boolean {
  return selectedSet.has(entry.key) || selectedSet.has(entry.trait.name);
}

function collectTraitSkills(
  race: Race,
  selectedEntries: AncestryCultureTraitEntry[],
  allEntriesForRace: AncestryCultureTraitEntry[],
  mode: "ancestry" | "culture"
): RaceSkillConfig {
  const fixed: string[] = [];
  const choices: Array<{ from?: string[] | "any"; count?: number }> = [];
  const rawFixed = race.skills?.fixed || [];
  const rawChoices = race.skills?.choices || [];

  const selectedNamesLow = new Set(selectedEntries.map((e) => e.trait.name.toLowerCase()));

  if (mode === "ancestry") {
    for (const entry of selectedEntries) {
      const mapped = FIXED_SKILL_BY_TRAIT[entry.trait.name.toLowerCase()];
      if (mapped) {
        for (const sk of mapped) {
          if (rawFixed.some((f) => f.toLowerCase() === sk) && !fixed.includes(sk)) {
            fixed.push(sk);
          }
        }
      }
    }
    const anyCultureSkillTrait = (race.traits || []).some(
      (tr) =>
        classifyRaceTrait(tr) === "culture" &&
        (FIXED_SKILL_BY_TRAIT[tr.name.toLowerCase()] ||
          SKILL_CHOICE_TRAIT_NAMES.has(tr.name.toLowerCase()))
    );
    if (!anyCultureSkillTrait && selectedEntries.length > 0 && fixed.length === 0 && rawFixed.length > 0) {
      const hasKnownFixedTrait = allEntriesForRace.some(
        (e) => Boolean(FIXED_SKILL_BY_TRAIT[e.trait.name.toLowerCase()])
      );
      if (!hasKnownFixedTrait) {
        fixed.push(...rawFixed.map((s) => s.toLowerCase()));
      }
    }
  } else {
    // Culture mode: grant fixed skills from selected cultural skill traits and choices from selected skill choice traits
    for (const entry of selectedEntries) {
      const mapped = FIXED_SKILL_BY_TRAIT[entry.trait.name.toLowerCase()];
      if (mapped) {
        for (const sk of mapped) {
          if (rawFixed.some((f) => f.toLowerCase() === sk) && !fixed.includes(sk)) {
            fixed.push(sk);
          }
        }
      }
    }
    const hasSkillChoiceTrait = (race.traits || []).some((tr) =>
      SKILL_CHOICE_TRAIT_NAMES.has(tr.name.toLowerCase())
    );
    const selectedChoiceTrait = [...selectedNamesLow].some((n) =>
      SKILL_CHOICE_TRAIT_NAMES.has(n)
    );
    if (rawChoices.length > 0 && (selectedChoiceTrait || !hasSkillChoiceTrait)) {
      choices.push(...rawChoices);
    }
  }

  return { fixed, choices };
}

export interface ComposedAncestryCultureResult {
  race: Race;
  info: DerivedAncestryCultureInfo;
  originRaceIds: string[];
  cantripSourceRaceIds: string[];
  toolSourceRaceIds: string[];
}

/** Compose an effective Race and metadata from an active Ancestry & Culture configuration. */
export function composeAncestryCultureRace(
  char: Character,
  resolveRace: (id: string | null | undefined) => Race | null
): ComposedAncestryCultureResult | null {
  const cfg: AncestryCultureConfig | undefined = char.ancestryCulture;
  if (!cfg || !cfg.enabled) return null;

  const primary = resolveRace(cfg.primaryAncestryId);
  const secondary = cfg.isMixed ? resolveRace(cfg.secondaryAncestryId) : null;
  const culture = resolveRace(cfg.cultureRaceId);

  if (!primary && !culture) return null;

  const isMixed = Boolean(cfg.isMixed && primary && secondary);
  const primaryEntries = getRaceAncestryTraitEntries(primary, "primary");
  const secondaryEntries = isMixed ? getRaceAncestryTraitEntries(secondary, "secondary") : [];
  const allAncestryEntries = [...primaryEntries, ...secondaryEntries];
  const cultureEntries = getRaceCultureTraitEntries(culture);

  const maxAllowed = isMixed
    ? Math.max(primaryEntries.length, secondaryEntries.length)
    : primaryEntries.length;

  const rawSelectedAncestry = new Set(cfg.selectedAncestryTraits || []);
  let selectedAncestryEntries = allAncestryEntries.filter((e) =>
    matchesSelectedKey(e, rawSelectedAncestry)
  );
  if (isMixed && selectedAncestryEntries.length > maxAllowed) {
    // Preserve selection order up to maxAllowed
    const byKey = new Map(allAncestryEntries.map((e) => [e.key, e]));
    const capped: AncestryCultureTraitEntry[] = [];
    for (const k of cfg.selectedAncestryTraits || []) {
      if (capped.length >= maxAllowed) break;
      const hit = byKey.get(k) || allAncestryEntries.find((e) => e.trait.name === k);
      if (hit && !capped.some((c) => c.key === hit.key)) {
        capped.push(hit);
      }
    }
    selectedAncestryEntries = capped;
  }

  const rawSelectedCulture = new Set(cfg.selectedCultureTraits || []);
  const selectedCultureEntries = cultureEntries.filter((e) =>
    matchesSelectedKey(e, rawSelectedCulture)
  );

  // Size and speed origin
  const sizeFrom: AncestryCultureOriginSource =
    isMixed && cfg.sizeFrom === "secondary" ? "secondary" : "primary";
  const speedFrom: AncestryCultureOriginSource =
    isMixed && cfg.speedFrom === "secondary" ? "secondary" : "primary";

  const sizeRace = (sizeFrom === "secondary" ? secondary : primary) || primary || culture;
  const speedRace = (speedFrom === "secondary" ? secondary : primary) || primary || culture;

  // Darkvision and resistances from selected biological traits
  let darkvision = 0;
  const resistSet = new Set<string>();
  for (const entry of selectedAncestryEntries) {
    if (entry.grantsDarkvision && entry.grantsDarkvision > darkvision) {
      darkvision = entry.grantsDarkvision;
    }
    for (const r of entry.grantsResistances || []) {
      resistSet.add(r);
    }
  }

  // Skills from ancestry traits + culture traits
  const mergedFixedSkills = new Set<string>();
  const mergedSkillChoices: Array<{ from?: string[] | "any"; count?: number }> = [];

  if (primary) {
    const pSelected = selectedAncestryEntries.filter((e) => e.origin === "primary");
    const pSkills = collectTraitSkills(primary, pSelected, primaryEntries, "ancestry");
    for (const s of pSkills.fixed) mergedFixedSkills.add(s);
    mergedSkillChoices.push(...pSkills.choices);
  }
  if (isMixed && secondary) {
    const sSelected = selectedAncestryEntries.filter((e) => e.origin === "secondary");
    const sSkills = collectTraitSkills(secondary, sSelected, secondaryEntries, "ancestry");
    for (const s of sSkills.fixed) mergedFixedSkills.add(s);
    mergedSkillChoices.push(...sSkills.choices);
  }
  if (culture) {
    const cSkills = collectTraitSkills(culture, selectedCultureEntries, cultureEntries, "culture");
    for (const s of cSkills.fixed) mergedFixedSkills.add(s);
    mergedSkillChoices.push(...cSkills.choices);
  }

  // Languages from Culture (fallback to primary if culture not picked yet)
  const langRace = culture || primary;
  const languages = langRace?.languages
    ? {
        fixed: [...(langRace.languages.fixed || [])],
        choose: Number(langRace.languages.choose || 0),
      }
    : { fixed: ["Common"], choose: 0 };

  // Extra Language trait in Culture grants +1 choose if not already counted
  const hasExtraLangSelected = selectedCultureEntries.some(
    (e) => e.trait.name.toLowerCase() === "extra language"
  );
  if (hasExtraLangSelected && languages.choose === 0) {
    languages.choose = 1;
  }

  // Armor & Weapon proficiencies from selected culture traits + race fields
  const armorSet = new Set<string>(culture?.armorProficiencies || []);
  const weaponSet = new Set<string>(culture?.weaponProficiencies || []);
  for (const entry of selectedCultureEntries) {
    const profs = extractTraitProficiencies(entry.trait);
    for (const a of profs.armor) armorSet.add(a);
    for (const w of profs.weapon) weaponSet.add(w);
  }

  // Ability source
  const abilitySource: AncestryCultureAbilitySource =
    cfg.abilitySource === "secondary" && !isMixed
      ? "flexible"
      : cfg.abilitySource || "flexible";

  let ability: RaceAbilityEntry[] = [];
  if (abilitySource === "primary" && primary) {
    ability = primary.ability || [];
  } else if (abilitySource === "secondary" && secondary) {
    ability = secondary.ability || [];
  } else if (abilitySource === "culture" && culture) {
    ability = culture.ability || [];
  }

  const { autoLabel, displayName } = formatAncestryCultureLabel(
    primary,
    secondary,
    culture,
    isMixed,
    cfg.customLabel
  );

  // Balance check for mixed ancestry
  const primarySelectedCount = selectedAncestryEntries.filter((e) => e.origin === "primary").length;
  const secondarySelectedCount = selectedAncestryEntries.filter((e) => e.origin === "secondary").length;
  const selectedCount = selectedAncestryEntries.length;
  const recommendedMin = isMixed ? Math.min(2, maxAllowed) : primaryEntries.length;
  const recommendedMax = isMixed ? Math.min(4, maxAllowed) : primaryEntries.length;
  const warnings: string[] = [];

  if (isMixed) {
    if (
      primaryEntries.length > 0 &&
      secondaryEntries.length > 0 &&
      (primarySelectedCount === 0 || secondarySelectedCount === 0)
    ) {
      warnings.push("Recomendado selecionar ao menos 1 traço biológico de cada ancestralidade.");
    }
    if (maxAllowed >= 2 && selectedCount < 2) {
      warnings.push(`Faixa sugerida: 2 a 4 traços biológicos (selecionado(s): ${selectedCount}).`);
    } else if (selectedCount > 4) {
      warnings.push(`Acima da faixa sugerida de 2 a 4 traços biológicos (selecionado(s): ${selectedCount}).`);
    }
  }

  const combinedTraits: NamedText[] = [
    ...selectedAncestryEntries.map((e) => e.trait),
    ...selectedCultureEntries.map((e) => e.trait),
  ];

  // Determine source race IDs for cantrip & tool configs
  const cantripSourceRaceIds: string[] = [];
  const toolSourceRaceIds: string[] = [];
  const selectedAll = [...selectedAncestryEntries, ...selectedCultureEntries];
  for (const entry of selectedAll) {
    const tLow = entry.trait.name.toLowerCase();
    const originRace =
      entry.origin === "primary" ? primary : entry.origin === "secondary" ? secondary : culture;
    if (!originRace) continue;
    if (
      tLow === "cantrip" ||
      tLow === "variant feature; cantrip" ||
      tLow === "kobold legacy (draconic sorcery)" ||
      tLow === "astral fire"
    ) {
      if (!cantripSourceRaceIds.includes(originRace.id)) {
        cantripSourceRaceIds.push(originRace.id);
      }
    }
    if (
      tLow === "tool proficiency" ||
      tLow === "maker's gift" ||
      tLow === "reveler" ||
      tLow === "specialized design"
    ) {
      if (!toolSourceRaceIds.includes(originRace.id)) {
        toolSourceRaceIds.push(originRace.id);
      }
    }
  }

  const originRaceIds = [primary?.id, secondary?.id].filter((id): id is string => Boolean(id));
  const sourcesUsed = [
    ...new Set(
      [primary?.source, secondary?.source, culture?.source].filter((s): s is string => Boolean(s))
    ),
  ];

  const composedRace: Race = {
    id: `ancestry-culture:${originRaceIds.join("+") || "none"}:${culture?.id || "none"}`,
    name: displayName || "Ancestralidade & Cultura",
    baseName: displayName || "Ancestralidade & Cultura",
    source: sourcesUsed.join("/") || "PHB",
    size: sizeRace?.size?.length ? [...sizeRace.size] : ["M"],
    speed: speedRace?.speed || 30,
    speedText: speedRace?.speedText || `${speedRace?.speed || 30} ft.`,
    ability,
    darkvision,
    skills: {
      fixed: [...mergedFixedSkills],
      choices: mergedSkillChoices.slice(0, 1),
    },
    languages,
    resist: [...resistSet],
    traits: combinedTraits,
    armorProficiencies: [...armorSet],
    weaponProficiencies: [...weaponSet],
  };

  const info: DerivedAncestryCultureInfo = {
    enabled: true,
    isMixed,
    displayName: displayName || "Ancestralidade & Cultura",
    autoLabel,
    customLabel: (cfg.customLabel || "").trim(),
    primaryAncestry: primary,
    secondaryAncestry: secondary,
    cultureRace: culture,
    abilitySource,
    sizeFrom,
    speedFrom,
    ancestryTraits: selectedAncestryEntries,
    cultureTraits: selectedCultureEntries,
    balance: {
      selectedCount,
      primarySelectedCount,
      secondarySelectedCount,
      primaryAvailableCount: primaryEntries.length,
      secondaryAvailableCount: secondaryEntries.length,
      maxAllowed,
      recommendedMin,
      recommendedMax,
      status: warnings.length > 0 ? "warning" : "balanced",
      warnings,
    },
  };

  return {
    race: composedRace,
    info,
    originRaceIds,
    cantripSourceRaceIds,
    toolSourceRaceIds,
  };
}

/** Return the effective display name of a character's race/lineage (traditional or Ancestry & Culture). */
export function getCharacterRaceDisplay(
  char: Pick<Character, "raceId" | "ancestryCulture">,
  resolveRace: (id: string | null | undefined) => Race | null,
  fallback = ""
): string {
  const cfg = char.ancestryCulture;
  if (cfg?.enabled) {
    const primary = resolveRace(cfg.primaryAncestryId);
    const secondary = cfg.isMixed ? resolveRace(cfg.secondaryAncestryId) : null;
    const culture = resolveRace(cfg.cultureRaceId);
    const { displayName } = formatAncestryCultureLabel(
      primary,
      secondary,
      culture,
      Boolean(cfg.isMixed && primary && secondary),
      cfg.customLabel
    );
    return displayName || fallback;
  }
  const race = resolveRace(char.raceId);
  return race ? I.tRaceName(race) : fallback;
}

/** Helper to get the primary base race key for sorting/grouping. */
export function getAncestryGroupKey(race: Race | null | undefined): string {
  return getRaceBaseKey(race);
}
