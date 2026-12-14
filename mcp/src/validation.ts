import {
  ABILITY_KEYS,
  getBackgroundById,
  getClassById,
  getClassChoiceCount,
  getClassSkillConfig,
  getFeatById,
  getGrantedLanguageSlotCount,
  getItemById,
  getPointBuySpent,
  getRaceById,
  getSpellById,
  getSubclass,
  getSubclassChoiceCount,
  getUnlockedClassChoiceGroups,
  getUnlockedSubclassChoiceGroups,
} from "../../src/domain/rules";
import { getCharacterClasses } from "../../src/domain/state";
import type {
  Character,
  DerivedCharacter,
  LangCode,
} from "../../src/types/dnd";
import { normalizeLang } from "./loader";

export interface ValidationWarning {
  code: string;
  severity: "warning" | "info";
  field?: string;
  message: string;
}

export function validateCharacter(
  char: Character,
  derived: DerivedCharacter,
  langInput?: LangCode
): ValidationWarning[] {
  const lang = normalizeLang(langInput);
  const isPt = lang === "pt";
  const warnings: ValidationWarning[] = [];

  // 1. Catalog ID integrity
  if (char.raceId && !getRaceById(char.raceId)) {
    warnings.push({
      code: "INVALID_RACE_ID",
      severity: "warning",
      field: "raceId",
      message: isPt
        ? `Raça "${char.raceId}" não encontrada no catálogo.`
        : `Race "${char.raceId}" was not found in the catalog.`,
    });
  }

  const classEntries = getCharacterClasses(char);
  for (const ce of classEntries) {
    const cls = getClassById(ce.classId);
    if (!cls) {
      warnings.push({
        code: "INVALID_CLASS_ID",
        severity: "warning",
        field: "classes",
        message: isPt
          ? `Classe "${ce.classId}" não encontrada no catálogo.`
          : `Class "${ce.classId}" was not found in the catalog.`,
      });
      continue;
    }

    if (ce.subclassId) {
      const sc = getSubclass(cls, ce.subclassId);
      if (!sc) {
        warnings.push({
          code: "INVALID_SUBCLASS_ID",
          severity: "warning",
          field: "subclassId",
          message: isPt
            ? `Subclasse "${ce.subclassId}" não encontrada para a classe ${cls.name}.`
            : `Subclass "${ce.subclassId}" was not found for class ${cls.name}.`,
        });
      } else if (ce.level < (cls.subclassLevel || 3)) {
        warnings.push({
          code: "SUBCLASS_LOCKED",
          severity: "warning",
          field: "subclassId",
          message: isPt
            ? `Subclasse "${sc.name}" selecionada no nível ${ce.level}, mas ${cls.name} desbloqueia subclasse no nível ${cls.subclassLevel || 3}.`
            : `Subclass "${sc.name}" is set at level ${ce.level}, but ${cls.name} unlocks subclasses at level ${cls.subclassLevel || 3}.`,
        });
      }
    }
  }

  if (char.backgroundId && !getBackgroundById(char.backgroundId)) {
    warnings.push({
      code: "INVALID_BACKGROUND_ID",
      severity: "warning",
      field: "backgroundId",
      message: isPt
        ? `Antecedente "${char.backgroundId}" não encontrado no catálogo.`
        : `Background "${char.backgroundId}" was not found in the catalog.`,
    });
  }

  if (char.raceFeatChoice?.featId && !getFeatById(char.raceFeatChoice.featId)) {
    warnings.push({
      code: "INVALID_FEAT_ID",
      severity: "warning",
      field: "raceFeatChoice",
      message: isPt
        ? `Talento racial "${char.raceFeatChoice.featId}" não encontrado no catálogo.`
        : `Race feat "${char.raceFeatChoice.featId}" was not found in the catalog.`,
    });
  }

  const validateAsiMap = (asiMap: Record<string, { type?: string; featId?: string }> | undefined, field: string) => {
    if (!asiMap) return;
    for (const [lvl, choice] of Object.entries(asiMap)) {
      if (choice?.type === "feat" && choice.featId && !getFeatById(choice.featId)) {
        warnings.push({
          code: "INVALID_FEAT_ID",
          severity: "warning",
          field: `${field}.${lvl}`,
          message: isPt
            ? `Talento "${choice.featId}" (nível ${lvl}) não encontrado no catálogo.`
            : `Feat "${choice.featId}" (level ${lvl}) was not found in the catalog.`,
        });
      }
    }
  };
  validateAsiMap(char.asiChoices, "asiChoices");
  for (const ce of classEntries) {
    if (ce.asiChoices) validateAsiMap(ce.asiChoices, `classes.${ce.classId}.asiChoices`);
  }

  for (const item of char.equipment || []) {
    if (!item.custom && item.id && !getItemById(item.id)) {
      warnings.push({
        code: "INVALID_ITEM_ID",
        severity: "warning",
        field: "equipment",
        message: isPt
          ? `Item "${item.id}" não encontrado no catálogo (use custom: true para itens personalizados).`
          : `Item "${item.id}" was not found in the catalog (use custom: true for custom items).`,
      });
    }
  }

  for (const spellId of [...(char.spells || []), ...(char.bonusSpells || [])]) {
    if (!getSpellById(spellId)) {
      warnings.push({
        code: "INVALID_SPELL_ID",
        severity: "warning",
        field: "spells",
        message: isPt
          ? `Magia "${spellId}" não encontrada no catálogo.`
          : `Spell "${spellId}" was not found in the catalog.`,
      });
    }
  }

  // 2. Ability scores validation
  if (char.abilityMethod === "pointbuy") {
    const spent = getPointBuySpent(char.baseAbilities);
    if (spent > 27) {
      warnings.push({
        code: "POINT_BUY_EXCEEDED",
        severity: "warning",
        field: "baseAbilities",
        message: isPt
          ? `Point Buy excedido: ${spent}/27 pontos gastos.`
          : `Point Buy exceeded: ${spent}/27 points spent.`,
      });
    } else if (spent < 27) {
      warnings.push({
        code: "POINT_BUY_REMAINING",
        severity: "info",
        field: "baseAbilities",
        message: isPt
          ? `Point Buy incompleto: ${spent}/27 pontos gastos (${27 - spent} restantes).`
          : `Point Buy incomplete: ${spent}/27 points spent (${27 - spent} remaining).`,
      });
    }
    for (const k of ABILITY_KEYS) {
      const val = Number(char.baseAbilities?.[k] ?? 8);
      if (val < 8 || val > 15) {
        warnings.push({
          code: "POINT_BUY_RANGE",
          severity: "warning",
          field: `baseAbilities.${k}`,
          message: isPt
            ? `Atributo ${k.toUpperCase()} (${val}) fora da faixa padrão do Point Buy (8–15).`
            : `Ability ${k.toUpperCase()} (${val}) is outside standard Point Buy range (8–15).`,
        });
      }
    }
  } else if (char.abilityMethod === "standard") {
    const vals = ABILITY_KEYS.map((k) => Number(char.standardAssignments?.[k] ?? 10));
    if (new Set(vals).size !== vals.length) {
      warnings.push({
        code: "STANDARD_ARRAY_DUPLICATE",
        severity: "warning",
        field: "standardAssignments",
        message: isPt
          ? "Há valores repetidos no Standard Array."
          : "Duplicate values detected in Standard Array assignments.",
      });
    }
  } else if (char.abilityMethod === "roll") {
    const picks = ABILITY_KEYS.map((k) => char.rolledAssignments?.[k]).filter(
      (idx): idx is number => idx !== null && idx !== undefined
    );
    if (new Set(picks).size !== picks.length) {
      warnings.push({
        code: "ROLLED_ASSIGNMENT_DUPLICATE",
        severity: "warning",
        field: "rolledAssignments",
        message: isPt
          ? "Uma mesma rolagem do pool foi atribuída a mais de um atributo."
          : "The same rolled pool entry is assigned to multiple abilities.",
      });
    }
  }

  // 3. Multiclass prerequisites
  for (const mcWarn of derived.multiclassWarnings || []) {
    warnings.push({
      code: "MULTICLASS_PREREQ",
      severity: "warning",
      field: "classes",
      message: isPt
        ? `Pré-requisito de multiclasse não atendido: ${mcWarn}`
        : `Multiclass prerequisite not met: ${mcWarn}`,
    });
  }

  // 4. Pending skills, languages, class/subclass choices, ASIs
  for (const dc of derived.classes || []) {
    const entry = classEntries.find((e) => e.classId === dc.cls.id);
    const skillCfg = getClassSkillConfig(dc.cls, dc.isPrimary);
    const pickedSkills = (
      entry?.skillProficiencies && entry.skillProficiencies.length > 0
        ? entry.skillProficiencies
        : dc.isPrimary
          ? char.skillProficiencies || []
          : []
    ).length;

    if (pickedSkills < skillCfg.count) {
      warnings.push({
        code: "PENDING_CLASS_SKILLS",
        severity: "warning",
        field: "skillProficiencies",
        message: isPt
          ? `Perícias pendentes para ${dc.cls.name}: ${pickedSkills}/${skillCfg.count} selecionadas.`
          : `Pending class skills for ${dc.cls.name}: ${pickedSkills}/${skillCfg.count} selected.`,
      });
    } else if (pickedSkills > skillCfg.count) {
      warnings.push({
        code: "EXCESS_CLASS_SKILLS",
        severity: "warning",
        field: "skillProficiencies",
        message: isPt
          ? `Excesso de perícias em ${dc.cls.name}: ${pickedSkills}/${skillCfg.count} selecionadas.`
          : `Too many class skills for ${dc.cls.name}: ${pickedSkills}/${skillCfg.count} selected.`,
      });
    }

    const classGroups = getUnlockedClassChoiceGroups(dc.cls, dc.level, char.sourceFilter);
    const rawClassChoices =
      entry?.classChoices && Object.keys(entry.classChoices).length > 0
        ? entry.classChoices
        : dc.isPrimary
          ? char.classChoices || {}
          : {};
    for (const grp of classGroups) {
      const needed = getClassChoiceCount(grp, dc.level);
      const selected = Array.isArray(rawClassChoices[grp.id]) ? rawClassChoices[grp.id].length : 0;
      if (selected < needed) {
        warnings.push({
          code: "PENDING_CLASS_CHOICES",
          severity: "warning",
          field: "classChoices",
          message: isPt
            ? `Escolha de classe pendente (${dc.cls.name} — ${grp.name}): ${selected}/${needed}.`
            : `Pending class choice (${dc.cls.name} — ${grp.name}): ${selected}/${needed}.`,
        });
      }
    }

    if (dc.subclass && dc.subclassUnlocked) {
      const subGroups = getUnlockedSubclassChoiceGroups(dc.cls, dc.subclass, dc.level);
      const rawSubChoices =
        entry?.subclassChoices && Object.keys(entry.subclassChoices).length > 0
          ? entry.subclassChoices
          : dc.isPrimary
            ? char.subclassChoices || {}
            : {};
      for (const grp of subGroups) {
        const needed = getSubclassChoiceCount(grp, dc.level);
        const selected = Array.isArray(rawSubChoices[grp.id]) ? rawSubChoices[grp.id].length : 0;
        if (selected < needed) {
          warnings.push({
            code: "PENDING_SUBCLASS_CHOICES",
            severity: "warning",
            field: "subclassChoices",
            message: isPt
              ? `Escolha de subclasse pendente (${dc.subclass.name} — ${grp.name}): ${selected}/${needed}.`
              : `Pending subclass choice (${dc.subclass.name} — ${grp.name}): ${selected}/${needed}.`,
          });
        }
      }
    }

    const rawAsi =
      entry?.asiChoices && Object.keys(entry.asiChoices).length > 0
        ? entry.asiChoices
        : dc.isPrimary
          ? char.asiChoices || {}
          : {};
    for (const asiLvl of dc.unlockedAsiLevels || []) {
      const ch = rawAsi[String(asiLvl)];
      if (!ch || (!ch.type && !ch.featId && !ch.asiAb1 && !ch.abilities)) {
        warnings.push({
          code: "PENDING_ASI",
          severity: "warning",
          field: "asiChoices",
          message: isPt
            ? `ASI / Talento pendente em ${dc.cls.name} (nível ${asiLvl}).`
            : `Pending ASI / Feat for ${dc.cls.name} (level ${asiLvl}).`,
        });
      }
    }
  }

  const neededLangs = getGrantedLanguageSlotCount(derived.race, derived.bg);
  const pickedLangs = (char.languages || []).length;
  if (pickedLangs < neededLangs) {
    warnings.push({
      code: "PENDING_LANGUAGES",
      severity: "warning",
      field: "languages",
      message: isPt
        ? `Idiomas pendentes: ${pickedLangs}/${neededLangs} selecionados.`
        : `Pending languages: ${pickedLangs}/${neededLangs} selected.`,
    });
  }

  // 5. Spells outside class list / above max level
  const bonusSet = new Set(char.bonusSpells || []);
  const raceCantripId = derived.raceCantrip?.id || "";
  const charSpells = char.spells || [];

  if (!derived.spellcasting.enabled && charSpells.length > 0) {
    warnings.push({
      code: "SPELLS_WITHOUT_SPELLCASTING",
      severity: "warning",
      field: "spells",
      message: isPt
        ? "Personagem possui magias selecionadas, mas nenhuma classe/subclasse concede conjuração neste nível."
        : "Character has spells selected, but no class/subclass grants spellcasting at this level.",
    });
  } else if (derived.spellcasting.enabled) {
    const allowedSpellClasses = new Set(
      (derived.spellcasting.casters || []).map((c) => c.spellListClass.toLowerCase())
    );
    const maxSpellLvl = derived.spellcasting.maxSpellLevel || 0;

    for (const spellId of charSpells) {
      if (bonusSet.has(spellId) || spellId === raceCantripId) continue;
      const sp = getSpellById(spellId);
      if (!sp) continue;

      if (sp.level > maxSpellLvl) {
        warnings.push({
          code: "SPELL_LEVEL_TOO_HIGH",
          severity: "warning",
          field: "spells",
          message: isPt
            ? `Magia "${sp.name}" (círculo ${sp.level}) acima do círculo máximo disponível (${maxSpellLvl}).`
            : `Spell "${sp.name}" (level ${sp.level}) exceeds max available spell level (${maxSpellLvl}).`,
        });
      }

      if (
        allowedSpellClasses.size > 0 &&
        !(sp.classes || []).some((c) => allowedSpellClasses.has(c.toLowerCase()))
      ) {
        warnings.push({
          code: "SPELL_NOT_IN_CLASS_LIST",
          severity: "warning",
          field: "spells",
          message: isPt
            ? `Magia "${sp.name}" não pertence à lista das classes conjuradoras (${[...allowedSpellClasses].join(", ")}).`
            : `Spell "${sp.name}" is not in the spellcasting class list (${[...allowedSpellClasses].join(", ")}).`,
        });
      }
    }
  }

  // 6. Encumbrance & Attunement
  if (derived.encumbrance.isOverencumbered) {
    warnings.push({
      code: "OVERENCUMBERED",
      severity: "warning",
      field: "equipment",
      message: isPt
        ? `Sobrecarga: peso total ${derived.encumbrance.totalWeightLb} lb excede capacidade ${derived.encumbrance.capacityLb} lb.`
        : `Overencumbered: total weight ${derived.encumbrance.totalWeightLb} lb exceeds capacity ${derived.encumbrance.capacityLb} lb.`,
    });
  }

  if (derived.attunement.isOverLimit) {
    warnings.push({
      code: "ATTUNEMENT_OVER_LIMIT",
      severity: "warning",
      field: "equipment",
      message: isPt
        ? `Limite de sintonização excedido: ${derived.attunement.count}/${derived.attunement.limit}.`
        : `Attunement limit exceeded: ${derived.attunement.count}/${derived.attunement.limit}.`,
    });
  }

  // 7. Manual overrides info
  if (char.hpOverride !== null && char.hpOverride !== undefined) {
    warnings.push({
      code: "HP_OVERRIDE_ACTIVE",
      severity: "info",
      field: "hpOverride",
      message: isPt
        ? `Override manual de PV máximo ativo (${char.hpOverride}).`
        : `Manual max HP override active (${char.hpOverride}).`,
    });
  }

  if (char.acOverride !== null && char.acOverride !== undefined) {
    warnings.push({
      code: "AC_OVERRIDE_ACTIVE",
      severity: "info",
      field: "acOverride",
      message: isPt
        ? `Override manual de CA ativo (${char.acOverride}).`
        : `Manual AC override active (${char.acOverride}).`,
    });
  }

  return warnings;
}
