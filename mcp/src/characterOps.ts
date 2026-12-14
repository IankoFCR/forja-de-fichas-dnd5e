import { buildCharacterMarkdown } from "../../src/domain/markdown";
import {
  ABILITY_KEYS,
  ABILITY_LABELS,
  computeDerived,
  getCharacterLevelClassTimeline,
  getItemById,
  roll4d6DropLowest,
  rollHigherLevelWealth,
  rollHitDie,
  rollStartingWealth,
} from "../../src/domain/rules";
import {
  applyDamage,
  applyHealing,
  applyLongRest,
  applyShortRest,
  resetDeathSaves,
  resolveSession,
  rollD20Check,
  rollDamageExpression,
  setCurrentHp,
  setTempHp,
  type RollMode,
} from "../../src/domain/session";
import {
  createDefaultCharacter,
  normalizeCharacter,
} from "../../src/domain/state";
import {
  formatClassesLabel,
  normSearch,
} from "../../src/domain/wizardHelpers";
import {
  tClassName,
  tItem,
  tRaceName,
  tSpeed,
} from "../../src/i18n";
import type {
  AbilityKey,
  Character,
  DerivedCharacter,
  EquipmentItem,
  LangCode,
} from "../../src/types/dnd";
import { normalizeLang, withLang } from "./loader";
import {
  deleteCharacterRecord,
  findCharacterRecord,
  saveCharacterRecord,
  saveMarkdownFile,
  scanCharacterFiles,
} from "./storage";
import { validateCharacter, type ValidationWarning } from "./validation";

function generateItemUid(): string {
  return (
    "item_" +
    Date.now().toString(36) +
    "_" +
    Math.random().toString(36).slice(2, 7)
  );
}

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return Boolean(val) && typeof val === "object" && !Array.isArray(val);
}

export function enrichEquipmentList(
  rawEquipment: unknown
): EquipmentItem[] {
  if (!Array.isArray(rawEquipment)) return [];
  return rawEquipment
    .filter((entry): entry is Partial<EquipmentItem> => isPlainRecord(entry))
    .map((entry) => {
      const id = typeof entry.id === "string" ? entry.id.trim() : "";
      const catalogItem = id ? getItemById(id) : null;
      const qtyNum = Math.floor(Number(entry.qty));
      const base: Partial<EquipmentItem> = catalogItem
        ? {
            id: catalogItem.id,
            name: catalogItem.name,
            category: catalogItem.category,
            type: catalogItem.type,
            rarity: catalogItem.rarity,
            source: catalogItem.source,
            weight: catalogItem.weight,
            value: catalogItem.value,
            attunement: catalogItem.attunement,
            armorType: catalogItem.armorType,
            ac: catalogItem.ac,
            strength: catalogItem.strength,
            stealth: catalogItem.stealth,
            description: catalogItem.description,
            weaponCategory: catalogItem.weaponCategory,
            dmg1: catalogItem.dmg1,
            dmg2: catalogItem.dmg2,
            dmgType: catalogItem.dmgType,
            properties: catalogItem.properties,
            range: catalogItem.range,
            mastery: catalogItem.mastery,
            bonusAc: catalogItem.bonusAc,
            bonusWeapon: catalogItem.bonusWeapon,
            bonusAttack: catalogItem.bonusAttack,
            bonusDamage: catalogItem.bonusDamage,
          }
        : {};

      return {
        ...base,
        ...entry,
        uid:
          typeof entry.uid === "string" && entry.uid.trim()
            ? entry.uid.trim()
            : generateItemUid(),
        id: id || base.id || "",
        name:
          typeof entry.name === "string" && entry.name.trim()
            ? entry.name.trim()
            : base.name || "Item",
        category:
          typeof entry.category === "string" && entry.category.trim()
            ? entry.category.trim()
            : base.category || "gear",
        qty: Number.isFinite(qtyNum) && qtyNum >= 1 ? qtyNum : 1,
        equipped: Boolean(entry.equipped),
      } as EquipmentItem;
    });
}

