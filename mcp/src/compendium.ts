import { getChoiceGroupsForClass } from "../../src/data/classChoices";
import { getChoiceGroupsForSubclass } from "../../src/data/subclassChoices";
import {
  getBackgroundById,
  getBookName,
  getClassById,
  getData,
  getFeatById,
  getItemById,
  getRaceById,
  getRaceCantripConfig,
  getRaceToolConfig,
  getSpellById,
  getSubclass,
  parseRaceAbilityInfo,
  raceGrantsFeat,
} from "../../src/domain/rules";
import { normSearch } from "../../src/domain/wizardHelpers";
import {
  tBgFeature,
  tBgName,
  tClassChoiceGroup,
  tClassChoiceOption,
  tClassFeature,
  tClassName,
  tFeat,
  tItem,
  tItemRarity,
  tItemType,
  tRaceBaseName,
  tRaceName,
  tRaceTrait,
  tSpell,
  tSubclassChoiceGroup,
  tSubclassChoiceOption,
  tSubclassName,
  tSubclassTitle,
} from "../../src/i18n";
import type {
  ClassDef,
  LangCode,
  SubclassDef,
} from "../../src/types/dnd";
import { normalizeLang, withLang } from "./loader";

export type CompendiumType =
  | "race"
  | "class"
  | "subclass"
  | "background"
  | "feat"
  | "item"
  | "spell";

export interface SearchCompendiumParams {
  type: CompendiumType;
  query?: string;
  source?: string;
  spellLevel?: number;
  className?: string;
  category?: string;
  rarity?: string;
  lang?: LangCode;
  limit?: number;
  offset?: number;
}

const HOMEBREW_SOURCES = new Set(["HB", "Xyleff", "BH2022", "MercerGunslinger"]);

export function listSources() {
  const { meta } = getData();
  const sources = (meta.sources || []).map((code) => ({
    code,
    name: getBookName(code),
    isHomebrew: HOMEBREW_SOURCES.has(code),
  }));
  return {
    sources,
    counts: meta.counts,
  };
}

function matchesClassFilter(
  classFilter: string,
  candidates: string[],
  cls?: ClassDef
): boolean {
  const target = normSearch(classFilter);
  if (!target) return true;
  if (candidates.some((c) => normSearch(c) === target || normSearch(c).includes(target))) {
    return true;
  }
  if (cls) {
    if (normSearch(cls.id) === target || normSearch(cls.name) === target) return true;
    const ptName = withLang("pt", () => tClassName(cls));
    if (normSearch(ptName) === target || normSearch(ptName).includes(target)) return true;
  }
  return false;
}

