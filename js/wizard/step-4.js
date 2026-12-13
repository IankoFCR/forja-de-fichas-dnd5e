(function (global) {
  "use strict";

  const R = global.DND_RULES;
  const I = global.DND_I18N;
  const {
    esc,
    normSearch,
    debounce,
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

  function getFilteredBackgrounds(char) {
    const allBgs = R.getData().backgrounds.filter((b) => R.matchesSourceFilter(b, char.sourceFilter));
    const filtered = allBgs.filter((b) => {
      if (uiState.bgSource !== "ALL" && b.source !== uiState.bgSource) return false;
      if (uiState.bgSearch) {
        const q = normSearch(uiState.bgSearch);
        if (!normSearch(b.name).includes(q) && !normSearch(I.tBgName(b)).includes(q)) return false;
      }
      return true;
    });
    return { allBgs, filtered };
  }

  function renderBgCardsHtml(filtered, char) {
    return filtered.map((b) => {
      const bf = I.tBgFeature(b.feature);
      return `
        <button type="button" class="select-card ${char.backgroundId === b.id ? "selected" : ""}" aria-pressed="${char.backgroundId === b.id ? "true" : "false"}" data-select-bg="${esc(b.id)}">
          <div class="card-top">
            <div class="card-title">${esc(I.tBgName(b))}</div>
            ${renderBookBadge(b.source)}
          </div>
          <div class="card-meta">
            <div><strong>Perícias:</strong> ${esc((b.skills?.fixed || []).map((k) => R.SKILLS.find((s) => s.key === k.toLowerCase())?.pt || k).join(", ") || "À escolha")}</div>
            ${bf?.name ? `<div><strong>Característica:</strong> ${esc(bf.name)}</div>` : ""}
          </div>
        </button>
      `;
    }).join("") || `<p class="muted">Nenhum antecedente encontrado.</p>`;
  }

  // --- STEP 4: Antecedente ---
  function renderStep4(char, derived) {
    const { allBgs, filtered } = getFilteredBackgrounds(char);
    const sources = [...new Set(allBgs.map((b) => b.source))].sort();

    const selectedBg = derived.bg;
    let inspectorHtml = `<div class="detail-box"><p class="muted">Selecione um antecedente para ver perícias, ferramentas, equipamento inicial e habilidade narrativa.</p></div>`;
    if (selectedBg) {
      const bgFeat = I.tBgFeature(selectedBg.feature);
      inspectorHtml = `
        <div class="detail-box">
          <div class="card-top" style="margin-bottom:8px;">
            <h3>${esc(I.tBgName(selectedBg))}</h3>
            ${renderBookBadge(selectedBg.source, "badge-gold")}
          </div>
          <div class="trait-item">
            <h4>Perícias Concedidas</h4>
            <div class="trait-text">${esc((selectedBg.skills?.fixed || []).map((k) => R.SKILLS.find((s) => s.key === k.toLowerCase())?.pt || k).join(", ") || "Nenhuma fixa")}</div>
          </div>
          ${selectedBg.tools?.length ? `
            <div class="trait-item">
              <h4>Ferramentas</h4>
              <div class="trait-text">${esc(selectedBg.tools.join(", "))}</div>
            </div>
          ` : ""}
          ${selectedBg.languageCount || selectedBg.languagesFixed?.length ? `
            <div class="trait-item">
              <h4>Idiomas</h4>
              <div class="trait-text">${esc([...(selectedBg.languagesFixed || []).map(I.tLanguage), selectedBg.languageCount ? `+${selectedBg.languageCount} à escolha` : ""].filter(Boolean).join(", "))}</div>
            </div>
          ` : ""}
          ${selectedBg.equipment ? `
            <div class="trait-item">
              <h4>Equipamento</h4>
              <div class="trait-text">${esc(selectedBg.equipment)}</div>
            </div>
          ` : ""}
          ${bgFeat?.name ? `
            <div class="trait-item">
              <h4>Característica: ${esc(bgFeat.name)}</h4>
              <div class="trait-text">${esc(bgFeat.text)}</div>
            </div>
          ` : ""}
        </div>
      `;
    }

    return `
      <search class="filter-bar" aria-label="Filtrar antecedentes">
        <input type="search" id="bg-search" aria-label="Buscar antecedente" placeholder="Buscar antecedente (ex: Acólito, Soldado, Nobre, Sábio)..." value="${esc(uiState.bgSearch)}" />
        <select id="bg-source-filter" aria-label="Filtrar livro de antecedentes">
          <option value="ALL">Todos os livros (${allBgs.length})</option>
          ${sources.map((s) => `<option value="${esc(s)}" ${uiState.bgSource === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
        </select>
      </search>
      <div class="split-view">
        <div class="scroll-list">
          <div class="cards-grid" id="bg-list">
            ${renderBgCardsHtml(filtered, char)}
          </div>
        </div>
        <div>${inspectorHtml}</div>
      </div>
    `;
  }

  function bindBgCards(container, char, actions) {
    container.querySelectorAll("[data-select-bg]").forEach((card) => {
      card.addEventListener("click", () => {
        char.backgroundId = card.getAttribute("data-select-bg");
        actions.commit();
      });
    });
  }

  function bindStep4(container, char, actions) {
    const debouncedBgSearch = debounce(() => {
      const listEl = container.querySelector("#bg-list");
      if (!listEl) {
        actions.renderStepPreserveFocus("#bg-search");
        return;
      }
      const { filtered } = getFilteredBackgrounds(char);
      listEl.innerHTML = renderBgCardsHtml(filtered, char);
      bindBgCards(container, char, actions);
    }, 150);

    container.querySelector("#bg-search")?.addEventListener("input", (e) => {
      uiState.bgSearch = e.target.value;
      debouncedBgSearch();
    });
    container.querySelector("#bg-source-filter")?.addEventListener("change", (e) => {
      uiState.bgSource = e.target.value;
      actions.renderStepOnly();
    });
    bindBgCards(container, char, actions);
  }


  global.DND_WIZARD_STEPS = global.DND_WIZARD_STEPS || {};
  global.DND_WIZARD_STEPS[4] = {
    id: 4,
    title: 'Antecedente',
    desc: 'Escolha o antecedente para ganhar perícias, ferramentas, idiomas e característica.',
    render: renderStep4,
    bind: bindStep4,
  };
})(window);