export function buildDerivedSummary(
  char: Character,
  derived: DerivedCharacter,
  langInput?: LangCode
) {
  const lang = normalizeLang(langInput);
  return withLang(lang, () => {
    const session = resolveSession(char.session, derived.maxHp);
    const raceName = derived.race ? tRaceName(derived.race) : "";
    const classesLabel = formatClassesLabel(derived, char.level, "");
    const proficientSkills = derived.skills.list
      .filter((sk) => sk.proficient)
      .map((sk) => ({
        key: sk.key,
        name: lang === "pt" ? sk.pt : sk.en,
        bonus: sk.bonus,
        expertise: sk.expertise,
      }));

    return {
      name: char.name,
      level: char.level,
      raceName,
      classesLabel,
      profBonus: derived.profBonus,
      ac: derived.ac,
      maxHp: derived.maxHp,
      effectiveHp: session.effectiveHp,
      tempHp: session.tempHp,
      initiative: derived.initiative,
      speed: derived.speed,
      speedText: tSpeed(derived.speedText),
      darkvision: derived.darkvision,
      hitDiceDisplay: derived.hitDiceDisplay,
      abilities: derived.abilities,
      saves: derived.saves,
      proficientSkills,
      passivePerception: derived.skills.passivePerception,
      weapons: derived.weapons.map((w) => ({
        uid: w.uid,
        id: w.id,
        name: tItem(w).name,
        hitBonus: w.attack.hitBonus,
        dmgStr: w.attack.dmgStr,
        proficient: w.attack.proficient,
        masteryName: w.masteryName,
        masteryActive: w.masteryActive,
      })),
      spellcasting: derived.spellcasting,
      encumbrance: derived.encumbrance,
      attunement: derived.attunement,
      session: {
        currentHp: session.currentHp,
        effectiveHp: session.effectiveHp,
        tempHp: session.tempHp,
        hitDiceSpent: session.hitDiceSpent,
        deathSaves: session.deathSaves,
        spellSlotsSpent: session.spellSlotsSpent,
        pactSlotsSpent: session.pactSlotsSpent,
      },
    };
  });
}

function buildCharacterEnvelope(
  char: Character,
  filePath: string | null,
  langInput?: LangCode
) {
  const lang = normalizeLang(langInput);
  return withLang(lang, () => {
    const derived = computeDerived(char);
    const warnings = validateCharacter(char, derived, lang);
    const summary = buildDerivedSummary(char, derived, lang);
    return {
      id: char.id,
      ...(filePath ? { filePath } : {}),
      character: char,
      derived,
      summary,
      warnings,
    };
  });
}

export function listCharacters(sheetsDir: string, langInput?: LangCode) {
  const lang = normalizeLang(langInput);
  const records = scanCharacterFiles(sheetsDir);
  return withLang(lang, () => ({
    sheetsDir,
    count: records.length,
    characters: records.map((rec) => {
      const derived = computeDerived(rec.character);
      const session = resolveSession(rec.character.session, derived.maxHp);
      return {
        id: rec.id,
        fileName: rec.fileName,
        filePath: rec.filePath,
        name: rec.character.name,
        level: rec.character.level,
        raceName: derived.race ? tRaceName(derived.race) : "",
        classesLabel: formatClassesLabel(derived, rec.character.level, ""),
        maxHp: derived.maxHp,
        effectiveHp: session.effectiveHp,
        ac: derived.ac,
        updatedAt: rec.character.updatedAt,
      };
    }),
  }));
}

export function getCharacter(
  sheetsDir: string,
  id: string,
  langInput?: LangCode
) {
  const rec = findCharacterRecord(sheetsDir, id);
  if (!rec) {
    throw new Error(`Ficha não encontrada para o id "${id}".`);
  }
  return buildCharacterEnvelope(rec.character, rec.filePath, langInput);
}

export function createCharacter(
  sheetsDir: string,
  data: Partial<Character> = {},
  langInput?: LangCode
) {
  const enrichedInput: Partial<Character> = {
    ...data,
    ...(Array.isArray(data.equipment)
      ? { equipment: enrichEquipmentList(data.equipment) }
      : {}),
  };
  const draft = createDefaultCharacter(enrichedInput);
  const normalized = normalizeCharacter({
    ...draft,
    updatedAt: Date.now(),
  });
  const saved = saveCharacterRecord(sheetsDir, normalized);
  return buildCharacterEnvelope(saved.character, saved.filePath, langInput);
}