export function searchCompendium(params: SearchCompendiumParams) {
  const lang = normalizeLang(params.lang);
  const data = getData();
  const q = normSearch(params.query || "");
  const srcFilter = params.source ? params.source.trim().toLowerCase() : "";
  const catFilter = normSearch(params.category || "");
  const rarFilter = normSearch(params.rarity || "");
  const classFilter = (params.className || "").trim();
  const limit = Math.max(1, Math.min(100, Number(params.limit) || 25));
  const offset = Math.max(0, Number(params.offset) || 0);

  return withLang(lang, () => {
    let items: Record<string, unknown>[] = [];

    if (params.type === "race") {
      items = data.races
        .filter((r) => {
          if (srcFilter && r.source.toLowerCase() !== srcFilter) return false;
          if (!q) return true;
          const ptName = withLang("pt", () => tRaceName(r));
          return normSearch(r.name).includes(q) || normSearch(ptName).includes(q);
        })
        .map((r) => ({
          id: r.id,
          name: tRaceName(r),
          originalName: r.name,
          baseName: tRaceBaseName(r),
          source: r.source,
          size: r.size,
          speed: r.speed,
          darkvision: r.darkvision,
          homebrew: Boolean(r.homebrew),
        }));
    } else if (params.type === "class") {
      items = data.classes
        .filter((c) => {
          if (srcFilter && c.source.toLowerCase() !== srcFilter) return false;
          if (!q) return true;
          const ptName = withLang("pt", () => tClassName(c));
          return normSearch(c.name).includes(q) || normSearch(ptName).includes(q);
        })
        .map((c) => ({
          id: c.id,
          name: tClassName(c),
          originalName: c.name,
          source: c.source,
          hd: c.hd,
          savingThrows: c.savingThrows,
          spellcastingAbility: c.spellcastingAbility,
          casterProgression: c.casterProgression,
          subclassLevel: c.subclassLevel,
          subclassCount: (c.subclasses || []).length,
          homebrew: Boolean(c.homebrew),
        }));
    } else if (params.type === "subclass") {
      const pairs: Array<{ cls: ClassDef; sc: SubclassDef }> = [];
      for (const cls of data.classes) {
        if (classFilter && !matchesClassFilter(classFilter, [cls.id, cls.name], cls)) {
          continue;
        }
        for (const sc of cls.subclasses || []) {
          if (srcFilter && sc.source.toLowerCase() !== srcFilter) continue;
          if (q) {
            const ptSc = withLang("pt", () => tSubclassName(sc));
            const ptCls = withLang("pt", () => tClassName(cls));
            const hit =
              normSearch(sc.name).includes(q) ||
              normSearch(ptSc).includes(q) ||
              normSearch(cls.name).includes(q) ||
              normSearch(ptCls).includes(q);
            if (!hit) continue;
          }
          pairs.push({ cls, sc });
        }
      }
      items = pairs.map(({ cls, sc }) => ({
        id: sc.id,
        name: tSubclassName(sc),
        originalName: sc.name,
        classId: cls.id,
        className: tClassName(cls),
        source: sc.source,
        subclassLevel: cls.subclassLevel,
        spellcastingAbility: sc.spellcastingAbility || null,
        casterProgression: sc.casterProgression || null,
        homebrew: Boolean(sc.homebrew),
      }));
    } else if (params.type === "background") {
      items = data.backgrounds
        .filter((b) => {
          if (srcFilter && b.source.toLowerCase() !== srcFilter) return false;
          if (!q) return true;
          const ptName = withLang("pt", () => tBgName(b));
          return normSearch(b.name).includes(q) || normSearch(ptName).includes(q);
        })
        .map((b) => ({
          id: b.id,
          name: tBgName(b),
          originalName: b.name,
          source: b.source,
          skills: b.skills?.fixed || [],
          tools: b.tools || [],
          languageCount: b.languageCount || 0,
        }));
    } else if (params.type === "feat") {
      items = data.feats
        .filter((f) => {
          if (srcFilter && f.source.toLowerCase() !== srcFilter) return false;
          if (!q) return true;
          const ptFeat = withLang("pt", () => tFeat(f));
          return (
            normSearch(f.name).includes(q) ||
            normSearch(ptFeat.name).includes(q) ||
            normSearch(f.prerequisite || "").includes(q)
          );
        })
        .map((f) => {
          const localized = tFeat(f);
          return {
            id: f.id,
            name: localized.name,
            originalName: f.name,
            source: f.source,
            prerequisite: localized.prerequisite || "",
            ability: f.ability || null,
            homebrew: Boolean(f.homebrew),
          };
        });
    } else if (params.type === "item") {
      items = data.items
        .filter((it) => {
          if (srcFilter && it.source.toLowerCase() !== srcFilter) return false;
          if (
            catFilter &&
            normSearch(it.category) !== catFilter &&
            normSearch(it.type) !== catFilter &&
            !normSearch(it.type).includes(catFilter)
          ) {
            return false;
          }
          if (rarFilter && normSearch(it.rarity) !== rarFilter) return false;
          if (!q) return true;
          const ptItem = withLang("pt", () => tItem(it));
          return normSearch(it.name).includes(q) || normSearch(ptItem.name).includes(q);
        })
        .map((it) => {
          const localized = tItem(it);
          return {
            id: it.id,
            name: localized.name,
            originalName: it.name,
            source: it.source,
            category: it.category,
            type: tItemType(it.type),
            rarity: tItemRarity(it.rarity),
            value: it.value || "",
            weight: it.weight ?? null,
            ac: it.ac ?? null,
            dmg1: it.dmg1 || null,
            dmgType: it.dmgType || null,
            attunement: it.attunement ?? false,
          };
        });
    } else if (params.type === "spell") {
      const targetLevel =
        params.spellLevel !== undefined && params.spellLevel !== null
          ? Number(params.spellLevel)
          : null;
      items = data.spells
        .filter((sp) => {
          if (srcFilter && sp.source.toLowerCase() !== srcFilter) return false;
          if (targetLevel !== null && sp.level !== targetLevel) return false;
          if (classFilter) {
            const matchingCls = data.classes.find(
              (c) =>
                normSearch(c.id) === normSearch(classFilter) ||
                normSearch(c.name) === normSearch(classFilter) ||
                normSearch(withLang("pt", () => tClassName(c))) === normSearch(classFilter)
            );
            if (!matchesClassFilter(classFilter, sp.classes || [], matchingCls)) {
              return false;
            }
          }
          if (!q) return true;
          const ptSpell = withLang("pt", () => tSpell(sp));
          return normSearch(sp.name).includes(q) || normSearch(ptSpell.name).includes(q);
        })
        .map((sp) => {
          const localized = tSpell(sp);
          return {
            id: sp.id,
            name: localized.name,
            originalName: sp.name,
            source: sp.source,
            level: sp.level,
            school: localized.school,
            time: localized.time,
            range: localized.range,
            concentration: sp.concentration,
            ritual: sp.ritual,
            classes: sp.classes,
          };
        });
    }

    const total = items.length;
    const results = items.slice(offset, offset + limit);
    return {
      type: params.type,
      lang,
      total,
      offset,
      limit,
      results,
    };
  });
}

