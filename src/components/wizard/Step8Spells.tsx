import { useEffect, useMemo, useState } from "react";
import { useApp } from "../../context/AppContext";
import { isSpellsLoaded } from "../../data/catalog";
import * as R from "../../domain/rules";
import { normSearch } from "../../domain/wizardHelpers";
import * as I from "../../i18n";
import { BookTag } from "../common/BookBadge";
import { InlineWarning } from "../common/InlineWarning";

export function Step8Spells() {
  const { activeChar, derived, spellsLoaded, updateActiveChar } = useApp();

  const [spellSearchInput, setSpellSearchInput] = useState("");
  const [spellSearch, setSpellSearch] = useState("");
  const [spellLevel, setSpellLevel] = useState("ALL");
  const [spellSchool, setSpellSchool] = useState("ALL");
  const [spellClassOnly, setSpellClassOnly] = useState(true);
  const [spellCasterFilter, setSpellCasterFilter] = useState("ALL");
  const [spellVisibleLimit, setSpellVisibleLimit] = useState(60);
  const [expandedSpells, setExpandedSpells] = useState<Set<string>>(() => new Set());
  const [expandedSelectedSpells, setExpandedSelectedSpells] = useState<Set<string>>(() => new Set());
  const [mobilePane, setMobilePane] = useState<"catalog" | "selected">("catalog");

  useEffect(() => {
    const t = setTimeout(() => {
      setSpellSearch(spellSearchInput);
      setSpellVisibleLimit(60);
    }, 150);
    return () => clearTimeout(t);
  }, [spellSearchInput]);

  const loaded = spellsLoaded || isSpellsLoaded();

  const allSpells = useMemo(
    () =>
      R.getData().spells.filter((sp) =>
        R.matchesSourceFilter(sp, activeChar.sourceFilter)
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeChar.sourceFilter, loaded]
  );

  const sc = derived.spellcasting;
  const casters = sc.casters || [];
  const spellListClasses = useMemo(() => {
    if (casters.length > 0) {
      return [...new Set(casters.map((c) => c.spellListClass).filter(Boolean))];
    }
    if (derived.cls?.name) {
      return [R.getSpellListClassName(derived.cls.name, derived.subclass?.name)];
    }
    return [];
  }, [casters, derived.cls, derived.subclass]);

  const schools = useMemo(
    () => [...new Set(allSpells.map((s) => s.school).filter(Boolean))].sort(),
    [allSpells]
  );

  const allFiltered = useMemo(() => {
    const q = normSearch(spellSearch);
    const activeLists =
      spellCasterFilter !== "ALL" && spellListClasses.includes(spellCasterFilter)
        ? [spellCasterFilter]
        : spellListClasses;
    return allSpells.filter((sp) => {
      if (spellClassOnly && activeLists.length > 0 && !activeLists.some((c) => sp.classes.includes(c))) {
        return false;
      }
      if (spellLevel !== "ALL" && String(sp.level) !== String(spellLevel)) return false;
      if (spellSchool !== "ALL" && sp.school !== spellSchool) return false;
      if (q) {
        const spOut = I.tSpell(sp);
        if (!normSearch(sp.name).includes(q) && !normSearch(spOut.name).includes(q)) return false;
      }
      return true;
    });
  }, [allSpells, spellClassOnly, spellCasterFilter, spellListClasses, spellLevel, spellSchool, spellSearch]);

  if (!loaded) {
    return (
      <div className="panel">
        <p className="muted">Carregando grimório de magias...</p>
      </div>
    );
  }

  const filtered = allFiltered.slice(0, spellVisibleLimit);
  const remainingCount = Math.max(0, allFiltered.length - filtered.length);
  const maxPreparableLevel =
    casters.length > 0
      ? Math.max(...casters.map((c) => c.maxClassSpellLevel))
      : sc.maxSpellLevel;

  const selectedSet = new Set(activeChar.spells || []);
  const bonusSet = new Set(activeChar.bonusSpells || []);
  const selectedSpells = allSpells.filter((s) => selectedSet.has(s.id));
  const selectedCantrips = selectedSpells.filter(
    (s) => s.level === 0 && !bonusSet.has(s.id)
  ).length;
  const selectedLeveled = selectedSpells.filter(
    (s) => s.level > 0 && !bonusSet.has(s.id)
  ).length;
  const bonusCantrips = selectedSpells.filter(
    (s) => s.level === 0 && bonusSet.has(s.id)
  ).length;
  const bonusLeveled = selectedSpells.filter(
    (s) => s.level > 0 && bonusSet.has(s.id)
  ).length;

  const overCantrips = sc.enabled && selectedCantrips > sc.cantripsLimit;
  const overSpells = sc.enabled && sc.spellsLimit > 0 && selectedLeveled > sc.spellsLimit;
  const aboveMaxCircle = sc.enabled && selectedSpells.some((s) => s.level > maxPreparableLevel);

  const toggleSet = (setter: React.Dispatch<React.SetStateAction<Set<string>>>, id: string) => {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSpell = (id: string) => {
    updateActiveChar((prev) => {
      const list = prev.spells || [];
      if (list.includes(id)) {
        return {
          ...prev,
          spells: list.filter((x) => x !== id),
          bonusSpells: (prev.bonusSpells || []).filter((x) => x !== id),
        };
      }
      return {
        ...prev,
        spells: [...list, id],
      };
    });
  };

  const toggleBonusSpell = (id: string) => {
    updateActiveChar((prev) => {
      const bonus = prev.bonusSpells || [];
      return {
        ...prev,
        bonusSpells: bonus.includes(id) ? bonus.filter((x) => x !== id) : [...bonus, id],
      };
    });
  };

  return (
    <>
      <div className="panel">
        <div className="panel-title">
          <span>Conjuração &amp; Limites</span>
          {sc.enabled ? (
            casters.length > 1 ? (
              <span className="badge badge-gold">
                Multiclasse ({casters.length} classes conjuradoras)
              </span>
            ) : (
              <span className="badge badge-gold">
                CD {sc.saveDC} • Ataque{" "}
                {sc.attackBonus !== null ? R.formatMod(sc.attackBonus) : "-"} (
                {sc.ability
                  ? R.ABILITY_LABELS[sc.ability]?.short || sc.ability.toUpperCase()
                  : ""}
                )
              </span>
            )
          ) : (
            <span className="badge">
              Classe não conjuradora (você ainda pode adicionar magias raciais/talentos)
            </span>
          )}
        </div>

        {sc.enabled && (
          <>
            {casters.length > 1 && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit,minmax(min(100%, 220px),1fr))",
                  gap: "8px",
                  marginBottom: "10px",
                }}
              >
                {casters.map((c) => {
                  const clsObj = R.getClassById(c.classId);
                  return (
                    <div
                      key={c.classId}
                      style={{
                        background: "var(--bg-input)",
                        border: "1px solid var(--border-subtle)",
                        borderRadius: "var(--radius-sm)",
                        padding: "8px 10px",
                        fontSize: "12px",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", gap: "6px", marginBottom: "4px" }}>
                        <strong>
                          {clsObj ? I.tClassName(clsObj) : c.className} Nv.{c.classLevel}
                        </strong>
                        <span className="badge badge-gold">
                          {R.ABILITY_LABELS[c.ability]?.short || c.ability.toUpperCase()}
                        </span>
                      </div>
                      <div className="text-secondary">
                        CD <strong>{c.saveDC}</strong> • Ataque{" "}
                        <strong>{R.formatMod(c.attackBonus)}</strong>
                      </div>
                      <div className="muted" style={{ fontSize: "11px", marginTop: "2px" }}>
                        Truques: {c.cantripsLimit} • {c.spellsLimitLabel}: {c.spellsLimit}
                        {c.maxClassSpellLevel > 0 ? ` (até ${c.maxClassSpellLevel}º)` : ""}
                        {c.spellbookLimit > 0 ? ` • Grimório: ${c.spellbookLimit}` : ""}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit,minmax(min(100%, 200px),1fr))",
                gap: "10px",
                marginBottom: "10px",
              }}
            >
              <div className="summary-stat" style={{ textAlign: "left", padding: "10px 12px" }}>
                <div className="lbl">Limite de Truques (Cantrips)</div>
                <div
                  className="val"
                  style={{
                    color: overCantrips
                      ? "var(--accent-crimson)"
                      : selectedCantrips === sc.cantripsLimit && sc.cantripsLimit > 0
                        ? "var(--accent-emerald)"
                        : "var(--accent-gold)",
                  }}
                >
                  {selectedCantrips} / {sc.cantripsLimit}
                </div>
                {bonusCantrips > 0 && (
                  <div className="muted" style={{ fontSize: "11px", marginTop: "2px" }}>
                    +{bonusCantrips} bônus (fora do limite)
                  </div>
                )}
              </div>

              <div className="summary-stat" style={{ textAlign: "left", padding: "10px 12px" }}>
                <div className="lbl">
                  {sc.spellsLimitLabel} (1º–{maxPreparableLevel || 1}º Círculo)
                </div>
                <div
                  className="val"
                  style={{
                    color: overSpells
                      ? "var(--accent-crimson)"
                      : selectedLeveled === sc.spellsLimit && sc.spellsLimit > 0
                        ? "var(--accent-emerald)"
                        : "var(--accent-gold)",
                  }}
                >
                  {selectedLeveled} / {sc.spellsLimit}
                </div>
                {bonusLeveled > 0 && (
                  <div className="muted" style={{ fontSize: "11px", marginTop: "2px" }}>
                    +{bonusLeveled} bônus/sempre preparada(s) — fora do limite
                  </div>
                )}
                {sc.spellbookLimit > 0 && (
                  <div className="muted" style={{ fontSize: "11px", marginTop: "2px" }}>
                    Grimório (Wizard): até {sc.spellbookLimit} magias
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {sc.pact && (
                <span className="badge badge-blue">
                  Pact Magic: {sc.pact.slots} espaço(s) de Nível {sc.pact.slotLevel}
                </span>
              )}
              {sc.slots.map((cnt, idx) =>
                cnt > 0 ? (
                  <span key={idx} className="badge">
                    Nível {idx + 1}: {cnt} espaço(s)
                  </span>
                ) : null
              )}
            </div>

            {sc.isMulticlass && sc.maxSpellLevel > maxPreparableLevel && (
              <p className="muted" style={{ fontSize: "11.5px", marginTop: "8px", marginBottom: 0 }}>
                Conjuração multiclasse (PHB p. 164): você possui espaços até o {sc.maxSpellLevel}º
                círculo para conjurar magias em níveis superiores, mas cada classe prepara/conhece
                magias apenas até seu próprio círculo máximo ({maxPreparableLevel}º).
              </p>
            )}

            {overCantrips && (
              <InlineWarning
                message={`Você selecionou ${selectedCantrips} truques, acima do limite de ${sc.cantripsLimit} para este nível.`}
              />
            )}
            {overSpells && (
              <InlineWarning
                message={`Você selecionou ${selectedLeveled} magias, acima do limite de ${sc.spellsLimit} (${sc.spellsLimitLabel.toLowerCase()}) para este nível.`}
              />
            )}
            {aboveMaxCircle && (
              <InlineWarning
                amber
                message={`Há magia(s) acima do ${maxPreparableLevel}º círculo (o máximo preparável/conhecido pelas classes atuais).`}
              />
            )}
          </>
        )}
      </div>

      <div className="tabs mobile-split-tabs" role="tablist" aria-label="Alternar entre Grimório e Magias Selecionadas">
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === "catalog"}
          className={`tab-btn${mobilePane === "catalog" ? " active" : ""}`}
          data-spells-pane-tab="catalog"
          onClick={() => setMobilePane("catalog")}
        >
          Grimório <span className="badge" style={{ marginLeft: "6px" }}>{allFiltered.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === "selected"}
          className={`tab-btn${mobilePane === "selected" ? " active" : ""}`}
          data-spells-pane-tab="selected"
          onClick={() => setMobilePane("selected")}
        >
          Selecionadas <span className="badge badge-gold" style={{ marginLeft: "6px" }}>{selectedSpells.length}</span>
        </button>
      </div>

      <div className="split-view mobile-tabbed-split" data-mobile-pane={mobilePane}>
        <div className="panel" data-pane="catalog">
          <div className="panel-title" id="spell-catalog-title">
            Grimório / Catálogo ({filtered.length} de {allFiltered.length})
          </div>

          <search className="filter-bar" aria-label="Filtrar magias">
            <input
              type="search"
              id="spell-search"
              aria-label="Buscar magia"
              placeholder="Buscar magia (ex: Fireball, Shield, Cure Wounds)..."
              value={spellSearchInput}
              onChange={(e) => setSpellSearchInput(e.target.value)}
            />
            <select
              id="spell-level-filter"
              aria-label="Filtrar círculo da magia"
              value={spellLevel}
              onChange={(e) => {
                setSpellLevel(e.target.value);
                setSpellVisibleLimit(60);
              }}
            >
              <option value="ALL">Todos os círculos</option>
              <option value="0">Truque (0)</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((l) => (
                <option key={l} value={String(l)}>
                  {l}º Círculo
                </option>
              ))}
            </select>
            <select
              id="spell-school-filter"
              aria-label="Filtrar escola de magia"
              value={spellSchool}
              onChange={(e) => {
                setSpellSchool(e.target.value);
                setSpellVisibleLimit(60);
              }}
            >
              <option value="ALL">Todas escolas</option>
              {schools.map((sch) => (
                <option key={sch} value={sch}>
                  {I.tSpellSchool(sch)}
                </option>
              ))}
            </select>
          </search>

          {spellListClasses.length > 0 && (
            <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap", marginBottom: "12px" }}>
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  cursor: "pointer",
                  fontSize: "12.5px",
                }}
              >
                <input
                  type="checkbox"
                  id="spell-class-only"
                  checked={spellClassOnly}
                  style={{ width: "auto" }}
                  onChange={(e) => {
                    setSpellClassOnly(e.target.checked);
                    setSpellVisibleLimit(60);
                  }}
                />
                <span>
                  Mostrar apenas magias da lista de{" "}
                  <strong>{spellListClasses.join(" / ")}</strong>
                </span>
              </label>
              {spellClassOnly && spellListClasses.length > 1 && (
                <select
                  id="spell-caster-class-filter"
                  aria-label="Filtrar lista por classe conjuradora"
                  style={{ width: "auto", minWidth: "150px" }}
                  value={spellCasterFilter}
                  onChange={(e) => {
                    setSpellCasterFilter(e.target.value);
                    setSpellVisibleLimit(60);
                  }}
                >
                  <option value="ALL">Todas ({spellListClasses.join(" + ")})</option>
                  {spellListClasses.map((clName) => (
                    <option key={clName} value={clName}>
                      Apenas {clName}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          <div id="spell-catalog-section">
            <div className="scroll-list" id="step8-spell-list" style={{ maxHeight: "480px" }}>
              {filtered.length === 0 ? (
                <p className="muted">Nenhuma magia encontrada para esse filtro.</p>
              ) : (
                filtered.map((sp) => {
                  const isSelected = selectedSet.has(sp.id);
                  const expanded = expandedSpells.has(sp.id);
                  const spOut = I.tSpell(sp);
                  return (
                    <div
                      key={sp.id}
                      className={`spell-card${isSelected ? " selected" : ""}`}
                    >
                      <div className="spell-header">
                        <div>
                          <strong>{spOut.name}</strong>
                          <span className="badge" style={{ marginLeft: "6px" }}>
                            {sp.level === 0 ? "Truque" : `${sp.level}º`} • {spOut.school}
                          </span>
                          {sp.concentration && <span className="badge badge-blue">C</span>}
                          {sp.ritual && <span className="badge badge-green">R</span>}
                          <div className="muted" style={{ fontSize: "11px", marginTop: "2px" }}>
                            {spOut.time} • {spOut.range} • <BookTag source={sp.source} />
                          </div>
                        </div>
                        <div className="spell-card-actions">
                          <button
                            type="button"
                            className="btn btn-sm btn-secondary"
                            data-toggle-spell-desc={sp.id}
                            onClick={() => toggleSet(setExpandedSpells, sp.id)}
                          >
                            {expanded ? "Ocultar" : "Detalhes"}
                          </button>
                          <button
                            type="button"
                            className={`btn btn-sm ${isSelected ? "btn-danger" : "btn-primary"}`}
                            data-toggle-spell={sp.id}
                            onClick={() => toggleSpell(sp.id)}
                          >
                            {isSelected ? "Remover" : "+ Adicionar"}
                          </button>
                        </div>
                      </div>
                      {expanded && (
                        <div className="spell-desc">
                          <div>
                            <strong>Componentes:</strong> {spOut.components || "-"} |{" "}
                            <strong>Duração:</strong> {spOut.duration}
                          </div>
                          <div style={{ marginTop: "6px" }}>{spOut.description}</div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {remainingCount > 0 && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "8px",
                  flexWrap: "wrap",
                  marginTop: "10px",
                  paddingTop: "10px",
                  borderTop: "1px solid var(--border-subtle)",
                }}
              >
                <span className="muted" style={{ fontSize: "12px" }}>
                  Exibindo {filtered.length} de {allFiltered.length} magias.
                </span>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    id="btn-load-more-spells"
                    onClick={() => setSpellVisibleLimit((prev) => prev + 60)}
                  >
                    + Carregar mais {Math.min(60, remainingCount)} ({remainingCount} restantes)
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    id="btn-show-all-spells"
                    onClick={() => setSpellVisibleLimit(Number.POSITIVE_INFINITY)}
                  >
                    Mostrar todas
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="detail-box" data-pane="selected">
          <div className="panel-title">Magias Selecionadas ({selectedSpells.length})</div>
          {selectedSpells.length === 0 ? (
            <p className="muted">Nenhuma magia adicionada ainda.</p>
          ) : (
            [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => {
              const grp = selectedSpells.filter((s) => s.level === lvl);
              if (!grp.length) return null;
              return (
                <div className="trait-item" key={lvl}>
                  <h4>
                    {lvl === 0 ? "Truques (Cantrips)" : `${lvl}º Círculo`} ({grp.length})
                  </h4>
                  {grp.map((s) => {
                    const spOut = I.tSpell(s);
                    const expanded = expandedSelectedSpells.has(s.id);
                    const isBonus = bonusSet.has(s.id);
                    return (
                      <div
                        className="selected-spell-item"
                        key={s.id}
                        style={{ padding: "4px 0", fontSize: "12.5px" }}
                      >
                        <div className="selected-spell-row">
                          <span className="selected-spell-name">
                            {spOut.name}{" "}
                            {s.concentration && <span className="muted">(C)</span>}
                            {s.ritual && <span className="muted">(R)</span>}
                            {isBonus && (
                              <span
                                className="badge badge-gold"
                                style={{
                                  marginLeft: "4px",
                                  fontSize: "10px",
                                  padding: "1px 6px",
                                }}
                              >
                                Bônus
                              </span>
                            )}
                          </span>
                          <div className="selected-spell-actions">
                            <button
                              type="button"
                              className={`btn btn-sm ${isBonus ? "btn-primary" : "btn-secondary"}`}
                              aria-pressed={isBonus}
                              title="Marcar como magia bônus / sempre preparada (fora do limite)"
                              data-toggle-bonus-spell={s.id}
                              onClick={() => toggleBonusSpell(s.id)}
                            >
                              {isBonus ? "★ Bônus" : "Bônus"}
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-secondary"
                              data-toggle-selected-spell-desc={s.id}
                              onClick={() => toggleSet(setExpandedSelectedSpells, s.id)}
                            >
                              {expanded ? "Ocultar" : "Detalhes"}
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              aria-label={`Remover ${spOut.name}`}
                              data-toggle-spell={s.id}
                              onClick={() => toggleSpell(s.id)}
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                        {expanded && (
                          <div className="spell-desc" style={{ marginTop: "4px" }}>
                            <div className="muted" style={{ fontSize: "11px" }}>
                              {spOut.school} • {spOut.time} • {spOut.range}
                            </div>
                            <div>
                              <strong>Componentes:</strong> {spOut.components || "-"} |{" "}
                              <strong>Duração:</strong> {spOut.duration}
                            </div>
                            <div style={{ marginTop: "4px" }}>{spOut.description}</div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>
      </div>
    </>
  );
}
