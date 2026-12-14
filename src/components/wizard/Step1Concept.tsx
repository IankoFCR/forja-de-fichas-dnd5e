import { useApp } from "../../context/AppContext";
import * as R from "../../domain/rules";
import * as S from "../../domain/state";
import * as I from "../../i18n";

const ALIGNMENTS = [
  "Lawful Good",
  "Neutral Good",
  "Chaotic Good",
  "Lawful Neutral",
  "True Neutral",
  "Chaotic Neutral",
  "Lawful Evil",
  "Neutral Evil",
  "Chaotic Evil",
  "Unaligned",
];

export function Step1Concept() {
  const { activeChar, derived, setStep, updateActiveChar } = useApp();
  const sources = R.getData().meta?.sources || [];
  const isAllSources = activeChar.sourceFilter === "ALL";
  const selectedSources = Array.isArray(activeChar.sourceFilter) ? activeChar.sourceFilter : [];

  const handleLevelChange = (rawVal: string) => {
    const clamped = Math.max(1, Math.min(20, parseInt(rawVal, 10) || 1));
    updateActiveChar((prev) => {
      if (prev.classes && prev.classes.length === 1) {
        return S.syncCharacterClasses({
          ...prev,
          level: clamped,
          classes: [{ ...prev.classes[0], level: clamped }],
        });
      }
      return { ...prev, level: clamped };
    });
  };

  const toggleSource = (src: string) => {
    updateActiveChar((prev) => {
      const all = R.getData().meta?.sources || [];
      let arr = prev.sourceFilter === "ALL" ? [...all] : [...(prev.sourceFilter || [])];
      if (arr.includes(src)) {
        arr = arr.filter((s) => s !== src);
      } else {
        arr.push(src);
      }
      return {
        ...prev,
        sourceFilter: arr.length === all.length ? "ALL" : arr,
      };
    });
  };

  return (
    <>
      <div className="panel">
        <div className="panel-title">Identidade e Nível</div>
        <div className="form-grid">
          <div>
            <label className="field-label" htmlFor="char-name">
              Nome do Personagem
            </label>
            <input
              type="text"
              id="char-name"
              value={activeChar.name}
              placeholder="Ex: Eldrin Valen"
              onChange={(e) => {
                const name = e.target.value;
                updateActiveChar((prev) => ({ ...prev, name }));
              }}
            />
          </div>

          <div>
            <label className="field-label" htmlFor="char-player">
              Nome do Jogador
            </label>
            <input
              type="text"
              id="char-player"
              value={activeChar.playerName}
              placeholder="Opcional"
              onChange={(e) => {
                const playerName = e.target.value;
                updateActiveChar((prev) => ({ ...prev, playerName }));
              }}
            />
          </div>

          <div>
            <label className="field-label" htmlFor="char-level-range">
              Nível {derived.isMulticlass ? "Total " : ""}(1–20):{" "}
              <strong id="lvl-display">{activeChar.level}</strong>
            </label>
            {derived.isMulticlass ? (
              <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  {derived.classes.map((dc) => (
                    <span key={dc.cls.id} className="badge badge-gold">
                      {I.tClassName(dc.cls)} {dc.level}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => setStep(4)}
                >
                  Ajustar níveis na Etapa 4
                </button>
              </div>
            ) : (
              <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                <input
                  type="range"
                  id="char-level-range"
                  min={1}
                  max={20}
                  value={activeChar.level}
                  style={{ flex: 1 }}
                  onChange={(e) => handleLevelChange(e.target.value)}
                />
                <input
                  type="number"
                  id="char-level-num"
                  aria-label="Nível numérico"
                  min={1}
                  max={20}
                  value={activeChar.level}
                  style={{ width: "72px" }}
                  onChange={(e) => handleLevelChange(e.target.value)}
                />
              </div>
            )}
          </div>

          <div>
            <label className="field-label" htmlFor="char-alignment">
              Alinhamento (Alignment)
            </label>
            <select
              id="char-alignment"
              value={activeChar.alignment}
              onChange={(e) => {
                const alignment = e.target.value;
                updateActiveChar((prev) => ({ ...prev, alignment }));
              }}
            >
              {ALIGNMENTS.map((al) => (
                <option key={al} value={al}>
                  {I.tAlignment(al)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-title">
          <span>Filtro de Livros Oficiais (5e 2014)</span>
          <span className="badge badge-gold">
            {isAllSources ? `Todos (${sources.length} livros)` : `${selectedSources.length} selecionados`}
          </span>
        </div>
        <p className="text-secondary" style={{ fontSize: "12.5px", marginBottom: "10px" }}>
          Por padrão todos os livros oficiais de 2014 estão liberados (sem material de 2024/UA). Você pode restringir para apenas PHB ou livros específicos da sua mesa.
        </p>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "12px" }}>
          <button
            type="button"
            className={`btn btn-sm ${isAllSources ? "btn-primary" : "btn-secondary"}`}
            data-action="src-all"
            onClick={() => updateActiveChar((prev) => ({ ...prev, sourceFilter: "ALL" }))}
          >
            Todos os Livros (2014)
          </button>
          <button
            type="button"
            className={`btn btn-sm ${!isAllSources && selectedSources.join(",") === "PHB" ? "btn-primary" : "btn-secondary"}`}
            data-action="src-phb"
            onClick={() => updateActiveChar((prev) => ({ ...prev, sourceFilter: ["PHB"] }))}
          >
            Apenas PHB
          </button>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            data-action="src-core"
            onClick={() =>
              updateActiveChar((prev) => ({
                ...prev,
                sourceFilter: ["PHB", "XGE", "TCE", "MPMM"],
              }))
            }
          >
            PHB + XGE + TCE + MPMM
          </button>
        </div>
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", maxHeight: "140px", overflowY: "auto" }}>
          {sources.map((src) => {
            const active = isAllSources || selectedSources.includes(src);
            const full = R.getBookName(src);
            const hasTip = Boolean(full && full !== src);
            return (
              <button
                key={src}
                type="button"
                className={`badge ${active ? "badge-gold" : ""}`}
                style={{ cursor: "pointer" }}
                data-toggle-source={src}
                data-tooltip={hasTip ? full : undefined}
                aria-label={hasTip ? `${src} — ${full}` : undefined}
                onClick={() => toggleSource(src)}
              >
                {src}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
