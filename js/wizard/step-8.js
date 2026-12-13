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

  function getSpellListClass(derived) {
    const clsName = derived.cls?.name || "";
    if (derived.subclass && (derived.subclass.name.includes("Eldritch Knight") || derived.subclass.name.includes("Arcane Trickster") || derived.subclass.name.includes("Forja Arcana"))) {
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

  function getFilteredSpells(char, derived) {
    const allSpells = R.getData().spells.filter((sp) => R.matchesSourceFilter(sp, char.sourceFilter));
    const spellListClass = getSpellListClass(derived);
    const allFiltered = allSpells.filter((sp) => {
      if (uiState.spellClassOnly && spellListClass && !sp.classes.includes(spellListClass)) return false;
      if (uiState.spellLevel !== "ALL" && String(sp.level) !== String(uiState.spellLevel)) return false;
      if (uiState.spellSchool !== "ALL" && sp.school !== uiState.spellSchool) return false;
      if (uiState.spellSearch) {
        const q = normSearch(uiState.spellSearch);
        const spOut = I.tSpell(sp);
        if (!normSearch(sp.name).includes(q) && !normSearch(spOut.name).includes(q)) return false;
      }
      return true;
    });
    const visibleLimit = uiState.spellVisibleLimit || 60;
    const filtered = allFiltered.slice(0, visibleLimit);
    const remainingCount = Math.max(0, allFiltered.length - filtered.length);
    return { allSpells, spellListClass, allFiltered, filtered, remainingCount };
  }

  function renderSpellCatalogSectionHtml(char, filtered, allFiltered, remainingCount) {
    const selectedSet = new Set(char.spells || []);
    return `
      <div class="scroll-list" id="step8-spell-list" style="max-height:480px;">
        ${filtered.map((sp) => {
          const isSelected = selectedSet.has(sp.id);
          const expanded = uiState.expandedSpells.has(sp.id);
          const spOut = I.tSpell(sp);
          return `
            <div class="spell-card ${isSelected ? "selected" : ""}">
              <div class="spell-header">
                <div>
                  <strong>${esc(spOut.name)}</strong>
                  <span class="badge" style="margin-left:6px;">${sp.level === 0 ? "Truque" : `${sp.level}º`} • ${esc(spOut.school)}</span>
                  ${sp.concentration ? `<span class="badge badge-blue">C</span>` : ""}
                  ${sp.ritual ? `<span class="badge badge-green">R</span>` : ""}
                  <div class="muted" style="font-size:11px;margin-top:2px;">${esc(spOut.time)} • ${esc(spOut.range)} • ${renderBookTag(sp.source)}</div>
                </div>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="btn btn-sm btn-secondary" data-toggle-spell-desc="${esc(sp.id)}">${expanded ? "Ocultar" : "Detalhes"}</button>
                  <button type="button" class="btn btn-sm ${isSelected ? "btn-danger" : "btn-primary"}" data-toggle-spell="${esc(sp.id)}">${isSelected ? "Remover" : "+ Adicionar"}</button>
                </div>
              </div>
              ${expanded ? `
                <div class="spell-desc">
                  <div><strong>Componentes:</strong> ${esc(spOut.components || "-")} | <strong>Duração:</strong> ${esc(spOut.duration)}</div>
                  <div style="margin-top:6px;">${esc(spOut.description)}</div>
                </div>
              ` : ""}
            </div>
          `;
        }).join("") || `<p class="muted">Nenhuma magia encontrada para esse filtro.</p>`}
      </div>
      ${remainingCount > 0 ? `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px;padding-top:10px;border-top:1px solid var(--border-subtle);">
          <span class="muted" style="font-size:12px;">Exibindo ${filtered.length} de ${allFiltered.length} magias.</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-sm btn-secondary" id="btn-load-more-spells">+ Carregar mais ${Math.min(60, remainingCount)} (${remainingCount} restantes)</button>
            <button type="button" class="btn btn-sm btn-secondary" id="btn-show-all-spells">Mostrar todas</button>
          </div>
        </div>
      ` : ""}
    `;
  }

  // --- STEP 8: Magias ---
  function renderStep8(char, derived) {
    if (global.DND_DATA_LOADER && !global.DND_DATA_LOADER.isSpellsLoaded()) {
      return `<div class="panel"><p class="muted">Carregando grimório de magias...</p></div>`;
    }
    const sc = derived.spellcasting;
    const { allSpells, spellListClass, allFiltered, filtered, remainingCount } = getFilteredSpells(char, derived);
    const schools = [...new Set(allSpells.map((s) => s.school).filter(Boolean))].sort();

    const bonusSet = new Set(char.bonusSpells || []);
    const selectedSpells = allSpells.filter((s) => (char.spells || []).includes(s.id));
    const selectedCantrips = selectedSpells.filter((s) => s.level === 0 && !bonusSet.has(s.id)).length;
    const selectedLeveled = selectedSpells.filter((s) => s.level > 0 && !bonusSet.has(s.id)).length;
    const bonusCantrips = selectedSpells.filter((s) => s.level === 0 && bonusSet.has(s.id)).length;
    const bonusLeveled = selectedSpells.filter((s) => s.level > 0 && bonusSet.has(s.id)).length;
    const overCantrips = sc.enabled && selectedCantrips > sc.cantripsLimit;
    const overSpells = sc.enabled && sc.spellsLimit > 0 && selectedLeveled > sc.spellsLimit;
    const aboveMaxCircle = sc.enabled && selectedSpells.some((s) => s.level > sc.maxSpellLevel);

    return `
      <div class="panel">
        <div class="panel-title">
          <span>Conjuração &amp; Limites</span>
          ${sc.enabled
            ? `<span class="badge badge-gold">CD ${sc.saveDC} • Ataque ${R.formatMod(sc.attackBonus)} (${R.ABILITY_LABELS[sc.ability]?.short || sc.ability.toUpperCase()})</span>`
            : `<span class="badge">Classe não conjuradora (você ainda pode adicionar magias raciais/talentos)</span>`
          }
        </div>
        ${sc.enabled ? `
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-bottom:10px;">
            <div class="summary-stat" style="text-align:left;padding:10px 12px;">
              <div class="lbl">Limite de Truques (Cantrips)</div>
              <div class="val" style="color:${overCantrips ? "var(--accent-crimson)" : selectedCantrips === sc.cantripsLimit && sc.cantripsLimit > 0 ? "var(--accent-emerald)" : "var(--accent-gold)"};">
                ${selectedCantrips} / ${sc.cantripsLimit}
              </div>
              ${bonusCantrips > 0 ? `<div class="muted" style="font-size:11px;margin-top:2px;">+${bonusCantrips} bônus (fora do limite)</div>` : ""}
            </div>
            <div class="summary-stat" style="text-align:left;padding:10px 12px;">
              <div class="lbl">${esc(sc.spellsLimitLabel)} (1º–${sc.maxSpellLevel || 1}º Círculo)</div>
              <div class="val" style="color:${overSpells ? "var(--accent-crimson)" : selectedLeveled === sc.spellsLimit && sc.spellsLimit > 0 ? "var(--accent-emerald)" : "var(--accent-gold)"};">
                ${selectedLeveled} / ${sc.spellsLimit}
              </div>
              ${bonusLeveled > 0 ? `<div class="muted" style="font-size:11px;margin-top:2px;">+${bonusLeveled} bônus/sempre preparada(s) — fora do limite</div>` : ""}
              ${sc.spellbookLimit ? `<div class="muted" style="font-size:11px;margin-top:2px;">Grimório (Wizard): até ${sc.spellbookLimit} magias</div>` : ""}
            </div>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${sc.pact ? `<span class="badge badge-blue">Pact Magic: ${sc.pact.slots} espaço(s) de Nível ${sc.pact.slotLevel}</span>` : ""}
            ${sc.slots.map((cnt, idx) => cnt > 0 ? `<span class="badge">Nível ${idx + 1}: ${cnt} espaço(s)</span>` : "").join("")}
          </div>

          ${overCantrips ? renderWarning(`Você selecionou ${selectedCantrips} truques, acima do limite de ${sc.cantripsLimit} para este nível.`) : ""}
          ${overSpells ? renderWarning(`Você selecionou ${selectedLeveled} magias, acima do limite de ${sc.spellsLimit} (${sc.spellsLimitLabel.toLowerCase()}) para este nível.`) : ""}
          ${aboveMaxCircle ? renderWarning(`Há magia(s) acima do ${sc.maxSpellLevel}º círculo (o máximo disponível no nível ${char.level}).`, true) : ""}
        ` : ""}
      </div>

      <div class="split-view">
        <div class="panel">
          <div class="panel-title" id="spell-catalog-title">Grimório / Catálogo (${filtered.length} de ${allFiltered.length})</div>
          <search class="filter-bar" aria-label="Filtrar magias">
            <input type="search" id="spell-search" aria-label="Buscar magia" placeholder="Buscar magia (ex: Fireball, Shield, Cure Wounds)..." value="${esc(uiState.spellSearch)}" />
            <select id="spell-level-filter" aria-label="Filtrar círculo da magia">
              <option value="ALL">Todos os círculos</option>
              <option value="0" ${uiState.spellLevel === "0" ? "selected" : ""}>Truque (0)</option>
              ${[1,2,3,4,5,6,7,8,9].map((l) => `<option value="${l}" ${uiState.spellLevel === String(l) ? "selected" : ""}>${l}º Círculo</option>`).join("")}
            </select>
            <select id="spell-school-filter" aria-label="Filtrar escola de magia">
              <option value="ALL">Todas escolas</option>
              ${schools.map((sch) => `<option value="${esc(sch)}" ${uiState.spellSchool === sch ? "selected" : ""}>${esc(I.tSpellSchool(sch))}</option>`).join("")}
            </select>
          </search>
          ${spellListClass ? `
            <label style="display:flex;align-items:center;gap:8px;margin-bottom:12px;cursor:pointer;font-size:12.5px;">
              <input type="checkbox" id="spell-class-only" ${uiState.spellClassOnly ? "checked" : ""} style="width:auto;" />
              <span>Mostrar apenas magias da lista de <strong>${esc(spellListClass)}</strong></span>
            </label>
          ` : ""}
          <div id="spell-catalog-section">
            ${renderSpellCatalogSectionHtml(char, filtered, allFiltered, remainingCount)}
          </div>
        </div>

        <div class="detail-box">
          <div class="panel-title">Magias Selecionadas (${selectedSpells.length})</div>
          ${selectedSpells.length === 0
            ? `<p class="muted">Nenhuma magia adicionada ainda.</p>`
            : [0,1,2,3,4,5,6,7,8,9].map((lvl) => {
                const grp = selectedSpells.filter((s) => s.level === lvl);
                if (!grp.length) return "";
                return `
                  <div class="trait-item">
                    <h4>${lvl === 0 ? "Truques (Cantrips)" : `${lvl}º Círculo`} (${grp.length})</h4>
                    ${grp.map((s) => {
                      const spOut = I.tSpell(s);
                      const expanded = uiState.expandedSelectedSpells.has(s.id);
                      const isBonus = bonusSet.has(s.id);
                      return `
                        <div class="selected-spell-item" style="padding:4px 0;font-size:12.5px;">
                          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                            <span>
                              ${esc(spOut.name)} ${s.concentration ? '<span class="muted">(C)</span>' : ""}${s.ritual ? '<span class="muted">(R)</span>' : ""}
                              ${isBonus ? `<span class="badge badge-gold" style="margin-left:4px;font-size:10px;padding:1px 6px;">Bônus</span>` : ""}
                            </span>
                            <div style="display:flex;gap:4px;flex-shrink:0;">
                              <button type="button" class="btn btn-sm ${isBonus ? "btn-primary" : "btn-secondary"}" style="padding:2px 7px;" aria-pressed="${isBonus ? "true" : "false"}" title="Marcar como magia bônus / sempre preparada (fora do limite)" data-toggle-bonus-spell="${esc(s.id)}">${isBonus ? "★ Bônus" : "Bônus"}</button>
                              <button type="button" class="btn btn-sm btn-secondary" style="padding:2px 7px;" data-toggle-selected-spell-desc="${esc(s.id)}">${expanded ? "Ocultar" : "Detalhes"}</button>
                              <button type="button" class="btn btn-sm btn-danger" style="padding:2px 7px;" aria-label="Remover ${esc(spOut.name)}" data-toggle-spell="${esc(s.id)}">✕</button>
                            </div>
                          </div>
                          ${expanded ? `
                            <div class="spell-desc" style="margin-top:4px;">
                              <div class="muted" style="font-size:11px;">${esc(spOut.school)} • ${esc(spOut.time)} • ${esc(spOut.range)}</div>
                              <div><strong>Componentes:</strong> ${esc(spOut.components || "-")} | <strong>Duração:</strong> ${esc(spOut.duration)}</div>
                              <div style="margin-top:4px;">${esc(spOut.description)}</div>
                            </div>
                          ` : ""}
                        </div>
                      `;
                    }).join("")}
                  </div>
                `;
              }).join("")
          }
        </div>
      </div>
    `;
  }

  function toggleSpellDescInPlace(btn, containerSelector, expandedSet, id, showMeta) {
    const card = btn.closest(containerSelector);
    if (!card) return;
    if (expandedSet.has(id)) {
      expandedSet.delete(id);
      btn.textContent = "Detalhes";
      card.querySelector(".spell-desc")?.remove();
      return;
    }
    const sp = R.getSpellById(id);
    if (!sp) return;
    const spOut = I.tSpell(sp);
    expandedSet.add(id);
    btn.textContent = "Ocultar";
    const descEl = document.createElement("div");
    descEl.className = "spell-desc";
    if (showMeta) descEl.style.marginTop = "4px";
    descEl.innerHTML = `
      ${showMeta ? `<div class="muted" style="font-size:11px;">${esc(spOut.school)} • ${esc(spOut.time)} • ${esc(spOut.range)}</div>` : ""}
      <div><strong>Componentes:</strong> ${esc(spOut.components || "-")} | <strong>Duração:</strong> ${esc(spOut.duration)}</div>
      <div style="margin-top:${showMeta ? "4px" : "6px"};">${esc(spOut.description)}</div>
    `;
    card.appendChild(descEl);
  }

  function bindSpellCatalogActions(container, char, actions) {
    const root = container.querySelector("#spell-catalog-section") || container;

    root.querySelector("#btn-load-more-spells")?.addEventListener("click", () => {
      const listEl = container.querySelector("#step8-spell-list");
      uiState.spellListScrollTop = listEl ? listEl.scrollTop : 0;
      uiState.spellVisibleLimit = (uiState.spellVisibleLimit || 60) + 60;
      actions.renderStepOnly();
    });
    root.querySelector("#btn-show-all-spells")?.addEventListener("click", () => {
      const listEl = container.querySelector("#step8-spell-list");
      uiState.spellListScrollTop = listEl ? listEl.scrollTop : 0;
      uiState.spellVisibleLimit = Infinity;
      actions.renderStepOnly();
    });
    root.querySelectorAll("[data-toggle-spell-desc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        toggleSpellDescInPlace(btn, ".spell-card", uiState.expandedSpells, btn.getAttribute("data-toggle-spell-desc"), false);
      });
    });
    root.querySelectorAll("[data-toggle-spell]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const listEl = container.querySelector("#step8-spell-list");
        uiState.spellListScrollTop = listEl ? listEl.scrollTop : 0;
        const id = btn.getAttribute("data-toggle-spell");
        let list = [...(char.spells || [])];
        if (list.includes(id)) {
          list = list.filter((x) => x !== id);
          char.bonusSpells = (char.bonusSpells || []).filter((x) => x !== id);
        } else {
          list.push(id);
        }
        char.spells = list;
        actions.commit();
      });
    });
  }

  function bindStep8(container, char, actions) {
    const debouncedSpellSearch = debounce(() => {
      const sectionEl = container.querySelector("#spell-catalog-section");
      if (!sectionEl) {
        actions.renderStepPreserveFocus("#spell-search");
        return;
      }
      const derived = R.computeDerived(char);
      const { allFiltered, filtered, remainingCount } = getFilteredSpells(char, derived);
      const titleEl = container.querySelector("#spell-catalog-title");
      if (titleEl) titleEl.textContent = `Grimório / Catálogo (${filtered.length} de ${allFiltered.length})`;
      sectionEl.innerHTML = renderSpellCatalogSectionHtml(char, filtered, allFiltered, remainingCount);
      bindSpellCatalogActions(container, char, actions);
    }, 150);

    container.querySelector("#spell-search")?.addEventListener("input", (e) => {
      uiState.spellSearch = e.target.value;
      uiState.spellVisibleLimit = 60;
      debouncedSpellSearch();
    });
    container.querySelector("#spell-level-filter")?.addEventListener("change", (e) => {
      uiState.spellLevel = e.target.value;
      uiState.spellVisibleLimit = 60;
      actions.renderStepOnly();
    });
    container.querySelector("#spell-school-filter")?.addEventListener("change", (e) => {
      uiState.spellSchool = e.target.value;
      uiState.spellVisibleLimit = 60;
      actions.renderStepOnly();
    });
    container.querySelector("#spell-class-only")?.addEventListener("change", (e) => {
      uiState.spellClassOnly = e.target.checked;
      uiState.spellVisibleLimit = 60;
      actions.renderStepOnly();
    });
    bindSpellCatalogActions(container, char, actions);
    container.querySelectorAll("[data-toggle-selected-spell-desc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        toggleSpellDescInPlace(btn, ".selected-spell-item", uiState.expandedSelectedSpells, btn.getAttribute("data-toggle-selected-spell-desc"), true);
      });
    });
    container.querySelectorAll("[data-toggle-bonus-spell]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const listEl = container.querySelector("#step8-spell-list");
        uiState.spellListScrollTop = listEl ? listEl.scrollTop : 0;
        const id = btn.getAttribute("data-toggle-bonus-spell");
        let bonus = [...(char.bonusSpells || [])];
        if (bonus.includes(id)) bonus = bonus.filter((x) => x !== id);
        else bonus.push(id);
        char.bonusSpells = bonus;
        actions.commit();
      });
    });
    const spellListEl = container.querySelector("#step8-spell-list");
    if (spellListEl && typeof uiState.spellListScrollTop === "number") {
      spellListEl.scrollTop = uiState.spellListScrollTop;
      uiState.spellListScrollTop = null;
    }
  }


  global.DND_WIZARD_STEPS = global.DND_WIZARD_STEPS || {};
  global.DND_WIZARD_STEPS[8] = {
    id: 8,
    title: "Magias",
    desc: "Veja seus limites de truques/magias, espaços de magia e monte seu grimório.",
    render: renderStep8,
    bind: bindStep8,
  };
})(window);