export function updateCharacter(
  sheetsDir: string,
  id: string,
  patch: Partial<Character>,
  langInput?: LangCode
) {
  const existingRec = findCharacterRecord(sheetsDir, id);
  if (!existingRec) {
    throw new Error(`Ficha não encontrada para o id "${id}".`);
  }

  const prev = existingRec.character;
  const merged: Record<string, unknown> = {
    ...prev,
    ...patch,
    id: prev.id,
    updatedAt: Date.now(),
    tashaPicks: { ...prev.tashaPicks, ...(patch.tashaPicks || {}) },
    tashaBonuses: { ...prev.tashaBonuses, ...(patch.tashaBonuses || {}) },
    baseAbilities: { ...prev.baseAbilities, ...(patch.baseAbilities || {}) },
    standardAssignments: {
      ...prev.standardAssignments,
      ...(patch.standardAssignments || {}),
    },
    rolledAssignments: {
      ...prev.rolledAssignments,
      ...(patch.rolledAssignments || {}),
    },
    currency: { ...prev.currency, ...(patch.currency || {}) },
    notes: { ...prev.notes, ...(patch.notes || {}) },
    hpRolls: { ...prev.hpRolls, ...(patch.hpRolls || {}) },
    classChoices: patch.classChoices
      ? { ...prev.classChoices, ...patch.classChoices }
      : prev.classChoices,
    subclassChoices: patch.subclassChoices
      ? { ...prev.subclassChoices, ...patch.subclassChoices }
      : prev.subclassChoices,
    asiChoices: patch.asiChoices
      ? { ...prev.asiChoices, ...patch.asiChoices }
      : prev.asiChoices,
    session: patch.session
      ? {
          ...(prev.session || {}),
          ...patch.session,
          deathSaves: {
            ...(prev.session?.deathSaves || { successes: 0, failures: 0 }),
            ...(patch.session.deathSaves || {}),
          },
          hitDiceSpent:
            patch.session.hitDiceSpent !== undefined
              ? patch.session.hitDiceSpent
              : prev.session?.hitDiceSpent || {},
          spellSlotsSpent:
            patch.session.spellSlotsSpent !== undefined
              ? patch.session.spellSlotsSpent
              : prev.session?.spellSlotsSpent || {},
        }
      : prev.session,
  };

  if (Array.isArray(patch.equipment)) {
    merged.equipment = enrichEquipmentList(patch.equipment);
  }

  // Propagate top-level single-class updates into classes[] before normalizeCharacter/syncCharacterClasses
  if (!Array.isArray(patch.classes) && prev.classes.length <= 1) {
    const nextClassId =
      patch.classId !== undefined ? patch.classId : prev.classId;
    if (!nextClassId) {
      merged.classes = [];
    } else {
      const existingPrimary = prev.classes[0];
      merged.classes = [
        {
          classId: nextClassId,
          level:
            patch.level !== undefined
              ? patch.level
              : existingPrimary?.level ?? prev.level,
          subclassId:
            patch.subclassId !== undefined
              ? patch.subclassId
              : existingPrimary?.subclassId ?? prev.subclassId,
          classChoices: merged.classChoices as Record<string, string[]>,
          subclassChoices: merged.subclassChoices as Record<string, string[]>,
          asiChoices: merged.asiChoices as Character["asiChoices"],
          skillProficiencies:
            patch.skillProficiencies !== undefined
              ? patch.skillProficiencies
              : existingPrimary?.skillProficiencies ?? prev.skillProficiencies,
        },
      ];
    }
  }

  const normalized = normalizeCharacter(merged);
  const saved = saveCharacterRecord(
    sheetsDir,
    normalized,
    existingRec.filePath
  );
  return buildCharacterEnvelope(saved.character, saved.filePath, langInput);
}

export function deleteCharacter(sheetsDir: string, id: string) {
  return deleteCharacterRecord(sheetsDir, id);
}

