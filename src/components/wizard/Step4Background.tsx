import { useEffect, useMemo, useState } from "react";
import { useApp } from "../../context/AppContext";
import * as R from "../../domain/rules";
import { normSearch } from "../../domain/wizardHelpers";
import * as I from "../../i18n";
import { BookBadge } from "../common/BookBadge";

export function Step4Background() {
  const { activeChar, derived, updateActiveChar } = useApp();
  const [bgSearchInput, setBgSearchInput] = useState("");
  const [bgSearch, setBgSearch] = useState("");
  const [bgSource, setBgSource] = useState("ALL");

  useEffect(() => {
    const t = setTimeout(() => setBgSearch(bgSearchInput), 150);
    return () => clearTimeout(t);
  }, [bgSearchInput]);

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

  const selectedBg = derived.bg;
  const bgFeat = selectedBg?.feature ? I.tBgFeature(selectedBg.feature) : null;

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
      </search>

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
                    onClick={() =>
                      updateActiveChar((prev) => ({ ...prev, backgroundId: b.id }))
                    }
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

        <div>
          {!selectedBg ? (
            <div className="detail-box">
              <p className="muted">
                Selecione um antecedente para ver perícias, ferramentas, equipamento inicial e
                habilidade narrativa.
              </p>
            </div>
          ) : (
            <div className="detail-box">
              <div className="card-top" style={{ marginBottom: "8px" }}>
                <h3>{I.tBgName(selectedBg)}</h3>
                <BookBadge source={selectedBg.source} extraClass="badge-gold" />
              </div>

              <div className="trait-item">
                <h4>Perícias Concedidas</h4>
                <div className="trait-text">
                  {(selectedBg.skills?.fixed || [])
                    .map((k) => R.SKILLS.find((s) => s.key === k.toLowerCase())?.pt || k)
                    .join(", ") || "Nenhuma fixa"}
                </div>
              </div>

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
