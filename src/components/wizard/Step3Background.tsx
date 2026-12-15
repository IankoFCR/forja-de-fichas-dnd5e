import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "../../context/AppContext";
import * as R from "../../domain/rules";
import { getCharacterClasses } from "../../domain/state";
import { normSearch, pickRandomItem } from "../../domain/wizardHelpers";
import * as I from "../../i18n";
import type { Background, Character } from "../../types/dnd";
import { BookBadge } from "../common/BookBadge";

function skillLabelPt(key: string): string {
  return R.SKILLS.find((s) => s.key === key.toLowerCase())?.pt || key;
}

export function applyBackgroundSelection(
  prev: Character,
  bg: Background
): { nextChar: Character; removedSkills: string[] } {
  const bgSkillSet = new Set((bg.skills?.fixed || []).map((s) => s.toLowerCase()));
  const removed = new Set<string>();

  const nextPrimarySkills = (prev.skillProficiencies || []).filter((sk) => {
    if (bgSkillSet.has(sk.toLowerCase())) {
      removed.add(sk.toLowerCase());
      return false;
    }
    return true;
  });

  const nextClasses = Array.isArray(prev.classes)
    ? prev.classes.map((entry) => {
        if (!Array.isArray(entry.skillProficiencies) || entry.skillProficiencies.length === 0) {
          return entry;
        }
        const filteredSkills = entry.skillProficiencies.filter((sk) => {
          if (bgSkillSet.has(sk.toLowerCase())) {
            removed.add(sk.toLowerCase());
            return false;
          }
          return true;
        });
        return filteredSkills.length === entry.skillProficiencies.length
          ? entry
          : { ...entry, skillProficiencies: filteredSkills };
      })
    : prev.classes;

  return {
    nextChar: {
      ...prev,
      backgroundId: bg.id,
      skillProficiencies: nextPrimarySkills,
      classes: nextClasses,
    },
    removedSkills: [...removed],
  };
}

