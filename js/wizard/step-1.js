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

  // --- STEP 1: Conceito & Nível ---
  function renderStep1(char) {
    const data = R.getData();
    const sources = data.meta?.sources || [];
    const alignments = [
      "Lawful Good", "Neutral Good", "Chaotic Good",
      "Lawful Neutral", "True Neutral", "Chaotic Neutral",
      "Lawful Evil", "Neutral Evil", "Chaotic Evil", "Unaligned",
    ];
    const isAllSources = char.sourceFilter === "ALL";
    const selectedSources = Array.isArray(char.sourceFilter) ? char.sourceFilter : [];

    return `
      <div class="panel">
        <div class="panel-title">Identidade e Nível</div>
        <div class="form-grid">
          <div>
            <label class="field-label" for="char-name">Nome do Personagem</label>
            <input type="text" id="char-name" value="${esc(char.name)}" placeholder="Ex: Eldrin Valen" />
          </div>
          <div>
            <label class="field-label" for="char-player">Nome do Jogador</label>
            <input type="text" id="char-player" value="${esc(char.playerName)}" placeholder="Opcional" />
          </div>
          <div>
            <label class="field-label" for="char-level">Nível (1–20): <strong id="lvl-display">${char.level}</strong></label>
            <div style="display:flex;gap:10px;align-items:center;">
              <input type="range" id="char-level-range" min="1" max="20" value="${char.level}" style="flex:1;" />
              <input type="number" id="char-level-num" min="1" max="20" value="${char.level}" style="width:72px;" />
            </div>
          </div>
          <div>
            <label class="field-label" for="char-alignment">Alinhamento (Alignment)</label>
            <select id="char-alignment">
              ${alignments.map((al) => `<option value="${esc(al)}" ${char.alignment === al ? "selected" : ""}>${esc(I.tAlignment(al))}</option>`).join("")}
            </select>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-title">
          <span>Filtro de Livros Oficiais (5e 2014)</span>
          <span class="badge badge-gold">${isAllSources ? `Todos (${sources.length} livros)` : `${selectedSources.length} selecionados`}</span>
        </div>
        <p class="text-secondary" style="font-size:12.5px;margin-bottom:10px;">
          Por padrão todos os livros oficiais de 2014 estão liberados (sem material de 2024/UA). Você pode restringir para apenas PHB ou livros específicos da sua mesa.
        </p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
          <button type="button" class="btn btn-sm ${isAllSources ? "btn-primary" : "btn-secondary"}" data-action="src-all">Todos os Livros (2014)</button>
          <button type="button" class="btn btn-sm ${!isAllSources && selectedSources.join(",") === "PHB" ? "btn-primary" : "btn-secondary"}" data-action="src-phb">Apenas PHB</button>
          <button type="button" class="btn btn-sm btn-secondary" data-action="src-core">PHB + XGE + TCE + MPMM</button>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;max-height:140px;overflow-y:auto;">
          ${sources.map((src) => {
            const active = isAllSources || selectedSources.includes(src);
            const tipAttrs = bookTooltipAttrs(src);
            return `<button type="button" class="badge ${active ? "badge-gold" : ""}" style="cursor:pointer;" data-toggle-source="${esc(src)}"${tipAttrs ? " " + tipAttrs : ""}>${esc(src)}</button>`;
          }).join("")}
        </div>
      </div>
    `;
  }

  function bindStep1(container, char, actions) {
    container.querySelector("#char-name")?.addEventListener("input", (e) => {
      char.name = e.target.value;
      actions.saveSilent();
    });
    container.querySelector("#char-player")?.addEventListener("input", (e) => {
      char.playerName = e.target.value;
      actions.saveSilent();
    });

    const lvlRange = container.querySelector("#char-level-range");
    const lvlNum = container.querySelector("#char-level-num");
    const updateLevel = (val) => {
      const clamped = Math.max(1, Math.min(20, parseInt(val, 10) || 1));
      char.level = clamped;
      actions.saveAndRefreshSummary();
    };
    lvlRange?.addEventListener("input", (e) => {
      if (lvlNum) lvlNum.value = e.target.value;
      const lbl = container.querySelector("#lvl-display");
      if (lbl) lbl.textContent = e.target.value;
      updateLevel(e.target.value);
    });
    lvlNum?.addEventListener("change", (e) => {
      const v = Math.max(1, Math.min(20, parseInt(e.target.value, 10) || 1));
      e.target.value = v;
      if (lvlRange) lvlRange.value = v;
      const lbl = container.querySelector("#lvl-display");
      if (lbl) lbl.textContent = v;
      updateLevel(v);
    });
    container.querySelector("#char-alignment")?.addEventListener("change", (e) => {
      char.alignment = e.target.value;
      actions.saveSilent();
    });

    container.querySelector('[data-action="src-all"]')?.addEventListener("click", () => {
      char.sourceFilter = "ALL";
      actions.commit();
    });
    container.querySelector('[data-action="src-phb"]')?.addEventListener("click", () => {
      char.sourceFilter = ["PHB"];
      actions.commit();
    });
    container.querySelector('[data-action="src-core"]')?.addEventListener("click", () => {
      char.sourceFilter = ["PHB", "XGE", "TCE", "MPMM"];
      actions.commit();
    });

    container.querySelectorAll("[data-toggle-source]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const src = btn.getAttribute("data-toggle-source");
        const all = R.getData().meta?.sources || [];
        let arr = char.sourceFilter === "ALL" ? [...all] : [...(char.sourceFilter || [])];
        if (arr.includes(src)) {
          arr = arr.filter((s) => s !== src);
        } else {
          arr.push(src);
        }
        char.sourceFilter = arr.length === all.length ? "ALL" : arr;
        actions.commit();
      });
    });
  }


  global.DND_WIZARD_STEPS = global.DND_WIZARD_STEPS || {};
  global.DND_WIZARD_STEPS[1] = {
    id: 1,
    title: 'Conceito & Nível',
    desc: 'Defina nome, nível (1–20), alinhamento e livros oficiais permitidos.',
    render: renderStep1,
    bind: bindStep1,
  };
})(window);
