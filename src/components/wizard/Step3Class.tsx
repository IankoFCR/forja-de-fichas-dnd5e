import { useEffect, useMemo, useState } from "react";
import { useApp } from "../../context/AppContext";
import * as R from "../../domain/rules";
import { normSearch } from "../../domain/wizardHelpers";
import * as I from "../../i18n";
import type { AbilityKey } from "../../types/dnd";
import { AbilitySelect } from "../common/AbilitySelect";
import { BookBadge } from "../common/BookBadge";
import { InlineWarning } from "../common/InlineWarning";

export function Step3Class() {
  const { activeChar, derived, updateActiveChar, showToast } = useApp();
  const [featSearchInputs, setFeatSearchInputs] = useState<Record<number, string>>({});
  const [featSearchFilters, setFeatSearchFilters] = useState<Record<number, string>>({});
  const [choiceSearchInputs, setChoiceSearchInputs] = useState<Record<string, string>>({});

  useEffect(() => {
    const t = setTimeout(() => setFeatSearchFilters(featSearchInputs), 150);
    return () => clearTimeout(t);
  }, [featSearchInputs]);

  const classes = R.getData().classes;
  const selectedCls = derived.cls;
  const allFeats = useMemo(
    () => R.getData().feats.filter((f) => R.matchesSourceFilter(f, activeChar.sourceFilter)),
    [activeChar.sourceFilter]
  );

  const handleSelectClass = (newId: string) => {
    updateActiveChar((prev) => {
      if (prev.classId === newId) return prev;
      return {
        ...prev,
        classId: newId,
        subclassId: "",
        subclassChoices: {},
        skillProficiencies: [],
        skillExpertise: [],
        startingGearChoices: {},
        startingGearSubPicks: {},
        hpRolls: {},
      };
    });
  };

  const renderProgression = () => {
    if (!selectedCls) return null;

    const validSubclasses = (selectedCls.subclasses || []).filter((s) =>
      R.matchesSourceFilter(s, activeChar.sourceFilter)
    );
    const scUnlocked = activeChar.level >= selectedCls.subclassLevel;
    const unlockedAsi = R.getUnlockedAsiLevels(selectedCls, activeChar.level);
    const unlockedFeatures = derived.features;

    const allowedFrom = selectedCls.skillChoices?.from || [];
    const allowAny = allowedFrom === "any";
    const maxClassSkills = selectedCls.skillChoices?.count ?? 2;
    const allowedSkills = allowAny
      ? R.SKILLS
      : R.SKILLS.filter((sk) =>
          (allowedFrom as string[]).map((s) => s.toLowerCase()).includes(sk.key)
        );

    const raceSkillSet = new Set([
      ...(derived.race?.skills?.fixed || []).map((s) => s.toLowerCase()),
      ...(activeChar.raceSkillChoices || []).map((s) => s.toLowerCase()),
    ]);
    const bgSkillSet = new Set((derived.bg?.skills?.fixed || []).map((s) => s.toLowerCase()));
    const pickedClassSkills = (activeChar.skillProficiencies || []).filter((s) =>
      allowedSkills.some((sk) => sk.key === s)
    );
    const limitReached = pickedClassSkills.length >= maxClassSkills;

    const handleToggleClassSkill = (key: string, checked: boolean) => {
      const allowedSet = allowAny
        ? null
        : new Set((allowedFrom as string[]).map((s) => s.toLowerCase()));
      let list = (activeChar.skillProficiencies || []).filter(
        (s) => !allowedSet || allowedSet.has(s)
      );

      if (checked) {
        if (list.length >= maxClassSkills) {
          showToast(`Limite de ${maxClassSkills} perícias da classe atingido.`);
          return;
        }
        if (!list.includes(key)) list = [...list, key];
        updateActiveChar((prev) => ({ ...prev, skillProficiencies: list }));
      } else {
        list = list.filter((s) => s !== key);
        updateActiveChar((prev) => ({
          ...prev,
          skillProficiencies: list,
          skillExpertise: (prev.skillExpertise || []).filter((s) => s !== key),
        }));
      }
    };

    return (
      <div className="panel" style={{ marginTop: "16px" }}>
        <div className="panel-title">
          <span>
            {I.tClassName(selectedCls)} — Progressão até Nível {activeChar.level}
          </span>
          <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
            <BookBadge source={selectedCls.source} extraClass="badge-gold" />
            <span className="badge badge-gold">Dado de Vida: d{selectedCls.hd}</span>
          </div>
        </div>

        <div className="form-grid" style={{ marginBottom: "14px" }}>
          <div>
            <div className="field-label">Salvaguardas (Saving Throws)</div>
            <div>
              {(selectedCls.savingThrows || [])
                .map((s) => R.ABILITY_LABELS[s as AbilityKey]?.short || s.toUpperCase())
                .join(", ") || "-"}
            </div>
          </div>
          <div>
            <div className="field-label">Armaduras &amp; Armas</div>
            <div className="text-secondary" style={{ fontSize: "12.5px" }}>
              {[
                ...I.tProfList(selectedCls.armorProficiencies),
                ...I.tProfList(selectedCls.weaponProficiencies),
              ].join(", ") || "Nenhuma"}
            </div>
          </div>
        </div>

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
          <label className="field-label" htmlFor="subclass-select">
            {I.tSubclassTitle(selectedCls.subclassTitle)}{" "}
            {scUnlocked ? (
              <span className="badge badge-green" style={{ marginLeft: "6px" }}>
                Desbloqueada no nível {selectedCls.subclassLevel}
              </span>
            ) : (
              <span className="badge badge-red" style={{ marginLeft: "6px" }}>
                Desbloqueia no nível {selectedCls.subclassLevel}
              </span>
            )}
            {derived.subclass && (
              <span style={{ marginLeft: "6px" }}>
                <BookBadge source={derived.subclass.source} />
              </span>
            )}
          </label>
          <select
            id="subclass-select"
            disabled={!scUnlocked}
            value={activeChar.subclassId}
            onChange={(e) => {
              const subclassId = e.target.value;
              setChoiceSearchInputs({});
              updateActiveChar((prev) => ({ ...prev, subclassId, subclassChoices: {} }));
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
        </div>

        {/* Subclass Choices Picker */}
        {(() => {
          const unlockedChoiceGroups =
            scUnlocked && derived.subclass
              ? R.getUnlockedSubclassChoiceGroups(selectedCls, derived.subclass, activeChar.level)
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
                Escolhas da Subclasse ({I.tSubclassName(derived.subclass!)})
              </div>
              {unlockedChoiceGroups.map((group) => {
                const groupOut = I.tSubclassChoiceGroup(group);
                const maxCount = R.getSubclassChoiceCount(group, activeChar.level);
                const rawSelected = Array.isArray(activeChar.subclassChoices?.[group.id])
                  ? activeChar.subclassChoices[group.id]
                  : [];
                const eligibleSelected: string[] = [];
                for (const id of rawSelected) {
                  if (eligibleSelected.includes(id)) continue;
                  const opt = group.options.find((o) => o.id === id);
                  if (!opt || (opt.minLevel || group.level) > activeChar.level) continue;
                  eligibleSelected.push(id);
                }
                const validSelected = eligibleSelected.slice(0, maxCount);
                const hasStale =
                  rawSelected.length !== validSelected.length ||
                  rawSelected.some((id, idx) => validSelected[idx] !== id);
                const isComplete = validSelected.length >= maxCount;

                const searchVal = choiceSearchInputs[group.id] || "";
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
                  updateActiveChar((prev) => {
                    const nextChoices = { ...(prev.subclassChoices || {}) };
                    if (optId) nextChoices[group.id] = [optId];
                    else delete nextChoices[group.id];
                    return { ...prev, subclassChoices: nextChoices };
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
                  updateActiveChar((prev) => {
                    const nextChoices = { ...(prev.subclassChoices || {}) };
                    if (nextList.length > 0) nextChoices[group.id] = nextList;
                    else delete nextChoices[group.id];
                    return { ...prev, subclassChoices: nextChoices };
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
                          message={`Algumas escolhas salvas em "${groupOut.name}" excedem o limite (${maxCount}) ou exigem nível superior ao nível ${activeChar.level}.`}
                        />
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary"
                          style={{ marginTop: "4px" }}
                          onClick={() =>
                            updateActiveChar((prev) => {
                              const nextChoices = { ...(prev.subclassChoices || {}) };
                              if (validSelected.length > 0) nextChoices[group.id] = validSelected;
                              else delete nextChoices[group.id];
                              return { ...prev, subclassChoices: nextChoices };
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
                            const locked = (opt.minLevel || group.level) > activeChar.level;
                            return (
                              <option key={opt.id} value={opt.id} disabled={locked}>
                                {optOut.name}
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
                              setChoiceSearchInputs((prev) => ({ ...prev, [group.id]: v }));
                            }}
                          />
                        )}
                        <div className="skills-grid" style={{ maxHeight: "340px", overflowY: "auto" }}>
                          {filteredOptions.map((opt) => {
                            const optOut = I.tSubclassChoiceOption(group.id, opt);
                            const isChecked = validSelected.includes(opt.id);
                            const locked = (opt.minLevel || group.level) > activeChar.level;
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
              Perícias da Classe ({I.tClassName(selectedCls)})
            </span>
            <span className={`badge ${limitReached ? "badge-green" : "badge-gold"}`}>
              Escolhidas: {pickedClassSkills.length} / {maxClassSkills}
            </span>
          </div>
          <p className="text-secondary" style={{ fontSize: "12px", marginBottom: "10px" }}>
            Escolha até {maxClassSkills} perícia(s) da lista permitida da classe. Perícias já ganhas
            por Raça ou Antecedente aparecem marcadas automaticamente sem gastar suas escolhas.
          </p>
          <div className="skills-grid">
            {allowedSkills.map((sk) => {
              const fromRace = raceSkillSet.has(sk.key);
              const fromBg = bgSkillSet.has(sk.key);
              const isAuto = fromRace || fromBg;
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
                      </div>
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* ASI / Feats */}
        <div style={{ marginBottom: "14px" }}>
          <div className="field-label" style={{ marginBottom: "8px" }}>
            Aumentos de Atributo (ASI) e Talentos (Feats)
          </div>
          {unlockedAsi.length === 0 ? (
            <p className="muted" style={{ fontSize: "12.5px" }}>
              Nenhum ASI desbloqueado no nível {activeChar.level} (próximo no nível{" "}
              {selectedCls.asiLevels[0] || 4}).
            </p>
          ) : (
            unlockedAsi.map((lvl) => {
              const lvlKey = String(lvl);
              const choice = activeChar.asiChoices?.[lvlKey] || {
                type: "asi" as const,
                asiMode: "2" as const,
                asiAb1: "" as const,
                asiAb2: "" as const,
                featId: "",
                featAbility: "" as const,
              };
              const asiMode = choice.asiMode || "2";
              const featSearchInput = featSearchInputs[lvl] || "";
              const featSearchNorm = normSearch(featSearchFilters[lvl] || "");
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
                    <strong>Nível {lvl}</strong>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        type="button"
                        className={`btn btn-sm ${choice.type !== "feat" ? "btn-primary" : "btn-secondary"}`}
                        data-asi-type="asi"
                        data-asi-lvl={lvl}
                        onClick={() =>
                          updateActiveChar((prev) => ({
                            ...prev,
                            asiChoices: {
                              ...prev.asiChoices,
                              [lvlKey]: {
                                asiMode: "2",
                                asiAb1: "",
                                asiAb2: "",
                                featId: "",
                                featAbility: "",
                                ...prev.asiChoices?.[lvlKey],
                                type: "asi",
                              },
                            },
                          }))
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
                          updateActiveChar((prev) => ({
                            ...prev,
                            asiChoices: {
                              ...prev.asiChoices,
                              [lvlKey]: {
                                asiMode: "2",
                                asiAb1: "",
                                asiAb2: "",
                                featId: "",
                                featAbility: "",
                                ...prev.asiChoices?.[lvlKey],
                                type: "feat",
                              },
                            },
                          }))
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
                        aria-label={`Filtrar talentos do nível ${lvl}`}
                        placeholder="Filtrar talentos..."
                        value={featSearchInput}
                        data-feat-search={lvl}
                        style={{ marginBottom: "8px" }}
                        onChange={(e) => {
                          const v = e.target.value;
                          setFeatSearchInputs((prev) => ({ ...prev, [lvl]: v }));
                        }}
                      />
                      <select
                        data-feat-select={lvl}
                        aria-label={`Talento do nível ${lvl}`}
                        value={choice.featId || ""}
                        onChange={(e) => {
                          const featId = e.target.value;
                          updateActiveChar((prev) => ({
                            ...prev,
                            asiChoices: {
                              ...prev.asiChoices,
                              [lvlKey]: {
                                ...prev.asiChoices?.[lvlKey],
                                type: "feat",
                                featId,
                                featAbility: "",
                                featWeapons: [],
                              },
                            },
                          }));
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
                                  const featAbility = e.target.value as AbilityKey | "";
                                  updateActiveChar((prev) => ({
                                    ...prev,
                                    asiChoices: {
                                      ...prev.asiChoices,
                                      [lvlKey]: {
                                        ...prev.asiChoices?.[lvlKey],
                                        featAbility,
                                      },
                                    },
                                  }));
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
                                          updateActiveChar((prev) => {
                                            const prevWeapons = prev.asiChoices?.[lvlKey]?.featWeapons;
                                            const list = Array.isArray(prevWeapons)
                                              ? [...prevWeapons]
                                              : ["", "", "", ""];
                                            list[slotIdx] = wId;
                                            return {
                                              ...prev,
                                              asiChoices: {
                                                ...prev.asiChoices,
                                                [lvlKey]: {
                                                  ...prev.asiChoices?.[lvlKey],
                                                  featWeapons: list,
                                                },
                                              },
                                            };
                                          });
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
                          onClick={() =>
                            updateActiveChar((prev) => ({
                              ...prev,
                              asiChoices: {
                                ...prev.asiChoices,
                                [lvlKey]: {
                                  type: "asi",
                                  asiAb1: "",
                                  asiAb2: "",
                                  ...prev.asiChoices?.[lvlKey],
                                  asiMode: "2",
                                },
                              },
                            }))
                          }
                        >
                          +2 em 1 Atributo
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${asiMode === "1_1" ? "btn-primary" : "btn-secondary"}`}
                          data-asi-mode="1_1"
                          data-asi-lvl={lvl}
                          onClick={() =>
                            updateActiveChar((prev) => ({
                              ...prev,
                              asiChoices: {
                                ...prev.asiChoices,
                                [lvlKey]: {
                                  type: "asi",
                                  asiAb1: "",
                                  asiAb2: "",
                                  ...prev.asiChoices?.[lvlKey],
                                  asiMode: "1_1",
                                },
                              },
                            }))
                          }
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
                                  updateActiveChar((prev) => ({
                                    ...prev,
                                    asiChoices: {
                                      ...prev.asiChoices,
                                      [lvlKey]: {
                                        type: "asi",
                                        asiMode: "1_1",
                                        ...prev.asiChoices?.[lvlKey],
                                        asiAb1: val,
                                      },
                                    },
                                  }))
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
                                  updateActiveChar((prev) => ({
                                    ...prev,
                                    asiChoices: {
                                      ...prev.asiChoices,
                                      [lvlKey]: {
                                        type: "asi",
                                        asiMode: "1_1",
                                        ...prev.asiChoices?.[lvlKey],
                                        asiAb2: val,
                                      },
                                    },
                                  }))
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
                              updateActiveChar((prev) => ({
                                ...prev,
                                asiChoices: {
                                  ...prev.asiChoices,
                                  [lvlKey]: {
                                    type: "asi",
                                    asiMode: "2",
                                    ...prev.asiChoices?.[lvlKey],
                                    asiAb1: val,
                                  },
                                },
                              }))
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

        {/* Unlocked Features */}
        <div>
          <div className="field-label" style={{ marginBottom: "8px" }}>
            Habilidades Desbloqueadas ({unlockedFeatures.length})
          </div>
          <div style={{ maxHeight: "360px", overflowY: "auto", paddingRight: "4px" }}>
            {unlockedFeatures.map((f, idx) => {
              const fOut = I.tClassFeature(f);
              const srcLabel =
                f.isSubclass && derived.subclass
                  ? I.tSubclassName(derived.subclass)
                  : I.tClassName(selectedCls);
              return (
                <details
                  key={`${f.level}-${f.name}-${idx}`}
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
    );
  };

  return (
    <>
      <div className="cards-grid">
        {classes.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`select-card${activeChar.classId === c.id ? " selected" : ""}`}
            aria-pressed={activeChar.classId === c.id}
            data-select-class={c.id}
            onClick={() => handleSelectClass(c.id)}
          >
            <div className="card-top">
              <div className="card-title">
                {I.tClassName(c)}{" "}
                {c.homebrew && (
                  <span className="badge badge-blue" style={{ marginLeft: "4px" }}>
                    HB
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
        ))}
      </div>
      {renderProgression()}
    </>
  );
}
