import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "../../context/AppContext";
import * as R from "../../domain/rules";
import {
  formatRaceBonusesText,
  getDuplicateSet,
  getRaceBaseKey,
  getSubraceCategory,
  getSubraceLabel,
  groupRacesByBase,
  normSearch,
} from "../../domain/wizardHelpers";
import * as I from "../../i18n";
import type { AbilityKey } from "../../types/dnd";
import { AbilitySelect } from "../common/AbilitySelect";
import { BookBadge, BookTag } from "../common/BookBadge";
import { InlineWarning } from "../common/InlineWarning";

export function Step2Race() {
  const { activeChar, derived, updateActiveChar } = useApp();

  const [raceSearchInput, setRaceSearchInput] = useState("");
  const [raceSearch, setRaceSearch] = useState("");
  const [raceSource, setRaceSource] = useState("ALL");
  const [raceTab, setRaceTab] = useState<"base" | "subrace">("base");
  const [selectedBaseRace, setSelectedBaseRace] = useState<string | null>(null);
  const [subraceFilter, setSubraceFilter] = useState("ALL");
  const [subraceSearchInput, setSubraceSearchInput] = useState("");
  const [subraceSearch, setSubraceSearch] = useState("");

  const tabBaseRef = useRef<HTMLButtonElement>(null);
  const tabSubraceRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setRaceSearch(raceSearchInput), 150);
    return () => clearTimeout(t);
  }, [raceSearchInput]);

  useEffect(() => {
    const t = setTimeout(() => setSubraceSearch(subraceSearchInput), 150);
    return () => clearTimeout(t);
  }, [subraceSearchInput]);

  const allRaces = useMemo(
    () => R.getData().races.filter((r) => R.matchesSourceFilter(r, activeChar.sourceFilter)),
    [activeChar.sourceFilter]
  );

  const sources = useMemo(
    () => [...new Set(allRaces.map((r) => r.source))].sort(),
    [allRaces]
  );

  const sourceFiltered = useMemo(
    () => allRaces.filter((r) => raceSource === "ALL" || r.source === raceSource),
    [allRaces, raceSource]
  );

  const groups = useMemo(() => groupRacesByBase(sourceFiltered), [sourceFiltered]);

  const searchQ = normSearch(raceSearch).trim();
  const filteredGroups = useMemo(
    () =>
      groups.filter((g) => {
        if (!searchQ) return true;
        if (normSearch(g.displayName).includes(searchQ) || normSearch(g.key).includes(searchQ)) {
          return true;
        }
        return g.variants.some(
          (v) =>
            normSearch(v.name).includes(searchQ) || normSearch(I.tRaceName(v)).includes(searchQ)
        );
      }),
    [groups, searchQ]
  );

  const selectedRace = derived.race;
  const selectedRaceBaseKey = selectedRace ? getRaceBaseKey(selectedRace) : null;

  let activeBaseKey = selectedBaseRace;
  if (!activeBaseKey || !groups.some((g) => g.key === activeBaseKey)) {
    activeBaseKey =
      selectedRaceBaseKey && groups.some((g) => g.key === selectedRaceBaseKey)
        ? selectedRaceBaseKey
        : null;
  }
  const activeGroup = activeBaseKey ? groups.find((g) => g.key === activeBaseKey) || null : null;
  const activeTab: "base" | "subrace" = raceTab === "subrace" && activeGroup ? "subrace" : "base";

  const handleSelectBaseRace = (baseKey: string) => {
    const group = groups.find((g) => g.key === baseKey);
    if (!group || !group.variants.length) return;
    setSelectedBaseRace(baseKey);
    setSubraceFilter("ALL");
    setSubraceSearchInput("");
    setSubraceSearch("");

    const alreadyInGroup = group.variants.some((v) => v.id === activeChar.raceId);
    if (!alreadyInGroup) {
      updateActiveChar((prev) => ({
        ...prev,
        raceId: group.variants[0].id,
        raceChoiceBonuses: [],
        raceSkillChoices: [],
        tashaPicks: { plus2: "", plus1a: "", plus1b: "", plus1c: "" },
      }));
    }
    setRaceTab(group.variants.length > 1 ? "subrace" : "base");
  };

  const handleSelectSubrace = (raceId: string) => {
    updateActiveChar((prev) => ({
      ...prev,
      raceId,
      raceChoiceBonuses: [],
      raceSkillChoices: [],
      tashaPicks: { plus2: "", plus1a: "", plus1b: "", plus1c: "" },
    }));
  };

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, current: "base" | "subrace") => {
    const enabled: Array<"base" | "subrace"> = activeGroup ? ["base", "subrace"] : ["base"];
    const idx = enabled.indexOf(current);
    if (idx === -1) return;
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % enabled.length;
    else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + enabled.length) % enabled.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = enabled.length - 1;
    if (nextIdx !== null) {
      e.preventDefault();
      const target = enabled[nextIdx];
      setRaceTab(target);
      if (target === "base") tabBaseRef.current?.focus();
      else tabSubraceRef.current?.focus();
    }
  };

  // Inspector rendering
  const renderInspector = () => {
    if (!selectedRace) {
      return (
        <div className="detail-box">
          <p className="muted">
            Selecione uma raça ao lado para ver seus bônus, deslocamento e traços raciais.
          </p>
        </div>
      );
    }

    const abInfo = R.parseRaceAbilityInfo(selectedRace);
    const useFlex = activeChar.useTashaAbility || abInfo.isFlexibleOnly;
    const mode = activeChar.tashaMode || "2_1";
    const picks = activeChar.tashaPicks || { plus2: "", plus1a: "", plus1b: "", plus1c: "" };

    const slotVals =
      mode === "1_1_1" ? [picks.plus1a, picks.plus1b, picks.plus1c] : [picks.plus2, picks.plus1a];
    const flexDups = getDuplicateSet(slotVals.filter(Boolean));

    const chosenBonuses = activeChar.raceChoiceBonuses || [];
    const raceChoiceSlice = abInfo.choose
      ? Array.from({ length: abInfo.choose.count }, (_, i) => chosenBonuses[i] || "")
      : [];
    const raceChoiceDups = getDuplicateSet(raceChoiceSlice.filter(Boolean));
    const overlapsFixed = raceChoiceSlice.some(
      (ab) => ab && abInfo.fixed[ab as AbilityKey]
    );

    const skillChoiceDef = selectedRace.skills?.choices?.[0];
    const skillPool = skillChoiceDef
      ? skillChoiceDef.from === "any"
        ? R.SKILLS.map((s) => s.key)
        : (skillChoiceDef.from || []).map((s) => s.toLowerCase())
      : [];
    const skillCount = skillChoiceDef?.count || 1;
    const pickedSkills = activeChar.raceSkillChoices || [];
    const skillSlice = skillChoiceDef
      ? Array.from({ length: skillCount }, (_, i) => pickedSkills[i] || "")
      : [];
    const skillDups = getDuplicateSet(skillSlice.filter(Boolean));
    const bgSkills = new Set((derived.bg?.skills?.fixed || []).map((s) => s.toLowerCase()));
    const clsSkills = new Set((activeChar.skillProficiencies || []).map((s) => s.toLowerCase()));
    const overlapExternalSkills = skillSlice.some((s) => s && (bgSkills.has(s) || clsSkills.has(s)));

    return (
      <div className="detail-box">
        <div className="card-top" style={{ marginBottom: "8px" }}>
          <h3>{I.tRaceName(selectedRace)}</h3>
          <BookBadge source={selectedRace.source} extraClass="badge-gold" />
        </div>
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "12px" }}>
          <span className="badge">Tamanho: {I.tSize(selectedRace.size)}</span>
          <span className="badge">Desloc.: {I.tSpeed(selectedRace.speedText)}</span>
          {selectedRace.darkvision > 0 && (
            <span className="badge badge-blue">
              Visão no Escuro {I.tSpeedNum(selectedRace.darkvision)}
            </span>
          )}
          {selectedRace.resist?.length > 0 && (
            <span className="badge badge-gold">
              Resist.: {selectedRace.resist.map((r) => I.tResistance(r)).join(", ")}
            </span>
          )}
        </div>

        {!abInfo.isFlexibleOnly ? (
          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              marginBottom: "10px",
              cursor: "pointer",
              fontSize: "12.5px",
            }}
          >
            <input
              type="checkbox"
              id="toggle-tasha-ability"
              checked={activeChar.useTashaAbility}
              style={{ width: "auto" }}
              onChange={(e) => {
                const checked = e.target.checked;
                updateActiveChar((prev) => ({ ...prev, useTashaAbility: checked }));
              }}
            />
            <span>Usar regra flexível de Tasha (+2/+1 ou +1/+1/+1 à escolha)</span>
          </label>
        ) : (
          <p className="badge badge-blue" style={{ marginBottom: "10px" }}>
            Raça usa bônus flexíveis (+2/+1 ou +1/+1/+1)
          </p>
        )}

        {useFlex ? (
          <div
            style={{
              background: "var(--bg-input)",
              padding: "10px",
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
                gap: "8px",
                marginBottom: "10px",
                flexWrap: "wrap",
              }}
            >
              <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                Escolha o formato dos bônus (não podem repetir atributo):
              </span>
              <div style={{ display: "flex", gap: "6px" }}>
                <button
                  type="button"
                  className={`btn btn-sm ${mode !== "1_1_1" ? "btn-primary" : "btn-secondary"}`}
                  data-tasha-mode="2_1"
                  onClick={() => updateActiveChar((prev) => ({ ...prev, tashaMode: "2_1" }))}
                >
                  +2 / +1
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${mode === "1_1_1" ? "btn-primary" : "btn-secondary"}`}
                  data-tasha-mode="1_1_1"
                  onClick={() => updateActiveChar((prev) => ({ ...prev, tashaMode: "1_1_1" }))}
                >
                  +1 / +1 / +1
                </button>
              </div>
            </div>

            {mode === "1_1_1" ? (
              <div className="grid-3-sm">
                {(
                  [
                    ["plus1a", "+1 (1º)", "Bônus racial +1 (1º atributo)"],
                    ["plus1b", "+1 (2º)", "Bônus racial +1 (2º atributo)"],
                    ["plus1c", "+1 (3º)", "Bônus racial +1 (3º atributo)"],
                  ] as const
                ).map(([slot, label, aria]) => (
                  <div key={slot}>
                    <label className="field-label">{label}</label>
                    <AbilitySelect
                      value={picks[slot] || ""}
                      allowedKeys={R.ABILITY_KEYS}
                      isDuplicate={Boolean(picks[slot] && flexDups.has(picks[slot]))}
                      ariaLabel={aria}
                      onChange={(val) =>
                        updateActiveChar((prev) => ({
                          ...prev,
                          tashaPicks: { ...prev.tashaPicks, [slot]: val },
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid-2-sm">
                <div>
                  <label className="field-label">Atributo +2</label>
                  <AbilitySelect
                    value={picks.plus2 || ""}
                    allowedKeys={R.ABILITY_KEYS}
                    isDuplicate={Boolean(picks.plus2 && flexDups.has(picks.plus2))}
                    ariaLabel="Bônus racial +2"
                    onChange={(val) =>
                      updateActiveChar((prev) => ({
                        ...prev,
                        tashaPicks: { ...prev.tashaPicks, plus2: val },
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="field-label">Atributo +1</label>
                  <AbilitySelect
                    value={picks.plus1a || ""}
                    allowedKeys={R.ABILITY_KEYS}
                    isDuplicate={Boolean(picks.plus1a && flexDups.has(picks.plus1a))}
                    ariaLabel="Bônus racial +1"
                    onChange={(val) =>
                      updateActiveChar((prev) => ({
                        ...prev,
                        tashaPicks: { ...prev.tashaPicks, plus1a: val },
                      }))
                    }
                  />
                </div>
              </div>
            )}

            {flexDups.size > 0 && (
              <InlineWarning message="Você selecionou o mesmo atributo mais de uma vez. Os bônus raciais devem ir para atributos diferentes; repetições são ignoradas." />
            )}
          </div>
        ) : abInfo.choose ? (
          <div
            style={{
              background: "var(--bg-input)",
              padding: "10px",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border-subtle)",
              marginBottom: "10px",
            }}
          >
            <div style={{ fontSize: "12px", marginBottom: "8px", color: "var(--text-secondary)" }}>
              Escolha {abInfo.choose.count} atributo(s) diferente(s) para +{abInfo.choose.amount}:
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {Array.from({ length: abInfo.choose.count }).map((_, idx) => (
                <div key={idx} style={{ minWidth: "140px", flex: 1 }}>
                  <AbilitySelect
                    value={chosenBonuses[idx] || ""}
                    allowedKeys={abInfo.choose!.from}
                    isDuplicate={Boolean(chosenBonuses[idx] && raceChoiceDups.has(chosenBonuses[idx]))}
                    ariaLabel={`Escolha de atributo racial #${idx + 1}`}
                    onChange={(val) =>
                      updateActiveChar((prev) => {
                        const next = [...(prev.raceChoiceBonuses || [])];
                        next[idx] = val as AbilityKey;
                        return { ...prev, raceChoiceBonuses: next };
                      })
                    }
                  />
                </div>
              ))}
            </div>
            {raceChoiceDups.size > 0 && (
              <InlineWarning message="Não é permitido repetir o mesmo atributo nas escolhas raciais. O valor duplicado não será somado." />
            )}
            {overlapsFixed && (
              <InlineWarning
                amber
                message="Este atributo já possui bônus fixo da raça — escolha outro atributo diferente."
              />
            )}
          </div>
        ) : null}

        {skillChoiceDef && (
          <div
            style={{
              background: "var(--bg-input)",
              padding: "10px",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border-subtle)",
              marginBottom: "10px",
            }}
          >
            <div style={{ fontSize: "12px", marginBottom: "8px", color: "var(--text-secondary)" }}>
              Perícias raciais à escolha ({skillSlice.filter(Boolean).length}/{skillCount}):
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {Array.from({ length: skillCount }).map((_, idx) => (
                <select
                  key={idx}
                  data-race-skill-idx={idx}
                  aria-label={`Perícia racial à escolha #${idx + 1}`}
                  className={pickedSkills[idx] && skillDups.has(pickedSkills[idx]) ? "select-duplicate" : undefined}
                  style={{ minWidth: 0, flex: "1 1 160px" }}
                  value={pickedSkills[idx] || ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateActiveChar((prev) => {
                      const next = [...(prev.raceSkillChoices || [])];
                      next[idx] = val;
                      return { ...prev, raceSkillChoices: next };
                    });
                  }}
                >
                  <option value="">-- Escolher Perícia --</option>
                  {skillPool.map((sk) => {
                    const skObj = R.SKILLS.find((s) => s.key === sk);
                    return (
                      <option key={sk} value={sk}>
                        {skObj ? `${skObj.pt} (${skObj.en})` : sk}
                      </option>
                    );
                  })}
                </select>
              ))}
            </div>
            {skillDups.size > 0 && (
              <InlineWarning message="Perícia repetida na seleção racial. Escolha perícias diferentes." />
            )}
            {overlapExternalSkills && (
              <InlineWarning
                amber
                message="Uma das perícias escolhidas já vem do Antecedente ou da Classe."
              />
            )}
          </div>
        )}

        {selectedRace.traits.map((tr, i) => {
          const trOut = I.tRaceTrait(tr);
          return (
            <div className="trait-item" key={`${tr.name}-${i}`}>
              <h4>{trOut.name}</h4>
              <div className="trait-text">{trOut.text}</div>
            </div>
          );
        })}
      </div>
    );
  };

  const tabsHeader = (
    <div className="tabs" role="tablist" aria-label="Seleção de raça e sub-raça">
      <button
        ref={tabBaseRef}
        type="button"
        role="tab"
        aria-selected={activeTab === "base"}
        className={`tab-btn${activeTab === "base" ? " active" : ""}`}
        data-race-tab="base"
        onClick={() => setRaceTab("base")}
        onKeyDown={(e) => handleTabKeyDown(e, "base")}
      >
        1. Raça Base <span className="badge" style={{ marginLeft: "6px" }}>{groups.length}</span>
      </button>
      <button
        ref={tabSubraceRef}
        type="button"
        role="tab"
        aria-selected={activeTab === "subrace"}
        className={`tab-btn${activeTab === "subrace" ? " active" : ""}`}
        data-race-tab="subrace"
        disabled={!activeGroup}
        onClick={() => {
          if (activeGroup) setRaceTab("subrace");
        }}
        onKeyDown={(e) => handleTabKeyDown(e, "subrace")}
      >
        2. Sub-raça / Variante
        {activeGroup && (
          <>
            {" "}
            <span className="badge badge-gold" style={{ marginLeft: "6px" }}>
              {activeGroup.displayName} · {activeGroup.variants.length}
            </span>
          </>
        )}
      </button>
    </div>
  );

  if (activeTab === "subrace" && activeGroup) {
    const ftdMissing =
      activeGroup.key === "Dragonborn" && !activeGroup.variants.some((v) => v.source === "FTD");

    const categoryMap = new Map<string, number>();
    for (const v of activeGroup.variants) {
      const cat = getSubraceCategory(v, activeGroup.key);
      categoryMap.set(cat, (categoryMap.get(cat) || 0) + 1);
    }
    const categories = [...categoryMap.entries()].map(([label, count]) => ({ label, count }));
    const effectiveSubFilter =
      subraceFilter !== "ALL" && !categoryMap.has(subraceFilter) ? "ALL" : subraceFilter;
    const showSubraceFilters = activeGroup.variants.length > 6 && categories.length >= 2;
    const subSearchNorm = normSearch(subraceSearch).trim();

    const filteredVariants = activeGroup.variants.filter((v) => {
      if (effectiveSubFilter !== "ALL" && getSubraceCategory(v, activeGroup.key) !== effectiveSubFilter) {
        return false;
      }
      if (subSearchNorm) {
        const matchEn = normSearch(v.name).includes(subSearchNorm);
        const matchPt = normSearch(I.tRaceName(v)).includes(subSearchNorm);
        const matchRes = (v.resist || []).some(
          (res) =>
            normSearch(I.tResistance(res)).includes(subSearchNorm) ||
            normSearch(res).includes(subSearchNorm)
        );
        if (!matchEn && !matchPt && !matchRes) return false;
      }
      return true;
    });

    return (
      <>
        {tabsHeader}
        <div className="subrace-bar">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            data-race-tab="base"
            onClick={() => setRaceTab("base")}
          >
            ← Trocar Raça Base
          </button>
          <div className="subrace-bar-title">
            <strong>{activeGroup.displayName}</strong>
            <span className="badge badge-gold">
              {activeGroup.variants.length}{" "}
              {activeGroup.variants.length === 1 ? "opção" : "opções"}
            </span>
          </div>
        </div>

        {ftdMissing && (
          <div className="inline-warning warn-amber" style={{ marginBottom: "12px" }}>
            Os draconatos <strong>Metálico</strong>, <strong>Cromático</strong> e{" "}
            <strong>Gema</strong> pertencem ao livro <strong>FTD</strong> (Fizban's Treasury of
            Dragons). Habilite o livro FTD na Etapa 1 ou no filtro de livros para exibi-los aqui.
          </div>
        )}

        {showSubraceFilters && (
          <search className="subrace-filters" aria-label="Filtrar sub-raças">
            <div className="subrace-chips" role="group" aria-label="Filtrar linhagem ou livro">
              <button
                type="button"
                className={`subrace-chip${effectiveSubFilter === "ALL" ? " active" : ""}`}
                data-subrace-filter="ALL"
                onClick={() => setSubraceFilter("ALL")}
              >
                Todos ({activeGroup.variants.length})
              </button>
              {categories.map((c) => (
                <button
                  key={c.label}
                  type="button"
                  className={`subrace-chip${effectiveSubFilter === c.label ? " active" : ""}`}
                  data-subrace-filter={c.label}
                  onClick={() => setSubraceFilter(c.label)}
                >
                  {c.label} ({c.count})
                </button>
              ))}
            </div>
            <input
              type="search"
              id="subrace-search"
              className="subrace-search-input"
              aria-label="Filtrar cor, sub-raça ou dano"
              placeholder="Filtrar cor, sub-raça ou dano..."
              value={subraceSearchInput}
              onChange={(e) => setSubraceSearchInput(e.target.value)}
            />
          </search>
        )}

        <div className="split-view">
          <div className="scroll-list">
            <div className="cards-grid" id="subrace-list">
              {filteredVariants.length === 0 ? (
                <p className="muted">Nenhuma sub-raça encontrada para esse filtro.</p>
              ) : (
                filteredVariants.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className={`select-card${activeChar.raceId === r.id ? " selected" : ""}`}
                    aria-pressed={activeChar.raceId === r.id}
                    data-select-race={r.id}
                    onClick={() => handleSelectSubrace(r.id)}
                  >
                    <div className="card-top">
                      <div className="card-title">{getSubraceLabel(r, activeGroup.key)}</div>
                      <BookBadge
                        source={r.source}
                        extraClass={r.source === "PHB" ? "badge-gold" : ""}
                      />
                    </div>
                    <div className="card-meta">
                      <div>
                        <strong>Bônus:</strong> {formatRaceBonusesText(r)}
                      </div>
                      <div>
                        <strong>Desloc.:</strong> {I.tSpeed(r.speedText)}{" "}
                        {r.darkvision > 0 && `• VE ${I.tSpeedNum(r.darkvision)}`}
                      </div>
                      {r.resist?.length > 0 && (
                        <div>
                          <strong>Resist.:</strong>{" "}
                          {r.resist.map((res) => I.tResistance(res)).join(", ")}
                        </div>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
          <div>{renderInspector()}</div>
        </div>
      </>
    );
  }

  return (
    <>
      {tabsHeader}
      <search className="filter-bar" aria-label="Filtrar raças">
        <input
          type="search"
          id="race-search"
          aria-label="Buscar raça ou sub-raça"
          placeholder="Buscar raça ou sub-raça (ex: Draconato, Metálico, Elfo, Drow)..."
          value={raceSearchInput}
          onChange={(e) => setRaceSearchInput(e.target.value)}
        />
        <select
          id="race-source-filter"
          aria-label="Filtrar livro de raças"
          value={raceSource}
          onChange={(e) => setRaceSource(e.target.value)}
        >
          <option value="ALL">Todos os livros ({allRaces.length} versões)</option>
          {sources.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </search>

      <div className="split-view">
        <div className="scroll-list">
          <div className="cards-grid" id="race-base-list">
            {filteredGroups.length === 0 ? (
              <p className="muted">Nenhuma raça encontrada para esse filtro.</p>
            ) : (
              filteredGroups.map((g) => {
                const first = g.variants[0];
                const isGroupSelected = selectedRaceBaseKey === g.key;
                const matchedVariants = searchQ
                  ? g.variants.filter(
                      (v) =>
                        normSearch(v.name).includes(searchQ) ||
                        normSearch(I.tRaceName(v)).includes(searchQ)
                    )
                  : [];
                const matchHint = matchedVariants.length
                  ? matchedVariants
                      .slice(0, 3)
                      .map((v) => `${getSubraceLabel(v, g.key)} (${v.source})`)
                      .join(", ") +
                    (matchedVariants.length > 3 ? ` +${matchedVariants.length - 3}` : "")
                  : "";

                return (
                  <button
                    key={g.key}
                    type="button"
                    className={`select-card${isGroupSelected ? " selected" : ""}`}
                    aria-pressed={isGroupSelected}
                    data-select-base-race={g.key}
                    onClick={() => handleSelectBaseRace(g.key)}
                  >
                    <div className="card-top">
                      <div className="card-title">{g.displayName}</div>
                      {g.variants.length > 1 ? (
                        <span className="badge badge-gold">{g.variants.length} opções</span>
                      ) : (
                        <BookBadge source={first.source} />
                      )}
                    </div>
                    <div className="card-meta">
                      <div>
                        <strong>Livros:</strong>{" "}
                        {g.sources.map((s, idx) => (
                          <Fragment key={s}>
                            {idx > 0 && ", "}
                            <BookTag source={s} />
                          </Fragment>
                        ))}
                      </div>
                      <div>
                        <strong>Desloc.:</strong> {I.tSpeed(first.speedText)}{" "}
                        {first.darkvision > 0 && `• VE ${I.tSpeedNum(first.darkvision)}`}
                      </div>
                      {matchHint && <div className="race-match-hint">Inclui: {matchHint}</div>}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
        <div>{renderInspector()}</div>
      </div>
    </>
  );
}
