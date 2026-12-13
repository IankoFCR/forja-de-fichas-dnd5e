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
                <span class="prof-dot ${sk.expertise ? "double" : sk.proficient ? "filled" : ""}" aria-hidden="true"></span>
                <span class="visually-hidden">${sk.expertise ? "Especialização" : sk.proficient ? "Proficiente" : "Não proficiente"} — </span>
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
                    <input type="checkbox" data-skill-exp="${esc(sk.key)}" aria-label="Especialização em ${esc(sk.pt)}" ${sk.expertise ? "checked" : ""} ${!sk.expertise && (char.skillExpertise || []).length >= maxExpertise ? "disabled" : ""} style="width:auto;" />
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
                ${renderLanguageSelect(`data-lang-slot="${idx}" aria-label="Idioma concedido #${idx + 1}"`, val, autoLangSet, langDups)}
              </div>
            `).join("")}
          </div>
        ` : `<p class="muted" style="font-size:12px;">Sua raça e antecedente não concedem idiomas extras à escolha.</p>`}
        ${extraLangPicks.length > 0 ? `
          <div class="field-label" style="margin-top:10px;">Idiomas Adicionais</div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${extraLangPicks.map((val, idx) => `
              <div style="display:flex;gap:8px;align-items:center;">
                ${renderLanguageSelect(`data-extra-lang="${idx}" aria-label="Idioma adicional #${idx + 1}"`, val, autoLangSet, langDups)}
                <button type="button" class="btn btn-sm btn-danger" data-del-extra-lang="${idx}" aria-label="Remover idioma adicional #${idx + 1}">✕</button>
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
                ${renderToolSelect(`data-tool-slot="${idx}" aria-label="${esc(slot.label)}"`, grantedToolPicks[idx], slot.category, fixedToolSet, toolDups)}
              </div>
            `).join("")}
          </div>
        ` : ""}
        ${extraToolPicks.length > 0 ? `
          <div class="field-label" style="margin-top:10px;">Ferramentas Adicionais</div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${extraToolPicks.map((val, idx) => `
              <div style="display:flex;gap:8px;align-items:center;">
                ${renderToolSelect(`data-extra-tool="${idx}" aria-label="Ferramenta adicional #${idx + 1}"`, val, "any", fixedToolSet, toolDups)}
                <button type="button" class="btn btn-sm btn-danger" data-del-extra-tool="${idx}" aria-label="Remover ferramenta adicional #${idx + 1}">✕</button>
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
                    <select data-mastery-slot="${idx}" aria-label="Arma com maestria #${idx + 1}" ${isDup ? 'style="border-color:var(--accent-crimson);"' : ""}>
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


  global.DND_WIZARD_STEPS = global.DND_WIZARD_STEPS || {};
  global.DND_WIZARD_STEPS[6] = {
    id: 6,
    title: "Proficiências",
    desc: "Confira suas perícias, especialização, idiomas e ferramentas.",
    render: renderStep6,
    bind: bindStep6,
  };
})(window);