export function rollAbilities(
  sheetsDir: string,
  params: {
    characterId?: string;
    apply?: boolean;
    assignOrder?: AbilityKey[];
    lang?: LangCode;
  } = {}
) {
  const pool = Array.from({ length: 6 }, () => roll4d6DropLowest());
  const sortedTotalsDesc = [...pool]
    .map((entry, idx) => ({ idx, total: entry.total }))
    .sort((a, b) => b.total - a.total);

  let appliedCharacter: ReturnType<typeof buildCharacterEnvelope> | null = null;

  if (params.apply && params.characterId) {
    const rec = findCharacterRecord(sheetsDir, params.characterId);
    if (!rec) {
      throw new Error(`Ficha não encontrada para o id "${params.characterId}".`);
    }

    const nextAssignments: Record<AbilityKey, number | null> = {
      str: null,
      dex: null,
      con: null,
      int: null,
      wis: null,
      cha: null,
    };

    if (Array.isArray(params.assignOrder) && params.assignOrder.length > 0) {
      const seen = new Set<AbilityKey>();
      let cursor = 0;
      for (const ab of params.assignOrder) {
        if (!ABILITY_KEYS.includes(ab) || seen.has(ab)) continue;
        if (cursor < sortedTotalsDesc.length) {
          nextAssignments[ab] = sortedTotalsDesc[cursor].idx;
          seen.add(ab);
          cursor += 1;
        }
      }
      for (const ab of ABILITY_KEYS) {
        if (!seen.has(ab) && cursor < sortedTotalsDesc.length) {
          nextAssignments[ab] = sortedTotalsDesc[cursor].idx;
          cursor += 1;
        }
      }
    } else {
      ABILITY_KEYS.forEach((ab, idx) => {
        nextAssignments[ab] = idx;
      });
    }

    appliedCharacter = updateCharacter(
      sheetsDir,
      params.characterId,
      {
        abilityMethod: "roll",
        rolledPool: pool,
        rolledAssignments: nextAssignments,
      },
      params.lang
    );
  }

  return {
    pool,
    totalsSortedDesc: sortedTotalsDesc.map((s) => s.total),
    applied: Boolean(appliedCharacter),
    ...(appliedCharacter ? { characterResult: appliedCharacter } : {}),
  };
}

export function rollHp(
  sheetsDir: string,
  params: {
    characterId?: string;
    hd?: number;
    levels?: number[];
    apply?: boolean;
    lang?: LangCode;
  } = {}
) {
  if (!params.characterId) {
    const hd = Math.max(4, Math.min(12, Math.floor(Number(params.hd) || 8)));
    const targetLevels =
      Array.isArray(params.levels) && params.levels.length > 0
        ? params.levels
        : [2];
    const rolls = targetLevels.map((lvl) => ({
      level: lvl,
      hd,
      roll: rollHitDie(hd),
    }));
    return {
      rolls,
      applied: false,
    };
  }

  const rec = findCharacterRecord(sheetsDir, params.characterId);
  if (!rec) {
    throw new Error(`Ficha não encontrada para o id "${params.characterId}".`);
  }

  const char = rec.character;
  const timeline = getCharacterLevelClassTimeline(char);
  const targetLevels =
    Array.isArray(params.levels) && params.levels.length > 0
      ? params.levels.filter((l) => l >= 2 && l <= char.level)
      : Array.from({ length: Math.max(0, char.level - 1) }, (_, i) => i + 2);

  const nextHpRolls = { ...(char.hpRolls || {}) };
  const rolls: Array<{ level: number; classId: string; hd: number; roll: number }> = [];

  for (const lvl of targetLevels) {
    const entry = timeline[lvl - 1];
    const entryHd = entry?.hd || Number(params.hd) || 8;
    const rolled = rollHitDie(entryHd);
    nextHpRolls[String(lvl)] = rolled;
    rolls.push({
      level: lvl,
      classId: entry?.classId || char.classId,
      hd: entryHd,
      roll: rolled,
    });
  }

  const shouldApply = params.apply !== false;
  const characterResult = shouldApply
    ? updateCharacter(
        sheetsDir,
        char.id,
        {
          hpMethod: "roll",
          hpRolls: nextHpRolls,
        },
        params.lang
      )
    : null;

  return {
    rolls,
    applied: shouldApply,
    ...(characterResult ? { characterResult } : {}),
  };
}

