(function (global) {
  "use strict";

  const R = global.DND_RULES;
  const I = global.DND_I18N;

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normSearch(str) {
    return String(str || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }

  function bookTooltipAttrs(source) {
    const full = R.getBookName(source);
    if (!full || full === source) return "";
    return `data-tooltip="${esc(full)}" aria-label="${esc(source)} — ${esc(full)}"`;
  }

  function renderBookBadge(source, extraClass = "") {
    const cls = ["badge", extraClass].filter(Boolean).join(" ");
    const attrs = bookTooltipAttrs(source);
    return `<span class="${cls}"${attrs ? " " + attrs : ""}>${esc(source)}</span>`;
  }

  function renderBookTag(source) {
    const attrs = bookTooltipAttrs(source);
    if (!attrs) return esc(source);
    return `<span class="book-tag" ${attrs}>${esc(source)}</span>`;
  }

  (function initBookTooltips() {
    if (typeof document === "undefined") return;
    let tipEl = null;
    let activeTarget = null;

    const ensureTip = () => {
      if (!tipEl) {
        tipEl = document.createElement("div");
        tipEl.className = "ui-tooltip";
        tipEl.setAttribute("role", "tooltip");
        document.body.appendChild(tipEl);
      }
      return tipEl;
    };

    const hideTip = () => {
      activeTarget = null;
      if (tipEl) tipEl.classList.remove("visible");
    };

    const showTip = (target) => {
      const text = target?.getAttribute("data-tooltip");
      if (!text) {
        hideTip();
        return;
      }
      activeTarget = target;
      const tip = ensureTip();
      tip.textContent = text;
      tip.classList.add("visible");

      const rect = target.getBoundingClientRect();
      const tipRect = tip.getBoundingClientRect();
      const gap = 8;

      let top = rect.top - tipRect.height - gap;
      if (top < 8) {
        top = rect.bottom + gap;
      }
      let left = rect.left + rect.width / 2 - tipRect.width / 2;
      left = Math.max(8, Math.min(left, global.innerWidth - tipRect.width - 8));

      tip.style.top = `${Math.round(top)}px`;
      tip.style.left = `${Math.round(left)}px`;
    };

    document.addEventListener("mouseover", (e) => {
      const target = e.target?.closest?.("[data-tooltip]");
      if (target) {
        if (target !== activeTarget) showTip(target);
      } else if (activeTarget) {
        hideTip();
      }
    });

    document.addEventListener("mouseout", (e) => {
      if (!activeTarget) return;
      const related = e.relatedTarget?.closest?.("[data-tooltip]");
      if (related !== activeTarget) {
        hideTip();
      }
    });

    document.addEventListener("focusin", (e) => {
      const target = e.target?.closest?.("[data-tooltip]");
      if (target) showTip(target);
    });

    document.addEventListener("focusout", () => hideTip());
    document.addEventListener("scroll", hideTip, true);
    document.addEventListener("mousedown", hideTip);
  })();

  const RACE_BASE_FAMILY = {
    "Astral Elf": "Elf",
    "Sea Elf": "Elf",
    "Eladrin": "Elf",
    "Shadar-Kai": "Elf",
    "Duergar": "Dwarf",
    "Deep Gnome": "Gnome",
    "Githyanki": "Gith",
    "Githzerai": "Gith",
    "Yuan-Ti": "Yuan-ti",
    "Yuan-ti Pureblood": "Yuan-ti",
  };

  function getRaceBaseKey(race) {
    if (!race) return "";
    const raw = String(race.baseName || race.name || "")
      .replace(/\s*\([^)]*\)\s*$/, "")
      .split(";")[0]
      .trim();
    return RACE_BASE_FAMILY[raw] || raw;
  }

  function getSubraceLabel(race, baseKey) {
    if (!race) return "";
    const display = I.tRaceName(race);
    const baseDisplay = I.tBaseRaceKey(baseKey || getRaceBaseKey(race));
    if (normSearch(display) === normSearch(baseDisplay)) {
      return I.isPt() ? "Padrão" : "Standard";
    }
    const match = display.match(/\(([^)]+)\)\s*$/);
    if (match) return match[1].trim();
    const semiIdx = display.indexOf(";");
    if (semiIdx !== -1) return display.slice(semiIdx + 1).trim();
    return display;
  }

  function getSubraceCategory(race, baseKey) {
    if (!race) return "";
    if (baseKey === "Dragonborn") {
      if (race.source === "PHB") return I.isPt() ? "Padrão (PHB)" : "Standard (PHB)";
      if (race.name.includes("(Chromatic;")) return I.isPt() ? "Cromático (FTD)" : "Chromatic (FTD)";
      if (race.name.includes("(Metallic;")) return I.isPt() ? "Metálico (FTD)" : "Metallic (FTD)";
      if (race.name.includes("(Gem;")) return I.isPt() ? "Gema (FTD)" : "Gem (FTD)";
      if (race.name.includes("(Draconblood;")) return I.isPt() ? "Sangue Dracônico (EGW)" : "Draconblood (EGW)";
      if (race.name.includes("(Ravenite;")) return I.isPt() ? "Ravenita (EGW)" : "Ravenite (EGW)";
    }
    return race.source;
  }

  function groupRacesByBase(races) {
    const map = new Map();
    for (const r of races) {
      const key = getRaceBaseKey(r);
      if (!map.has(key)) {
        map.set(key, {
          key,
          displayName: I.tBaseRaceKey(key),
          variants: [],
          sources: [],
        });
      }
      const g = map.get(key);
      g.variants.push(r);
      if (!g.sources.includes(r.source)) g.sources.push(r.source);
    }

    const groups = [...map.values()];
    for (const g of groups) {
      g.sources.sort((a, b) => (a === "PHB" ? -1 : b === "PHB" ? 1 : a.localeCompare(b)));
      g.variants.sort((a, b) => {
        const aPhb = a.source === "PHB" ? 0 : 1;
        const bPhb = b.source === "PHB" ? 0 : 1;
        if (aPhb !== bPhb) return aPhb - bPhb;
        const aPlain = a.name.includes("(") ? 1 : 0;
        const bPlain = b.name.includes("(") ? 1 : 0;
        if (aPlain !== bPlain) return aPlain - bPlain;
        const lblCmp = getSubraceLabel(a, g.key).localeCompare(getSubraceLabel(b, g.key), "pt-BR");
        if (lblCmp !== 0) return lblCmp;
        return a.source.localeCompare(b.source);
      });
    }
    groups.sort((a, b) => a.displayName.localeCompare(b.displayName, "pt-BR"));
    return groups;
  }

  function getDuplicateSet(values) {
    const seen = new Set();
    const dups = new Set();
    for (const v of values) {
      if (!v) continue;
      if (seen.has(v)) dups.add(v);
      seen.add(v);
    }
    return dups;
  }

  function renderWarning(msg, amber = false) {
    if (!msg) return "";
    return `<div class="inline-warning ${amber ? "warn-amber" : ""}">⚠ ${esc(msg)}</div>`;
  }

  function formatRaceBonusesText(race) {
    const info = R.parseRaceAbilityInfo(race);
    if (info.isFlexibleOnly) return "+2/+1 ou +1/+1/+1 à escolha";
    const parts = [];
    for (const [k, v] of Object.entries(info.fixed)) {
      parts.push(`${R.ABILITY_LABELS[k]?.short || k.toUpperCase()} +${v}`);
    }
    if (info.choose) {
      parts.push(`+${info.choose.amount} em ${info.choose.count} atributo(s)`);
    }
    return parts.join(", ") || "Flexível";
  }

  const uiState = {
    raceSearch: "",
    raceSource: "ALL",
    raceTab: "base",
    selectedBaseRace: null,
    subraceFilter: "ALL",
    subraceSearch: "",
    bgSearch: "",
    bgSource: "ALL",
    itemSearch: "",
    itemCat: "ALL",
    itemRarity: "ALL",
    customItemName: "",
    customItemCat: "gear",
    spellSearch: "",
    spellLevel: "ALL",
    spellSchool: "ALL",
    spellClassOnly: true,
    expandedSpells: new Set(),
    expandedSelectedSpells: new Set(),
    expandedCatalogItems: new Set(),
    expandedInventoryItems: new Set(),
    featSearchByLevel: {},
    dmgMagicDrafts: {},
    catalogAlert: "",
  };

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

  // --- STEP 2: Raça ---
  function renderAbilitySelect(attrName, val, allowedKeys, isDuplicate) {
    return `
      <select ${attrName} class="${isDuplicate ? "select-duplicate" : ""}">
        <option value="">-- Escolher --</option>
        ${allowedKeys.map((k) => `
          <option value="${k}" ${val === k ? "selected" : ""}>${R.ABILITY_LABELS[k]?.pt || k.toUpperCase()} (${R.ABILITY_LABELS[k]?.short || k.toUpperCase()})</option>
        `).join("")}
      </select>
    `;
  }

  function renderStep2(char, derived) {
    const allRaces = R.getData().races.filter((r) => R.matchesSourceFilter(r, char.sourceFilter));
    const sources = [...new Set(allRaces.map((r) => r.source))].sort();
    const sourceFiltered = allRaces.filter((r) => uiState.raceSource === "ALL" || r.source === uiState.raceSource);
    const groups = groupRacesByBase(sourceFiltered);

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

    const searchQ = normSearch(uiState.raceSearch).trim();
    const filteredGroups = groups.filter((g) => {
      if (!searchQ) return true;
      if (normSearch(g.displayName).includes(searchQ) || normSearch(g.key).includes(searchQ)) return true;
      return g.variants.some((v) =>
        normSearch(v.name).includes(searchQ) || normSearch(I.tRaceName(v)).includes(searchQ)
      );
    });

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
                    ${renderAbilitySelect('data-tasha-pick="plus1a"', picks.plus1a, R.ABILITY_KEYS, dups.has(picks.plus1a))}
                  </div>
                  <div>
                    <label class="field-label">+1 (2º)</label>
                    ${renderAbilitySelect('data-tasha-pick="plus1b"', picks.plus1b, R.ABILITY_KEYS, dups.has(picks.plus1b))}
                  </div>
                  <div>
                    <label class="field-label">+1 (3º)</label>
                    ${renderAbilitySelect('data-tasha-pick="plus1c"', picks.plus1c, R.ABILITY_KEYS, dups.has(picks.plus1c))}
                  </div>
                </div>
              `
              : `
                <div class="grid-2-sm">
                  <div>
                    <label class="field-label">Atributo +2</label>
                    ${renderAbilitySelect('data-tasha-pick="plus2"', picks.plus2, R.ABILITY_KEYS, dups.has(picks.plus2))}
                  </div>
                  <div>
                    <label class="field-label">Atributo +1</label>
                    ${renderAbilitySelect('data-tasha-pick="plus1a"', picks.plus1a, R.ABILITY_KEYS, dups.has(picks.plus1a))}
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
                  ${renderAbilitySelect(`data-race-choice-idx="${idx}"`, chosen[idx] || "", abInfo.choose.from, dups.has(chosen[idx]))}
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
                <select data-race-skill-idx="${idx}" class="${dups.has(picked[idx]) ? "select-duplicate" : ""}" style="min-width:0;flex:1 1 160px;">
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
            <div class="cards-grid">
              ${filteredVariants.map((r) => `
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
              `).join("") || `<p class="muted">Nenhuma sub-raça encontrada para esse filtro.</p>`}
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
          <div class="cards-grid">
            ${filteredGroups.map((g) => {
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
            }).join("") || `<p class="muted">Nenhuma raça encontrada para esse filtro.</p>`}
          </div>
        </div>
        <div>${inspectorHtml}</div>
      </div>
    `;
  }

  function bindStep2(container, char, actions) {
    container.querySelector("#race-search")?.addEventListener("input", (e) => {
      uiState.raceSearch = e.target.value;
      actions.renderStepPreserveFocus("#race-search");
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
    container.querySelectorAll("[data-subrace-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        uiState.subraceFilter = btn.getAttribute("data-subrace-filter");
        actions.renderStepOnly();
      });
    });
    container.querySelector("#subrace-search")?.addEventListener("input", (e) => {
      uiState.subraceSearch = e.target.value;
      actions.renderStepPreserveFocus("#subrace-search");
    });
    container.querySelectorAll("[data-select-race]").forEach((card) => {
      card.addEventListener("click", () => {
        char.raceId = card.getAttribute("data-select-race");
        char.raceChoiceBonuses = [];
        char.raceSkillChoices = [];
        char.tashaPicks = { plus2: "", plus1a: "", plus1b: "", plus1c: "" };
        actions.commit();
      });
    });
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

  // --- STEP 3: Classe, Subclasse, Perícias da Classe & ASI/Talentos ---
  function renderStep3(char, derived) {
    const classes = R.getData().classes;
    const selectedCls = derived.cls;
    const allFeats = R.getData().feats.filter((f) => R.matchesSourceFilter(f, char.sourceFilter));

    let progressionHtml = "";
    if (selectedCls) {
      const validSubclasses = (selectedCls.subclasses || []).filter((s) =>
        R.matchesSourceFilter(s, char.sourceFilter)
      );
      const scUnlocked = char.level >= selectedCls.subclassLevel;
      const unlockedAsi = R.getUnlockedAsiLevels(selectedCls, char.level);
      const unlockedFeatures = derived.features;

      // Class skill choices
      const allowedFrom = selectedCls.skillChoices?.from || [];
      const allowAny = allowedFrom === "any";
      const maxClassSkills = selectedCls.skillChoices?.count ?? 2;
      const allowedSkills = allowAny
        ? R.SKILLS
        : R.SKILLS.filter((sk) => allowedFrom.map((s) => s.toLowerCase()).includes(sk.key));

      const raceSkillSet = new Set([
        ...(derived.race?.skills?.fixed || []).map((s) => s.toLowerCase()),
        ...(char.raceSkillChoices || []).map((s) => s.toLowerCase()),
      ]);
      const bgSkillSet = new Set((derived.bg?.skills?.fixed || []).map((s) => s.toLowerCase()));
      const pickedClassSkills = (char.skillProficiencies || []).filter((s) =>
        allowedSkills.some((sk) => sk.key === s)
      );
      const limitReached = pickedClassSkills.length >= maxClassSkills;

      progressionHtml = `
        <div class="panel" style="margin-top:16px;">
          <div class="panel-title">
            <span>${esc(I.tClassName(selectedCls))} — Progressão até Nível ${char.level}</span>
            <div style="display:flex;gap:6px;align-items:center;">
              ${renderBookBadge(selectedCls.source, "badge-gold")}
              <span class="badge badge-gold">Dado de Vida: d${selectedCls.hd}</span>
            </div>
          </div>
          <div class="form-grid" style="margin-bottom:14px;">
            <div>
              <div class="field-label">Salvaguardas (Saving Throws)</div>
              <div>${(selectedCls.savingThrows || []).map((s) => R.ABILITY_LABELS[s]?.short || s.toUpperCase()).join(", ") || "-"}</div>
            </div>
            <div>
              <div class="field-label">Armaduras &amp; Armas</div>
              <div class="text-secondary" style="font-size:12.5px;">
                ${esc([...I.tProfList(selectedCls.armorProficiencies), ...I.tProfList(selectedCls.weaponProficiencies)].join(", ") || "Nenhuma")}
              </div>
            </div>
          </div>

          <!-- Subclass Picker -->
          <div style="background:var(--bg-input);padding:12px;border-radius:var(--radius-sm);border:1px solid var(--border-subtle);margin-bottom:14px;">
            <label class="field-label" for="subclass-select">
              ${esc(I.tSubclassTitle(selectedCls.subclassTitle))}
              ${scUnlocked ? `<span class="badge badge-green" style="margin-left:6px;">Desbloqueada no nível ${selectedCls.subclassLevel}</span>` : `<span class="badge badge-red" style="margin-left:6px;">Desbloqueia no nível ${selectedCls.subclassLevel}</span>`}
              ${derived.subclass ? `<span style="margin-left:6px;">${renderBookBadge(derived.subclass.source)}</span>` : ""}
            </label>
            <select id="subclass-select" ${scUnlocked ? "" : "disabled"}>
              <option value="">-- Selecione a Subclasse (${validSubclasses.length} disponíveis) --</option>
              ${validSubclasses.map((sc) => `
                <option value="${esc(sc.id)}" ${char.subclassId === sc.id ? "selected" : ""}>${esc(I.tSubclassName(sc))} (${esc(sc.source)})${sc.homebrew ? " [HB]" : ""}</option>
              `).join("")}
            </select>
          </div>

          <!-- Class Skills Picker (with strict limit) -->
          <div style="background:var(--bg-input);padding:12px;border-radius:var(--radius-sm);border:1px solid var(--border-subtle);margin-bottom:14px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
              <span class="field-label" style="margin:0;">Perícias da Classe (${esc(I.tClassName(selectedCls))})</span>
              <span class="badge ${limitReached ? "badge-green" : "badge-gold"}">
                Escolhidas: ${pickedClassSkills.length} / ${maxClassSkills}
              </span>
            </div>
            <p class="text-secondary" style="font-size:12px;margin-bottom:10px;">
              Escolha até ${maxClassSkills} perícia(s) da lista permitida da classe. Perícias já ganhas por Raça ou Antecedente aparecem marcadas automaticamente sem gastar suas escolhas.
            </p>
            <div class="skills-grid">
              ${allowedSkills.map((sk) => {
                const fromRace = raceSkillSet.has(sk.key);
                const fromBg = bgSkillSet.has(sk.key);
                const isAuto = fromRace || fromBg;
                const isChecked = pickedClassSkills.includes(sk.key);
                const disabled = isAuto || (!isChecked && limitReached);
                return `
                  <label class="skill-row ${isChecked || isAuto ? "proficient" : ""}" style="cursor:${disabled ? "not-allowed" : "pointer"};opacity:${!isChecked && !isAuto && limitReached ? "0.55" : "1"};">
                    <div class="skill-left">
                      <input type="checkbox"
                        data-class-skill="${esc(sk.key)}"
                        ${isChecked || isAuto ? "checked" : ""}
                        ${disabled ? "disabled" : ""}
                        style="width:auto;"
                      />
                      <div>
                        <div style="font-size:12.5px;font-weight:500;">${esc(sk.pt)} <span class="muted">(${esc(sk.en)})</span></div>
                        <div style="font-size:11px;color:var(--text-muted);">
                          ${R.ABILITY_LABELS[sk.ability].short}
                          ${fromRace ? " • Raça" : ""}${fromBg ? " • Antecedente" : ""}
                        </div>
                      </div>
                    </div>
                  </label>
                `;
              }).join("")}
            </div>
          </div>

          <!-- ASI / Feats -->
          <div style="margin-bottom:14px;">
            <div class="field-label" style="margin-bottom:8px;">Aumentos de Atributo (ASI) e Talentos (Feats)</div>
            ${unlockedAsi.length === 0
              ? `<p class="muted" style="font-size:12.5px;">Nenhum ASI desbloqueado no nível ${char.level} (próximo no nível ${selectedCls.asiLevels[0] || 4}).</p>`
              : unlockedAsi.map((lvl) => {
                  const choice = char.asiChoices?.[String(lvl)] || { type: "asi", asiMode: "2", asiAb1: "", asiAb2: "", featId: "", featAbility: "" };
                  const asiMode = choice.asiMode || "2";
                  const featSearch = uiState.featSearchByLevel[lvl] || "";
                  const featSearchNorm = normSearch(featSearch);
                  const filteredFeats = allFeats.filter((f) => {
                    if (!featSearchNorm) return true;
                    const fOut = I.tFeat(f);
                    return normSearch(f.name).includes(featSearchNorm) || normSearch(fOut.name).includes(featSearchNorm);
                  });
                  const chosenFeat = choice.featId ? R.getFeatById(choice.featId) : null;
                  const asiDup = asiMode === "1_1" && choice.asiAb1 && choice.asiAb2 && choice.asiAb1 === choice.asiAb2;

                  return `
                    <div style="background:var(--bg-input);padding:12px;border-radius:var(--radius-sm);border:1px solid var(--border-subtle);margin-bottom:10px;">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px;flex-wrap:wrap;">
                        <strong>Nível ${lvl}</strong>
                        <div style="display:flex;gap:6px;">
                          <button type="button" class="btn btn-sm ${choice.type !== "feat" ? "btn-primary" : "btn-secondary"}" data-asi-type="asi" data-asi-lvl="${lvl}">+2 Atributos (ASI)</button>
                          <button type="button" class="btn btn-sm ${choice.type === "feat" ? "btn-primary" : "btn-secondary"}" data-asi-type="feat" data-asi-lvl="${lvl}">Talento (Feat)</button>
                        </div>
                      </div>
                      ${choice.type === "feat"
                        ? `
                          <input type="search" aria-label="Filtrar talentos do nível ${lvl}" placeholder="Filtrar talentos..." value="${esc(featSearch)}" data-feat-search="${lvl}" style="margin-bottom:8px;" />
                          <select data-feat-select="${lvl}">
                            <option value="">-- Escolha um Talento (${filteredFeats.length}) --</option>
                            ${filteredFeats.map((f) => {
                              const fOut = I.tFeat(f);
                              return `<option value="${esc(f.id)}" ${choice.featId === f.id ? "selected" : ""}>${esc(fOut.name)} (${esc(f.source)})${fOut.prerequisite ? ` [Req: ${esc(fOut.prerequisite)}]` : ""}</option>`;
                            }).join("")}
                          </select>
                          ${chosenFeat ? (() => {
                            const chosenFeatOut = I.tFeat(chosenFeat);
                            return `
                            <div style="margin-top:8px;font-size:12px;color:var(--text-secondary);">
                              ${chosenFeatOut.prerequisite ? `<div style="color:var(--accent-gold);margin-bottom:4px;">Pré-requisito: ${esc(chosenFeatOut.prerequisite)}</div>` : ""}
                              ${chosenFeat.ability ? `
                                <div style="margin-bottom:6px;">
                                  <label class="field-label">Bônus de atributo do talento (+${chosenFeat.ability.amount})</label>
                                  <select data-feat-ability="${lvl}" style="width:180px;">
                                    <option value="">-- Escolher --</option>
                                    ${chosenFeat.ability.options.map((ab) => `
                                      <option value="${ab}" ${(choice.featAbility || (chosenFeat.ability.options.length === 1 ? chosenFeat.ability.options[0] : "")) === ab ? "selected" : ""}>${R.ABILITY_LABELS[ab]?.pt || ab.toUpperCase()} (+${chosenFeat.ability.amount})</option>
                                    `).join("")}
                                  </select>
                                </div>
                              ` : ""}
                              <div class="trait-text">${esc(chosenFeatOut.description)}</div>
                            </div>
                          `;
                          })() : ""}
                        `
                        : `
                          <div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap;">
                            <button type="button" class="btn btn-sm ${asiMode !== "1_1" ? "btn-primary" : "btn-secondary"}" data-asi-mode="2" data-asi-lvl="${lvl}">+2 em 1 Atributo</button>
                            <button type="button" class="btn btn-sm ${asiMode === "1_1" ? "btn-primary" : "btn-secondary"}" data-asi-mode="1_1" data-asi-lvl="${lvl}">+1 em 2 Atributos</button>
                          </div>
                          ${asiMode === "1_1"
                            ? `
                              <div class="grid-2-sm">
                                <div>
                                  <label class="field-label">Atributo +1 (1º)</label>
                                  ${renderAbilitySelect(`data-asi-slot="asiAb1" data-asi-lvl="${lvl}"`, choice.asiAb1 || "", R.ABILITY_KEYS, asiDup)}
                                </div>
                                <div>
                                  <label class="field-label">Atributo +1 (2º)</label>
                                  ${renderAbilitySelect(`data-asi-slot="asiAb2" data-asi-lvl="${lvl}"`, choice.asiAb2 || "", R.ABILITY_KEYS, asiDup)}
                                </div>
                              </div>
                              ${asiDup ? renderWarning("Os dois bônus de +1 não podem ir para o mesmo atributo. Use o modo '+2 em 1 Atributo' ou escolha atributos diferentes.") : ""}
                            `
                            : `
                              <div style="max-width:240px;">
                                <label class="field-label">Atributo +2</label>
                                ${renderAbilitySelect(`data-asi-slot="asiAb1" data-asi-lvl="${lvl}"`, choice.asiAb1 || "", R.ABILITY_KEYS, false)}
                              </div>
                            `
                          }
                        `
                      }
                    </div>
                  `;
                }).join("")
            }
          </div>

          <!-- Unlocked Features -->
          <div>
            <div class="field-label" style="margin-bottom:8px;">Habilidades Desbloqueadas (${unlockedFeatures.length})</div>
            <div style="max-height:360px;overflow-y:auto;padding-right:4px;">
              ${unlockedFeatures.map((f) => {
                const fOut = I.tClassFeature(f);
                const srcLabel = f.isSubclass && derived.subclass ? I.tSubclassName(derived.subclass) : I.tClassName(selectedCls);
                return `
                  <details class="spell-card" style="margin-bottom:6px;">
                    <summary style="cursor:pointer;font-weight:600;display:flex;justify-content:space-between;align-items:center;">
                      <span>Nv. ${f.level} — ${esc(fOut.name)}</span>
                      <span class="badge ${f.isSubclass ? "badge-gold" : ""}">${esc(srcLabel)}</span>
                    </summary>
                    <div class="spell-desc">${esc(fOut.text || "Sem descrição adicional.")}</div>
                  </details>
                `;
              }).join("")}
            </div>
          </div>
        </div>
      `;
    }

    return `
      <div class="cards-grid">
        ${classes.map((c) => `
          <button type="button" class="select-card ${char.classId === c.id ? "selected" : ""}" aria-pressed="${char.classId === c.id ? "true" : "false"}" data-select-class="${esc(c.id)}">
            <div class="card-top">
              <div class="card-title">${esc(I.tClassName(c))} ${c.homebrew ? `<span class="badge badge-blue" style="margin-left:4px;">HB</span>` : ""}</div>
              <div style="display:flex;gap:4px;align-items:center;">
                ${renderBookBadge(c.source)}
                <span class="badge">d${c.hd}</span>
              </div>
            </div>
            <div class="card-meta">
              <div><strong>Saves:</strong> ${(c.savingThrows || []).map((s) => R.ABILITY_LABELS[s]?.short || s.toUpperCase()).join(", ")}</div>
              <div><strong>Perícias:</strong> ${c.skillChoices?.count || 2} à escolha</div>
              <div><strong>Magia:</strong> ${c.casterProgression ? `${esc(c.casterProgression)} (${R.ABILITY_LABELS[c.spellcastingAbility]?.short || c.spellcastingAbility})` : "Não conjurador"}</div>
              <div><strong>Subclasse:</strong> Nível ${c.subclassLevel}</div>
            </div>
          </button>
        `).join("")}
      </div>
      ${progressionHtml}
    `;
  }

  function bindStep3(container, char, actions) {
    container.querySelectorAll("[data-select-class]").forEach((card) => {
      card.addEventListener("click", () => {
        const newId = card.getAttribute("data-select-class");
        if (char.classId !== newId) {
          char.classId = newId;
          char.subclassId = "";
          char.skillProficiencies = [];
          char.skillExpertise = [];
          char.startingGearChoices = {};
          char.startingGearSubPicks = {};
          char.hpRolls = {};
        }
        actions.commit();
      });
    });

    container.querySelector("#subclass-select")?.addEventListener("change", (e) => {
      char.subclassId = e.target.value;
      actions.commit();
    });

    container.querySelectorAll("[data-class-skill]").forEach((cb) => {
      cb.addEventListener("change", (e) => {
        const key = cb.getAttribute("data-class-skill");
        const cls = R.getClassById(char.classId);
        const max = cls?.skillChoices?.count ?? 2;
        const allowedFrom = cls?.skillChoices?.from || [];
        const allowedSet = allowedFrom === "any" ? null : new Set(allowedFrom.map((s) => s.toLowerCase()));
        let list = (char.skillProficiencies || []).filter((s) => !allowedSet || allowedSet.has(s));

        if (e.target.checked) {
          if (list.length >= max) {
            e.target.checked = false;
            actions.toast(`Limite de ${max} perícias da classe atingido.`);
            return;
          }
          if (!list.includes(key)) list.push(key);
        } else {
          list = list.filter((s) => s !== key);
          char.skillExpertise = (char.skillExpertise || []).filter((s) => s !== key);
        }
        char.skillProficiencies = list;
        actions.commit();
      });
    });

    container.querySelectorAll("[data-asi-type]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lvl = btn.getAttribute("data-asi-lvl");
        const type = btn.getAttribute("data-asi-type");
        char.asiChoices[lvl] = char.asiChoices[lvl] || { asiMode: "2", asiAb1: "", asiAb2: "", featId: "", featAbility: "" };
        char.asiChoices[lvl].type = type;
        actions.commit();
      });
    });

    container.querySelectorAll("[data-asi-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lvl = btn.getAttribute("data-asi-lvl");
        const mode = btn.getAttribute("data-asi-mode");
        char.asiChoices[lvl] = char.asiChoices[lvl] || { type: "asi", asiAb1: "", asiAb2: "" };
        char.asiChoices[lvl].asiMode = mode;
        actions.commit();
      });
    });

    container.querySelectorAll("[data-asi-slot]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const lvl = sel.getAttribute("data-asi-lvl");
        const slot = sel.getAttribute("data-asi-slot");
        char.asiChoices[lvl] = char.asiChoices[lvl] || { type: "asi", asiMode: "2" };
        char.asiChoices[lvl][slot] = e.target.value;
        actions.commit();
      });
    });

    container.querySelectorAll("[data-feat-search]").forEach((inp) => {
      inp.addEventListener("input", (e) => {
        const lvl = inp.getAttribute("data-feat-search");
        uiState.featSearchByLevel[lvl] = e.target.value;
        actions.renderStepPreserveFocus(`[data-feat-search="${lvl}"]`);
      });
    });

    container.querySelectorAll("[data-feat-select]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const lvl = sel.getAttribute("data-feat-select");
        char.asiChoices[lvl] = char.asiChoices[lvl] || { type: "feat" };
        char.asiChoices[lvl].featId = e.target.value;
        char.asiChoices[lvl].featAbility = "";
        actions.commit();
      });
    });

    container.querySelectorAll("[data-feat-ability]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const lvl = sel.getAttribute("data-feat-ability");
        if (char.asiChoices[lvl]) {
          char.asiChoices[lvl].featAbility = e.target.value;
          actions.commit();
        }
      });
    });
  }

  // --- STEP 4: Antecedente ---
  function renderStep4(char, derived) {
    const allBgs = R.getData().backgrounds.filter((b) => R.matchesSourceFilter(b, char.sourceFilter));
    const sources = [...new Set(allBgs.map((b) => b.source))].sort();
    const filtered = allBgs.filter((b) => {
      if (uiState.bgSource !== "ALL" && b.source !== uiState.bgSource) return false;
      if (uiState.bgSearch) {
        const q = normSearch(uiState.bgSearch);
        if (!normSearch(b.name).includes(q) && !normSearch(I.tBgName(b)).includes(q)) return false;
      }
      return true;
    });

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
          <div class="cards-grid">
            ${filtered.map((b) => {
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
            }).join("") || `<p class="muted">Nenhum antecedente encontrado.</p>`}
          </div>
        </div>
        <div>${inspectorHtml}</div>
      </div>
    `;
  }

  function bindStep4(container, char, actions) {
    container.querySelector("#bg-search")?.addEventListener("input", (e) => {
      uiState.bgSearch = e.target.value;
      actions.renderStepPreserveFocus("#bg-search");
    });
    container.querySelector("#bg-source-filter")?.addEventListener("change", (e) => {
      uiState.bgSource = e.target.value;
      actions.renderStepOnly();
    });
    container.querySelectorAll("[data-select-bg]").forEach((card) => {
      card.addEventListener("click", () => {
        char.backgroundId = card.getAttribute("data-select-bg");
        actions.commit();
      });
    });
  }

  // --- STEP 5: Atributos ---
  function renderStep5(char, derived) {
    const method = char.abilityMethod || "pointbuy";
    const spent = R.getPointBuySpent(char.baseAbilities);
    const remaining = 27 - spent;

    const stdVals = R.ABILITY_KEYS.map((k) => String(char.standardAssignments?.[k] ?? ""));
    const stdDups = getDuplicateSet(stdVals);
    const rollVals = R.ABILITY_KEYS.map((k) => {
      const v = char.rolledAssignments?.[k];
      return v !== null && v !== undefined && v !== "" ? String(v) : "";
    });
    const rollDups = getDuplicateSet(rollVals);

    let methodControls = "";
    if (method === "pointbuy") {
      methodControls = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px;">
          <div>Valores entre <strong>8 e 15</strong>. Orçamento: <strong>27 pontos</strong>.</div>
          <div class="badge ${remaining < 0 ? "badge-red" : remaining === 0 ? "badge-green" : "badge-gold"}">
            Pontos restantes: ${remaining} / 27
          </div>
        </div>
      `;
    } else if (method === "standard") {
      methodControls = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px;">
          <div>Distribua os 6 valores padrão sem repetir: <strong>15, 14, 13, 12, 10, 8</strong> (selecionar um valor em uso troca automaticamente).</div>
          <button type="button" class="btn btn-sm btn-secondary" id="btn-reset-standard">Resetar Padrão</button>
        </div>
        ${stdDups.size > 0 ? renderWarning("Há valores repetidos no Standard Array. Cada atributo deve receber um número único da lista.") : ""}
      `;
    } else if (method === "roll") {
      const pool = char.rolledPool || [];
      methodControls = `
        <div style="margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
            <div>Role <strong>4d6 e descarte o menor dado</strong> 6 vezes, depois atribua cada resultado abaixo (sem repetir).</div>
            <button type="button" class="btn btn-sm btn-primary" id="btn-roll-4d6">Rolar 4d6 (6x)</button>
          </div>
          ${pool.length > 0 ? `
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${pool.map((r, i) => `
                <div class="badge badge-gold" style="padding:5px 10px;">
                  #${i + 1}: <strong style="margin:0 4px;">${r.total}</strong> <span class="muted">(${r.dice.join(", ")})</span>
                </div>
              `).join("")}
            </div>
          ` : `<p class="muted">Clique em "Rolar 4d6 (6x)" para gerar seus valores.</p>`}
          ${rollDups.size > 0 ? renderWarning("Uma mesma rolagem foi atribuída a mais de um atributo.") : ""}
        </div>
      `;
    } else {
      methodControls = `<p class="text-secondary" style="margin-bottom:12px;">Insira manualmente os valores base (3 a 20) obtidos na sua mesa.</p>`;
    }

    const usedStdVals = R.ABILITY_KEYS.map((k) => Number(char.standardAssignments?.[k]));
    const usedRollIdx = new Set(Object.values(char.rolledAssignments || {}).filter((v) => v !== null && v !== undefined && v !== ""));

    return `
      <div class="tabs">
        <button type="button" class="tab-btn ${method === "pointbuy" ? "active" : ""}" data-ab-method="pointbuy">Point Buy (27 pts)</button>
        <button type="button" class="tab-btn ${method === "standard" ? "active" : ""}" data-ab-method="standard">Standard Array</button>
        <button type="button" class="tab-btn ${method === "roll" ? "active" : ""}" data-ab-method="roll">Rolagem 4d6</button>
        <button type="button" class="tab-btn ${method === "manual" ? "active" : ""}" data-ab-method="manual">Manual</button>
      </div>

      <div class="panel">
        ${methodControls}
        <div class="table-scroll">
        <table class="ability-table">
          <caption class="visually-hidden">Distribuição e cálculo de atributos</caption>
          <thead>
            <tr>
              <th scope="col">Atributo</th>
              <th scope="col">Valor Base</th>
              <th scope="col">Raça</th>
              <th scope="col">ASI / Talento</th>
              <th scope="col">Total</th>
              <th scope="col">Modificador</th>
            </tr>
          </thead>
          <tbody>
            ${R.ABILITY_KEYS.map((k) => {
              const b = derived.abilities[k];
              let inputCell = "";
              if (method === "pointbuy") {
                const v = Number(char.baseAbilities[k] ?? 8);
                const nextCost = v < 15 ? (R.POINT_BUY_COSTS[v + 1] - R.POINT_BUY_COSTS[v]) : 0;
                inputCell = `
                  <div class="stepper-ctrl">
                    <button type="button" data-pb-dec="${k}" ${v <= 8 ? "disabled" : ""}>-</button>
                    <strong style="min-width:24px;display:inline-block;">${v}</strong>
                    <button type="button" data-pb-inc="${k}" ${v >= 15 || remaining < nextCost ? "disabled" : ""}>+</button>
                  </div>
                `;
              } else if (method === "standard") {
                const cur = Number(char.standardAssignments?.[k] ?? 10);
                inputCell = `
                  <select data-std-select="${k}" class="${stdDups.has(String(cur)) ? "select-duplicate" : ""}" style="width:110px;">
                    ${R.STANDARD_ARRAY.map((val) => {
                      const takenElsewhere = usedStdVals.includes(val) && cur !== val;
                      return `<option value="${val}" ${cur === val ? "selected" : ""}>${val}${takenElsewhere ? " (trocar)" : ""}</option>`;
                    }).join("")}
                  </select>
                `;
              } else if (method === "roll") {
                const curIdx = char.rolledAssignments?.[k];
                const pool = char.rolledPool || [];
                const hasDup = curIdx !== null && curIdx !== undefined && rollDups.has(String(curIdx));
                inputCell = `
                  <select data-roll-select="${k}" class="${hasDup ? "select-duplicate" : ""}" style="width:140px;">
                    <option value="">-- Escolher --</option>
                    ${pool.map((r, i) => {
                      const taken = usedRollIdx.has(String(i)) && String(curIdx) !== String(i);
                      return `<option value="${i}" ${String(curIdx) === String(i) ? "selected" : ""}>#${i + 1}: ${r.total}${taken ? " (trocar)" : ""}</option>`;
                    }).join("")}
                  </select>
                `;
              } else {
                inputCell = `<input type="number" min="3" max="20" value="${b.base}" data-manual-ab="${k}" style="width:76px;text-align:center;" />`;
              }

              return `
                <tr>
                  <td><strong>${R.ABILITY_LABELS[k].pt}</strong> <span class="muted">(${R.ABILITY_LABELS[k].short})</span></td>
                  <td>${inputCell}</td>
                  <td>${b.race ? `<span class="badge badge-blue">+${b.race}</span>` : "-"}</td>
                  <td>${b.asi ? `<span class="badge badge-green">+${b.asi}</span>` : "-"}</td>
                  <td><strong style="font-size:16px;">${b.total}</strong></td>
                  <td><span class="badge badge-gold" style="font-size:13px;">${R.formatMod(b.mod)}</span></td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
        </div>
      </div>

      ${(() => {
        const hd = derived.cls?.hd || 8;
        const avgPerLvl = Math.floor(hd / 2) + 1;
        const conMod = derived.abilities.con.mod;
        const hpMethod = char.hpMethod === "roll" ? "roll" : "average";

        return `
          <div class="panel">
            <div class="panel-title">
              <span>Pontos de Vida (PV / HP)</span>
              <span class="badge badge-gold">PV Máx: ${derived.maxHp} (Dado: d${hd} • CON ${R.formatMod(conMod)})</span>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="btn btn-sm ${hpMethod === "average" ? "btn-primary" : "btn-secondary"}" data-hp-method="average">Média (Padrão: ${avgPerLvl} + CON/nível)</button>
                <button type="button" class="btn btn-sm ${hpMethod === "roll" ? "btn-primary" : "btn-secondary"}" data-hp-method="roll">Rolagem (1d${hd} + CON/nível)</button>
              </div>
              ${hpMethod === "roll" && char.level > 1 ? `<button type="button" class="btn btn-sm btn-secondary" id="btn-roll-all-hp">Rolar Todos (Nv. 2–${char.level})</button>` : ""}
            </div>
            <p class="text-secondary" style="font-size:12px;margin-bottom:${hpMethod === "roll" ? "10px" : "0"};">
              No <strong>Nível 1</strong>, os PV iniciais são sempre o máximo do dado (<strong>${hd} + ${R.formatMod(conMod)} = ${Math.max(1, hd + conMod)}</strong>).
              ${hpMethod === "average" ? `Do nível 2 em diante, soma-se a média fixa (${avgPerLvl} + CON).` : ""}
            </p>
            ${hpMethod === "roll" ? (
              char.level === 1
                ? `<p class="muted" style="font-size:12px;">A rolagem de dado de vida começa a partir do nível 2.</p>`
                : `
                  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px;">
                    ${Array.from({ length: char.level - 1 }, (_, i) => i + 2).map((lvl) => {
                      const val = char.hpRolls?.[String(lvl)] || "";
                      const effDie = val ? Math.min(hd, Math.max(1, Number(val))) : avgPerLvl;
                      const gained = Math.max(1, effDie + conMod);
                      return `
                        <div style="background:var(--bg-input);border:1px solid var(--border-subtle);border-radius:var(--radius-sm);padding:8px;">
                          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;font-size:12px;">
                            <strong>Nível ${lvl}</strong>
                            <span class="muted">+${gained} PV</span>
                          </div>
                          <div style="display:flex;gap:6px;align-items:center;">
                            <input type="number" min="1" max="${hd}" placeholder="${avgPerLvl}" value="${esc(val)}" data-hp-input-lvl="${lvl}" style="padding:4px 6px;" />
                            <button type="button" class="btn btn-sm btn-secondary" data-hp-roll-lvl="${lvl}" title="Rolar 1d${hd}">🎲</button>
                          </div>
                        </div>
                      `;
                    }).join("")}
                  </div>
                `
            ) : ""}
          </div>
        `;
      })()}
    `;
  }

  function bindStep5(container, char, actions) {
    container.querySelectorAll("[data-ab-method]").forEach((btn) => {
      btn.addEventListener("click", () => {
        char.abilityMethod = btn.getAttribute("data-ab-method");
        actions.commit();
      });
    });

    container.querySelectorAll("[data-pb-dec]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const k = btn.getAttribute("data-pb-dec");
        char.baseAbilities[k] = Math.max(8, (Number(char.baseAbilities[k]) || 8) - 1);
        actions.commit();
      });
    });
    container.querySelectorAll("[data-pb-inc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const k = btn.getAttribute("data-pb-inc");
        char.baseAbilities[k] = Math.min(15, (Number(char.baseAbilities[k]) || 8) + 1);
        actions.commit();
      });
    });

    container.querySelectorAll("[data-std-select]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const k = sel.getAttribute("data-std-select");
        const newVal = parseInt(e.target.value, 10);
        const oldVal = char.standardAssignments[k];
        for (const other of R.ABILITY_KEYS) {
          if (other !== k && char.standardAssignments[other] === newVal) {
            char.standardAssignments[other] = oldVal;
            actions.toast(`Valor ${newVal} trocado com ${R.ABILITY_LABELS[other].short}.`);
            break;
          }
        }
        char.standardAssignments[k] = newVal;
        actions.commit();
      });
    });

    container.querySelector("#btn-reset-standard")?.addEventListener("click", () => {
      char.standardAssignments = { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 };
      actions.commit();
    });

    container.querySelector("#btn-roll-4d6")?.addEventListener("click", () => {
      char.rolledPool = Array.from({ length: 6 }, () => R.roll4d6DropLowest()).sort((a, b) => b.total - a.total);
      char.rolledAssignments = { str: "0", dex: "1", con: "2", int: "3", wis: "4", cha: "5" };
      actions.commit();
    });

    container.querySelectorAll("[data-roll-select]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const k = sel.getAttribute("data-roll-select");
        const newVal = e.target.value;
        const oldVal = char.rolledAssignments[k];
        if (newVal !== "") {
          for (const other of R.ABILITY_KEYS) {
            if (other !== k && String(char.rolledAssignments[other]) === String(newVal)) {
              char.rolledAssignments[other] = oldVal;
              actions.toast(`Rolagem #${parseInt(newVal, 10) + 1} trocada com ${R.ABILITY_LABELS[other].short}.`);
              break;
            }
          }
        }
        char.rolledAssignments[k] = newVal === "" ? null : newVal;
        actions.commit();
      });
    });

    container.querySelectorAll("[data-manual-ab]").forEach((inp) => {
      inp.addEventListener("change", (e) => {
        const k = inp.getAttribute("data-manual-ab");
        char.baseAbilities[k] = Math.max(3, Math.min(20, parseInt(e.target.value, 10) || 10));
        actions.commit();
      });
    });

    container.querySelectorAll("[data-hp-method]").forEach((btn) => {
      btn.addEventListener("click", () => {
        char.hpMethod = btn.getAttribute("data-hp-method");
        actions.commit();
      });
    });

    container.querySelector("#btn-roll-all-hp")?.addEventListener("click", () => {
      const cls = R.getClassById(char.classId);
      const hd = cls?.hd || 8;
      char.hpRolls = char.hpRolls || {};
      for (let l = 2; l <= char.level; l++) {
        char.hpRolls[String(l)] = R.rollHitDie(hd);
      }
      actions.toast(`Dados de vida (Nv. 2–${char.level}) rolados!`);
      actions.commit();
    });

    container.querySelectorAll("[data-hp-roll-lvl]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lvl = btn.getAttribute("data-hp-roll-lvl");
        const cls = R.getClassById(char.classId);
        const hd = cls?.hd || 8;
        char.hpRolls = char.hpRolls || {};
        char.hpRolls[lvl] = R.rollHitDie(hd);
        actions.commit();
      });
    });

    container.querySelectorAll("[data-hp-input-lvl]").forEach((inp) => {
      inp.addEventListener("change", (e) => {
        const lvl = inp.getAttribute("data-hp-input-lvl");
        const cls = R.getClassById(char.classId);
        const hd = cls?.hd || 8;
        char.hpRolls = char.hpRolls || {};
        if (e.target.value === "") {
          delete char.hpRolls[lvl];
        } else {
          char.hpRolls[lvl] = Math.max(1, Math.min(hd, parseInt(e.target.value, 10) || 1));
        }
        actions.commit();
      });
    });
  }

  // --- STEP 6: Proficiências (Resumo Perícias + Especialização + Idiomas & Ferramentas via Select) ---
  function renderLanguageSelect(attr, val, autoSet, dups) {
    const isDup = val && (dups.has(val) || autoSet.has(val.toLowerCase()));
    return `
      <select ${attr} class="${isDup ? "select-duplicate" : ""}">
        <option value="">-- Escolher Idioma --</option>
        <optgroup label="Idiomas Comuns">
          ${R.LANGUAGES.standard.map((l) => {
            const known = autoSet.has(l.toLowerCase());
            return `<option value="${esc(l)}" ${val === l ? "selected" : ""}>${esc(I.tLanguage(l))}${known ? " (já conhecido)" : ""}</option>`;
          }).join("")}
        </optgroup>
        <optgroup label="Idiomas Exóticos">
          ${R.LANGUAGES.exotic.map((l) => {
            const known = autoSet.has(l.toLowerCase());
            return `<option value="${esc(l)}" ${val === l ? "selected" : ""}>${esc(I.tLanguage(l))}${known ? " (já conhecido)" : ""}</option>`;
          }).join("")}
        </optgroup>
      </select>
    `;
  }

  function renderToolSelect(attr, val, category, autoSet, dups) {
    const isDup = val && (dups.has(val) || autoSet.has(val.toLowerCase()));
    const groups = category === "artisan"
      ? [{ label: "Ferramentas de Artesão", items: R.TOOLS.artisan }]
      : category === "instrument"
        ? [{ label: "Instrumentos Musicais", items: R.TOOLS.instrument }]
        : category === "gaming"
          ? [{ label: "Jogos (Gaming Sets)", items: R.TOOLS.gaming }]
          : [
              { label: "Ferramentas de Artesão", items: R.TOOLS.artisan },
              { label: "Instrumentos Musicais", items: R.TOOLS.instrument },
              { label: "Jogos (Gaming Sets)", items: R.TOOLS.gaming },
              { label: "Kits & Veículos", items: R.TOOLS.other },
            ];
    return `
      <select ${attr} class="${isDup ? "select-duplicate" : ""}">
        <option value="">-- Escolher Ferramenta --</option>
        ${groups.map((g) => `
          <optgroup label="${esc(g.label)}">
            ${g.items.map((t) => {
              const known = autoSet.has(t.toLowerCase());
              return `<option value="${esc(t)}" ${val === t ? "selected" : ""}>${esc(t)}${known ? " (já possui)" : ""}</option>`;
            }).join("")}
          </optgroup>
        `).join("")}
      </select>
    `;
  }

  function renderStep6(char, derived) {
    const cls = derived.cls;
    const canExpertise = cls && (cls.name === "Rogue" || (cls.name === "Bard" && char.level >= 3));
    const maxExpertise = cls?.name === "Rogue" ? (char.level >= 6 ? 4 : 2) : cls?.name === "Bard" ? (char.level >= 10 ? 4 : 2) : 0;

    // Languages
    const autoLangs = [...new Set([
      ...(derived.race?.languages?.fixed || []),
      ...(derived.bg?.languagesFixed || []),
    ])];
    const autoLangSet = new Set(autoLangs.map((l) => l.toLowerCase()));
    const langSlotCount = R.getGrantedLanguageSlotCount(derived.race, derived.bg);
    const grantedLangPicks = Array.from({ length: langSlotCount }, (_, i) => char.languages?.[i] || "");
    const extraLangPicks = char.extraLanguages || [];
    const allLangChoices = [...grantedLangPicks, ...extraLangPicks];
    const langDups = getDuplicateSet(allLangChoices);
    const langAutoOverlap = allLangChoices.some((l) => l && autoLangSet.has(l.toLowerCase()));

    // Tools
    const fixedTools = R.getFixedTools(cls, derived.bg);
    const fixedToolSet = new Set(fixedTools.map((t) => t.toLowerCase()));
    const toolSlots = R.getGrantedToolChoices(cls, derived.bg);
    const grantedToolPicks = toolSlots.map((_, i) => char.toolProficiencies?.[i] || "");
    const extraToolPicks = char.extraTools || [];
    const allToolChoices = [...grantedToolPicks, ...extraToolPicks];
    const toolDups = getDuplicateSet(allToolChoices);
    const toolAutoOverlap = allToolChoices.some((t) => t && fixedToolSet.has(t.toLowerCase()));

    // Weapon Masteries
    const masteryInfo = derived.weaponMastery || { maxCount: 0, ruleLabel: "", weapons: [] };
    const eligibleMasteryWeapons = masteryInfo.maxCount > 0
      ? R.getEligibleMasteryWeapons(char, cls, derived.subclass, derived.abilities)
      : [];
    const masterySlots = Array.from({ length: masteryInfo.maxCount }, (_, i) => char.weaponMasteries?.[i] || "");
    const masteryDups = getDuplicateSet(masterySlots);

    return `
      <div class="panel">
        <div class="panel-title">
          <span>Resumo das Perícias</span>
          ${canExpertise
            ? `<span class="badge badge-gold">Especialização (2x): ${(char.skillExpertise || []).length} / ${maxExpertise}</span>`
            : `<span class="badge">Perícias escolhidas na Etapa 3 (Classe)</span>`
          }
        </div>
        <p class="text-secondary" style="font-size:12.5px;margin-bottom:12px;">
          Aqui você visualiza os bônus finais de todas as 18 perícias (Raça + Antecedente + Classe).
          ${canExpertise ? ` Como ${esc(cls.name)} nível ${char.level}, marque até ${maxExpertise} perícias proficientes com <strong>Especialização (2x)</strong>.` : ""}
        </p>

        <div class="skills-grid">
          ${derived.skills.list.map((sk) => `
            <div class="skill-row ${sk.proficient ? "proficient" : ""}">
              <div class="skill-left">
                <span class="prof-dot ${sk.expertise ? "double" : sk.proficient ? "filled" : ""}"></span>
                <div>
                  <div style="font-size:13px;font-weight:500;">${esc(sk.pt)} <span class="muted">(${esc(sk.en)})</span></div>
                  <div style="font-size:11px;color:var(--text-muted);">
                    ${R.ABILITY_LABELS[sk.ability].short}
                    ${sk.sources.length ? ` • ${sk.sources.join(", ")}` : sk.jackOfAllTrades ? " • Jack of All Trades (+1/2 prof)" : ""}
                  </div>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:8px;">
                ${sk.proficient && canExpertise ? `
                  <label title="Especialização (2x bônus de proficiência)" style="font-size:11px;display:flex;align-items:center;gap:3px;cursor:pointer;">
                    <input type="checkbox" data-skill-exp="${esc(sk.key)}" ${sk.expertise ? "checked" : ""} ${!sk.expertise && (char.skillExpertise || []).length >= maxExpertise ? "disabled" : ""} style="width:auto;" />
                    2x
                  </label>
                ` : ""}
                <div class="skill-bonus">${R.formatMod(sk.bonus)}</div>
              </div>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="panel">
        <div class="panel-title">
          <span>Idiomas</span>
          <button type="button" class="btn btn-sm btn-secondary" id="btn-add-extra-lang">+ Idioma Extra</button>
        </div>
        <div style="margin-bottom:10px;">
          <div class="field-label">Idiomas Automáticos (Raça / Antecedente)</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${(autoLangs.length ? autoLangs : ["Common"]).map((l) => `<span class="badge badge-green">${esc(I.tLanguage(l))}</span>`).join("")}
          </div>
        </div>
        ${langSlotCount > 0 ? `
          <div class="field-label" style="margin-top:10px;">Idiomas Concedidos para Escolher (${langSlotCount})</div>
          <div class="form-grid" style="margin-bottom:10px;">
            ${grantedLangPicks.map((val, idx) => `
              <div>
                ${renderLanguageSelect(`data-lang-slot="${idx}"`, val, autoLangSet, langDups)}
              </div>
            `).join("")}
          </div>
        ` : `<p class="muted" style="font-size:12px;">Sua raça e antecedente não concedem idiomas extras à escolha.</p>`}
        ${extraLangPicks.length > 0 ? `
          <div class="field-label" style="margin-top:10px;">Idiomas Adicionais</div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${extraLangPicks.map((val, idx) => `
              <div style="display:flex;gap:8px;align-items:center;">
                ${renderLanguageSelect(`data-extra-lang="${idx}"`, val, autoLangSet, langDups)}
                <button type="button" class="btn btn-sm btn-danger" data-del-extra-lang="${idx}">✕</button>
              </div>
            `).join("")}
          </div>
        ` : ""}
        ${langDups.size > 0 ? renderWarning("Você selecionou o mesmo idioma mais de uma vez. Idiomas não podem ser repetidos.") : ""}
        ${langAutoOverlap ? renderWarning("Você selecionou um idioma que já conhece automaticamente pela Raça ou Antecedente.", true) : ""}
      </div>

      <div class="panel">
        <div class="panel-title">
          <span>Ferramentas (Tools &amp; Kits)</span>
          <button type="button" class="btn btn-sm btn-secondary" id="btn-add-extra-tool">+ Ferramenta Extra</button>
        </div>
        <div style="margin-bottom:10px;">
          <div class="field-label">Ferramentas Automáticas (Classe / Antecedente)</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${fixedTools.length ? fixedTools.map((t) => `<span class="badge badge-green">${esc(t)}</span>`).join("") : `<span class="muted" style="font-size:12px;">Nenhuma fixa</span>`}
          </div>
        </div>
        ${toolSlots.length > 0 ? `
          <div class="field-label" style="margin-top:10px;">Escolhas de Ferramenta Concedidas (${toolSlots.length})</div>
          <div class="form-grid" style="margin-bottom:10px;">
            ${toolSlots.map((slot, idx) => `
              <div>
                <div style="font-size:11.5px;color:var(--text-secondary);margin-bottom:4px;">${esc(slot.label)}</div>
                ${renderToolSelect(`data-tool-slot="${idx}"`, grantedToolPicks[idx], slot.category, fixedToolSet, toolDups)}
              </div>
            `).join("")}
          </div>
        ` : ""}
        ${extraToolPicks.length > 0 ? `
          <div class="field-label" style="margin-top:10px;">Ferramentas Adicionais</div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${extraToolPicks.map((val, idx) => `
              <div style="display:flex;gap:8px;align-items:center;">
                ${renderToolSelect(`data-extra-tool="${idx}"`, val, "any", fixedToolSet, toolDups)}
                <button type="button" class="btn btn-sm btn-danger" data-del-extra-tool="${idx}">✕</button>
              </div>
            `).join("")}
          </div>
        ` : ""}
        ${toolDups.size > 0 ? renderWarning("Você selecionou a mesma ferramenta mais de uma vez. Escolha ferramentas diferentes.") : ""}
        ${toolAutoOverlap ? renderWarning("Você selecionou uma ferramenta que já possui automaticamente pela Classe ou Antecedente.", true) : ""}
      </div>

      ${(masteryInfo.maxCount > 0 || masteryInfo.ruleLabel) ? `
        <div class="panel">
          <div class="panel-title">
            <span>Maestria de Armas</span>
            ${masteryInfo.maxCount > 0
              ? `<span class="badge badge-gold">${masteryInfo.weapons.length} / ${masteryInfo.maxCount}</span>`
              : `<span class="badge">Bloqueado</span>`
            }
          </div>
          <p class="text-secondary" style="font-size:12.5px;margin-bottom:10px;">
            ${esc(masteryInfo.ruleLabel)}. Sempre que terminar um <strong>Descanso Longo</strong>, você pode trocar suas escolhas de maestria.
          </p>
          ${masteryInfo.maxCount > 0 ? `
            <div class="form-grid" style="margin-bottom:10px;">
              ${masterySlots.map((val, idx) => {
                const isDup = val && masteryDups.has(val.toLowerCase());
                return `
                  <div>
                    <div style="font-size:11.5px;color:var(--text-secondary);margin-bottom:4px;">Arma com Maestria #${idx + 1}</div>
                    <select data-mastery-slot="${idx}" ${isDup ? 'style="border-color:var(--accent-crimson);"' : ""}>
                      <option value="">-- Selecionar arma --</option>
                      ${eligibleMasteryWeapons.map((w) => {
                        const isCorp = (w.properties || []).some((p) => p.toLowerCase() === "corporal");
                        const tag = isCorp ? " [Corporal]" : w.source === "Xyleff" ? " [HB]" : "";
                        return `<option value="${esc(w.id)}" ${val === w.id ? "selected" : ""}>${esc(w.name)} (${esc(w.mastery)})${tag}</option>`;
                      }).join("")}
                    </select>
                  </div>
                `;
              }).join("")}
            </div>
            ${masteryDups.size > 0 ? renderWarning("Você selecionou a mesma arma mais de uma vez. Escolha tipos de armas diferentes.") : ""}
            ${masteryInfo.weapons.length > 0 ? `
              <div style="display:flex;flex-direction:column;gap:6px;margin-top:8px;">
                ${masteryInfo.weapons.map((w) => `
                  <div style="font-size:12px;padding:6px 10px;border:1px solid var(--border-subtle);border-radius:6px;background:var(--bg-elevated);">
                    <strong>${esc(w.name)}</strong> — <span class="badge badge-gold" style="font-size:10.5px;">${esc(w.mastery)}</span>
                    <div class="text-secondary" style="margin-top:3px;">${esc(R.WEAPON_MASTERY_DESCRIPTIONS[w.mastery] || "")}</div>
                  </div>
                `).join("")}
              </div>
            ` : ""}
          ` : ""}
        </div>
      ` : ""}
    `;
  }

  function bindStep6(container, char, actions) {
    container.querySelectorAll("[data-skill-exp]").forEach((cb) => {
      cb.addEventListener("change", (e) => {
        const key = cb.getAttribute("data-skill-exp");
        let list = [...(char.skillExpertise || [])];
        if (e.target.checked) {
          if (!list.includes(key)) list.push(key);
        } else {
          list = list.filter((s) => s !== key);
        }
        char.skillExpertise = list;
        actions.commit();
      });
    });

    container.querySelectorAll("[data-lang-slot]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const idx = parseInt(sel.getAttribute("data-lang-slot"), 10);
        char.languages[idx] = e.target.value;
        actions.commit();
      });
    });
    container.querySelector("#btn-add-extra-lang")?.addEventListener("click", () => {
      char.extraLanguages = char.extraLanguages || [];
      char.extraLanguages.push("");
      actions.commit();
    });
    container.querySelectorAll("[data-extra-lang]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const idx = parseInt(sel.getAttribute("data-extra-lang"), 10);
        char.extraLanguages[idx] = e.target.value;
        actions.commit();
      });
    });
    container.querySelectorAll("[data-del-extra-lang]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = parseInt(btn.getAttribute("data-del-extra-lang"), 10);
        char.extraLanguages.splice(idx, 1);
        actions.commit();
      });
    });

    container.querySelectorAll("[data-tool-slot]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const idx = parseInt(sel.getAttribute("data-tool-slot"), 10);
        char.toolProficiencies[idx] = e.target.value;
        actions.commit();
      });
    });
    container.querySelector("#btn-add-extra-tool")?.addEventListener("click", () => {
      char.extraTools = char.extraTools || [];
      char.extraTools.push("");
      actions.commit();
    });
    container.querySelectorAll("[data-extra-tool]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const idx = parseInt(sel.getAttribute("data-extra-tool"), 10);
        char.extraTools[idx] = e.target.value;
        actions.commit();
      });
    });
    container.querySelectorAll("[data-del-extra-tool]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = parseInt(btn.getAttribute("data-del-extra-tool"), 10);
        char.extraTools.splice(idx, 1);
        actions.commit();
      });
    });

    container.querySelectorAll("[data-mastery-slot]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const idx = parseInt(sel.getAttribute("data-mastery-slot"), 10);
        char.weaponMasteries = Array.isArray(char.weaponMasteries) ? [...char.weaponMasteries] : [];
        char.weaponMasteries[idx] = e.target.value;
        actions.commit();
      });
    });
  }

  // --- STEP 7: Equipamento (Escolhas Iniciais ou Dinheiro + Catálogo) ---
  function renderWildcardPickers(pickers, prefix, char) {
    if (!pickers || !pickers.length) return "";
    return `
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 4px 22px;">
        ${pickers.map((pk) => {
          const list = R.getItemsForPickerKind(pk.kind);
          const pickKey = `${prefix}_${pk.suffix}`;
          const cur = char.startingGearSubPicks?.[pickKey] || "";
          return `
            <div style="min-width:0;flex:1 1 170px;">
              <label class="field-label" style="font-size:10.5px;">${esc(pk.label)}</label>
              <select data-gear-subpick="${esc(pickKey)}">
                <option value="">-- Escolher ${esc(pk.label)} --</option>
                ${list.map((it) => `<option value="${esc(it.id)}" ${cur === it.id ? "selected" : ""}>${esc(I.tItem(it).name)}</option>`).join("")}
              </select>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  function renderStep7(char, derived) {
    const items = R.getData().items;
    const itemSearchNorm = normSearch(uiState.itemSearch);
    const filtered = items.filter((it) => {
      if (uiState.itemCat !== "ALL" && it.category !== uiState.itemCat) return false;
      const itRarity = it.rarity || "none";
      if (uiState.itemRarity !== "ALL" && itRarity !== uiState.itemRarity) return false;
      if (itemSearchNorm) {
        const itOut = I.tItem(it);
        if (!normSearch(it.name).includes(itemSearchNorm) && !normSearch(itOut.name).includes(itemSearchNorm)) return false;
      }
      return true;
    }).slice(0, 80);

    const cls = derived.cls;
    const bg = derived.bg;
    const gearMode = char.startingGearMode || "equipment";
    const parsedGear = R.parseStartingEquipment(cls);
    const wealthCfg = cls ? R.STARTING_WEALTH[cls.name] : null;
    const dmgTier = R.getHigherLevelWealthTier(char.level);
    const totalCp = R.getTotalCurrencyCp(char.currency);

    let starterPanelHtml = "";
    if (cls || bg) {
      starterPanelHtml = `
        <div class="panel">
          <div class="panel-title">
            <span>Equipamento Inicial vs. Ouro Inicial</span>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn btn-sm ${gearMode === "equipment" ? "btn-primary" : "btn-secondary"}" data-gear-mode="equipment">Equipamento da Classe</button>
              <button type="button" class="btn btn-sm ${gearMode === "gold" ? "btn-primary" : "btn-secondary"}" data-gear-mode="gold">Ouro Inicial (PHB)</button>
            </div>
          </div>

          ${gearMode === "equipment"
            ? `
              ${parsedGear.map((grp) => {
                if (grp.type === "fixed") {
                  return `
                    <div class="choice-group">
                      <div><strong>Item fixo:</strong> ${esc(grp.text)}</div>
                      ${renderWildcardPickers(grp.pickers, String(grp.index), char)}
                    </div>
                  `;
                }
                const chosenKey = char.startingGearChoices?.[String(grp.index)] || grp.options[0]?.key;
                return `
                  <div class="choice-group">
                    <div class="field-label" style="margin-bottom:4px;">Escolha uma opção:</div>
                    ${grp.options.map((opt) => {
                      const active = chosenKey === opt.key;
                      return `
                        <div>
                          <label class="choice-opt">
                            <input type="radio" name="gear-grp-${grp.index}" data-gear-choice="${grp.index}" value="${esc(opt.key)}" ${active ? "checked" : ""} />
                            <span><strong>(${esc(opt.key)})</strong> ${esc(opt.text)}</span>
                          </label>
                          ${active ? renderWildcardPickers(opt.pickers, `${grp.index}_${opt.key}`, char) : ""}
                        </div>
                      `;
                    }).join("")}
                  </div>
                `;
              }).join("")}
              ${bg?.equipment ? `<div class="text-secondary" style="font-size:12.5px;margin:8px 0;"><strong>Do Antecedente (${esc(bg.name)}):</strong> ${esc(bg.equipment)}</div>` : ""}
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
                <button type="button" class="btn btn-primary" id="btn-apply-chosen-gear">Aplicar Equipamento Escolhido ao Inventário</button>
              </div>
            `
            : `
              <div style="background:var(--bg-input);padding:12px;border-radius:var(--radius-sm);border:1px solid var(--border-subtle);">
                ${wealthCfg
                  ? `
                    <div style="margin-bottom:10px;">
                      Pela regra opcional do PHB, um(a) <strong>${esc(cls.name)}</strong> começa com <strong>${esc(wealthCfg.label)}</strong> (média: ${wealthCfg.avg} PO) para comprar seus equipamentos no catálogo abaixo.
                    </div>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                      <button type="button" class="btn btn-sm btn-primary" id="btn-roll-wealth">Rolar ${esc(wealthCfg.label)}</button>
                      <button type="button" class="btn btn-sm btn-secondary" id="btn-avg-wealth">Usar Média (${wealthCfg.avg} PO)</button>
                      ${char.lastWealthRoll ? `<span class="badge badge-gold">Última rolagem: ${char.lastWealthRoll.total} PO (${char.lastWealthRoll.rolls.join(" + ")})</span>` : ""}
                    </div>
                  `
                  : `<p class="muted">Selecione uma Classe na Etapa 3 para ver a fórmula de Ouro Inicial.</p>`
                }
              </div>
            `
          }
        </div>
      `;
    }

    let dmgPanelHtml = "";
    if (dmgTier) {
      const dmgSlots = [];
      (dmgTier.magicItems || []).forEach((group) => {
        for (let i = 1; i <= group.count; i++) {
          dmgSlots.push({
            key: `${dmgTier.tier}_${group.rarity}_${i}`,
            rarity: group.rarity,
            label: group.count > 1 ? `Item ${group.rarity} ${i}` : `Item ${group.rarity}`,
          });
        }
      });
      const openSlotsCount = dmgSlots.filter((s) => !char.equipment.some((e) => e.dmgSlotKey === s.key)).length;

      dmgPanelHtml = `
        <div class="panel">
          <div class="panel-title">
            <span>Riqueza Inicial de Nível ${char.level} (DMG 2014 — ${esc(dmgTier.labelTier)})</span>
            <span class="badge badge-gold">${esc(dmgTier.formulaLabel)}</span>
          </div>
          <div class="text-secondary" style="font-size:13px;margin-bottom:10px;">
            Pela tabela do DMG 2014, além do equipamento/ouro inicial normal, personagens de <strong>${esc(dmgTier.labelTier)}</strong> recebem <strong>${esc(dmgTier.formulaLabel)}</strong> (média: ${dmgTier.avg.toLocaleString("pt-BR")} PO). O valor aplicado é somado ao seu ouro atual.
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px;">
            <button type="button" class="btn btn-sm btn-primary" id="btn-roll-dmg-wealth">Rolar e Somar (${esc(dmgTier.formulaLabel)})</button>
            <button type="button" class="btn btn-sm btn-secondary" id="btn-avg-dmg-wealth">Somar Média (${dmgTier.avg.toLocaleString("pt-BR")} PO)</button>
            ${char.lastDmgWealthRoll
              ? `<span class="badge badge-gold">${char.lastDmgWealthRoll.isAvg
                ? `Última aplicação (média): +${char.lastDmgWealthRoll.total.toLocaleString("pt-BR")} PO`
                : `Última rolagem (${esc(char.lastDmgWealthRoll.tier)}): +${char.lastDmgWealthRoll.total.toLocaleString("pt-BR")} PO (${char.lastDmgWealthRoll.baseGp} + ${char.lastDmgWealthRoll.rolls.join("+")} × ${dmgTier.mult})`}</span>`
              : ""}
          </div>
          <div style="padding-top:10px;border-top:1px solid var(--border-subtle);">
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">
              <strong style="font-size:12.5px;">Itens Mágicos Sugeridos:</strong>
              ${dmgTier.magicItems.map((m) => `<span class="badge badge-gold">${esc(m.label)}</span>`).join("")}
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${dmgSlots.map((slot) => {
                const addedItem = char.equipment.find((e) => e.dmgSlotKey === slot.key);
                if (addedItem) {
                  return `
                    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                      <span class="badge badge-gold" style="min-width:120px;text-align:center;">${esc(slot.label)}</span>
                      <span class="badge badge-green">✓ ${esc(I.tItem(addedItem).name)}</span>
                      <span class="muted" style="font-size:11.5px;">(remova do inventário para alterar)</span>
                    </div>
                  `;
                }
                const rarityKeyMap = { Comum: "common", Incomum: "uncommon", Raro: "rare", "Muito Raro": "very rare", "Lendário": "legendary" };
                const rarityKey = rarityKeyMap[slot.rarity] || "uncommon";
                const pool = items
                  .filter((it) => (it.rarity || "none") === rarityKey)
                  .slice()
                  .sort((a, b) => I.tItem(a).name.localeCompare(I.tItem(b).name, "pt-BR"));
                const selectedId = uiState.dmgMagicDrafts[slot.key] || "";
                return `
                  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                    <span class="badge badge-gold" style="min-width:120px;text-align:center;">${esc(slot.label)}</span>
                    <select data-dmg-slot-select="${esc(slot.key)}" aria-label="${esc(slot.label)}" style="flex:1;min-width:200px;">
                      <option value="">-- Selecione um item (${esc(slot.rarity)}) --</option>
                      ${pool.map((it) => `<option value="${esc(it.id)}" ${selectedId === it.id ? "selected" : ""}>${esc(I.tItem(it).name)} (${esc(it.source)})</option>`).join("")}
                    </select>
                    <button type="button" class="btn btn-sm btn-secondary" data-dmg-slot-add="${esc(slot.key)}" data-dmg-slot-rarity="${esc(slot.rarity)}">+ Adicionar</button>
                  </div>
                `;
              }).join("")}
            </div>
            ${openSlotsCount > 1
              ? `<div style="margin-top:10px;"><button type="button" class="btn btn-sm btn-primary" id="btn-add-all-dmg-magic-items">Adicionar Todos Selecionados</button></div>`
              : ""}
          </div>
        </div>
      `;
    }

    return `
      ${starterPanelHtml}
      ${dmgPanelHtml}

      <div class="split-view">
        <div class="panel">
          <div class="panel-title">
            <span>Catálogo de Equipamentos (5e 2014)</span>
            <span class="badge ${totalCp > 0 ? "badge-gold" : ""}" id="catalog-balance-badge">Saldo: ${esc(R.formatCpAsCoins(totalCp))}</span>
          </div>
          <search class="filter-bar" aria-label="Filtrar equipamentos">
            <input type="search" id="item-search" aria-label="Buscar arma, armadura ou item" placeholder="Buscar arma, armadura ou item..." value="${esc(uiState.itemSearch)}" />
            <select id="item-cat-filter" aria-label="Filtrar categoria de equipamento">
              <option value="ALL" ${uiState.itemCat === "ALL" ? "selected" : ""}>Todas categorias</option>
              <option value="weapon" ${uiState.itemCat === "weapon" ? "selected" : ""}>Armas</option>
              <option value="armor" ${uiState.itemCat === "armor" ? "selected" : ""}>Armaduras &amp; Escudos</option>
              <option value="gear" ${uiState.itemCat === "gear" ? "selected" : ""}>Itens &amp; Ferramentas</option>
            </select>
            <select id="item-rarity-filter" aria-label="Filtrar raridade do item">
              <option value="ALL" ${uiState.itemRarity === "ALL" ? "selected" : ""}>Todas raridades</option>
              <option value="none" ${uiState.itemRarity === "none" ? "selected" : ""}>Não mágico</option>
              <option value="common" ${uiState.itemRarity === "common" ? "selected" : ""}>Comum</option>
              <option value="uncommon" ${uiState.itemRarity === "uncommon" ? "selected" : ""}>Incomum</option>
              <option value="rare" ${uiState.itemRarity === "rare" ? "selected" : ""}>Raro</option>
              <option value="very rare" ${uiState.itemRarity === "very rare" ? "selected" : ""}>Muito Raro</option>
              <option value="legendary" ${uiState.itemRarity === "legendary" ? "selected" : ""}>Lendário</option>
              <option value="artifact" ${uiState.itemRarity === "artifact" ? "selected" : ""}>Artefato</option>
              <option value="varies" ${uiState.itemRarity === "varies" ? "selected" : ""}>Variável</option>
              <option value="unknown (magic)" ${uiState.itemRarity === "unknown (magic)" ? "selected" : ""}>Mágico (Desconhecida)</option>
              <option value="unknown" ${uiState.itemRarity === "unknown" ? "selected" : ""}>Desconhecida</option>
            </select>
          </search>
          ${uiState.catalogAlert ? `
            <div class="catalog-alert" role="alert">
              <span>${esc(uiState.catalogAlert)}</span>
              <button type="button" class="btn btn-sm btn-secondary" id="btn-dismiss-catalog-alert" aria-label="Fechar alerta">✕</button>
            </div>
          ` : ""}
          <div class="scroll-list table-scroll" style="max-height:420px;">
            <table class="list-table">
              <caption class="visually-hidden">Catálogo de equipamentos</caption>
              <thead>
                <tr><th scope="col">Item</th><th scope="col">Detalhes</th><th scope="col">Preço</th><th scope="col"><span class="visually-hidden">Ação</span></th></tr>
              </thead>
              <tbody>
                ${filtered.map((it) => {
                  const itOut = I.tItem(it);
                  const expanded = uiState.expandedCatalogItems.has(it.id);
                  const detail = it.category === "weapon"
                    ? `${it.dmg1 || "-"} ${it.dmgType || ""} (${(it.properties || []).join(", ") || "Normal"})`
                    : it.category === "armor"
                      ? `CA ${it.ac}${it.armorType === "S" ? " (+2 Escudo)" : ` (${I.tItemType(it.type)})`}`
                      : I.tItemType(it.type);
                  const rarityTag = it.rarity && it.rarity !== "none" ? ` · ${I.tItemRarity(it.rarity)}` : "";
                  const attuneTag = it.attunement ? " · Sintonização" : "";
                  const costCp = R.parseItemCostCp(it.value);
                  const canAfford = costCp !== null && totalCp >= costCp;
                  return `
                    <tr>
                      <td><strong>${esc(itOut.name)}</strong><div class="muted" style="font-size:11px;">${renderBookTag(it.source)}${esc(rarityTag)}${esc(attuneTag)}</div></td>
                      <td class="text-secondary">${esc(detail)}</td>
                      <td class="${costCp !== null ? "item-price" : "muted"}">${esc(it.value)}</td>
                      <td>
                        <div class="catalog-actions">
                          ${itOut.description
                            ? `<button type="button" class="btn btn-sm btn-secondary" data-toggle-catalog-item="${esc(it.id)}">${expanded ? "Ocultar" : "Detalhes"}</button>`
                            : ""}
                          ${costCp !== null
                            ? `<button type="button" class="btn btn-sm ${canAfford ? "btn-primary" : "btn-secondary btn-insufficient"}" data-buy-item="${esc(it.id)}" title="${esc(canAfford ? `Comprar por ${it.value}` : `Saldo insuficiente (${it.value})`)}">Comprar</button>`
                            : ""}
                          <button type="button" class="btn btn-sm btn-secondary" data-add-item="${esc(it.id)}" title="Adicionar gratuitamente ao inventário">+ Add</button>
                        </div>
                      </td>
                    </tr>
                    ${expanded && itOut.description ? `
                      <tr class="item-desc-row">
                        <td colspan="4" style="padding-top:6px;padding-bottom:10px;">
                          <div class="trait-text">${esc(itOut.description)}</div>
                        </td>
                      </tr>
                    ` : ""}
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>

          <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border-subtle);display:flex;gap:8px;flex-wrap:wrap;">
            <input type="text" id="custom-item-name" placeholder="Item personalizado..." value="${esc(uiState.customItemName)}" style="flex:2;" />
            <select id="custom-item-cat" style="flex:1;">
              <option value="gear">Equipamento</option>
              <option value="weapon">Arma</option>
              <option value="armor">Armadura</option>
            </select>
            <button type="button" class="btn btn-sm btn-primary" id="btn-add-custom-item">Criar Item</button>
          </div>
        </div>

        <div class="panel">
          <div class="panel-title">
            <span>Inventário (${char.equipment.length})</span>
            <span class="badge badge-gold">CA Atual: ${derived.ac}</span>
          </div>
          ${char.equipment.length === 0
            ? `<p class="muted">Nenhum item no inventário. Escolha seu equipamento inicial acima ou adicione itens do catálogo.</p>`
            : `
              <div class="table-scroll">
              <table class="list-table">
                <caption class="visually-hidden">Inventário do personagem</caption>
                <thead>
                  <tr><th scope="col">Item</th><th scope="col">Qtd</th><th scope="col">Equipar</th><th scope="col"><span class="visually-hidden">Remover</span></th></tr>
                </thead>
                <tbody>
                  ${char.equipment.map((eq, idx) => {
                    const eqOut = I.tItem(eq);
                    const invKey = String(eq.uid || eq.id || idx);
                    const expanded = uiState.expandedInventoryItems.has(invKey);
                    return `
                    <tr>
                      <td>
                        <strong>${esc(eqOut.name)}</strong>
                        ${eq.rarity && eq.rarity !== "none" ? `<span class="badge badge-gold" style="font-size:10px;margin-left:6px;">${esc(I.tItemRarity(eq.rarity))}</span>` : ""}
                        ${eq.purchasedQty > 0
                          ? `<span class="badge badge-green" style="font-size:10px;margin-left:6px;" title="Item comprado — ao remover, o valor será estornado automaticamente">Comprado${eq.purchasedQty > 1 ? ` ×${eq.purchasedQty}` : ""}</span>`
                          : ""}
                        ${eq.category === "weapon" ? `<div class="muted" style="font-size:11px;">${esc(eq.dmg1 || "")} ${esc(eq.dmgType || "")}</div>` : ""}
                        ${eq.category === "armor" ? `<div class="muted" style="font-size:11px;">CA ${eq.ac} (${eq.armorType})</div>` : ""}
                        ${eqOut.description ? `<div style="margin-top:4px;"><button type="button" class="btn btn-sm btn-secondary" data-toggle-inventory-item="${esc(invKey)}">${expanded ? "Ocultar" : "Detalhes"}</button></div>` : ""}
                      </td>
                      <td>
                        <input type="number" min="1" value="${eq.qty || 1}" data-eq-qty="${idx}" style="width:58px;padding:4px 6px;" />
                      </td>
                      <td>
                        ${(eq.category === "weapon" || eq.category === "armor")
                          ? `<input type="checkbox" data-eq-equipped="${idx}" ${eq.equipped ? "checked" : ""} style="width:auto;" />`
                          : `<span class="muted">-</span>`
                        }
                      </td>
                      <td><button type="button" class="btn btn-sm btn-danger" data-eq-del="${idx}">✕</button></td>
                    </tr>
                    ${expanded && eqOut.description ? `
                      <tr class="item-desc-row">
                        <td colspan="4" style="padding-top:6px;padding-bottom:10px;">
                          <div class="trait-text">${esc(eqOut.description)}</div>
                        </td>
                      </tr>
                    ` : ""}
                  `;
                  }).join("")}
                </tbody>
              </table>
              </div>
            `
          }

          <div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--border-subtle);">
            <div class="field-label" style="margin-bottom:8px;">Moedas</div>
            <div class="currency-grid">
              ${["pp", "gp", "ep", "sp", "cp"].map((coin) => `
                <div>
                  <label class="field-label">${coin.toUpperCase()}</label>
                  <input type="number" min="0" value="${char.currency?.[coin] || 0}" data-coin="${coin}" />
                </div>
              `).join("")}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function bindStep7(container, char, actions) {
    container.querySelectorAll("[data-gear-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        char.startingGearMode = btn.getAttribute("data-gear-mode");
        actions.commit();
      });
    });

    container.querySelectorAll("[data-gear-choice]").forEach((rad) => {
      rad.addEventListener("change", (e) => {
        const idx = rad.getAttribute("data-gear-choice");
        char.startingGearChoices = char.startingGearChoices || {};
        char.startingGearChoices[idx] = e.target.value;
        actions.commit();
      });
    });

    container.querySelectorAll("[data-gear-subpick]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const key = sel.getAttribute("data-gear-subpick");
        char.startingGearSubPicks = char.startingGearSubPicks || {};
        char.startingGearSubPicks[key] = e.target.value;
        actions.commit();
      });
    });

    container.querySelector("#btn-apply-chosen-gear")?.addEventListener("click", () => {
      const cls = R.getClassById(char.classId);
      const bg = R.getBackgroundById(char.backgroundId);
      const { items, bgGp } = R.resolveEquipmentEntries(char, cls, bg);
      const keptMagic = (char.equipment || []).filter((e) => e.magic);
      char.equipment = [...items, ...keptMagic];
      if (bgGp > 0) {
        char.currency = char.currency || { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 };
        char.currency.gp = bgGp;
      }
      actions.toast(`${items.length} itens aplicados ao inventário${bgGp ? ` + ${bgGp} PO do antecedente` : ""}!`);
      actions.commit();
    });

    container.querySelector("#btn-roll-wealth")?.addEventListener("click", () => {
      const cls = R.getClassById(char.classId);
      if (!cls) return;
      const res = R.rollStartingWealth(cls.name);
      char.lastWealthRoll = res;
      char.currency = { cp: 0, sp: 0, ep: 0, gp: res.total, pp: 0 };
      uiState.catalogAlert = "";
      actions.toast(`Ouro inicial rolado: ${res.total} PO!`);
      actions.commit();
    });

    container.querySelector("#btn-avg-wealth")?.addEventListener("click", () => {
      const cls = R.getClassById(char.classId);
      if (!cls) return;
      const cfg = R.STARTING_WEALTH[cls.name];
      if (!cfg) return;
      char.lastWealthRoll = null;
      char.currency = { cp: 0, sp: 0, ep: 0, gp: cfg.avg, pp: 0 };
      uiState.catalogAlert = "";
      actions.toast(`Ouro inicial definido para a média: ${cfg.avg} PO!`);
      actions.commit();
    });

    container.querySelector("#btn-roll-dmg-wealth")?.addEventListener("click", () => {
      const res = R.rollHigherLevelWealth(char.level);
      if (!res) return;
      char.lastDmgWealthRoll = { ...res, isAvg: false };
      char.currency = char.currency || { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 };
      char.currency.gp = (Number(char.currency.gp) || 0) + res.total;
      uiState.catalogAlert = "";
      actions.toast(`+${res.total.toLocaleString("pt-BR")} PO (DMG) somados! Total: ${char.currency.gp.toLocaleString("pt-BR")} PO.`);
      actions.commit();
    });

    container.querySelector("#btn-avg-dmg-wealth")?.addEventListener("click", () => {
      const tier = R.getHigherLevelWealthTier(char.level);
      if (!tier) return;
      char.lastDmgWealthRoll = { tier: tier.tier, total: tier.avg, isAvg: true };
      char.currency = char.currency || { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 };
      char.currency.gp = (Number(char.currency.gp) || 0) + tier.avg;
      uiState.catalogAlert = "";
      actions.toast(`+${tier.avg.toLocaleString("pt-BR")} PO (média DMG) somados! Total: ${char.currency.gp.toLocaleString("pt-BR")} PO.`);
      actions.commit();
    });

    container.querySelectorAll("[data-dmg-slot-select]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const key = sel.getAttribute("data-dmg-slot-select");
        uiState.dmgMagicDrafts[key] = e.target.value;
      });
    });

    const addDmgMagicSlot = (slotKey, itemId) => {
      const it = R.getData().items.find((x) => x.id === itemId);
      if (!it) return null;
      if (char.equipment.some((e) => e.dmgSlotKey === slotKey)) return null;
      char.equipment.push({
        ...it,
        uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        magic: true,
        dmgSlotKey: slotKey,
        qty: 1,
        equipped: it.category === "weapon" || it.category === "armor",
      });
      delete uiState.dmgMagicDrafts[slotKey];
      return it;
    };

    container.querySelectorAll("[data-dmg-slot-add]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const slotKey = btn.getAttribute("data-dmg-slot-add");
        const rarity = btn.getAttribute("data-dmg-slot-rarity") || "Incomum";
        const sel = container.querySelector(`[data-dmg-slot-select="${slotKey}"]`);
        const itemId = (sel?.value || uiState.dmgMagicDrafts[slotKey] || "").trim();
        if (!itemId) return;
        const added = addDmgMagicSlot(slotKey, itemId);
        if (added) {
          actions.toast(`Item mágico "${I.tItem(added).name}" (${rarity}) adicionado ao inventário!`);
          actions.commit();
        }
      });
    });

    container.querySelector("#btn-add-all-dmg-magic-items")?.addEventListener("click", () => {
      let addedCount = 0;
      container.querySelectorAll("[data-dmg-slot-add]").forEach((btn) => {
        const slotKey = btn.getAttribute("data-dmg-slot-add");
        const sel = container.querySelector(`[data-dmg-slot-select="${slotKey}"]`);
        const itemId = (sel?.value || uiState.dmgMagicDrafts[slotKey] || "").trim();
        if (itemId && addDmgMagicSlot(slotKey, itemId)) {
          addedCount++;
        }
      });
      if (addedCount > 0) {
        actions.toast(`${addedCount} ${addedCount === 1 ? "item mágico adicionado" : "itens mágicos adicionados"} ao inventário!`);
        actions.commit();
      }
    });

    container.querySelector("#item-search")?.addEventListener("input", (e) => {
      uiState.itemSearch = e.target.value;
      actions.renderStepPreserveFocus("#item-search");
    });
    container.querySelector("#item-cat-filter")?.addEventListener("change", (e) => {
      uiState.itemCat = e.target.value;
      actions.renderStepOnly();
    });
    container.querySelector("#item-rarity-filter")?.addEventListener("change", (e) => {
      uiState.itemRarity = e.target.value;
      actions.renderStepOnly();
    });

    container.querySelector("#btn-dismiss-catalog-alert")?.addEventListener("click", () => {
      uiState.catalogAlert = "";
      actions.renderStepOnly();
    });

    container.querySelectorAll("[data-buy-item]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-buy-item");
        const it = R.getData().items.find((x) => x.id === id);
        if (!it) return;
        const costCp = R.parseItemCostCp(it.value);
        if (costCp === null) return;
        const res = R.deductCurrencyCp(char.currency, costCp);
        if (!res.ok) {
          uiState.catalogAlert = `Saldo insuficiente para comprar "${I.tItem(it).name}" (${it.value}). Faltam ${R.formatCpAsCoins(res.missingCp)}.`;
          actions.toast(uiState.catalogAlert);
          actions.renderStepOnly();
          return;
        }
        char.currency = res.currency;
        uiState.catalogAlert = "";
        const existing = char.equipment.find((e) => e.id === it.id);
        if (existing) {
          existing.qty = (existing.qty || 1) + 1;
          existing.purchasedQty = (existing.purchasedQty || 0) + 1;
          existing.unitCostCp = costCp;
        } else {
          char.equipment.push({
            ...it,
            uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
            qty: 1,
            purchasedQty: 1,
            unitCostCp: costCp,
            equipped: it.category === "weapon" || it.category === "armor",
          });
        }
        actions.toast(`Comprado: ${I.tItem(it).name} (-${R.formatCpAsCoins(costCp)})`);
        actions.commit();
      });
    });

    container.querySelectorAll("[data-add-item]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-add-item");
        const it = R.getData().items.find((x) => x.id === id);
        if (!it) return;
        uiState.catalogAlert = "";
        const existing = char.equipment.find((e) => e.id === it.id);
        if (existing) {
          existing.qty = (existing.qty || 1) + 1;
        } else {
          char.equipment.push({
            ...it,
            uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
            qty: 1,
            equipped: it.category === "weapon" || it.category === "armor",
          });
        }
        actions.commit();
      });
    });

    container.querySelector("#btn-add-custom-item")?.addEventListener("click", () => {
      const nameInp = container.querySelector("#custom-item-name");
      const catSel = container.querySelector("#custom-item-cat");
      const name = (nameInp?.value || "").trim();
      if (!name) return;
      char.equipment.push({
        uid: Date.now().toString(36),
        id: "custom_" + Date.now(),
        name,
        category: catSel?.value || "gear",
        qty: 1,
        equipped: false,
        custom: true,
      });
      uiState.customItemName = "";
      actions.commit();
    });

    container.querySelectorAll("[data-eq-qty]").forEach((inp) => {
      inp.addEventListener("change", (e) => {
        const idx = parseInt(inp.getAttribute("data-eq-qty"), 10);
        const eq = char.equipment[idx];
        if (eq) {
          const newQty = Math.max(1, parseInt(e.target.value, 10) || 1);
          if ((eq.purchasedQty || 0) > newQty && eq.unitCostCp > 0) {
            const diff = eq.purchasedQty - newQty;
            const refundCp = diff * eq.unitCostCp;
            char.currency = R.addCurrencyCp(char.currency, refundCp);
            eq.purchasedQty = newQty;
            uiState.catalogAlert = "";
            actions.toast(`Estornado ${R.formatCpAsCoins(refundCp)} (${diff}× ${I.tItem(eq).name}).`);
          }
          eq.qty = newQty;
          actions.commit();
        }
      });
    });
    container.querySelectorAll("[data-eq-equipped]").forEach((cb) => {
      cb.addEventListener("change", (e) => {
        const idx = parseInt(cb.getAttribute("data-eq-equipped"), 10);
        if (char.equipment[idx]) {
          char.equipment[idx].equipped = e.target.checked;
          actions.commit();
        }
      });
    });
    container.querySelectorAll("[data-eq-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = parseInt(btn.getAttribute("data-eq-del"), 10);
        const eq = char.equipment[idx];
        const refundable = Math.min(eq?.qty || 1, eq?.purchasedQty || 0);
        if (refundable > 0 && eq.unitCostCp > 0) {
          const refundCp = refundable * eq.unitCostCp;
          char.currency = R.addCurrencyCp(char.currency, refundCp);
          uiState.catalogAlert = "";
          actions.toast(`Removido: ${I.tItem(eq).name} (+${R.formatCpAsCoins(refundCp)} estornados).`);
        }
        char.equipment.splice(idx, 1);
        actions.commit();
      });
    });
    function toggleItemDescRow(btn, expandedSet, key, description) {
      const tr = btn.closest("tr");
      if (!tr) return;
      const isExpanded = expandedSet.has(key);
      if (isExpanded) {
        expandedSet.delete(key);
        btn.textContent = "Detalhes";
        const next = tr.nextElementSibling;
        if (next && next.classList.contains("item-desc-row")) next.remove();
      } else {
        expandedSet.add(key);
        btn.textContent = "Ocultar";
        const descTr = document.createElement("tr");
        descTr.className = "item-desc-row";
        descTr.innerHTML = `<td colspan="4" style="padding-top:6px;padding-bottom:10px;"><div class="trait-text">${esc(description)}</div></td>`;
        tr.insertAdjacentElement("afterend", descTr);
      }
    }

    container.querySelectorAll("[data-toggle-catalog-item]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-toggle-catalog-item");
        const it = R.getData().items.find((x) => x.id === id);
        const desc = it ? I.tItem(it).description : "";
        if (!desc) return;
        toggleItemDescRow(btn, uiState.expandedCatalogItems, id, desc);
      });
    });
    container.querySelectorAll("[data-toggle-inventory-item]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-toggle-inventory-item");
        const eq = (char.equipment || []).find((e, idx) => String(e.uid || e.id || idx) === key);
        const desc = eq ? I.tItem(eq).description : "";
        if (!desc) return;
        toggleItemDescRow(btn, uiState.expandedInventoryItems, key, desc);
      });
    });
    container.querySelectorAll("[data-coin]").forEach((inp) => {
      inp.addEventListener("change", (e) => {
        const coin = inp.getAttribute("data-coin");
        char.currency[coin] = Math.max(0, parseInt(e.target.value, 10) || 0);
        uiState.catalogAlert = "";
        actions.commit();
      });
    });
  }

  // --- STEP 8: Magias ---
  function renderStep8(char, derived) {
    const sc = derived.spellcasting;
    const clsName = derived.cls?.name || "";
    const allSpells = R.getData().spells.filter((sp) => R.matchesSourceFilter(sp, char.sourceFilter));
    const schools = [...new Set(allSpells.map((s) => s.school).filter(Boolean))].sort();

    let spellListClass = clsName;
    if (derived.subclass && (derived.subclass.name.includes("Eldritch Knight") || derived.subclass.name.includes("Arcane Trickster") || derived.subclass.name.includes("Forja Arcana"))) {
      spellListClass = "Wizard";
    } else if (derived.subclass && derived.subclass.name.includes("Profane Soul")) {
      spellListClass = "Warlock";
    } else if (clsName === "Runomante" || clsName === "Invocador") {
      spellListClass = "Wizard";
    } else if (clsName === "Mártir") {
      spellListClass = "Paladin";
    } else if (clsName === "Xamã") {
      spellListClass = "Druid";
    }

    const filtered = allSpells.filter((sp) => {
      if (uiState.spellClassOnly && spellListClass && !sp.classes.includes(spellListClass)) return false;
      if (uiState.spellLevel !== "ALL" && String(sp.level) !== String(uiState.spellLevel)) return false;
      if (uiState.spellSchool !== "ALL" && sp.school !== uiState.spellSchool) return false;
      if (uiState.spellSearch) {
        const q = normSearch(uiState.spellSearch);
        const spOut = I.tSpell(sp);
        if (!normSearch(sp.name).includes(q) && !normSearch(spOut.name).includes(q)) return false;
      }
      return true;
    }).slice(0, 120);

    const selectedSpells = allSpells.filter((s) => (char.spells || []).includes(s.id));
    const selectedCantrips = selectedSpells.filter((s) => s.level === 0).length;
    const selectedLeveled = selectedSpells.filter((s) => s.level > 0).length;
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
            </div>
            <div class="summary-stat" style="text-align:left;padding:10px 12px;">
              <div class="lbl">${esc(sc.spellsLimitLabel)} (1º–${sc.maxSpellLevel || 1}º Círculo)</div>
              <div class="val" style="color:${overSpells ? "var(--accent-crimson)" : selectedLeveled === sc.spellsLimit && sc.spellsLimit > 0 ? "var(--accent-emerald)" : "var(--accent-gold)"};">
                ${selectedLeveled} / ${sc.spellsLimit}
              </div>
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
          <div class="panel-title">Grimório / Catálogo (${filtered.length} exibidas)</div>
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
          <div class="scroll-list" id="step8-spell-list" style="max-height:480px;">
            ${filtered.map((sp) => {
              const isSelected = (char.spells || []).includes(sp.id);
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
                      return `
                        <div class="selected-spell-item" style="padding:4px 0;font-size:12.5px;">
                          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                            <span>${esc(spOut.name)} ${s.concentration ? '<span class="muted">(C)</span>' : ""}${s.ritual ? '<span class="muted">(R)</span>' : ""}</span>
                            <div style="display:flex;gap:4px;flex-shrink:0;">
                              <button type="button" class="btn btn-sm btn-secondary" style="padding:2px 7px;" data-toggle-selected-spell-desc="${esc(s.id)}">${expanded ? "Ocultar" : "Detalhes"}</button>
                              <button type="button" class="btn btn-sm btn-danger" style="padding:2px 7px;" data-toggle-spell="${esc(s.id)}">✕</button>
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

  function bindStep8(container, char, actions) {
    container.querySelector("#spell-search")?.addEventListener("input", (e) => {
      uiState.spellSearch = e.target.value;
      actions.renderStepPreserveFocus("#spell-search");
    });
    container.querySelector("#spell-level-filter")?.addEventListener("change", (e) => {
      uiState.spellLevel = e.target.value;
      actions.renderStepOnly();
    });
    container.querySelector("#spell-school-filter")?.addEventListener("change", (e) => {
      uiState.spellSchool = e.target.value;
      actions.renderStepOnly();
    });
    container.querySelector("#spell-class-only")?.addEventListener("change", (e) => {
      uiState.spellClassOnly = e.target.checked;
      actions.renderStepOnly();
    });
    function toggleSpellDescInPlace(btn, containerSelector, expandedSet, id, showMeta) {
      const card = btn.closest(containerSelector);
      if (!card) return;
      if (expandedSet.has(id)) {
        expandedSet.delete(id);
        btn.textContent = "Detalhes";
        card.querySelector(".spell-desc")?.remove();
        return;
      }
      const sp = R.getData().spells.find((x) => x.id === id);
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

    container.querySelectorAll("[data-toggle-spell-desc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        toggleSpellDescInPlace(btn, ".spell-card", uiState.expandedSpells, btn.getAttribute("data-toggle-spell-desc"), false);
      });
    });
    container.querySelectorAll("[data-toggle-selected-spell-desc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        toggleSpellDescInPlace(btn, ".selected-spell-item", uiState.expandedSelectedSpells, btn.getAttribute("data-toggle-selected-spell-desc"), true);
      });
    });
    container.querySelectorAll("[data-toggle-spell]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const listEl = container.querySelector("#step8-spell-list");
        uiState.spellListScrollTop = listEl ? listEl.scrollTop : 0;
        const id = btn.getAttribute("data-toggle-spell");
        let list = [...(char.spells || [])];
        if (list.includes(id)) list = list.filter((x) => x !== id);
        else list.push(id);
        char.spells = list;
        actions.commit();
      });
    });
    const spellListEl = container.querySelector("#step8-spell-list");
    if (spellListEl && typeof uiState.spellListScrollTop === "number") {
      spellListEl.scrollTop = uiState.spellListScrollTop;
      uiState.spellListScrollTop = null;
    }
  }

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

  global.DND_WIZARD = {
    esc,
    steps: [
      { id: 1, title: "Conceito & Nível", desc: "Defina nome, nível (1–20), alinhamento e livros oficiais permitidos.", render: renderStep1, bind: bindStep1 },
      { id: 2, title: "Raça", desc: "Escolha sua raça/sub-raça, bônus de atributos (tradicional ou Tasha) e perícias raciais.", render: renderStep2, bind: bindStep2 },
      { id: 3, title: "Classe & Nível", desc: "Selecione classe, subclasse, perícias da classe, ASI e talentos (Feats).", render: renderStep3, bind: bindStep3 },
      { id: 4, title: "Antecedente", desc: "Escolha o antecedente para ganhar perícias, ferramentas, idiomas e característica.", render: renderStep4, bind: bindStep4 },
      { id: 5, title: "Atributos", desc: "Defina seus 6 atributos por Point Buy, Standard Array, Rolagem 4d6 ou Manual.", render: renderStep5, bind: bindStep5 },
      { id: 6, title: "Proficiências", desc: "Confira suas perícias, especialização, idiomas e ferramentas.", render: renderStep6, bind: bindStep6 },
      { id: 7, title: "Equipamento", desc: "Escolha equipamento inicial ou ouro inicial, adicione itens e gerencie o inventário.", render: renderStep7, bind: bindStep7 },
      { id: 8, title: "Magias", desc: "Veja seus limites de truques/magias, espaços de magia e monte seu grimório.", render: renderStep8, bind: bindStep8 },
      { id: 9, title: "Personalidade", desc: "Registre traços, ideais, vínculos, defeitos, aparência e história (opcional).", render: renderStep9, bind: bindStep9 },
    ],
  };
})(window);
