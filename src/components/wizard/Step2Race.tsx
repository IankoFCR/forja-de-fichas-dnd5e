import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "../../context/AppContext";
import {
  buildDefaultSelectedAncestryTraits,
  buildDefaultSelectedCultureTraits,
} from "../../domain/ancestryCulture";
import * as R from "../../domain/rules";
import { createDefaultAncestryCultureConfig } from "../../domain/state";
import {
  formatRaceBonusesText,
  formatRaceLanguagesText,
  formatRaceProficienciesText,
  formatRaceSkillsText,
  getRaceBaseKey,
  getSubraceCardHighlights,
  getSubraceCategory,
  getSubraceLabel,
  groupRacesByBase,
  normSearch,
  partitionRaceTraits,
  pickRandomItem,
  pickRandomRaceFromGroups,
} from "../../domain/wizardHelpers";
import * as I from "../../i18n";
import type { Race } from "../../types/dnd";
import { BookBadge, BookTag } from "../common/BookBadge";
import { AncestryCulturePanel } from "./AncestryCulturePanel";
import { RaceChoicesSection } from "./RaceChoicesSection";

export function Step2Race() {
  const { activeChar, derived, updateActiveChar, showToast } = useApp();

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
  const listTopRef = useRef<HTMLDivElement>(null);
  const inspectorRef = useRef<HTMLDivElement>(null);

  const scrollOnMobileTo = (el: HTMLElement | null) => {
    if (typeof window === "undefined" || !el || window.innerWidth > 1024) return;
    if (typeof el.scrollIntoView !== "function") return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  };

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
        raceFeatChoice: null,
        raceSizeChoice: "",
        raceCantripChoice: "",
        raceToolChoice: "",
        tashaPicks: { plus2: "", plus1a: "", plus1b: "", plus1c: "" },
      }));
    }
    setRaceTab(group.variants.length > 1 ? "subrace" : "base");
    if (group.variants.length === 1 && typeof window !== "undefined") {
      window.requestAnimationFrame(() => scrollOnMobileTo(inspectorRef.current));
    }
  };

  const handleSelectSubrace = (raceId: string) => {
    updateActiveChar((prev) => ({
      ...prev,
      raceId,
      raceChoiceBonuses: [],
      raceSkillChoices: [],
      raceFeatChoice: null,
      raceSizeChoice: "",
      raceCantripChoice: "",
      raceToolChoice: "",
      tashaPicks: { plus2: "", plus1a: "", plus1b: "", plus1c: "" },
    }));
    if (typeof window !== "undefined") {
      window.requestAnimationFrame(() => scrollOnMobileTo(inspectorRef.current));
    }
  };

  const handleRandomRace = () => {
    const picked = pickRandomRaceFromGroups(filteredGroups, searchQ);
    if (!picked) return;
    setSelectedBaseRace(picked.group.key);
    setSubraceFilter("ALL");
    setSubraceSearchInput("");
    setSubraceSearch("");
    handleSelectSubrace(picked.race.id);
    showToast(`Raça sorteada: ${I.tRaceName(picked.race)}`);
  };

  const handleRandomSubrace = (variants: Race[], baseKey: string) => {
    const picked = pickRandomItem(variants);
    if (!picked) return;
    handleSelectSubrace(picked.id);
    showToast(`Sub-raça sorteada: ${getSubraceLabel(picked, baseKey)}`);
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

    const hasSizeChoice = Array.isArray(selectedRace.size) && selectedRace.size.length > 1;
    const sizeBadgeText = hasSizeChoice
      ? I.tSize([derived.size])
      : I.tSize(selectedRace.size);
    const fullDisplay = I.tRaceName(selectedRace);
    const baseDisplay = I.tRaceBaseName(selectedRace);
    const subraceLabel = getSubraceLabel(selectedRace);
    const isSubraceView =
      Boolean(subraceLabel) &&
      subraceLabel !== "Padrão" &&
      subraceLabel !== "Standard" &&
      normSearch(fullDisplay) !== normSearch(baseDisplay);

    const bonusesText = formatRaceBonusesText(selectedRace);
    const languagesText = formatRaceLanguagesText(selectedRace);
    const skillsText = formatRaceSkillsText(selectedRace);
    const profsText = formatRaceProficienciesText(selectedRace);
    const hasMetaSummary = Boolean(
      languagesText || skillsText || profsText.armor || profsText.weapons
    );

    const { allTraits, baseTraits, subraceTraits, hasOriginSplit } =
      partitionRaceTraits(selectedRace);

    return (
      <div className="detail-box" data-race-inspector={selectedRace.id}>
        <div className="mobile-inspector-actions">
          <button
            type="button"
            className="btn btn-sm btn-secondary mobile-back-to-list"
            onClick={() => scrollOnMobileTo(listTopRef.current)}
          >
            ↑ Voltar à lista
          </button>
        </div>
        <div className="card-top" style={{ marginBottom: isSubraceView ? "4px" : "8px" }}>
          <h3>{fullDisplay}</h3>
          <BookBadge source={selectedRace.source} extraClass="badge-gold" />
        </div>
        {isSubraceView && (
          <div className="race-inspector-subtitle" data-race-origin-summary="true">
            <span>
              Raça base: <strong>{baseDisplay}</strong>
            </span>
            <span aria-hidden="true">•</span>
            <span>
              Sub-raça / Variante: <strong>{subraceLabel}</strong>
            </span>
          </div>
        )}
        <div className="race-inspector-badges">
          <span className="badge badge-gold">Bônus: {bonusesText}</span>
          <span className="badge">Tamanho: {sizeBadgeText}</span>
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

        {hasMetaSummary && (
          <div className="race-summary-meta" data-race-summary-meta="true">
            {languagesText && (
              <div>
                <strong>Idiomas:</strong> {languagesText}
              </div>
            )}
            {skillsText && (
              <div>
                <strong>Perícias:</strong> {skillsText}
              </div>
            )}
            {profsText.armor && (
              <div>
                <strong>Armaduras:</strong> {profsText.armor}
              </div>
            )}
            {profsText.weapons && (
              <div>
                <strong>Armas:</strong> {profsText.weapons}
              </div>
            )}
          </div>
        )}

        <RaceChoicesSection selectedRace={selectedRace} />

        {hasOriginSplit ? (
          <>
            <section className="race-trait-group" data-trait-group="base">
              <div className="race-trait-group-header">
                <span className="race-trait-group-title">
                  Traços da Raça Base{" "}
                  <span className="muted">({baseDisplay})</span>
                </span>
                <span className="badge">{baseTraits.length}</span>
              </div>
              {baseTraits.map((tr, i) => {
                const trOut = I.tRaceTrait(tr);
                return (
                  <div className="trait-item" key={`base-${tr.name}-${i}`}>
                    <h4>{trOut.name}</h4>
                    <div className="trait-text">{trOut.text}</div>
                  </div>
                );
              })}
            </section>

            <section
              className="race-trait-group race-trait-group-subrace"
              data-trait-group="subrace"
            >
              <div className="race-trait-group-header">
                <span className="race-trait-group-title">
                  Traços da Sub-raça / Variante{" "}
                  <span className="muted">({subraceLabel})</span>
                </span>
                <span className="badge badge-gold">{subraceTraits.length}</span>
              </div>
              {subraceTraits.map((tr, i) => {
                const trOut = I.tRaceTrait(tr);
                return (
                  <div className="trait-item trait-item-subrace" key={`sub-${tr.name}-${i}`}>
                    <h4>{trOut.name}</h4>
                    <div className="trait-text">{trOut.text}</div>
                  </div>
                );
              })}
            </section>
          </>
        ) : (
          allTraits.map((tr, i) => {
            const trOut = I.tRaceTrait(tr);
            return (
              <div className="trait-item" key={`${tr.name}-${i}`}>
                <h4>{trOut.name}</h4>
                <div className="trait-text">{trOut.text}</div>
              </div>
            );
          })
        )}
      </div>
    );
  };

  const isAncestryCultureMode = Boolean(activeChar.ancestryCulture?.enabled);

  const handleSwitchMode = (useAncestryCulture: boolean) => {
    updateActiveChar((prev) => {
      if (!useAncestryCulture) {
        return prev.ancestryCulture
          ? { ...prev, ancestryCulture: { ...prev.ancestryCulture, enabled: false } }
          : prev;
      }
      const existing = prev.ancestryCulture;
      if (existing && (existing.primaryAncestryId || existing.cultureRaceId)) {
        return { ...prev, ancestryCulture: { ...existing, enabled: true } };
      }
      const fallbackRace = R.getRaceById(prev.raceId) || allRaces[0] || null;
      const nextCfg = createDefaultAncestryCultureConfig({
        enabled: true,
        isMixed: false,
        primaryAncestryId: fallbackRace?.id || "",
        cultureRaceId: fallbackRace?.id || "",
        abilitySource: "flexible",
        selectedAncestryTraits: buildDefaultSelectedAncestryTraits(fallbackRace, null, false),
        selectedCultureTraits: buildDefaultSelectedCultureTraits(fallbackRace),
      });
      return { ...prev, ancestryCulture: nextCfg };
    });
  };

  const modeHeader = (
    <div className="race-mode-bar">
      <div className="tabs" role="tablist" aria-label="Modo de criação racial" style={{ marginBottom: 0 }}>
        <button
          type="button"
          role="tab"
          aria-selected={!isAncestryCultureMode}
          className={`tab-btn${!isAncestryCultureMode ? " active" : ""}`}
          data-race-mode="traditional"
          onClick={() => handleSwitchMode(false)}
        >
          Raça Tradicional
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={isAncestryCultureMode}
          className={`tab-btn${isAncestryCultureMode ? " active" : ""}`}
          data-race-mode="ancestry-culture"
          onClick={() => handleSwitchMode(true)}
        >
          Ancestralidade &amp; Cultura / Mestiço
        </button>
      </div>
      <span className="muted" style={{ fontSize: "12px" }}>
        {isAncestryCultureMode
          ? "Combine traços biológicos (única ou A + B) com uma cultura de criação."
          : "Seleção clássica de raça/sub-raça (inclui Tasha e Custom Lineage)."}
      </span>
    </div>
  );

  if (isAncestryCultureMode) {
    return (
      <>
        {modeHeader}
        <AncestryCulturePanel allRaces={allRaces} />
      </>
    );
  }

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
        {modeHeader}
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
          <button
            type="button"
            id="btn-random-subrace"
            className="btn btn-secondary btn-sm"
            disabled={filteredVariants.length === 0}
            aria-label={`Sortear sub-raça de ${activeGroup.displayName}`}
            onClick={() => handleRandomSubrace(filteredVariants, activeGroup.key)}
          >
            🎲 Sortear Sub-raça
          </button>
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

        <div ref={listTopRef} />
        {selectedRace && (
          <div className="mobile-inspector-jump">
            <span className="mobile-inspector-jump-label">
              Selecionada: <strong>{I.tRaceName(selectedRace)}</strong>
            </span>
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={() => scrollOnMobileTo(inspectorRef.current)}
            >
              Ver detalhes ↓
            </button>
          </div>
        )}
        <div className="split-view">
          <div className="scroll-list">
            <div className="cards-grid" id="subrace-list">
              {filteredVariants.length === 0 ? (
                <p className="muted">Nenhuma sub-raça encontrada para esse filtro.</p>
              ) : (
                filteredVariants.map((r) => {
                  const highlights = getSubraceCardHighlights(r, 3);
                  const langSummary = formatRaceLanguagesText(r);
                  const profsSummary = formatRaceProficienciesText(r);
                  const profParts = [profsSummary.armor, profsSummary.weapons].filter(Boolean);
                  return (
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
                        {langSummary && (
                          <div>
                            <strong>Idiomas:</strong> {langSummary}
                          </div>
                        )}
                        {profParts.length > 0 && (
                          <div>
                            <strong>Prof.:</strong> {profParts.join(" • ")}
                          </div>
                        )}
                        {highlights.names.length > 0 && (
                          <div className="subrace-card-traits">
                            <strong>Sub-raça:</strong>{" "}
                            {highlights.names.join(", ")}
                            {highlights.extraCount > 0 ? ` +${highlights.extraCount}` : ""}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
          <div ref={inspectorRef}>{renderInspector()}</div>
        </div>
      </>
    );
  }

  return (
    <>
      {modeHeader}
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
        <button
          type="button"
          id="btn-random-race"
          className="btn btn-secondary"
          disabled={filteredGroups.length === 0}
          aria-label="Sortear raça aleatoriamente"
          onClick={handleRandomRace}
        >
          🎲 Aleatório
        </button>
      </search>

      <div ref={listTopRef} />
      {selectedRace && (
        <div className="mobile-inspector-jump">
          <span className="mobile-inspector-jump-label">
            Selecionada: <strong>{I.tRaceName(selectedRace)}</strong>
          </span>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={() => scrollOnMobileTo(inspectorRef.current)}
          >
            Ver detalhes ↓
          </button>
        </div>
      )}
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
        <div ref={inspectorRef}>{renderInspector()}</div>
      </div>
    </>
  );
}