export function rollWealth(
  sheetsDir: string,
  params: {
    characterId?: string;
    mode?: "starting" | "higher_level";
    className?: string;
    level?: number;
    apply?: boolean;
    addToCurrency?: boolean;
    lang?: LangCode;
  } = {}
) {
  const mode = params.mode || "starting";
  let existingRec = params.characterId
    ? findCharacterRecord(sheetsDir, params.characterId)
    : null;
  if (params.characterId && !existingRec) {
    throw new Error(`Ficha não encontrada para o id "${params.characterId}".`);
  }

  const derived = existingRec ? computeDerived(existingRec.character) : null;
  const targetLevel = params.level || existingRec?.character.level || 1;
  const targetClassName =
    params.className || derived?.cls?.name || "Fighter";

  if (mode === "higher_level") {
    const result = rollHigherLevelWealth(targetLevel);
    if (!result) {
      throw new Error(
        `Nível ${targetLevel} inválido para tabela de riqueza de níveis altos.`
      );
    }
    let characterResult: ReturnType<typeof buildCharacterEnvelope> | null = null;
    if (params.apply && existingRec) {
      const addGp = params.addToCurrency !== false ? result.total : 0;
      characterResult = updateCharacter(
        sheetsDir,
        existingRec.id,
        {
          lastDmgWealthRoll: result,
          currency: {
            ...existingRec.character.currency,
            gp: (existingRec.character.currency.gp || 0) + addGp,
          },
        },
        params.lang
      );
    }
    return {
      mode,
      result,
      applied: Boolean(characterResult),
      ...(characterResult ? { characterResult } : {}),
    };
  }

  const result = rollStartingWealth(targetClassName);
  let characterResult: ReturnType<typeof buildCharacterEnvelope> | null = null;
  if (params.apply && existingRec) {
    const addGp = params.addToCurrency !== false ? result.total : 0;
    characterResult = updateCharacter(
      sheetsDir,
      existingRec.id,
      {
        startingGearMode: "gold",
        lastWealthRoll: result,
        currency: {
          ...existingRec.character.currency,
          gp: (existingRec.character.currency.gp || 0) + addGp,
        },
      },
      params.lang
    );
  }
  return {
    mode,
    className: targetClassName,
    result,
    applied: Boolean(characterResult),
    ...(characterResult ? { characterResult } : {}),
  };
}

export function calculateCharacter(
  sheetsDir: string,
  params: {
    characterId?: string;
    character?: Partial<Character>;
    lang?: LangCode;
  }
) {
  if (params.characterId) {
    return getCharacter(sheetsDir, params.characterId, params.lang);
  }
  if (!params.character) {
    throw new Error("Informe 'characterId' ou um objeto 'character'.");
  }
  const enriched: Partial<Character> = {
    ...params.character,
    ...(Array.isArray(params.character.equipment)
      ? { equipment: enrichEquipmentList(params.character.equipment) }
      : {}),
  };
  const normalized = normalizeCharacter(enriched);
  return buildCharacterEnvelope(normalized, null, params.lang);
}

export type RollCheckKind =
  | "skill"
  | "save"
  | "ability"
  | "initiative"
  | "weapon_attack"
  | "weapon_damage"
  | "spell_attack"
  | "custom_damage";