export function getCompendiumEntry(params: {
  type: CompendiumType;
  id: string;
  classId?: string;
  lang?: LangCode;
}) {
  const lang = normalizeLang(params.lang);
  const id = String(params.id || "").trim();
  if (!id) {
    throw new Error("O parâmetro 'id' é obrigatório.");
  }

  return withLang(lang, () => {
    if (params.type === "race") {
      const race = getRaceById(id);
      if (!race) throw new Error(`Raça não encontrada: "${id}".`);
      return {
        type: "race",
        lang,
        entry: {
          ...race,
          name: tRaceName(race),
          originalName: race.name,
          baseName: tRaceBaseName(race),
          traits: (race.traits || []).map((tr) => tRaceTrait(tr)),
          abilityInfo: parseRaceAbilityInfo(race),
          grantsFeat: raceGrantsFeat(race),
          cantripConfig: getRaceCantripConfig(race),
          toolConfig: getRaceToolConfig(race),
        },
      };
    }

    if (params.type === "class") {
      const cls = getClassById(id);
      if (!cls) throw new Error(`Classe não encontrada: "${id}".`);
      const localizedFeatures: Record<string, Array<{ name: string; text: string; source?: string }>> = {};
      for (const [lvl, feats] of Object.entries(cls.featuresByLevel || {})) {
        localizedFeatures[lvl] = feats.map((f) => tClassFeature(f));
      }
      const choiceGroups = getChoiceGroupsForClass(cls.id).map((g) => ({
        id: g.id,
        level: g.level,
        count: g.count,
        ...tClassChoiceGroup(g),
        options: g.options.map((opt) => ({
          id: opt.id,
          source: opt.source,
          minLevel: opt.minLevel,
          fightingStyleId: opt.fightingStyleId,
          requiredPactBoon: opt.requiredPactBoon,
          ...tClassChoiceOption(g.id, opt),
        })),
      }));

      return {
        type: "class",
        lang,
        entry: {
          ...cls,
          name: tClassName(cls),
          originalName: cls.name,
          subclassTitle: tSubclassTitle(cls.subclassTitle),
          featuresByLevel: localizedFeatures,
          choiceGroups,
          subclasses: (cls.subclasses || []).map((sc) => ({
            id: sc.id,
            name: tSubclassName(sc),
            originalName: sc.name,
            source: sc.source,
            spellcastingAbility: sc.spellcastingAbility || null,
            casterProgression: sc.casterProgression || null,
          })),
        },
      };
    }

    if (params.type === "subclass") {
      let targetClassId = params.classId?.trim() || "";
      let targetSubId = id;
      if (!targetClassId && id.includes(":")) {
        const [cId, sId] = id.split(":", 2);
        targetClassId = cId;
        targetSubId = sId;
      }

      let foundClass: ClassDef | null = null;
      let foundSub: SubclassDef | null = null;

      if (targetClassId) {
        const cls = getClassById(targetClassId);
        if (cls) {
          const sc = getSubclass(cls, targetSubId);
          if (sc) {
            foundClass = cls;
            foundSub = sc;
          }
        }
      } else {
        for (const cls of getData().classes) {
          const sc = getSubclass(cls, targetSubId);
          if (sc) {
            foundClass = cls;
            foundSub = sc;
            break;
          }
        }
      }

      if (!foundClass || !foundSub) {
        throw new Error(`Subclasse não encontrada: "${id}".`);
      }

      const localizedFeatures: Record<string, Array<{ name: string; text: string; source?: string }>> = {};
      for (const [lvl, feats] of Object.entries(foundSub.featuresByLevel || {})) {
        localizedFeatures[lvl] = feats.map((f) => tClassFeature(f));
      }
      const choiceGroups = getChoiceGroupsForSubclass(foundSub.id).map((g) => ({
        id: g.id,
        level: g.level,
        count: g.count,
        ...tSubclassChoiceGroup(g),
        options: g.options.map((opt) => ({
          id: opt.id,
          source: opt.source,
          minLevel: opt.minLevel,
          effects: opt.effects,
          ...tSubclassChoiceOption(g.id, opt),
        })),
      }));

      return {
        type: "subclass",
        lang,
        entry: {
          ...foundSub,
          name: tSubclassName(foundSub),
          originalName: foundSub.name,
          classId: foundClass.id,
          className: tClassName(foundClass),
          subclassLevel: foundClass.subclassLevel,
          featuresByLevel: localizedFeatures,
          choiceGroups,
        },
      };
    }

    if (params.type === "background") {
      const bg = getBackgroundById(id);
      if (!bg) throw new Error(`Antecedente não encontrado: "${id}".`);
      return {
        type: "background",
        lang,
        entry: {
          ...bg,
          name: tBgName(bg),
          originalName: bg.name,
          feature: tBgFeature(bg.feature),
        },
      };
    }

    if (params.type === "feat") {
      const feat = getFeatById(id);
      if (!feat) throw new Error(`Talento não encontrado: "${id}".`);
      const localized = tFeat(feat);
      return {
        type: "feat",
        lang,
        entry: {
          ...localized,
          originalName: feat.name,
        },
      };
    }

    if (params.type === "item") {
      const item = getItemById(id);
      if (!item) throw new Error(`Item não encontrado: "${id}".`);
      const localized = tItem(item);
      return {
        type: "item",
        lang,
        entry: {
          ...localized,
          originalName: item.name,
          typeLabel: tItemType(item.type),
          rarityLabel: tItemRarity(item.rarity),
        },
      };
    }

    if (params.type === "spell") {
      const spell = getSpellById(id);
      if (!spell) throw new Error(`Magia não encontrada: "${id}".`);
      const localized = tSpell(spell);
      return {
        type: "spell",
        lang,
        entry: {
          ...localized,
          originalName: spell.name,
        },
      };
    }

    throw new Error(`Tipo de compêndio inválido: "${params.type}".`);
  });
}
