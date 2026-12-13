import { useEffect, useMemo, useState } from "react";
import { useApp } from "../../context/AppContext";
import { isSpellsLoaded } from "../../data/catalog";
import * as R from "../../domain/rules";
import { normSearch } from "../../domain/wizardHelpers";
import * as I from "../../i18n";
import type { DerivedCharacter } from "../../types/dnd";
import { BookTag } from "../common/BookBadge";
import { InlineWarning } from "../common/InlineWarning";

function getSpellListClass(derived: DerivedCharacter): string {
  const clsName = derived.cls?.name || "";
  if (
    derived.subclass &&
    (derived.subclass.name.includes("Eldritch Knight") ||
      derived.subclass.name.includes("Arcane Trickster") ||
      derived.subclass.name.includes("Forja Arcana"))
  ) {
    return "Wizard";
  }
  if (derived.subclass && derived.subclass.name.includes("Profane Soul")) {
    return "Warlock";
  }
  if (clsName === "Runomante" || clsName === "Invocador") return "Wizard";
  if (clsName === "Mártir") return "Paladin";
  if (clsName === "Xamã") return "Druid";
  return clsName;
}

export function Step8Spells() {
  const { activeChar, derived, spellsLoaded, updateActiveChar } = useApp();

  const [spellSearchInput, setSpellSearchInput] = useState("");
  const [spellSearch, setSpellSearch] = useState("");
  const [spellLevel, setSpellLevel] = useState("ALL");
  const [spellSchool, setSpellSchool] = useState("ALL");
  const [spellClassOnly, setSpellClassOnly] = useState(true);
  const [spellVisibleLimit, setSpellVisibleLimit] = useState(60);
  const [expandedSpells, setExpandedSpells] = useState<Set<string>>(() => new Set());
  const [expandedSelectedSpells, setExpandedSelectedSpells] = useState<Set<string>>(() => new Set());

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

  const spellListClass = getSpellListClass(derived);

  const schools = useMemo(
    () => [...new Set(allSpells.map((s) => s.school).filter(Boolean))].sort(),
    [allSpells]
  );

  const allFiltered = useMemo(() => {
    const q = normSearch(spellSearch);
    return allSpells.filter((sp) => {
      if (spellClassOnly && spellListClass && !sp.classes.includes(spellListClass)) return false;
      if (spellLevel !== "ALL" && String(sp.level) !== String(spellLevel)) return false;
      if (spellSchool !== "ALL" && sp.school !== spellSchool) return false;
      if (q) {
        const spOut = I.tSpell(sp);
        if (!normSearch(sp.name).includes(q) && !normSearch(spOut.name).includes(q)) return false;
      }
      return true;
    });
  }, [allSpells, spellClassOnly, spellListClass, spellLevel, spellSchool, spellSearch]);

  if (!loaded) {
    return (
      <div className="panel">
        <p className="muted">Carregando grimório de magias...</p>
      </div>
    );
  }

  const sc = derived.spellcasting;
  const filtered = allFiltered.slice(0, spellVisibleLimit);
  const remainingCount = Math.max(0, allFiltered.length - filtered.length);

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
  const aboveMaxCircle = sc.enabled && selectedSpells.some((s) => s.level > sc.maxSpellLevel);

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
            <span className="badge badge-gold">
              CD {sc.saveDC} • Ataque{" "}
              {sc.attackBonus !== null ? R.formatMod(sc.attackBonus) : "-"} (
              {sc.ability
                ? R.ABILITY_LABELS[sc.ability]?.short || sc.ability.toUpperCase()
                : ""}
              )
            </span>
          ) : (
            <span className="badge">
              Classe não conjuradora (você ainda pode adicionar magias raciais/talentos)
            </span>
          )}
        </div>

        {sc.enabled && (
          <>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))",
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
                  {sc.spellsLimitLabel} (1º–{sc.maxSpellLevel || 1}º Círculo)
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
                message={`Há magia(s) acima do ${sc.maxSpellLevel}º círculo (o máximo disponível no nível ${activeChar.level}).`}
              />
            )}
          </>
        )}
      </div>

      <div className="split-view">
        <div className="panel">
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

          {spellListClass && (
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                marginBottom: "12px",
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
                Mostrar apenas magias da lista de <strong>{spellListClass}</strong>
              </span>
            </label>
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
                        <div style={{ display: "flex", gap: "6px" }}>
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

        <div className="detail-box">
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
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: "6px",
                          }}
                        >
                          <span>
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
                          <div style={{ display: "flex", gap: "4px", flexShrink: 0 }}>
                            <button
                              type="button"
                              className={`btn btn-sm ${isBonus ? "btn-primary" : "btn-secondary"}`}
                              style={{ padding: "2px 7px" }}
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
                              style={{ padding: "2px 7px" }}
                              data-toggle-selected-spell-desc={s.id}
                              onClick={() => toggleSet(setExpandedSelectedSpells, s.id)}
                            >
                              {expanded ? "Ocultar" : "Detalhes"}
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              style={{ padding: "2px 7px" }}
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