export function Step3Background() {
  const { activeChar, derived, updateActiveChar, showToast } = useApp();
  const [bgSearchInput, setBgSearchInput] = useState("");
  const [bgSearch, setBgSearch] = useState("");
  const [bgSource, setBgSource] = useState("ALL");
  const [clearedClassSkills, setClearedClassSkills] = useState<string[]>([]);
  const listTopRef = useRef<HTMLDivElement>(null);
  const inspectorRef = useRef<HTMLDivElement>(null);

  const scrollOnMobileTo = (el: HTMLElement | null) => {
    if (typeof window === "undefined" || !el || window.innerWidth > 1024) return;
    if (typeof el.scrollIntoView !== "function") return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  };

  useEffect(() => {
    const t = setTimeout(() => setBgSearch(bgSearchInput), 150);
    return () => clearTimeout(t);
  }, [bgSearchInput]);

  useEffect(() => {
    setClearedClassSkills([]);
  }, [activeChar.id]);

  const allBgs = useMemo(
    () => R.getData().backgrounds.filter((b) => R.matchesSourceFilter(b, activeChar.sourceFilter)),
    [activeChar.sourceFilter]
  );

  const sources = useMemo(
    () => [...new Set(allBgs.map((b) => b.source))].sort(),
    [allBgs]
  );

  const filtered = useMemo(() => {
    const q = normSearch(bgSearch);
    return allBgs.filter((b) => {
      if (bgSource !== "ALL" && b.source !== bgSource) return false;
      if (q && !normSearch(b.name).includes(q) && !normSearch(I.tBgName(b)).includes(q)) {
        return false;
      }
      return true;
    });
  }, [allBgs, bgSource, bgSearch]);

  const raceSkillSet = useMemo(
    () =>
      new Set([
        ...(derived.race?.skills?.fixed || []).map((s) => s.toLowerCase()),
        ...(activeChar.raceSkillChoices || []).map((s) => s.toLowerCase()),
      ]),
    [derived.race, activeChar.raceSkillChoices]
  );

  const classSkillSet = useMemo(() => {
    const set = new Set<string>();
    for (const s of activeChar.skillProficiencies || []) set.add(s.toLowerCase());
    for (const entry of getCharacterClasses(activeChar)) {
      for (const s of entry.skillProficiencies || []) set.add(s.toLowerCase());
    }
    return set;
  }, [activeChar]);

  const selectedBg = derived.bg;
  const bgFeat = selectedBg?.feature ? I.tBgFeature(selectedBg.feature) : null;
  const selectedBgSkills = (selectedBg?.skills?.fixed || []).map((k) => k.toLowerCase());
  const raceOverlapSkills = selectedBgSkills.filter((k) => raceSkillSet.has(k));
  const classOverlapSkills = selectedBgSkills.filter((k) => classSkillSet.has(k));

  const handleSelectBackground = (bg: Background) => {
    const { removedSkills } = applyBackgroundSelection(activeChar, bg);
    updateActiveChar((prev) => applyBackgroundSelection(prev, bg).nextChar);
    setClearedClassSkills(removedSkills);
    if (removedSkills.length > 0) {
      const names = removedSkills.map(skillLabelPt).join(", ");
      showToast(
        `Perícia(s) conflitante(s) removida(s) da Classe: ${names}. Escolha novas na Etapa 4.`
      );
    }
    if (typeof window !== "undefined") {
      window.requestAnimationFrame(() => scrollOnMobileTo(inspectorRef.current));
    }
  };

  const handleRandomBackground = () => {
    const picked = pickRandomItem(filtered);
    if (!picked) return;
    handleSelectBackground(picked);
    showToast(`Antecedente sorteado: ${I.tBgName(picked)}`);
  };

  return (
    <>
      <search className="filter-bar" aria-label="Filtrar antecedentes">
        <input
          type="search"
          id="bg-search"
          aria-label="Buscar antecedente"
          placeholder="Buscar antecedente (ex: Acólito, Soldado, Nobre, Sábio)..."
          value={bgSearchInput}
          onChange={(e) => setBgSearchInput(e.target.value)}
        />
        <select
          id="bg-source-filter"
          aria-label="Filtrar livro de antecedentes"
          value={bgSource}
          onChange={(e) => setBgSource(e.target.value)}
        >
          <option value="ALL">Todos os livros ({allBgs.length})</option>
          {sources.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button
          type="button"
          id="btn-random-background"
          className="btn btn-secondary"
          disabled={filtered.length === 0}
          aria-label="Sortear antecedente aleatoriamente"
          onClick={handleRandomBackground}
        >
          🎲 Aleatório
        </button>
      </search>

      <div ref={listTopRef} />
      {selectedBg && (
        <div className="mobile-inspector-jump">
          <span className="mobile-inspector-jump-label">
            Selecionado: <strong>{I.tBgName(selectedBg)}</strong>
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
          <div className="cards-grid" id="bg-list">
            {filtered.length === 0 ? (
              <p className="muted">Nenhum antecedente encontrado.</p>
            ) : (
              filtered.map((b) => {
                const bf = b.feature ? I.tBgFeature(b.feature) : null;
                return (
                  <button
                    key={b.id}
                    type="button"
                    className={`select-card${activeChar.backgroundId === b.id ? " selected" : ""}`}
                    aria-pressed={activeChar.backgroundId === b.id}
                    data-select-bg={b.id}
                    onClick={() => handleSelectBackground(b)}
                  >
                    <div className="card-top">
                      <div className="card-title">{I.tBgName(b)}</div>
                      <BookBadge source={b.source} />
                    </div>
                    <div className="card-meta">
                      <div>
                        <strong>Perícias:</strong>{" "}
                        {(b.skills?.fixed || [])
                          .map((k) => R.SKILLS.find((s) => s.key === k.toLowerCase())?.pt || k)
                          .join(", ") || "À escolha"}
                      </div>
                      {bf?.name && (
                        <div>
                          <strong>Característica:</strong> {bf.name}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div ref={inspectorRef}>
          {!selectedBg ? (
            <div className="detail-box">
              <p className="muted">
                Selecione um antecedente para ver perícias, ferramentas, equipamento inicial e
                habilidade narrativa.
              </p>
            </div>
          ) : (
            <div className="detail-box">
              <div className="mobile-inspector-actions">
                <button
                  type="button"
                  className="btn btn-sm btn-secondary mobile-back-to-list"
                  onClick={() => scrollOnMobileTo(listTopRef.current)}
                >
                  ↑ Voltar à lista
                </button>
              </div>
              <div className="card-top" style={{ marginBottom: "8px" }}>
                <h3>{I.tBgName(selectedBg)}</h3>
                <BookBadge source={selectedBg.source} extraClass="badge-gold" />
              </div>

              <div className="trait-item">
                <h4>Perícias Concedidas</h4>
                <div className="trait-text">
                  {(selectedBg.skills?.fixed || [])
                    .map((k) => skillLabelPt(k))
                    .join(", ") || "Nenhuma fixa"}
                </div>
              </div>

              {clearedClassSkills.length > 0 && (
                <div
                  className="inline-warning warn-amber"
                  role="status"
                  data-bg-cleared-class-skills="true"
                  style={{ marginBottom: "10px" }}
                >
                  <strong>Conflito de perícias resolvido:</strong>{" "}
                  {clearedClassSkills.map(skillLabelPt).join(", ")} já é concedida por este
                  antecedente e foi removida das perícias escolhidas na Classe. Escolha novas
                  perícias na Etapa 4 (Classe &amp; Nível).
                </div>
              )}

              {raceOverlapSkills.length > 0 && (
                <div
                  className="inline-warning warn-amber"
                  role="note"
                  data-bg-race-overlap="true"
                  style={{ marginBottom: "10px" }}
                >
                  <strong>Sobreposição com a Raça:</strong>{" "}
                  {raceOverlapSkills.map(skillLabelPt).join(", ")} já é concedida pela sua raça.
                  Pelas regras do PHB (p. 125), você pode combinar com o Mestre a troca por outra
                  perícia.
                </div>
              )}

              {classOverlapSkills.length > 0 && (
                <div
                  className="inline-warning warn-amber"
                  role="note"
                  data-bg-class-overlap="true"
                  style={{ marginBottom: "10px" }}
                >
                  <strong>Sobreposição com a Classe:</strong>{" "}
                  {classOverlapSkills.map(skillLabelPt).join(", ")} também está marcada na sua
                  Classe. Revise as perícias escolhidas na Etapa 4 (Classe &amp; Nível).
                </div>
              )}

              {selectedBg.tools?.length > 0 && (
                <div className="trait-item">
                  <h4>Ferramentas</h4>
                  <div className="trait-text">{selectedBg.tools.join(", ")}</div>
                </div>
              )}

              {(selectedBg.languageCount > 0 || selectedBg.languagesFixed?.length > 0) && (
                <div className="trait-item">
                  <h4>Idiomas</h4>
                  <div className="trait-text">
                    {[
                      ...(selectedBg.languagesFixed || []).map((l) => I.tLanguage(l)),
                      selectedBg.languageCount
                        ? `+${selectedBg.languageCount} à escolha`
                        : "",
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </div>
                </div>
              )}

              {selectedBg.equipment && (
                <div className="trait-item">
                  <h4>Equipamento</h4>
                  <div className="trait-text">{selectedBg.equipment}</div>
                </div>
              )}

              {bgFeat?.name && (
                <div className="trait-item">
                  <h4>Característica: {bgFeat.name}</h4>
                  <div className="trait-text">{bgFeat.text}</div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
