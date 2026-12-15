import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "../../context/AppContext";
import * as R from "../../domain/rules";
import * as S from "../../domain/state";
import { normSearch, pickRandomItem } from "../../domain/wizardHelpers";
import * as I from "../../i18n";
import type { AbilityKey, CharacterClassEntry, DerivedClassInfo } from "../../types/dnd";
import { AbilitySelect } from "../common/AbilitySelect";
import { BookBadge } from "../common/BookBadge";
import { InlineWarning } from "../common/InlineWarning";

export function Step4Class() {
  const { activeChar, derived, updateActiveChar, showToast } = useApp();
  const [featSearchInputs, setFeatSearchInputs] = useState<Record<string, string>>({});
  const [featSearchFilters, setFeatSearchFilters] = useState<Record<string, string>>({});
  const [choiceSearchInputs, setChoiceSearchInputs] = useState<Record<string, string>>({});
  const [addClassId, setAddClassId] = useState<string>("");
  const classListRef = useRef<HTMLDivElement>(null);
  const classConfigRef = useRef<HTMLDivElement>(null);

  const scrollOnMobileTo = (el: HTMLElement | null) => {
    if (typeof window === "undefined" || !el || window.innerWidth > 1024) return;
    if (typeof el.scrollIntoView !== "function") return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  };

  useEffect(() => {
    const t = setTimeout(() => setFeatSearchFilters(featSearchInputs), 150);
    return () => clearTimeout(t);
  }, [featSearchInputs]);

  const classes = R.getData().classes;
  const eligibleRandomClasses = useMemo(
    () => classes.filter((c) => R.matchesSourceFilter(c, activeChar.sourceFilter)),
    [classes, activeChar.sourceFilter]
  );
  const derivedClasses = derived.classes;
  const allFeats = useMemo(
    () => R.getData().feats.filter((f) => R.matchesSourceFilter(f, activeChar.sourceFilter)),
    [activeChar.sourceFilter]
  );

  const totalLevel = activeChar.level || 1;
  const remainingLevels = Math.max(0, 20 - totalLevel);
  const existingClassIds = new Set(derivedClasses.map((dc) => dc.cls.id));
  const availableMulticlasses = classes.filter((c) => !existingClassIds.has(c.id));

  const handleSelectPrimaryClass = (newId: string) => {
    updateActiveChar((prev) => {
      const current = S.getCharacterClasses(prev);
      if (current[0]?.classId === newId) return prev;
      const existingIdx = current.findIndex((c) => c.classId === newId);
      if (existingIdx > 0) {
        const promoted = current[existingIdx];
        const reordered = [promoted, ...current.filter((_, i) => i !== existingIdx)];
        return S.syncCharacterClasses({
          ...prev,
          classes: reordered,
          startingGearChoices: {},
          startingGearSubPicks: {},
          hpRolls: {},
        });
      }
      const primaryLevel = current[0]?.level || prev.level || 1;
      const nextPrimary: CharacterClassEntry = {
        classId: newId,
        level: primaryLevel,
        subclassId: "",
        classChoices: {},
        subclassChoices: {},
        asiChoices: {},
        skillProficiencies: [],
      };
      return S.syncCharacterClasses({
        ...prev,
        classes: [nextPrimary, ...current.slice(1)],
        classChoices: {},
        subclassChoices: {},
        skillExpertise: [],
        startingGearChoices: {},
        startingGearSubPicks: {},
        hpRolls: {},
      });
    });
    if (typeof window !== "undefined") {
      window.requestAnimationFrame(() => scrollOnMobileTo(classConfigRef.current));
    }
  };

  const handleRandomPrimaryClass = () => {
    const picked = pickRandomItem(eligibleRandomClasses);
    if (!picked) return;
    handleSelectPrimaryClass(picked.id);
    showToast(`Classe sorteada: ${I.tClassName(picked)}`);
  };

  const handleAddMulticlass = () => {
    if (!addClassId) return;
    if (remainingLevels <= 0) {
      showToast("Nível total máximo (20) atingido. Reduza o nível de outra classe primeiro.");
      return;
    }
    const targetCls = R.getClassById(addClassId);
    if (!targetCls) return;
    const primaryCls = derivedClasses[0]?.cls;
    if (primaryCls && R.getMulticlassRule(primaryCls)?.forbidden) {
      showToast(`${I.tClassName(primaryCls)} não permite multiclasse.`);
    }
    if (R.getMulticlassRule(targetCls)?.forbidden) {
      showToast(`${I.tClassName(targetCls)} não permite multiclasse.`);
    }
    updateActiveChar((prev) => {
      const current = S.getCharacterClasses(prev);
      if (current.some((c) => c.classId === addClassId)) return prev;
      const sum = current.reduce((acc, c) => acc + c.level, 0);
      if (sum >= 20) return prev;
      const added: CharacterClassEntry = {
        classId: addClassId,
        level: 1,
        subclassId: "",
        classChoices: {},
        subclassChoices: {},
        asiChoices: {},
        skillProficiencies: [],
      };
      return S.syncCharacterClasses({
        ...prev,
        classes: [...current, added],
      });
    });
    setAddClassId("");
  };

  const handleUpdateClassEntry = (
    classId: string,
    updater: (entry: CharacterClassEntry) => CharacterClassEntry
  ) => {
    updateActiveChar((prev) => {
      const current = S.getCharacterClasses(prev);
      const nextClasses = current.map((e) => (e.classId === classId ? updater(e) : e));
      return S.syncCharacterClasses({ ...prev, classes: nextClasses });
    });
  };

  const handleChangeClassLevel = (classId: string, rawVal: number) => {
    updateActiveChar((prev) => {
      const current = S.getCharacterClasses(prev);
      const otherSum = current
        .filter((e) => e.classId !== classId)
        .reduce((sum, e) => sum + e.level, 0);
      const maxAllowed = Math.max(1, 20 - otherSum);
      const clamped = Math.max(1, Math.min(maxAllowed, Math.floor(rawVal) || 1));
      const nextClasses = current.map((e) =>
        e.classId === classId ? { ...e, level: clamped } : e
      );
      return S.syncCharacterClasses({ ...prev, classes: nextClasses });
    });
  };

  const handleMakePrimary = (classId: string) => {
    updateActiveChar((prev) => {
      const current = S.getCharacterClasses(prev);
      const idx = current.findIndex((e) => e.classId === classId);
      if (idx <= 0) return prev;
      const nextClasses = [current[idx], ...current.filter((_, i) => i !== idx)];
      return S.syncCharacterClasses({
        ...prev,
        classes: nextClasses,
        startingGearChoices: {},
        startingGearSubPicks: {},
      });
    });
  };

  const handleRemoveClass = (classId: string) => {
    updateActiveChar((prev) => {
      const current = S.getCharacterClasses(prev);
      if (current.length <= 1) return prev;
      const nextClasses = current.filter((e) => e.classId !== classId);
      return S.syncCharacterClasses({ ...prev, classes: nextClasses });
    });
  };

  const renderClassEntrySection = (dc: DerivedClassInfo) => {
    const selectedCls = dc.cls;
    const classLevel = dc.level;
    const otherLevels = totalLevel - classLevel;
    const maxForThisClass = Math.max(1, 20 - otherLevels);
    const charEntries = S.getCharacterClasses(activeChar);
    const rawEntry = charEntries[dc.index];
    const entrySkillPicks =
      rawEntry?.skillProficiencies && rawEntry.skillProficiencies.length > 0
        ? rawEntry.skillProficiencies
        : dc.isPrimary
          ? activeChar.skillProficiencies || []
          : [];
    const entryClassChoices =
      rawEntry?.classChoices && Object.keys(rawEntry.classChoices).length > 0
        ? rawEntry.classChoices
        : dc.isPrimary
          ? activeChar.classChoices || {}
          : {};
    const entrySubChoices =
      rawEntry?.subclassChoices && Object.keys(rawEntry.subclassChoices).length > 0
        ? rawEntry.subclassChoices
        : dc.isPrimary
          ? activeChar.subclassChoices || {}
          : {};
    const entryAsiChoices =
      rawEntry?.asiChoices && Object.keys(rawEntry.asiChoices).length > 0
        ? rawEntry.asiChoices
        : dc.isPrimary
          ? activeChar.asiChoices || {}
          : {};

    const validSubclasses = (selectedCls.subclasses || []).filter((s) =>
      R.matchesSourceFilter(s, activeChar.sourceFilter)
    );
    const scUnlocked = dc.subclassUnlocked;
    const unlockedAsi = dc.unlockedAsiLevels;

    const { count: maxClassSkills, allowedSkills } = R.getClassSkillConfig(selectedCls, dc.isPrimary);

    const raceSkillSet = new Set([
      ...(derived.race?.skills?.fixed || []).map((s) => s.toLowerCase()),
      ...(activeChar.raceSkillChoices || []).map((s) => s.toLowerCase()),
    ]);
    const bgSkillSet = new Set((derived.bg?.skills?.fixed || []).map((s) => s.toLowerCase()));
    const otherClassSkillSet = new Set<string>();
    charEntries.forEach((e, idx) => {
      if (idx === dc.index) return;
      const picks =
        e.skillProficiencies && e.skillProficiencies.length > 0
          ? e.skillProficiencies
          : idx === 0
            ? activeChar.skillProficiencies || []
            : [];
      for (const s of picks) otherClassSkillSet.add(s.toLowerCase());
    });

    const pickedClassSkills = entrySkillPicks.filter((s) =>
      allowedSkills.some((sk) => sk.key === s)
    );
    const limitReached = pickedClassSkills.length >= maxClassSkills;

    const handleToggleClassSkill = (key: string, checked: boolean) => {
      const allowedSet = new Set(allowedSkills.map((sk) => sk.key));
      let list = entrySkillPicks.filter((s) => allowedSet.has(s));

      if (checked) {
        if (list.length >= maxClassSkills) {
          showToast(`Limite de ${maxClassSkills} perícias desta classe atingido.`);
          return;
        }
        if (!list.includes(key)) list = [...list, key];
        handleUpdateClassEntry(selectedCls.id, (entry) => ({
          ...entry,
          skillProficiencies: list,
        }));
      } else {
        list = list.filter((s) => s !== key);
        updateActiveChar((prev) => {
          const current = S.getCharacterClasses(prev);
          const nextClasses = current.map((e) =>
            e.classId === selectedCls.id ? { ...e, skillProficiencies: list } : e
          );
          return S.syncCharacterClasses({
            ...prev,
            classes: nextClasses,
            skillExpertise: (prev.skillExpertise || []).filter((s) => s !== key),
          });
        });
      }
    };

    const mcRule = !dc.isPrimary ? R.getMulticlassRule(selectedCls) : null;
    const mcProfSummary = mcRule
      ? [
          ...I.tProfList(mcRule.armorProficiencies),
          ...I.tProfList(mcRule.weaponProficiencies),
          ...mcRule.toolProficiencies,
          ...(mcRule.skillCount > 0 ? [`${mcRule.skillCount} perícia`] : []),
        ].join(", ") || "Nenhuma"
      : "";

    return (
      <div
        key={selectedCls.id}
        className="panel"
        data-class-entry={selectedCls.id}
        style={{ marginTop: "16px" }}
      >
        <div className="panel-title" style={{ flexWrap: "wrap", gap: "8px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <span>
              {I.tClassName(selectedCls)} — Nível {classLevel}
            </span>
            <span className={`badge ${dc.isPrimary ? "badge-gold" : "badge-blue"}`}>
              {dc.isPrimary ? "1ª Classe (Inicial)" : "Multiclasse"}
            </span>
            <BookBadge source={selectedCls.source} extraClass="badge-gold" />
            <span className="badge badge-gold">Dado de Vida: d{selectedCls.hd}</span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
            <div className="stepper-ctrl" aria-label={`Nível de ${I.tClassName(selectedCls)}`}>
              <button
                type="button"
                data-class-lvl-dec={selectedCls.id}
                aria-label={`Diminuir nível de ${I.tClassName(selectedCls)}`}
                disabled={classLevel <= 1}
                onClick={() => handleChangeClassLevel(selectedCls.id, classLevel - 1)}
              >
                -
              </button>
              <strong
                data-class-lvl-val={selectedCls.id}
                style={{ minWidth: "28px", display: "inline-block", textAlign: "center" }}
              >
                Nv.{classLevel}
              </strong>
              <button
                type="button"
                data-class-lvl-inc={selectedCls.id}
                aria-label={`Aumentar nível de ${I.tClassName(selectedCls)}`}
                disabled={classLevel >= maxForThisClass}
                onClick={() => handleChangeClassLevel(selectedCls.id, classLevel + 1)}
              >
                +
              </button>
            </div>

            {!dc.isPrimary && (
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                data-make-primary-class={selectedCls.id}
                onClick={() => handleMakePrimary(selectedCls.id)}
              >
                Tornar Inicial
              </button>
            )}
            {derivedClasses.length > 1 && (
              <button
                type="button"
                className="btn btn-sm btn-danger"
                data-remove-class={selectedCls.id}
                aria-label={`Remover classe ${I.tClassName(selectedCls)}`}
                onClick={() => handleRemoveClass(selectedCls.id)}
              >
                Remover
              </button>
            )}
          </div>
        </div>

        {derived.isMulticlass && (
          <div style={{ marginBottom: "10px", display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
            <span className={`badge ${dc.prereq.met ? "badge-green" : "badge-red"}`}>
              {dc.prereq.met ? "✓" : "✗"} Pré-requisito: {dc.prereq.requirementText}
            </span>
            {!dc.prereq.met && dc.prereq.missingText && (
              <span className="text-secondary" style={{ fontSize: "12px" }}>
                {dc.prereq.missingText}
              </span>
            )}
          </div>
        )}

        <div className="form-grid" style={{ marginBottom: "14px" }}>
          <div>
            <div className="field-label">
              {dc.isPrimary ? "Salvaguardas (Classe Inicial)" : "Salvaguardas"}
            </div>
            <div>
              {dc.isPrimary
                ? (selectedCls.savingThrows || [])
                    .map((s) => R.ABILITY_LABELS[s as AbilityKey]?.short || s.toUpperCase())
                    .join(", ") || "-"
                : "Mantém as da 1ª classe (PHB p. 163)"}
            </div>
          </div>
          <div>
            <div className="field-label">
              {dc.isPrimary ? "Armaduras & Armas" : "Proficiências de Multiclasse"}
            </div>
            <div className="text-secondary" style={{ fontSize: "12.5px" }}>
              {dc.isPrimary
                ? [
                    ...I.tProfList(selectedCls.armorProficiencies),
                    ...I.tProfList(selectedCls.weaponProficiencies),
                  ].join(", ") || "Nenhuma"
                : mcProfSummary}
            </div>
          </div>
        </div>

        {/* Class Choices Picker */}
        {(() => {
          const unlockedClassGroups = R.getUnlockedClassChoiceGroups(
            selectedCls,
            classLevel,
            activeChar.sourceFilter
          );
          if (unlockedClassGroups.length === 0) return null;

          const pactBoonGroup = unlockedClassGroups.find((g) => g.id === "warlock-pact-boon");
          const selectedPactBoon = Array.isArray(entryClassChoices["warlock-pact-boon"])
            ? entryClassChoices["warlock-pact-boon"][0] || ""
            : "";
          const pactBoonLabel = (pactId: string) => {
            if (!pactBoonGroup) return pactId;
            const found = pactBoonGroup.options.find((o) => o.id === pactId);
            return found ? I.tClassChoiceOption("warlock-pact-boon", found).name : pactId;
          };

          const knownSpellNames = new Set(
            [...(activeChar.spells || []), ...(activeChar.bonusSpells || [])]
              .map((sid) => {
                const sp = R.getSpellById(sid);
                return (sp?.name || sid).toLowerCase().trim();
              })
              .filter(Boolean)
          );

          return (
            <div
              style={{
                background: "var(--bg-input)",
                padding: "12px",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border-subtle)",
                marginBottom: "14px",
              }}
            >
              <div className="field-label" style={{ marginBottom: "8px" }}>
                Escolhas da Classe ({I.tClassName(selectedCls)})
              </div>
              {unlockedClassGroups.map((group) => {
                const groupOut = I.tClassChoiceGroup(group);
                const maxCount = R.getClassChoiceCount(group, classLevel);
                const rawSelected = Array.isArray(entryClassChoices[group.id])
                  ? entryClassChoices[group.id]
                  : [];
                const eligibleSelected: string[] = [];
                for (const id of rawSelected) {
                  if (eligibleSelected.includes(id)) continue;
                  const opt = group.options.find((o) => o.id === id);
                  if (!opt || (opt.minLevel || group.level) > classLevel) continue;
                  if (opt.requiredPactBoon && opt.requiredPactBoon !== selectedPactBoon) continue;
                  eligibleSelected.push(id);
                }
                const validSelected = eligibleSelected.slice(0, maxCount);
                const hasStale =
                  rawSelected.length !== validSelected.length ||
                  rawSelected.some((id, idx) => validSelected[idx] !== id);
                const isComplete = validSelected.length >= maxCount;

                const searchKey = `cls:${selectedCls.id}:${group.id}`;
                const searchVal = choiceSearchInputs[searchKey] || "";
                const searchNorm = normSearch(searchVal);
                const filteredOptions = group.options.filter((opt) => {
                  if (!searchNorm) return true;
                  const optOut = I.tClassChoiceOption(group.id, opt);
                  return (
                    normSearch(opt.name).includes(searchNorm) ||
                    normSearch(optOut.name).includes(searchNorm) ||
                    normSearch(optOut.text).includes(searchNorm)
                  );
                });

                const missingRecommendedSpells = [...new Set(
                  validSelected
                    .map((id) => group.options.find((o) => o.id === id)?.recommendedSpell)
                    .filter((sp): sp is string => Boolean(sp && !knownSpellNames.has(sp.toLowerCase())))
                )];

                const handleSetSingleClassChoice = (optId: string) => {
                  handleUpdateClassEntry(selectedCls.id, (entry) => {
                    const nextChoices = { ...(entry.classChoices || {}) };
                    if (optId) nextChoices[group.id] = [optId];
                    else delete nextChoices[group.id];
                    return { ...entry, classChoices: nextChoices };
                  });
                };

                const handleToggleMultiClassChoice = (optId: string, checked: boolean) => {
                  if (checked && validSelected.length >= maxCount) {
                    showToast(`Limite de ${maxCount} escolha(s) em "${groupOut.name}" atingido.`);
                    return;
                  }
                  const nextList = checked
                    ? [...validSelected, optId]
                    : validSelected.filter((id) => id !== optId);
                  handleUpdateClassEntry(selectedCls.id, (entry) => {
                    const nextChoices = { ...(entry.classChoices || {}) };
                    if (nextList.length > 0) nextChoices[group.id] = nextList;
                    else delete nextChoices[group.id];
                    return { ...entry, classChoices: nextChoices };
                  });
                };

                const selectedSingleOpt =
                  maxCount === 1 && validSelected[0]
                    ? group.options.find((o) => o.id === validSelected[0]) || null
                    : null;

                return (
                  <div
                    key={group.id}
                    data-class-choice-section={group.id}
                    style={{
                      padding: "10px",
                      borderRadius: "var(--radius-sm)",
                      border: "1px solid var(--border-subtle)",
                      background: "var(--bg-card)",
                      marginBottom: "10px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "8px",
                        flexWrap: "wrap",
                        marginBottom: "6px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <strong>{groupOut.name}</strong>
                        <span className="badge">Nv. {group.level}</span>
                      </div>
                      <span className={`badge ${isComplete ? "badge-green" : "badge-gold"}`}>
                        Escolhidas: {validSelected.length} / {maxCount}
                      </span>
                    </div>

                    {groupOut.description && (
                      <p className="text-secondary" style={{ fontSize: "12px", marginBottom: "8px" }}>
                        {groupOut.description}
                      </p>
                    )}

                    {hasStale && (
                      <div style={{ marginBottom: "8px" }}>
                        <InlineWarning
                          message={`Algumas escolhas salvas em "${groupOut.name}" excedem o limite (${maxCount}) ou não atendem aos pré-requisitos atuais do nível ${classLevel}.`}
                        />
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary"
                          style={{ marginTop: "4px" }}
                          onClick={() =>
                            handleUpdateClassEntry(selectedCls.id, (entry) => {
                              const nextChoices = { ...(entry.classChoices || {}) };
                              if (validSelected.length > 0) nextChoices[group.id] = validSelected;
                              else delete nextChoices[group.id];
                              return { ...entry, classChoices: nextChoices };
                            })
                          }
                        >
                          Ajustar ao nível atual
                        </button>
                      </div>
                    )}

                    {missingRecommendedSpells.length > 0 && (
                      <div style={{ marginBottom: "8px" }}>
                        <InlineWarning
                          amber
                          message={`Você escolheu opção(ões) vinculada(s) a ${missingRecommendedSpells.map((s) => s.replace(/\b\w/g, (c) => c.toUpperCase())).join(", ")}, mas essa magia/truque ainda não foi selecionada na Etapa 8 (Magias).`}
                        />
                      </div>
                    )}

                    {maxCount === 1 ? (
                      <>
                        <select
                          id={`class-choice-${group.id}`}
                          aria-label={groupOut.name}
                          data-class-choice-group={group.id}
                          value={validSelected[0] || ""}
                          onChange={(e) => handleSetSingleClassChoice(e.target.value)}
                        >
                          <option value="">-- Selecione: {groupOut.name} --</option>
                          {group.options.map((opt) => {
                            const optOut = I.tClassChoiceOption(group.id, opt);
                            const levelLocked = (opt.minLevel || group.level) > classLevel;
                            const pactLocked = Boolean(
                              opt.requiredPactBoon && opt.requiredPactBoon !== selectedPactBoon
                            );
                            const locked = levelLocked || pactLocked;
                            const lockNotes = [
                              levelLocked ? `Requer Nv. ${opt.minLevel}` : "",
                              pactLocked && opt.requiredPactBoon
                                ? `Requer ${pactBoonLabel(opt.requiredPactBoon)}`
                                : "",
                            ]
                              .filter(Boolean)
                              .join(", ");
                            return (
                              <option key={opt.id} value={opt.id} disabled={locked}>
                                {optOut.name} ({opt.source})
                                {lockNotes ? ` [${lockNotes}]` : ""}
                              </option>
                            );
                          })}
                        </select>
                        {selectedSingleOpt && (
                          <div
                            className="trait-text"
                            style={{ marginTop: "8px", fontSize: "12.5px", color: "var(--text-secondary)" }}
                          >
                            {I.tClassChoiceOption(group.id, selectedSingleOpt).text}
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        {group.options.length > 6 && (
                          <input
                            type="search"
                            aria-label={`Filtrar ${groupOut.name}`}
                            placeholder={`Filtrar ${groupOut.name.toLowerCase()}...`}
                            value={searchVal}
                            data-class-choice-search={group.id}
                            style={{ marginBottom: "8px" }}
                            onChange={(e) => {
                              const v = e.target.value;
                              setChoiceSearchInputs((prev) => ({ ...prev, [searchKey]: v }));
                            }}
                          />
                        )}
                        <div className="skills-grid" style={{ maxHeight: "340px", overflowY: "auto" }}>
                          {filteredOptions.map((opt) => {
                            const optOut = I.tClassChoiceOption(group.id, opt);
                            const isChecked = validSelected.includes(opt.id);
                            const levelLocked = (opt.minLevel || group.level) > classLevel;
                            const pactLocked = Boolean(
                              opt.requiredPactBoon && opt.requiredPactBoon !== selectedPactBoon
                            );
                            const locked = levelLocked || pactLocked;
                            const disabled = locked || (!isChecked && isComplete);
                            return (
                              <label
                                key={opt.id}
                                className={`skill-row${isChecked ? " proficient" : ""}`}
                                style={{
                                  alignItems: "flex-start",
                                  cursor: disabled ? "not-allowed" : "pointer",
                                  opacity: locked || (!isChecked && isComplete) ? 0.55 : 1,
                                }}
                              >
                                <div className="skill-left" style={{ alignItems: "flex-start" }}>
                                  <input
                                    type="checkbox"
                                    data-class-choice-group={group.id}
                                    data-class-choice-option={opt.id}
                                    checked={isChecked}
                                    disabled={disabled}
                                    style={{ width: "auto", marginTop: "3px" }}
                                    onChange={(e) => handleToggleMultiClassChoice(opt.id, e.target.checked)}
                                  />
                                  <div>
                                    <div style={{ fontSize: "12.5px", fontWeight: 600 }}>
                                      {optOut.name}
                                      <span className="badge" style={{ marginLeft: "6px" }}>
                                        {opt.source}
                                      </span>
                                      {opt.minLevel && opt.minLevel > group.level && (
                                        <span className="badge" style={{ marginLeft: "6px" }}>
                                          Nv. {opt.minLevel}
                                        </span>
                                      )}
                                      {opt.requiredPactBoon && (
                                        <span
                                          className={`badge ${pactLocked ? "badge-red" : "badge-gold"}`}
                                          style={{ marginLeft: "6px" }}
                                        >
                                          Requer {pactBoonLabel(opt.requiredPactBoon)}
                                        </span>
                                      )}
                                    </div>
                                    <div
                                      className="text-secondary"
                                      style={{ fontSize: "11.5px", marginTop: "2px", lineHeight: 1.35 }}
                                    >
                                      {optOut.text}
                                    </div>
                                  </div>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })()}

        {/* Subclass Picker */}
        <div
          style={{
            background: "var(--bg-input)",
            padding: "12px",
            borderRadius: "var(--radius-sm)",
            border: "1px solid var(--border-subtle)",
            marginBottom: "14px",
          }}
        >
          <label
            className="field-label"
            htmlFor={dc.isPrimary ? "subclass-select" : `subclass-select-${selectedCls.id}`}
          >
            {I.tSubclassTitle(selectedCls.subclassTitle)}{" "}
            {scUnlocked ? (
              <span className="badge badge-green" style={{ marginLeft: "6px" }}>
                Desbloqueada no nível {selectedCls.subclassLevel}
              </span>
            ) : (
              <span className="badge badge-red" style={{ marginLeft: "6px" }}>
                Desbloqueia no nível {selectedCls.subclassLevel} da classe
              </span>
            )}
            {dc.subclass && (
              <span style={{ marginLeft: "6px" }}>
                <BookBadge source={dc.subclass.source} />
              </span>
            )}
          </label>
          <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
            <select
              id={dc.isPrimary ? "subclass-select" : `subclass-select-${selectedCls.id}`}
              disabled={!scUnlocked}
              style={{ flex: "1 1 240px", minWidth: 0 }}
              value={rawEntry?.subclassId || ""}
              onChange={(e) => {
                const subclassId = e.target.value;
                setChoiceSearchInputs({});
                handleUpdateClassEntry(selectedCls.id, (entry) => ({
                  ...entry,
                  subclassId,
                  subclassChoices: {},
                }));
              }}
            >
              <option value="">
                -- Selecione a Subclasse ({validSubclasses.length} disponíveis) --
              </option>
              {validSubclasses.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {I.tSubclassName(sc)} ({sc.source})
                  {sc.homebrew ? " [HB]" : ""}
                </option>
              ))}
            </select>
            {scUnlocked && (
              <button
                type="button"
                id={dc.isPrimary ? "btn-random-subclass" : `btn-random-subclass-${selectedCls.id}`}
                data-random-subclass={selectedCls.id}
                className="btn btn-secondary btn-sm"
                disabled={validSubclasses.length === 0}
                aria-label={`Sortear subclasse para ${I.tClassName(selectedCls)}`}
                onClick={() => {
                  const picked = pickRandomItem(validSubclasses);
                  if (!picked) return;
                  setChoiceSearchInputs({});
                  handleUpdateClassEntry(selectedCls.id, (entry) => ({
                    ...entry,
                    subclassId: picked.id,
                    subclassChoices: {},
                  }));
                  showToast(`Subclasse sorteada: ${I.tSubclassName(picked)}`);
                }}
              >
                🎲 Aleatória
              </button>
            )}
          </div>
        </div>

        {/* Subclass Choices Picker */}
        {(() => {
          const unlockedChoiceGroups =
            scUnlocked && dc.subclass
              ? R.getUnlockedSubclassChoiceGroups(selectedCls, dc.subclass, classLevel)
              : [];
          if (unlockedChoiceGroups.length === 0) return null;

          return (
            <div
              style={{
                background: "var(--bg-input)",
                padding: "12px",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border-subtle)",
                marginBottom: "14px",
              }}
            >
              <div className="field-label" style={{ marginBottom: "8px" }}>
                Escolhas da Subclasse ({I.tSubclassName(dc.subclass!)})
              </div>
              {unlockedChoiceGroups.map((group) => {
                const groupOut = I.tSubclassChoiceGroup(group);
                const maxCount = R.getSubclassChoiceCount(group, classLevel);
                const rawSelected = Array.isArray(entrySubChoices[group.id])
                  ? entrySubChoices[group.id]
                  : [];
                const eligibleSelected: string[] = [];
                for (const id of rawSelected) {
                  if (eligibleSelected.includes(id)) continue;
                  const opt = group.options.find((o) => o.id === id);
                  if (!opt || (opt.minLevel || group.level) > classLevel) continue;
                  eligibleSelected.push(id);
                }
                const validSelected = eligibleSelected.slice(0, maxCount);
                const hasStale =
                  rawSelected.length !== validSelected.length ||
                  rawSelected.some((id, idx) => validSelected[idx] !== id);
                const isComplete = validSelected.length >= maxCount;

                const searchKey = `${selectedCls.id}:${group.id}`;
                const searchVal = choiceSearchInputs[searchKey] || "";
                const searchNorm = normSearch(searchVal);
                const filteredOptions = group.options.filter((opt) => {
                  if (!searchNorm) return true;
                  const optOut = I.tSubclassChoiceOption(group.id, opt);
                  return (
                    normSearch(opt.name).includes(searchNorm) ||
                    normSearch(optOut.name).includes(searchNorm) ||
                    normSearch(optOut.text).includes(searchNorm)
                  );
                });

                const handleSetSingleChoice = (optId: string) => {
                  handleUpdateClassEntry(selectedCls.id, (entry) => {
                    const nextChoices = { ...(entry.subclassChoices || {}) };
                    if (optId) nextChoices[group.id] = [optId];
                    else delete nextChoices[group.id];
                    return { ...entry, subclassChoices: nextChoices };
                  });
                };

                const handleToggleMultiChoice = (optId: string, checked: boolean) => {
                  if (checked && validSelected.length >= maxCount) {
                    showToast(`Limite de ${maxCount} escolha(s) em "${groupOut.name}" atingido.`);
                    return;
                  }
                  const nextList = checked
                    ? [...validSelected, optId]
                    : validSelected.filter((id) => id !== optId);
                  handleUpdateClassEntry(selectedCls.id, (entry) => {
                    const nextChoices = { ...(entry.subclassChoices || {}) };
                    if (nextList.length > 0) nextChoices[group.id] = nextList;
                    else delete nextChoices[group.id];
                    return { ...entry, subclassChoices: nextChoices };
                  });
                };

                const selectedSingleOpt =
                  maxCount === 1 && validSelected[0]
                    ? group.options.find((o) => o.id === validSelected[0]) || null
                    : null;

                return (
                  <div
                    key={group.id}
                    data-subclass-choice-section={group.id}
                    style={{
                      padding: "10px",
                      borderRadius: "var(--radius-sm)",
                      border: "1px solid var(--border-subtle)",
                      background: "var(--bg-card)",
                      marginBottom: "10px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "8px",
                        flexWrap: "wrap",
                        marginBottom: "6px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <strong>{groupOut.name}</strong>
                        <span className="badge">Nv. {group.level}</span>
                      </div>
                      <span className={`badge ${isComplete ? "badge-green" : "badge-gold"}`}>
                        Escolhidas: {validSelected.length} / {maxCount}
                      </span>
                    </div>

                    {groupOut.description && (
                      <p className="text-secondary" style={{ fontSize: "12px", marginBottom: "8px" }}>
                        {groupOut.description}
                      </p>
                    )}

                    {hasStale && (
                      <div style={{ marginBottom: "8px" }}>
                        <InlineWarning
                          message={`Algumas escolhas salvas em "${groupOut.name}" excedem o limite (${maxCount}) ou exigem nível superior ao nível ${classLevel} desta classe.`}
                        />
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary"
                          style={{ marginTop: "4px" }}
                          onClick={() =>
                            handleUpdateClassEntry(selectedCls.id, (entry) => {
                              const nextChoices = { ...(entry.subclassChoices || {}) };
                              if (validSelected.length > 0) nextChoices[group.id] = validSelected;
                              else delete nextChoices[group.id];
                              return { ...entry, subclassChoices: nextChoices };
                            })
                          }
                        >
                          Ajustar ao nível atual
                        </button>
                      </div>
                    )}

                    {maxCount === 1 ? (
                      <>
                        <select
                          id={`subclass-choice-${group.id}`}
                          aria-label={groupOut.name}
                          data-subclass-choice-group={group.id}
                          value={validSelected[0] || ""}
                          onChange={(e) => handleSetSingleChoice(e.target.value)}
                        >
                          <option value="">-- Selecione: {groupOut.name} --</option>
                          {group.options.map((opt) => {
                            const optOut = I.tSubclassChoiceOption(group.id, opt);
                            const locked = (opt.minLevel || group.level) > classLevel;
                            const dupFighterStyle =
                              group.id === "champion-fighting-style" &&
                              (entryClassChoices["fighter-fighting-style"] || []).includes(opt.id);
                            return (
                              <option key={opt.id} value={opt.id} disabled={locked}>
                                {optOut.name}
                                {dupFighterStyle ? " (já escolhido no Estilo de Luta)" : ""}
                                {locked ? ` [Requer Nv. ${opt.minLevel}]` : ""}
                              </option>
                            );
                          })}
                        </select>
                        {selectedSingleOpt && (
                          <div
                            className="trait-text"
                            style={{ marginTop: "8px", fontSize: "12.5px", color: "var(--text-secondary)" }}
                          >
                            {I.tSubclassChoiceOption(group.id, selectedSingleOpt).text}
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        {group.options.length > 6 && (
                          <input
                            type="search"
                            aria-label={`Filtrar ${groupOut.name}`}
                            placeholder={`Filtrar ${groupOut.name.toLowerCase()}...`}
                            value={searchVal}
                            data-subclass-choice-search={group.id}
                            style={{ marginBottom: "8px" }}
                            onChange={(e) => {
                              const v = e.target.value;
                              setChoiceSearchInputs((prev) => ({ ...prev, [searchKey]: v }));
                            }}
                          />
                        )}
                        <div className="skills-grid" style={{ maxHeight: "340px", overflowY: "auto" }}>
                          {filteredOptions.map((opt) => {
                            const optOut = I.tSubclassChoiceOption(group.id, opt);
                            const isChecked = validSelected.includes(opt.id);
                            const locked = (opt.minLevel || group.level) > classLevel;
                            const disabled = locked || (!isChecked && isComplete);
                            return (
                              <label
                                key={opt.id}
                                className={`skill-row${isChecked ? " proficient" : ""}`}
                                style={{
                                  alignItems: "flex-start",
                                  cursor: disabled ? "not-allowed" : "pointer",
                                  opacity: locked || (!isChecked && isComplete) ? 0.55 : 1,
                                }}
                              >
                                <div className="skill-left" style={{ alignItems: "flex-start" }}>
                                  <input
                                    type="checkbox"
                                    data-subclass-choice-group={group.id}
                                    data-subclass-choice-option={opt.id}
                                    checked={isChecked}
                                    disabled={disabled}
                                    style={{ width: "auto", marginTop: "3px" }}
                                    onChange={(e) => handleToggleMultiChoice(opt.id, e.target.checked)}
                                  />
                                  <div>
                                    <div style={{ fontSize: "12.5px", fontWeight: 600 }}>
                                      {optOut.name}
                                      {opt.minLevel && opt.minLevel > group.level && (
                                        <span className="badge" style={{ marginLeft: "6px" }}>
                                          Nv. {opt.minLevel}
                                        </span>
                                      )}
                                    </div>
                                    <div
                                      className="text-secondary"
                                      style={{ fontSize: "11.5px", marginTop: "2px", lineHeight: 1.35 }}
                                    >
                                      {optOut.text}
                                    </div>
                                  </div>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })()}

        {/* Class Skills Picker */}
        {maxClassSkills > 0 && (
          <div
            style={{
              background: "var(--bg-input)",
              padding: "12px",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border-subtle)",
              marginBottom: "14px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "8px",
                marginBottom: "8px",
                flexWrap: "wrap",
              }}
            >
              <span className="field-label" style={{ margin: 0 }}>
                {dc.isPrimary
                  ? `Perícias da Classe (${I.tClassName(selectedCls)})`
                  : `Perícia Bônus de Multiclasse (${I.tClassName(selectedCls)})`}
              </span>
              <span className={`badge ${limitReached ? "badge-green" : "badge-gold"}`}>
                Escolhidas: {pickedClassSkills.length} / {maxClassSkills}
              </span>
            </div>
            <p className="text-secondary" style={{ fontSize: "12px", marginBottom: "10px" }}>
              Escolha até {maxClassSkills} perícia(s) da lista permitida. Perícias já ganhas por
              Raça, Antecedente ou outra classe aparecem marcadas automaticamente.
            </p>
            <div className="skills-grid">
              {allowedSkills.map((sk) => {
                const fromRace = raceSkillSet.has(sk.key);
                const fromBg = bgSkillSet.has(sk.key);
                const fromOther = otherClassSkillSet.has(sk.key);
                const isAuto = fromRace || fromBg || fromOther;
                const isChecked = pickedClassSkills.includes(sk.key);
                const disabled = isAuto || (!isChecked && limitReached);
                return (
                  <label
                    key={sk.key}
                    className={`skill-row${isChecked || isAuto ? " proficient" : ""}`}
                    style={{
                      cursor: disabled ? "not-allowed" : "pointer",
                      opacity: !isChecked && !isAuto && limitReached ? 0.55 : 1,
                    }}
                  >
                    <div className="skill-left">
                      <input
                        type="checkbox"
                        data-class-skill={sk.key}
                        checked={isChecked || isAuto}
                        disabled={disabled}
                        style={{ width: "auto" }}
                        onChange={(e) => handleToggleClassSkill(sk.key, e.target.checked)}
                      />
                      <div>
                        <div style={{ fontSize: "12.5px", fontWeight: 500 }}>
                          {sk.pt} <span className="muted">({sk.en})</span>
                        </div>
                        <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                          {R.ABILITY_LABELS[sk.ability].short}
                          {fromRace ? " • Raça" : ""}
                          {fromBg ? " • Antecedente" : ""}
                          {fromOther ? " • Outra Classe" : ""}
                        </div>
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* ASI / Feats */}
        <div>
          <div className="field-label" style={{ marginBottom: "8px" }}>
            Aumentos de Atributo (ASI) e Talentos (Feats) — {I.tClassName(selectedCls)}
          </div>
          {unlockedAsi.length === 0 ? (
            <p className="muted" style={{ fontSize: "12.5px", marginBottom: 0 }}>
              Nenhum ASI desbloqueado no nível {classLevel} desta classe (próximo no nível{" "}
              {selectedCls.asiLevels[0] || 4} de {I.tClassName(selectedCls)}).
            </p>
          ) : (
            unlockedAsi.map((lvl) => {
              const lvlKey = String(lvl);
              const searchKey = `${selectedCls.id}:${lvl}`;
              const choice = entryAsiChoices[lvlKey] || {
                type: "asi" as const,
                asiMode: "2" as const,
                asiAb1: "" as const,
                asiAb2: "" as const,
                featId: "",
                featAbility: "" as const,
              };
              const asiMode = choice.asiMode || "2";
              const featSearchInput = featSearchInputs[searchKey] || "";
              const featSearchNorm = normSearch(featSearchFilters[searchKey] || "");
              const filteredFeats = allFeats.filter((f) => {
                if (!featSearchNorm) return true;
                const fOut = I.tFeat(f);
                return (
                  normSearch(f.name).includes(featSearchNorm) ||
                  normSearch(fOut.name).includes(featSearchNorm)
                );
              });
              const chosenFeat = choice.featId ? R.getFeatById(choice.featId) : null;
              const chosenFeatOut = chosenFeat ? I.tFeat(chosenFeat) : null;
              const chosenPrereq =
                chosenFeat && chosenFeat.prerequisite
                  ? R.evaluateFeatPrerequisite(chosenFeat, activeChar, derived)
                  : null;
              const asiDup = Boolean(
                asiMode === "1_1" && choice.asiAb1 && choice.asiAb2 && choice.asiAb1 === choice.asiAb2
              );

              const updateAsi = (patch: Partial<typeof choice>) => {
                handleUpdateClassEntry(selectedCls.id, (entry) => ({
                  ...entry,
                  asiChoices: {
                    ...(entry.asiChoices || {}),
                    [lvlKey]: {
                      ...(entry.asiChoices?.[lvlKey] || {}),
                      ...patch,
                    },
                  },
                }));
              };

              return (
                <div
                  key={lvl}
                  style={{
                    background: "var(--bg-input)",
                    padding: "12px",
                    borderRadius: "var(--radius-sm)",
                    border: "1px solid var(--border-subtle)",
                    marginBottom: "10px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "10px",
                      marginBottom: "10px",
                      flexWrap: "wrap",
                    }}
                  >
                    <strong>
                      Nível {lvl} ({I.tClassName(selectedCls)})
                    </strong>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        type="button"
                        className={`btn btn-sm ${choice.type !== "feat" ? "btn-primary" : "btn-secondary"}`}
                        data-asi-type="asi"
                        data-asi-lvl={lvl}
                        onClick={() =>
                          updateAsi({
                            asiMode: choice.asiMode || "2",
                            asiAb1: choice.asiAb1 || "",
                            asiAb2: choice.asiAb2 || "",
                            featId: "",
                            featAbility: "",
                            type: "asi",
                          })
                        }
                      >
                        +2 Atributos (ASI)
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${choice.type === "feat" ? "btn-primary" : "btn-secondary"}`}
                        data-asi-type="feat"
                        data-asi-lvl={lvl}
                        onClick={() =>
                          updateAsi({
                            asiMode: choice.asiMode || "2",
                            asiAb1: choice.asiAb1 || "",
                            asiAb2: choice.asiAb2 || "",
                            featId: choice.featId || "",
                            featAbility: choice.featAbility || "",
                            type: "feat",
                          })
                        }
                      >
                        Talento (Feat)
                      </button>
                    </div>
                  </div>

                  {choice.type === "feat" ? (
                    <>
                      <input
                        type="search"
                        aria-label={`Filtrar talentos do nível ${lvl} de ${I.tClassName(selectedCls)}`}
                        placeholder="Filtrar talentos..."
                        value={featSearchInput}
                        data-feat-search={lvl}
                        style={{ marginBottom: "8px" }}
                        onChange={(e) => {
                          const v = e.target.value;
                          setFeatSearchInputs((prev) => ({ ...prev, [searchKey]: v }));
                        }}
                      />
                      <select
                        data-feat-select={lvl}
                        aria-label={`Talento do nível ${lvl} de ${I.tClassName(selectedCls)}`}
                        value={choice.featId || ""}
                        onChange={(e) => {
                          updateAsi({
                            type: "feat",
                            featId: e.target.value,
                            featAbility: "",
                            featWeapons: [],
                          });
                        }}
                      >
                        <option value="">-- Escolha um Talento ({filteredFeats.length}) --</option>
                        {filteredFeats.map((f) => {
                          const fOut = I.tFeat(f);
                          const prereqStatus = f.prerequisite
                            ? R.evaluateFeatPrerequisite(f, activeChar, derived)
                            : null;
                          const reqTag = fOut.prerequisite
                            ? ` [${
                                prereqStatus?.status === "met"
                                  ? "✓ "
                                  : prereqStatus?.status === "unmet"
                                    ? "✗ "
                                    : ""
                              }Req: ${fOut.prerequisite}]`
                            : "";
                          return (
                            <option key={f.id} value={f.id}>
                              {fOut.name} ({f.source})
                              {reqTag}
                            </option>
                          );
                        })}
                      </select>

                      {chosenFeat && chosenFeatOut && (
                        <div
                          style={{
                            marginTop: "8px",
                            fontSize: "12px",
                            color: "var(--text-secondary)",
                          }}
                        >
                          {chosenFeatOut.prerequisite && (
                            chosenPrereq?.status === "met" ? (
                              <div style={{ marginBottom: "6px" }}>
                                <span className="badge badge-green">
                                  ✓ Pré-requisito atendido: {chosenFeatOut.prerequisite}
                                </span>
                              </div>
                            ) : chosenPrereq?.status === "unmet" ? (
                              <InlineWarning
                                message={`Pré-requisito não atendido: ${chosenFeatOut.prerequisite}`}
                              />
                            ) : (
                              <div style={{ color: "var(--accent-gold)", marginBottom: "4px" }}>
                                Pré-requisito (verificação manual): {chosenFeatOut.prerequisite}
                              </div>
                            )
                          )}

                          {chosenFeat.ability && (
                            <div style={{ marginBottom: "6px" }}>
                              <label className="field-label">
                                Bônus de atributo do talento (+{chosenFeat.ability.amount})
                              </label>
                              <select
                                data-feat-ability={lvl}
                                aria-label={`Bônus de atributo do talento do nível ${lvl}`}
                                style={{ width: "180px" }}
                                value={
                                  choice.featAbility ||
                                  (chosenFeat.ability.options.length === 1
                                    ? chosenFeat.ability.options[0]
                                    : "")
                                }
                                onChange={(e) => {
                                  updateAsi({ featAbility: e.target.value as AbilityKey | "" });
                                }}
                              >
                                <option value="">-- Escolher --</option>
                                {chosenFeat.ability.options.map((ab) => (
                                  <option key={ab} value={ab}>
                                    {R.ABILITY_LABELS[ab]?.pt || ab.toUpperCase()} (+
                                    {chosenFeat.ability!.amount})
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}

                          {chosenFeat.name === "Weapon Master" && (() => {
                            const baseWeapons = (R.getData().items || [])
                              .filter(
                                (it) =>
                                  it.category === "weapon" &&
                                  (!it.rarity || it.rarity === "none") &&
                                  (it.weaponCategory === "simple" || it.weaponCategory === "martial") &&
                                  R.matchesSourceFilter(it.source || "", activeChar.sourceFilter)
                              )
                              .sort((a, b) => a.name.localeCompare(b.name));
                            const selectedWeapons = Array.isArray(choice.featWeapons)
                              ? choice.featWeapons
                              : [];
                            return (
                              <div style={{ marginBottom: "8px" }}>
                                <label className="field-label">
                                  4 armas proficientes (Weapon Master)
                                </label>
                                <div className="grid-2-sm">
                                  {[0, 1, 2, 3].map((slotIdx) => {
                                    const curVal = selectedWeapons[slotIdx] || "";
                                    return (
                                      <select
                                        key={slotIdx}
                                        data-feat-weapon-slot={slotIdx}
                                        data-feat-weapon-lvl={lvl}
                                        aria-label={`Arma proficiente #${slotIdx + 1} do talento Weapon Master (nível ${lvl})`}
                                        value={curVal}
                                        onChange={(e) => {
                                          const wId = e.target.value;
                                          const list = Array.isArray(choice.featWeapons)
                                            ? [...choice.featWeapons]
                                            : ["", "", "", ""];
                                          list[slotIdx] = wId;
                                          updateAsi({ featWeapons: list });
                                        }}
                                      >
                                        <option value="">-- Arma {slotIdx + 1} --</option>
                                        {baseWeapons.map((w) => (
                                          <option key={w.id} value={w.id}>
                                            {I.tItem(w).name}
                                          </option>
                                        ))}
                                      </select>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })()}

                          <div className="trait-text">{chosenFeatOut.description}</div>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div
                        style={{
                          display: "flex",
                          gap: "6px",
                          marginBottom: "10px",
                          flexWrap: "wrap",
                        }}
                      >
                        <button
                          type="button"
                          className={`btn btn-sm ${asiMode !== "1_1" ? "btn-primary" : "btn-secondary"}`}
                          data-asi-mode="2"
                          data-asi-lvl={lvl}
                          onClick={() => updateAsi({ type: "asi", asiMode: "2" })}
                        >
                          +2 em 1 Atributo
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${asiMode === "1_1" ? "btn-primary" : "btn-secondary"}`}
                          data-asi-mode="1_1"
                          data-asi-lvl={lvl}
                          onClick={() => updateAsi({ type: "asi", asiMode: "1_1" })}
                        >
                          +1 em 2 Atributos
                        </button>
                      </div>

                      {asiMode === "1_1" ? (
                        <>
                          <div className="grid-2-sm">
                            <div>
                              <label className="field-label">Atributo +1 (1º)</label>
                              <AbilitySelect
                                value={choice.asiAb1 || ""}
                                allowedKeys={R.ABILITY_KEYS}
                                isDuplicate={asiDup}
                                dataAsiSlot="asiAb1"
                                ariaLabel={`Atributo +1 (1º) do nível ${lvl}`}
                                onChange={(val) =>
                                  updateAsi({ type: "asi", asiMode: "1_1", asiAb1: val })
                                }
                              />
                            </div>
                            <div>
                              <label className="field-label">Atributo +1 (2º)</label>
                              <AbilitySelect
                                value={choice.asiAb2 || ""}
                                allowedKeys={R.ABILITY_KEYS}
                                isDuplicate={asiDup}
                                dataAsiSlot="asiAb2"
                                ariaLabel={`Atributo +1 (2º) do nível ${lvl}`}
                                onChange={(val) =>
                                  updateAsi({ type: "asi", asiMode: "1_1", asiAb2: val })
                                }
                              />
                            </div>
                          </div>
                          {asiDup && (
                            <InlineWarning message="Os dois bônus de +1 não podem ir para o mesmo atributo. Use o modo '+2 em 1 Atributo' ou escolha atributos diferentes." />
                          )}
                        </>
                      ) : (
                        <div style={{ maxWidth: "240px" }}>
                          <label className="field-label">Atributo +2</label>
                          <AbilitySelect
                            value={choice.asiAb1 || ""}
                            allowedKeys={R.ABILITY_KEYS}
                            dataAsiSlot="asiAb1"
                            ariaLabel={`Atributo +2 do nível ${lvl}`}
                            onChange={(val) =>
                              updateAsi({ type: "asi", asiMode: "2", asiAb1: val })
                            }
                          />
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <div ref={classListRef} />
      {derivedClasses.length > 0 && (
        <div className="mobile-inspector-jump">
          <span className="mobile-inspector-jump-label">
            Classe:{" "}
            <strong>
              {derivedClasses.map((dc) => `${I.tClassName(dc.cls)} ${dc.level}`).join(" / ")}
            </strong>
          </span>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={() => scrollOnMobileTo(classConfigRef.current)}
          >
            Configurar ↓
          </button>
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "12px" }}>
        <button
          type="button"
          id="btn-random-class"
          className="btn btn-secondary"
          disabled={eligibleRandomClasses.length === 0}
          aria-label="Sortear classe principal aleatoriamente"
          onClick={handleRandomPrimaryClass}
        >
          🎲 Classe Aleatória
        </button>
      </div>
      <div className="cards-grid">
        {classes.map((c) => {
          const isPrimary = activeChar.classId === c.id;
          const isSecondary = !isPrimary && existingClassIds.has(c.id);
          return (
            <button
              key={c.id}
              type="button"
              className={`select-card${isPrimary || isSecondary ? " selected" : ""}`}
              aria-pressed={isPrimary || isSecondary}
              data-select-class={c.id}
              onClick={() => handleSelectPrimaryClass(c.id)}
            >
              <div className="card-top">
                <div className="card-title">
                  {I.tClassName(c)}{" "}
                  {c.homebrew && (
                    <span className="badge badge-blue" style={{ marginLeft: "4px" }}>
                      HB
                    </span>
                  )}
                  {isSecondary && (
                    <span className="badge badge-gold" style={{ marginLeft: "4px" }}>
                      MC
                    </span>
                  )}
                </div>
                <div style={{ display: "flex", gap: "4px", alignItems: "center" }}>
                  <BookBadge source={c.source} />
                  <span className="badge">d{c.hd}</span>
                </div>
              </div>
              <div className="card-meta">
                <div>
                  <strong>Saves:</strong>{" "}
                  {(c.savingThrows || [])
                    .map((s) => R.ABILITY_LABELS[s as AbilityKey]?.short || s.toUpperCase())
                    .join(", ")}
                </div>
                <div>
                  <strong>Perícias:</strong> {c.skillChoices?.count || 2} à escolha
                </div>
                <div>
                  <strong>Magia:</strong>{" "}
                  {c.casterProgression
                    ? `${c.casterProgression} (${
                        c.spellcastingAbility
                          ? R.ABILITY_LABELS[c.spellcastingAbility]?.short || c.spellcastingAbility
                          : ""
                      })`
                    : "Não conjurador"}
                </div>
                <div>
                  <strong>Subclasse:</strong> Nível {c.subclassLevel}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {derivedClasses.length > 0 && (
        <div ref={classConfigRef}>
          <div className="mobile-inspector-actions" style={{ marginTop: "12px" }}>
            <button
              type="button"
              className="btn btn-sm btn-secondary mobile-back-to-list"
              onClick={() => scrollOnMobileTo(classListRef.current)}
            >
              ↑ Voltar às classes
            </button>
          </div>
          {/* Multiclass Control Bar */}
          <div className="panel" style={{ marginTop: "16px" }}>
            <div className="panel-title">
              <span>Multiclasse &amp; Distribuição de Níveis</span>
              <span className={`badge ${totalLevel === 20 ? "badge-green" : "badge-gold"}`}>
                Nível Total: {totalLevel} / 20
              </span>
            </div>
            <p className="text-secondary" style={{ fontSize: "12px", marginBottom: "10px" }}>
              Sua <strong>1ª Classe (Inicial)</strong> define suas salvaguardas, equipamento inicial
              e perícias iniciais. Classes secundárias concedem proficiências parciais de
              multiclasse (PHB p. 163–164 / Xyleff).
            </p>

            {derived.multiclassWarnings.length > 0 && (
              <div style={{ marginBottom: "10px" }}>
                {derived.multiclassWarnings.map((w, idx) => (
                  <InlineWarning key={idx} amber message={`Pré-requisito de multiclasse: ${w}`} />
                ))}
              </div>
            )}

            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
              <select
                id="multiclass-add-select"
                aria-label="Escolher classe secundária para multiclasse"
                style={{ flex: "1 1 240px", maxWidth: "360px" }}
                value={addClassId}
                disabled={remainingLevels <= 0 || availableMulticlasses.length === 0}
                onChange={(e) => setAddClassId(e.target.value)}
              >
                <option value="">
                  {remainingLevels <= 0
                    ? "-- Nível total 20 atingido (reduza outra classe) --"
                    : "-- Adicionar Classe Secundária (Multiclasse) --"}
                </option>
                {availableMulticlasses.map((c) => {
                  const check = R.evaluateClassMulticlassPrereq(c, derived.abilities);
                  const tag = check.forbidden
                    ? " [Não permite multiclasse]"
                    : ` [${check.met ? "✓" : "✗"} ${check.requirementText}]`;
                  return (
                    <option key={c.id} value={c.id}>
                      {I.tClassName(c)} (d{c.hd}){tag}
                    </option>
                  );
                })}
              </select>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                id="btn-add-multiclass"
                disabled={!addClassId || remainingLevels <= 0}
                onClick={handleAddMulticlass}
              >
                + Adicionar Classe (Nv. 1)
              </button>
            </div>
          </div>

          {derivedClasses.map((dc) => renderClassEntrySection(dc))}

          {/* Unlocked Features (All Classes) */}
          <div className="panel" style={{ marginTop: "16px" }}>
            <div className="panel-title">
              <span>Habilidades Desbloqueadas ({derived.features.length})</span>
            </div>
            <div style={{ maxHeight: "360px", overflowY: "auto", paddingRight: "4px" }}>
              {derived.features.map((f, idx) => {
                const fOut = I.tClassFeature(f);
                const dc = f.classId
                  ? derivedClasses.find((c) => c.cls.id === f.classId)
                  : derivedClasses[0];
                const srcLabel =
                  f.isSubclass && dc?.subclass
                    ? I.tSubclassName(dc.subclass)
                    : dc
                      ? I.tClassName(dc.cls)
                      : f.source;
                return (
                  <details
                    key={`${f.classId || "c"}-${f.level}-${f.name}-${idx}`}
                    className="spell-card"
                    style={{ marginBottom: "6px" }}
                  >
                    <summary
                      style={{
                        cursor: "pointer",
                        fontWeight: 600,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "8px",
                        flexWrap: "wrap",
                      }}
                    >
                      <span>
                        Nv. {f.level} — {fOut.name}
                      </span>
                      <span className={`badge${f.isSubclass ? " badge-gold" : ""}`}>
                        {srcLabel}
                      </span>
                    </summary>
                    <div className="spell-desc">
                      {fOut.text || "Sem descrição adicional."}
                    </div>
                  </details>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