export function rollCheck(
  sheetsDir: string,
  params: {
    characterId?: string;
    kind: RollCheckKind;
    target?: string;
    mode?: RollMode;
    extraBonus?: number;
    lang?: LangCode;
  }
) {
  const lang = normalizeLang(params.lang);
  const mode: RollMode = params.mode || "normal";
  const extraBonus = Math.floor(Number(params.extraBonus) || 0);

  if (params.kind === "custom_damage") {
    const expr = (params.target || "").trim();
    if (!expr) {
      throw new Error(
        "Para 'custom_damage', informe a expressão de dano em 'target' (ex.: '2d6+3')."
      );
    }
    const label = lang === "pt" ? `Dano (${expr})` : `Damage (${expr})`;
    return rollDamageExpression(label, expr);
  }

  if (!params.characterId) {
    throw new Error(
      `O parâmetro 'characterId' é obrigatório para rolagem do tipo "${params.kind}".`
    );
  }

  const rec = findCharacterRecord(sheetsDir, params.characterId);
  if (!rec) {
    throw new Error(`Ficha não encontrada para o id "${params.characterId}".`);
  }

  return withLang(lang, () => {
    const derived = computeDerived(rec.character);
    const targetNorm = normSearch(params.target || "");

    if (params.kind === "initiative") {
      const label = lang === "pt" ? "Iniciativa" : "Initiative";
      return rollD20Check(label, derived.initiative + extraBonus, mode);
    }

    if (params.kind === "skill") {
      const sk = derived.skills.list.find(
        (s) =>
          normSearch(s.key) === targetNorm ||
          normSearch(s.en) === targetNorm ||
          normSearch(s.pt) === targetNorm
      );
      if (!sk) {
        throw new Error(`Perícia não encontrada: "${params.target || ""}".`);
      }
      const label = lang === "pt" ? sk.pt : sk.en;
      return rollD20Check(label, sk.bonus + extraBonus, mode);
    }

    if (params.kind === "save" || params.kind === "ability") {
      const ab = ABILITY_KEYS.find(
        (k) =>
          k === targetNorm ||
          normSearch(ABILITY_LABELS[k].en) === targetNorm ||
          normSearch(ABILITY_LABELS[k].pt) === targetNorm ||
          normSearch(ABILITY_LABELS[k].short) === targetNorm
      );
      if (!ab) {
        throw new Error(`Atributo não encontrado: "${params.target || ""}".`);
      }
      const abLabel = lang === "pt" ? ABILITY_LABELS[ab].pt : ABILITY_LABELS[ab].en;
      if (params.kind === "save") {
        const label =
          lang === "pt" ? `Salvaguarda (${abLabel})` : `${abLabel} Save`;
        return rollD20Check(label, derived.saves[ab].bonus + extraBonus, mode);
      }
      const label = lang === "pt" ? `Teste de ${abLabel}` : `${abLabel} Check`;
      return rollD20Check(label, derived.abilities[ab].mod + extraBonus, mode);
    }

    if (params.kind === "weapon_attack" || params.kind === "weapon_damage") {
      if (derived.weapons.length === 0) {
        throw new Error("O personagem não possui armas no inventário.");
      }
      let weapon = derived.weapons[0];
      if (targetNorm) {
        const matched = derived.weapons.find(
          (w) =>
            normSearch(w.uid) === targetNorm ||
            normSearch(w.id) === targetNorm ||
            normSearch(w.name) === targetNorm ||
            normSearch(tItem(w).name) === targetNorm ||
            normSearch(tItem(w).name).includes(targetNorm) ||
            normSearch(w.name).includes(targetNorm)
        );
        if (!matched) {
          throw new Error(`Arma não encontrada na ficha: "${params.target}".`);
        }
        weapon = matched;
      }
      const wName = tItem(weapon).name;
      if (params.kind === "weapon_attack") {
        const label =
          lang === "pt" ? `Ataque (${wName})` : `Attack (${wName})`;
        return rollD20Check(label, weapon.attack.hitBonus + extraBonus, mode);
      }
      const dmgFormula = extraBonus
        ? `${weapon.attack.dmgStr} ${extraBonus >= 0 ? "+" : ""}${extraBonus}`
        : weapon.attack.dmgStr;
      const label = lang === "pt" ? `Dano (${wName})` : `Damage (${wName})`;
      return rollDamageExpression(label, dmgFormula);
    }

    if (params.kind === "spell_attack") {
      if (!derived.spellcasting.enabled) {
        throw new Error("O personagem não possui conjuração habilitada.");
      }
      const casters = derived.spellcasting.casters || [];
      let caster = casters[0] || null;
      if (targetNorm && casters.length > 0) {
        const found = casters.find((c) => {
          const cls = derived.classes.find((dc) => dc.cls.id === c.classId)?.cls;
          return (
            normSearch(c.classId) === targetNorm ||
            normSearch(c.className) === targetNorm ||
            (cls ? normSearch(tClassName(cls)) === targetNorm : false) ||
            (c.subclassName ? normSearch(c.subclassName) === targetNorm : false)
          );
        });
        if (!found) {
          throw new Error(`Conjurador não encontrado: "${params.target}".`);
        }
        caster = found;
      }
      const bonus = caster ? caster.attackBonus : derived.spellcasting.attackBonus || 0;
      const clsName = caster ? caster.className : "";
      const label = lang === "pt"
        ? `Ataque Mágico${clsName ? ` (${clsName})` : ""}`
        : `Spell Attack${clsName ? ` (${clsName})` : ""}`;
      return rollD20Check(label, bonus + extraBonus, mode);
    }

    throw new Error(`Tipo de rolagem desconhecido: "${params.kind}".`);
  });
}

