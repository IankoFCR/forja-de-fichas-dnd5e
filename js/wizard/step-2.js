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
    renderAbilitySelect,
    formatRaceBonusesText,
    uiState,
  } = global.DND_WIZARD_SHARED;

  function getFilteredBaseRaceGroups(char) {
    const allRaces = R.getData().races.filter((r) => R.matchesSourceFilter(r, char.sourceFilter));
    const sourceFiltered = allRaces.filter((r) => uiState.raceSource === "ALL" || r.source === uiState.raceSource);
    const groups = groupRacesByBase(sourceFiltered);
    const searchQ = normSearch(uiState.raceSearch).trim();
    const filteredGroups = groups.filter((g) => {
      if (!searchQ) return true;
      if (normSearch(g.displayName).includes(searchQ) || normSearch(g.key).includes(searchQ)) return true;
      return g.variants.some((v) =>
        normSearch(v.name).includes(searchQ) || normSearch(I.tRaceName(v)).includes(searchQ)
      );
    });
    return { allRaces, sourceFiltered, groups, searchQ, filteredGroups };
  }

  function renderBaseRaceCardsHtml(filteredGroups, searchQ, selectedRaceBaseKey) {
    return filteredGroups.map((g) => {
      const first = g.variants[0];
      const isGroupSelected = selectedRaceBaseKey === g.key;
      const matchedVariants = searchQ
        ? g.variants.filter((v) =>
            normSearch(v.name).includes(searchQ) || normSearch(I.tRaceName(v)).includes(searchQ)
          )
        : [];
      const matchHint = matchedVariants.length
        ? matchedVariants.slice(0, 3).map((v) => `${getSubraceLabel(v, g.key)} (${v.source})`).join(", ") + (matchedVariants.length > 3 ? ` +${matchedVariants.length - 3}` : "")
        : "";

      return `
        <button type="button" class="select-card ${isGroupSelected ? "selected" : ""}" aria-pressed="${isGroupSelected ? "true" : "false"}" data-select-base-race="${esc(g.key)}">
          <div class="card-top">
            <div class="card-title">${esc(g.displayName)}</div>
            ${g.variants.length > 1
              ? `<span class="badge badge-gold">${g.variants.length} opções</span>`
              : renderBookBadge(first.source)
            }
          </div>
          <div class="card-meta">
            <div><strong>Livros:</strong> ${g.sources.map((s) => renderBookTag(s)).join(", ")}</div>
            <div><strong>Desloc.:</strong> ${esc(I.tSpeed(first.speedText))} ${first.darkvision ? `• VE ${esc(I.tSpeedNum(first.darkvision))}` : ""}</div>
            ${matchHint ? `<div class="race-match-hint">Inclui: ${esc(matchHint)}</div>` : ""}
          </div>
        </button>
      `;
    }).join("") || `<p class="muted">Nenhuma raça encontrada para esse filtro.</p>`;
  }

  function renderSubraceCardsHtml(activeGroup, filteredVariants, char) {
    return filteredVariants.map((r) => `
      <button type="button" class="select-card ${char.raceId === r.id ? "selected" : ""}" aria-pressed="${char.raceId === r.id ? "true" : "false"}" data-select-race="${esc(r.id)}">
        <div class="card-top">
          <div class="card-title">${esc(getSubraceLabel(r, activeGroup.key))}</div>
          ${renderBookBadge(r.source, r.source === "PHB" ? "badge-gold" : "")}
        </div>
        <div class="card-meta">
          <div><strong>Bônus:</strong> ${esc(formatRaceBonusesText(r))}</div>
          <div><strong>Desloc.:</strong> ${esc(I.tSpeed(r.speedText))} ${r.darkvision ? `• VE ${esc(I.tSpeedNum(r.darkvision))}` : ""}</div>
          ${r.resist?.length ? `<div><strong>Resist.:</strong> ${esc(r.resist.map(I.tResistance).join(", "))}</div>` : ""}
        </div>
      </button>
    `).join("") || `<p class="muted">Nenhuma sub-raça encontrada para esse filtro.</p>`;
  }

  // --- STEP 2: Raça ---
  function renderStep2(char, derived) {
    const { allRaces, groups, searchQ, filteredGroups } = getFilteredBaseRaceGroups(char);
    const sources = [...new Set(allRaces.map((r) => r.source))].sort();

    const selectedRace = derived.race;
    const selectedRaceBaseKey = selectedRace ? getRaceBaseKey(selectedRace) : null;
    let activeBaseKey = uiState.selectedBaseRace;
    if (!activeBaseKey || !groups.some((g) => g.key === activeBaseKey)) {
      activeBaseKey = selectedRaceBaseKey && groups.some((g) => g.key === selectedRaceBaseKey)
        ? selectedRaceBaseKey
        : null;
    }
    const activeGroup = activeBaseKey ? groups.find((g) => g.key === activeBaseKey) : null;
    const activeTab = uiState.raceTab === "subrace" && activeGroup ? "subrace" : "base";
    uiState.raceTab = activeTab;

    let inspectorHtml = `<div class="detail-box"><p class="muted">Selecione uma raça ao lado para ver seus bônus, deslocamento e traços raciais.</p></div>`;

    if (selectedRace) {
      const abInfo = R.parseRaceAbilityInfo(selectedRace);
      const useFlex = char.useTashaAbility || abInfo.isFlexibleOnly;
      const mode = char.tashaMode || "2_1";
      const picks = char.tashaPicks || {};

      let abilityConfigHtml = "";
      if (!abInfo.isFlexibleOnly) {
        abilityConfigHtml += `
          <label style="display:flex;align-items:center;gap:8px;margin-bottom:10px;cursor:pointer;font-size:12.5px;">
            <input type="checkbox" id="toggle-tasha-ability" ${char.useTashaAbility ? "checked" : ""} style="width:auto;" />
            <span>Usar regra flexível de Tasha (+2/+1 ou +1/+1/+1 à escolha)</span>
          </label>
        `;
      } else {
        abilityConfigHtml += `<p class="badge badge-blue" style="margin-bottom:10px;">Raça usa bônus flexíveis (+2/+1 ou +1/+1/+1)</p>`;
      }

      if (useFlex) {
        const slotVals = mode === "1_1_1"
          ? [picks.plus1a, picks.plus1b, picks.plus1c]
          : [picks.plus2, picks.plus1a];
        const dups = getDuplicateSet(slotVals);

        abilityConfigHtml += `
          <div style="background:var(--bg-input);padding:10px;border-radius:var(--radius-sm);border:1px solid var(--border-subtle);margin-bottom:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
              <span style="font-size:12px;color:var(--text-secondary);">Escolha o formato dos bônus (não podem repetir atributo):</span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="btn btn-sm ${mode !== "1_1_1" ? "btn-primary" : "btn-secondary"}" data-tasha-mode="2_1">+2 / +1</button>
                <button type="button" class="btn btn-sm ${mode === "1_1_1" ? "btn-primary" : "btn-secondary"}" data-tasha-mode="1_1_1">+1 / +1 / +1</button>
              </div>
            </div>
            ${mode === "1_1_1"
              ? `
                <div class="grid-3-sm">
                  <div>
                    <label class="field-label">+1 (1º)</label>
                    ${renderAbilitySelect('data-tasha-pick="plus1a" aria-label="Bônus racial +1 (1º atributo)"', picks.plus1a, R.ABILITY_KEYS, dups.has(picks.plus1a))}
                  </div>
                  <div>
                    <label class="field-label">+1 (2º)</label>
                    ${renderAbilitySelect('data-tasha-pick="plus1b" aria-label="Bônus racial +1 (2º atributo)"', picks.plus1b, R.ABILITY_KEYS, dups.has(picks.plus1b))}
                  </div>
                  <div>
                    <label class="field-label">+1 (3º)</label>
                    ${renderAbilitySelect('data-tasha-pick="plus1c" aria-label="Bônus racial +1 (3º atributo)"', picks.plus1c, R.ABILITY_KEYS, dups.has(picks.plus1c))}
                  </div>
                </div>
              `
              : `
                <div class="grid-2-sm">
                  <div>
                    <label class="field-label">Atributo +2</label>
                    ${renderAbilitySelect('data-tasha-pick="plus2" aria-label="Bônus racial +2"', picks.plus2, R.ABILITY_KEYS, dups.has(picks.plus2))}
                  </div>
                  <div>
                    <label class="field-label">Atributo +1</label>
                    ${renderAbilitySelect('data-tasha-pick="plus1a" aria-label="Bônus racial +1"', picks.plus1a, R.ABILITY_KEYS, dups.has(picks.plus1a))}
                  </div>
                </div>
              `
            }
            ${dups.size > 0 ? renderWarning("Você selecionou o mesmo atributo mais de uma vez. Os bônus raciais devem ir para atributos diferentes; repetições são ignoradas.") : ""}
          </div>
        `;
      } else if (abInfo.choose) {
        const chosen = char.raceChoiceBonuses || [];
        const slotSlice = Array.from({ length: abInfo.choose.count }).map((_, i) => chosen[i] || "");
        const dups = getDuplicateSet(slotSlice);
        const overlapsFixed = slotSlice.some((ab) => ab && abInfo.fixed[ab]);

        abilityConfigHtml += `
          <div style="background:var(--bg-input);padding:10px;border-radius:var(--radius-sm);border:1px solid var(--border-subtle);margin-bottom:10px;">
            <div style="font-size:12px;margin-bottom:8px;color:var(--text-secondary);">
              Escolha ${abInfo.choose.count} atributo(s) diferente(s) para +${abInfo.choose.amount}:
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${Array.from({ length: abInfo.choose.count }).map((_, idx) => `
                <div style="min-width:140px;flex:1;">
                  ${renderAbilitySelect(`data-race-choice-idx="${idx}" aria-label="Escolha de atributo racial #${idx + 1}"`, chosen[idx] || "", abInfo.choose.from, dups.has(chosen[idx]))}
                </div>
              `).join("")}
            </div>
            ${dups.size > 0 ? renderWarning("Não é permitido repetir o mesmo atributo nas escolhas raciais. O valor duplicado não será somado.") : ""}
            ${overlapsFixed ? renderWarning("Este atributo já possui bônus fixo da raça — escolha outro atributo diferente.", true) : ""}
          </div>
        `;
      }

      // Race skill choices
      let raceSkillHtml = "";
      if (selectedRace.skills?.choices?.length) {
        const ch = selectedRace.skills.choices[0];
        const pool = ch.from === "any" ? R.SKILLS.map((s) => s.key) : ch.from.map((s) => s.toLowerCase());
        const picked = char.raceSkillChoices || [];
        const slotSlice = Array.from({ length: ch.count }).map((_, i) => picked[i] || "");
        const dups = getDuplicateSet(slotSlice);
        const bgSkills = new Set((derived.bg?.skills?.fixed || []).map((s) => s.toLowerCase()));
        const clsSkills = new Set((char.skillProficiencies || []).map((s) => s.toLowerCase()));
        const overlapExternal = slotSlice.some((s) => s && (bgSkills.has(s) || clsSkills.has(s)));

        raceSkillHtml = `
          <div style="background:var(--bg-input);padding:10px;border-radius:var(--radius-sm);border:1px solid var(--border-subtle);margin-bottom:10px;">
            <div style="font-size:12px;margin-bottom:8px;color:var(--text-secondary);">
              Perícias raciais à escolha (${slotSlice.filter(Boolean).length}/${ch.count}):
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${Array.from({ length: ch.count }).map((_, idx) => `
                <select data-race-skill-idx="${idx}" aria-label="Perícia racial à escolha #${idx + 1}" class="${dups.has(picked[idx]) ? "select-duplicate" : ""}" style="min-width:0;flex:1 1 160px;">
                  <option value="">-- Escolher Perícia --</option>
                  ${pool.map((sk) => {
                    const skObj = R.SKILLS.find((s) => s.key === sk);
                    return `<option value="${esc(sk)}" ${picked[idx] === sk ? "selected" : ""}>${esc(skObj ? `${skObj.pt} (${skObj.en})` : sk)}</option>`;
                  }).join("")}
                </select>
              `).join("")}
            </div>
            ${dups.size > 0 ? renderWarning("Perícia repetida na seleção racial. Escolha perícias diferentes.") : ""}
            ${overlapExternal ? renderWarning("Uma das perícias escolhidas já vem do Antecedente ou da Classe.", true) : ""}
          </div>
        `;
      }

      inspectorHtml = `
        <div class="detail-box">
          <div class="card-top" style="margin-bottom:8px;">
            <h3>${esc(I.tRaceName(selectedRace))}</h3>
            ${renderBookBadge(selectedRace.source, "badge-gold")}
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">
            <span class="badge">Tamanho: ${esc(I.tSize(selectedRace.size))}</span>
            <span class="badge">Desloc.: ${esc(I.tSpeed(selectedRace.speedText))}</span>
            ${selectedRace.darkvision ? `<span class="badge badge-blue">Visão no Escuro ${esc(I.tSpeedNum(selectedRace.darkvision))}</span>` : ""}
            ${selectedRace.resist?.length ? `<span class="badge badge-gold">Resist.: ${esc(selectedRace.resist.map(I.tResistance).join(", "))}</span>` : ""}
          </div>
          ${abilityConfigHtml}
          ${raceSkillHtml}
          ${selectedRace.traits.map((tr) => {
            const trOut = I.tRaceTrait(tr);
            return `
              <div class="trait-item">
                <h4>${esc(trOut.name)}</h4>
                <div class="trait-text">${esc(trOut.text)}</div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    }

    const tabsHtml = `
      <div class="tabs" role="tablist" aria-label="Seleção de raça e sub-raça">
        <button type="button" role="tab" aria-selected="${activeTab === "base"}" class="tab-btn ${activeTab === "base" ? "active" : ""}" data-race-tab="base">
          1. Raça Base <span class="badge" style="margin-left:6px;">${groups.length}</span>
        </button>
        <button type="button" role="tab" aria-selected="${activeTab === "subrace"}" class="tab-btn ${activeTab === "subrace" ? "active" : ""}" data-race-tab="subrace" ${activeGroup ? "" : "disabled"}>
          2. Sub-raça / Variante${activeGroup ? ` <span class="badge badge-gold" style="margin-left:6px;">${esc(activeGroup.displayName)} · ${activeGroup.variants.length}</span>` : ""}
        </button>
      </div>
    `;

    if (activeTab === "subrace" && activeGroup) {
      const ftdMissing = activeGroup.key === "Dragonborn" && !activeGroup.variants.some((v) => v.source === "FTD");
      const dragonbornTipHtml = ftdMissing
        ? `<div class="inline-warning warn-amber" style="margin-bottom:12px;">Os draconatos <strong>Metálico</strong>, <strong>Cromático</strong> e <strong>Gema</strong> pertencem ao livro <strong>FTD</strong> (Fizban's Treasury of Dragons). Habilite o livro FTD na Etapa 1 ou no filtro de livros para exibi-los aqui.</div>`
        : "";

      const categoryMap = new Map();
      for (const v of activeGroup.variants) {
        const cat = getSubraceCategory(v, activeGroup.key);
        categoryMap.set(cat, (categoryMap.get(cat) || 0) + 1);
      }
      const categories = [...categoryMap.entries()].map(([label, count]) => ({ label, count }));
      if (uiState.subraceFilter !== "ALL" && !categoryMap.has(uiState.subraceFilter)) {
        uiState.subraceFilter = "ALL";
      }

      const showSubraceFilters = activeGroup.variants.length > 6 && categories.length >= 2;
      const subSearchNorm = normSearch(uiState.subraceSearch).trim();
      const filteredVariants = activeGroup.variants.filter((v) => {
        if (uiState.subraceFilter !== "ALL" && getSubraceCategory(v, activeGroup.key) !== uiState.subraceFilter) {
          return false;
        }
        if (subSearchNorm) {
          const matchEn = normSearch(v.name).includes(subSearchNorm);
          const matchPt = normSearch(I.tRaceName(v)).includes(subSearchNorm);
          const matchRes = (v.resist || []).some((res) => normSearch(I.tResistance(res)).includes(subSearchNorm) || normSearch(res).includes(subSearchNorm));
          if (!matchEn && !matchPt && !matchRes) return false;
        }
        return true;
      });

      const subraceFiltersHtml = showSubraceFilters
        ? `
          <search class="subrace-filters" aria-label="Filtrar sub-raças">
            <div class="subrace-chips" role="group" aria-label="Filtrar linhagem ou livro">
              <button type="button" class="subrace-chip ${uiState.subraceFilter === "ALL" ? "active" : ""}" data-subrace-filter="ALL">
                Todos (${activeGroup.variants.length})
              </button>
              ${categories.map((c) => `
                <button type="button" class="subrace-chip ${uiState.subraceFilter === c.label ? "active" : ""}" data-subrace-filter="${esc(c.label)}">
                  ${esc(c.label)} (${c.count})
                </button>
              `).join("")}
            </div>
            <input type="search" id="subrace-search" class="subrace-search-input" aria-label="Filtrar cor, sub-raça ou dano" placeholder="Filtrar cor, sub-raça ou dano..." value="${esc(uiState.subraceSearch)}" />
          </search>
        `
        : "";

      return `
        ${tabsHtml}
        <div class="subrace-bar">
          <button type="button" class="btn btn-secondary btn-sm" data-race-tab="base">← Trocar Raça Base</button>
          <div class="subrace-bar-title">
            <strong>${esc(activeGroup.displayName)}</strong>
            <span class="badge badge-gold">${activeGroup.variants.length} ${activeGroup.variants.length === 1 ? "opção" : "opções"}</span>
          </div>
        </div>
        ${dragonbornTipHtml}
        ${subraceFiltersHtml}
        <div class="split-view">
          <div class="scroll-list">
            <div class="cards-grid" id="subrace-list">
              ${renderSubraceCardsHtml(activeGroup, filteredVariants, char)}
            </div>
          </div>
          <div>${inspectorHtml}</div>
        </div>
      `;
    }

    return `
      ${tabsHtml}
      <search class="filter-bar" aria-label="Filtrar raças">
        <input type="search" id="race-search" aria-label="Buscar raça ou sub-raça" placeholder="Buscar raça ou sub-raça (ex: Draconato, Metálico, Elfo, Drow)..." value="${esc(uiState.raceSearch)}" />
        <select id="race-source-filter" aria-label="Filtrar livro de raças">
          <option value="ALL">Todos os livros (${allRaces.length} versões)</option>
          ${sources.map((s) => `<option value="${esc(s)}" ${uiState.raceSource === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
        </select>
      </search>
      <div class="split-view">
        <div class="scroll-list">
          <div class="cards-grid" id="race-base-list">
            ${renderBaseRaceCardsHtml(filteredGroups, searchQ, selectedRaceBaseKey)}
          </div>
        </div>
        <div>${inspectorHtml}</div>
      </div>
    `;
  }

  function bindBaseRaceCards(container, char, actions) {
    container.querySelectorAll("[data-select-base-race]").forEach((card) => {
      card.addEventListener("click", () => {
        const baseKey = card.getAttribute("data-select-base-race");
        const allRaces = R.getData().races.filter((r) => R.matchesSourceFilter(r, char.sourceFilter));
        const sourceFiltered = allRaces.filter((r) => uiState.raceSource === "ALL" || r.source === uiState.raceSource);
        const group = groupRacesByBase(sourceFiltered).find((g) => g.key === baseKey);
        if (!group || !group.variants.length) return;

        uiState.selectedBaseRace = baseKey;
        uiState.subraceFilter = "ALL";
        uiState.subraceSearch = "";
        const alreadyInGroup = group.variants.some((v) => v.id === char.raceId);
        if (!alreadyInGroup) {
          char.raceId = group.variants[0].id;
          char.raceChoiceBonuses = [];
          char.raceSkillChoices = [];
          char.tashaPicks = { plus2: "", plus1a: "", plus1b: "", plus1c: "" };
        }
        uiState.raceTab = group.variants.length > 1 ? "subrace" : "base";
        actions.commit();
      });
    });
  }

  function bindSubraceCards(container, char, actions) {
    container.querySelectorAll("[data-select-race]").forEach((card) => {
      card.addEventListener("click", () => {
        char.raceId = card.getAttribute("data-select-race");
        char.raceChoiceBonuses = [];
        char.raceSkillChoices = [];
        char.tashaPicks = { plus2: "", plus1a: "", plus1b: "", plus1c: "" };
        actions.commit();
      });
    });
  }

  function bindStep2(container, char, actions) {
    const debouncedRaceSearch = debounce(() => {
      const listEl = container.querySelector("#race-base-list");
      if (!listEl) {
        actions.renderStepPreserveFocus("#race-search");
        return;
      }
      const { searchQ, filteredGroups } = getFilteredBaseRaceGroups(char);
      const selectedRace = R.getRaceById(char.raceId);
      const selectedRaceBaseKey = selectedRace ? getRaceBaseKey(selectedRace) : null;
      listEl.innerHTML = renderBaseRaceCardsHtml(filteredGroups, searchQ, selectedRaceBaseKey);
      bindBaseRaceCards(container, char, actions);
    }, 150);

    container.querySelector("#race-search")?.addEventListener("input", (e) => {
      uiState.raceSearch = e.target.value;
      debouncedRaceSearch();
    });
    container.querySelector("#race-source-filter")?.addEventListener("change", (e) => {
      uiState.raceSource = e.target.value;
      actions.renderStepOnly();
    });
    const tabButtons = [...container.querySelectorAll('[role="tablist"] [data-race-tab]')];
    container.querySelectorAll("[data-race-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        uiState.raceTab = btn.getAttribute("data-race-tab");
        actions.renderStepOnly();
      });
    });
    tabButtons.forEach((btn) => {
      btn.addEventListener("keydown", (e) => {
        const enabledTabs = tabButtons.filter((b) => !b.disabled);
        const idx = enabledTabs.indexOf(btn);
        if (idx === -1) return;
        let nextIdx = null;
        if (e.key === "ArrowRight") nextIdx = (idx + 1) % enabledTabs.length;
        else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + enabledTabs.length) % enabledTabs.length;
        else if (e.key === "Home") nextIdx = 0;
        else if (e.key === "End") nextIdx = enabledTabs.length - 1;
        if (nextIdx !== null) {
          e.preventDefault();
          const target = enabledTabs[nextIdx];
          uiState.raceTab = target.getAttribute("data-race-tab");
          actions.renderStepOnly();
          container.querySelector(`[role="tablist"] [data-race-tab="${uiState.raceTab}"]`)?.focus();
        }
      });
    });
    bindBaseRaceCards(container, char, actions);
    container.querySelectorAll("[data-subrace-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        uiState.subraceFilter = btn.getAttribute("data-subrace-filter");
        actions.renderStepOnly();
      });
    });
    const debouncedSubraceSearch = debounce(() => {
      const listEl = container.querySelector("#subrace-list");
      if (!listEl) {
        actions.renderStepPreserveFocus("#subrace-search");
        return;
      }
      const { groups } = getFilteredBaseRaceGroups(char);
      const selectedRace = R.getRaceById(char.raceId);
      const activeBaseKey = uiState.selectedBaseRace || (selectedRace ? getRaceBaseKey(selectedRace) : null);
      const activeGroup = activeBaseKey ? groups.find((g) => g.key === activeBaseKey) : null;
      if (!activeGroup) return;
      const subSearchNorm = normSearch(uiState.subraceSearch).trim();
      const filteredVariants = activeGroup.variants.filter((v) => {
        if (uiState.subraceFilter !== "ALL" && getSubraceCategory(v, activeGroup.key) !== uiState.subraceFilter) {
          return false;
        }
        if (subSearchNorm) {
          const matchEn = normSearch(v.name).includes(subSearchNorm);
          const matchPt = normSearch(I.tRaceName(v)).includes(subSearchNorm);
          const matchRes = (v.resist || []).some((res) => normSearch(I.tResistance(res)).includes(subSearchNorm) || normSearch(res).includes(subSearchNorm));
          if (!matchEn && !matchPt && !matchRes) return false;
        }
        return true;
      });
      listEl.innerHTML = renderSubraceCardsHtml(activeGroup, filteredVariants, char);
      bindSubraceCards(container, char, actions);
    }, 150);

    container.querySelector("#subrace-search")?.addEventListener("input", (e) => {
      uiState.subraceSearch = e.target.value;
      debouncedSubraceSearch();
    });
    bindSubraceCards(container, char, actions);
    container.querySelector("#toggle-tasha-ability")?.addEventListener("change", (e) => {
      char.useTashaAbility = e.target.checked;
      actions.commit();
    });
    container.querySelectorAll("[data-tasha-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        char.tashaMode = btn.getAttribute("data-tasha-mode");
        actions.commit();
      });
    });
    container.querySelectorAll("[data-tasha-pick]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const slot = sel.getAttribute("data-tasha-pick");
        char.tashaPicks = char.tashaPicks || {};
        char.tashaPicks[slot] = e.target.value;
        actions.commit();
      });
    });
    container.querySelectorAll("[data-race-choice-idx]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const idx = parseInt(sel.getAttribute("data-race-choice-idx"), 10);
        char.raceChoiceBonuses[idx] = e.target.value;
        actions.commit();
      });
    });
    container.querySelectorAll("[data-race-skill-idx]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const idx = parseInt(sel.getAttribute("data-race-skill-idx"), 10);
        char.raceSkillChoices[idx] = e.target.value;
        actions.commit();
      });
    });
  }


  global.DND_WIZARD_STEPS = global.DND_WIZARD_STEPS || {};
  global.DND_WIZARD_STEPS[2] = {
    id: 2,
    title: 'Raça',
    desc: 'Escolha sua raça/sub-raça, bônus de atributos (tradicional ou Tasha) e perícias raciais.',
    render: renderStep2,
    bind: bindStep2,
  };
})(window);
