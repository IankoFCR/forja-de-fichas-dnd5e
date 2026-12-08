(function (global) {
  "use strict";

  const R = global.DND_RULES;
  const I = global.DND_I18N;
  const {
    esc,
    normSearch,
    bookTooltipAttrs,
    renderBookBadge,
    renderBookTag,
    getRaceBaseKey,
    getSubraceLabel,
    getSubraceCategory,
    groupRacesByBase,
    getDuplicateSet,
    renderWarning,
    formatRaceBonusesText,
    uiState,
  } = global.DND_WIZARD_SHARED;

  // --- STEP 9: Personalidade & História (Opcional) ---
  function renderStep9(char) {
    return `
      <div class="panel">
        <div class="panel-title">
          <span>Personalidade &amp; História</span>
          <span class="badge">Opcional</span>
        </div>
        <p class="text-secondary" style="font-size:12.5px;margin-bottom:14px;">
          Preencha se desejar registrar os traços interpretativos, aparência e história do seu personagem na ficha final. Você pode pular esta etapa direto para a Ficha Final.
        </p>
        <div class="form-grid">
          <div>
            <label class="field-label" for="note-personality">Traços de Personalidade</label>
            <textarea id="note-personality" placeholder="Ex: Sempre curioso sobre relíquias antigas...">${esc(char.notes.personality)}</textarea>
          </div>
          <div>
            <label class="field-label" for="note-ideals">Ideais</label>
            <textarea id="note-ideals" placeholder="Ex: O conhecimento deve ser compartilhado...">${esc(char.notes.ideals)}</textarea>
          </div>
          <div>
            <label class="field-label" for="note-bonds">Vínculos (Bonds)</label>
            <textarea id="note-bonds" placeholder="Ex: Proteger minha antiga ordem...">${esc(char.notes.bonds)}</textarea>
          </div>
          <div>
            <label class="field-label" for="note-flaws">Defeitos (Flaws)</label>
            <textarea id="note-flaws" placeholder="Ex: Subestimo perigos quando há um mistério...">${esc(char.notes.flaws)}</textarea>
          </div>
        </div>
        <div style="margin-top:12px;">
          <label class="field-label" for="note-appearance">Aparência</label>
          <textarea id="note-appearance" placeholder="Altura, olhos, cabelos, cicatrizes, vestimentas...">${esc(char.notes.appearance)}</textarea>
        </div>
        <div style="margin-top:12px;">
          <label class="field-label" for="note-backstory">História (Backstory)</label>
          <textarea id="note-backstory" style="min-height:110px;" placeholder="Origem e motivação para se aventurar...">${esc(char.notes.backstory)}</textarea>
        </div>
      </div>
    `;
  }

  function bindStep9(container, char, actions) {
    for (const key of ["personality", "ideals", "bonds", "flaws", "appearance", "backstory"]) {
      container.querySelector(`#note-${key}`)?.addEventListener("input", (e) => {
        char.notes[key] = e.target.value;
        actions.saveSilent();
      });
    }
  }


  global.DND_WIZARD_STEPS = global.DND_WIZARD_STEPS || {};
  global.DND_WIZARD_STEPS[9] = {
    id: 9,
    title: "Personalidade",
    desc: "Registre traços, ideais, vínculos, defeitos, aparência e história (opcional).",
    render: renderStep9,
    bind: bindStep9,
  };
})(window);