export type SessionAction =
  | "damage"
  | "heal"
  | "set_hp"
  | "set_temp_hp"
  | "death_save"
  | "reset_death_saves"
  | "spend_spell_slot"
  | "restore_spell_slot"
  | "spend_pact_slot"
  | "restore_pact_slot";

export function updateSession(
  sheetsDir: string,
  params: {
    characterId: string;
    action: SessionAction;
    amount?: number;
    deathSaveKind?: "successes" | "failures";
    spellLevel?: number;
    lang?: LangCode;
  }
) {
  const rec = findCharacterRecord(sheetsDir, params.characterId);
  if (!rec) {
    throw new Error(`Ficha não encontrada para o id "${params.characterId}".`);
  }

  const derived = computeDerived(rec.character);
  const maxHp = derived.maxHp;
  let nextSession = resolveSession(rec.character.session, maxHp);

  switch (params.action) {
    case "damage": {
      const updated = applyDamage(rec.character.session, maxHp, params.amount ?? 0);
      nextSession = resolveSession(updated, maxHp);
      break;
    }
    case "heal": {
      const updated = applyHealing(rec.character.session, maxHp, params.amount ?? 0);
      nextSession = resolveSession(updated, maxHp);
      break;
    }
    case "set_hp": {
      const updated = setCurrentHp(rec.character.session, maxHp, params.amount ?? maxHp);
      nextSession = resolveSession(updated, maxHp);
      break;
    }
    case "set_temp_hp": {
      const updated = setTempHp(rec.character.session, maxHp, params.amount ?? 0);
      nextSession = resolveSession(updated, maxHp);
      break;
    }
    case "death_save": {
      const kind = params.deathSaveKind || "successes";
      const currentVal = nextSession.deathSaves[kind] || 0;
      nextSession = {
        ...nextSession,
        deathSaves: {
          ...nextSession.deathSaves,
          [kind]: Math.max(0, Math.min(3, currentVal + 1)),
        },
      };
      break;
    }
    case "reset_death_saves": {
      const updated = resetDeathSaves(rec.character.session, maxHp);
      nextSession = resolveSession(updated, maxHp);
      break;
    }
    case "spend_spell_slot":
    case "restore_spell_slot": {
      const lvl = Math.floor(Number(params.spellLevel));
      if (!Number.isFinite(lvl) || lvl < 1 || lvl > 9) {
        throw new Error("Informe 'spellLevel' entre 1 e 9.");
      }
      const maxSlots = derived.spellcasting.slots[lvl - 1] || 0;
      const key = String(lvl);
      const currentSpent = Math.min(maxSlots, nextSession.spellSlotsSpent[key] || 0);
      const nextSpent =
        params.action === "spend_spell_slot"
          ? Math.min(maxSlots, currentSpent + 1)
          : Math.max(0, currentSpent - 1);
      const nextMap = { ...nextSession.spellSlotsSpent };
      if (nextSpent <= 0) delete nextMap[key];
      else nextMap[key] = nextSpent;
      nextSession = {
        ...nextSession,
        spellSlotsSpent: nextMap,
      };
      break;
    }
    case "spend_pact_slot":
    case "restore_pact_slot": {
      const maxPact = derived.spellcasting.pact?.slots || 0;
      const currentSpent = Math.min(maxPact, nextSession.pactSlotsSpent || 0);
      const nextSpent =
        params.action === "spend_pact_slot"
          ? Math.min(maxPact, currentSpent + 1)
          : Math.max(0, currentSpent - 1);
      nextSession = {
        ...nextSession,
        pactSlotsSpent: nextSpent,
      };
      break;
    }
    default:
      throw new Error(`Ação de sessão inválida: "${params.action}".`);
  }

  const { effectiveHp: _ignored, ...cleanSession } = nextSession;
  const updatedEnvelope = updateCharacter(
    sheetsDir,
    rec.id,
    { session: cleanSession },
    params.lang
  );
  const resolvedAfter = resolveSession(updatedEnvelope.character.session, maxHp);

  return {
    id: updatedEnvelope.id,
    action: params.action,
    maxHp,
    effectiveHp: resolvedAfter.effectiveHp,
    session: updatedEnvelope.character.session,
    spellSlots: derived.spellcasting.slots,
    pactSlots: derived.spellcasting.pact,
  };
}

