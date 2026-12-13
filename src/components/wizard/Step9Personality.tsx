import { useApp } from "../../context/AppContext";
import type { CharacterNotes } from "../../types/dnd";

export function Step9Personality() {
  const { activeChar, updateActiveChar } = useApp();

  const updateNote = (key: keyof CharacterNotes, value: string) => {
    updateActiveChar((prev) => ({
      ...prev,
      notes: { ...prev.notes, [key]: value },
    }));
  };

  return (
    <div className="panel">
      <div className="panel-title">
        <span>Personalidade &amp; História</span>
        <span className="badge">Opcional</span>
      </div>
      <p className="text-secondary" style={{ fontSize: "12.5px", marginBottom: "14px" }}>
        Preencha se desejar registrar os traços interpretativos, aparência e história do seu
        personagem na ficha final. Você pode pular esta etapa direto para a Ficha Final.
      </p>
      <div className="form-grid">
        <div>
          <label className="field-label" htmlFor="note-personality">
            Traços de Personalidade
          </label>
          <textarea
            id="note-personality"
            placeholder="Ex: Sempre curioso sobre relíquias antigas..."
            value={activeChar.notes.personality}
            onChange={(e) => updateNote("personality", e.target.value)}
          />
        </div>
        <div>
          <label className="field-label" htmlFor="note-ideals">
            Ideais
          </label>
          <textarea
            id="note-ideals"
            placeholder="Ex: O conhecimento deve ser compartilhado..."
            value={activeChar.notes.ideals}
            onChange={(e) => updateNote("ideals", e.target.value)}
          />
        </div>
        <div>
          <label className="field-label" htmlFor="note-bonds">
            Vínculos (Bonds)
          </label>
          <textarea
            id="note-bonds"
            placeholder="Ex: Proteger minha antiga ordem..."
            value={activeChar.notes.bonds}
            onChange={(e) => updateNote("bonds", e.target.value)}
          />
        </div>
        <div>
          <label className="field-label" htmlFor="note-flaws">
            Defeitos (Flaws)
          </label>
          <textarea
            id="note-flaws"
            placeholder="Ex: Subestimo perigos quando há um mistério..."
            value={activeChar.notes.flaws}
            onChange={(e) => updateNote("flaws", e.target.value)}
          />
        </div>
      </div>

      <div style={{ marginTop: "12px" }}>
        <label className="field-label" htmlFor="note-appearance">
          Aparência
        </label>
        <textarea
          id="note-appearance"
          placeholder="Altura, olhos, cabelos, cicatrizes, vestimentas..."
          value={activeChar.notes.appearance}
          onChange={(e) => updateNote("appearance", e.target.value)}
        />
      </div>

      <div style={{ marginTop: "12px" }}>
        <label className="field-label" htmlFor="note-backstory">
          História (Backstory)
        </label>
        <textarea
          id="note-backstory"
          style={{ minHeight: "110px" }}
          placeholder="Origem e motivação para se aventurar..."
          value={activeChar.notes.backstory}
          onChange={(e) => updateNote("backstory", e.target.value)}
        />
      </div>
    </div>
  );
}