export function applyRest(
  sheetsDir: string,
  params: {
    characterId: string;
    type: "short" | "long";
    hitDiceToSpend?: Record<string, number>;
    lang?: LangCode;
  }
) {
  const rec = findCharacterRecord(sheetsDir, params.characterId);
  if (!rec) {
    throw new Error(`Ficha não encontrada para o id "${params.characterId}".`);
  }

  const derived = computeDerived(rec.character);

  if (params.type === "short") {
    const diceMap: Record<number, number> = {};
    for (const [k, v] of Object.entries(params.hitDiceToSpend || {})) {
      const hdNum = Math.floor(Number(k));
      const cnt = Math.floor(Number(v));
      if (Number.isFinite(hdNum) && hdNum > 0 && Number.isFinite(cnt) && cnt > 0) {
        diceMap[hdNum] = cnt;
      }
    }
    const outcome = applyShortRest(rec.character.session, derived, diceMap);
    const updated = updateCharacter(
      sheetsDir,
      rec.id,
      { session: outcome.session },
      params.lang
    );
    const resolvedAfter = resolveSession(updated.character.session, derived.maxHp);
    return {
      id: updated.id,
      restType: "short" as const,
      maxHp: derived.maxHp,
      effectiveHp: resolvedAfter.effectiveHp,
      hpRecovered: outcome.hpRecovered,
      diceSpentCount: outcome.diceSpentCount,
      rollsDetail: outcome.rollsDetail,
      session: updated.character.session,
    };
  }

  if (params.type === "long") {
    const nextSession = applyLongRest(rec.character.session, derived);
    const updated = updateCharacter(
      sheetsDir,
      rec.id,
      { session: nextSession },
      params.lang
    );
    const resolvedAfter = resolveSession(updated.character.session, derived.maxHp);
    return {
      id: updated.id,
      restType: "long" as const,
      maxHp: derived.maxHp,
      effectiveHp: resolvedAfter.effectiveHp,
      session: updated.character.session,
    };
  }

  throw new Error(`Tipo de descanso inválido: "${params.type}".`);
}

export function exportCharacterMarkdown(
  sheetsDir: string,
  params: {
    characterId: string;
    lang?: LangCode;
    saveToFile?: boolean;
    outputPath?: string;
  }
) {
  const rec = findCharacterRecord(sheetsDir, params.characterId);
  if (!rec) {
    throw new Error(`Ficha não encontrada para o id "${params.characterId}".`);
  }
  const lang = normalizeLang(params.lang);
  const markdown = withLang(lang, () => {
    const derived = computeDerived(rec.character);
    return buildCharacterMarkdown(rec.character, derived);
  });

  const shouldSave = Boolean(params.saveToFile || (params.outputPath && params.outputPath.trim()));
  const savedPath = shouldSave
    ? saveMarkdownFile(sheetsDir, rec.character.name, markdown, params.outputPath)
    : null;

  return {
    characterId: rec.id,
    name: rec.character.name,
    lang,
    savedPath,
    markdown,
  };
}

export type { ValidationWarning };
