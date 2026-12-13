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

  function renderFeatSelectOptionsHtml(filteredFeats, selectedFeatId, char, derived) {
    return `
      <option value="">-- Escolha um Talento (${filteredFeats.length}) --</option>
      ${filteredFeats.map((f) => {
        const fOut = I.tFeat(f);
        const prereqStatus = f.prerequisite ? R.evaluateFeatPrerequisite(f, char, derived) : null;
        const reqTag = fOut.prerequisite
          ? ` [${prereqStatus?.status === "met" ? "✓ " : prereqStatus?.status === "unmet" ? "✗ " : ""}Req: ${esc(fOut.prerequisite)}]`
          : "";
        return `<option value="${esc(f.id)}" ${selectedFeatId === f.id ? "selected" : ""}>${esc(fOut.name)} (${esc(f.source)})${reqTag}</option>`;
      }).join("")}
    `;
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
                          <select data-feat-select="${lvl}" aria-label="Talento do nível ${lvl}">
                            ${renderFeatSelectOptionsHtml(filteredFeats, choice.featId, char, derived)}
                          </select>
                          ${chosenFeat ? (() => {
                            const chosenFeatOut = I.tFeat(chosenFeat);
                            const chosenPrereq = chosenFeat.prerequisite ? R.evaluateFeatPrerequisite(chosenFeat, char, derived) : null;
                            return `
                            <div style="margin-top:8px;font-size:12px;color:var(--text-secondary);">
                              ${chosenFeatOut.prerequisite ? (
                                chosenPrereq?.status === "met"
                                  ? `<div style="margin-bottom:6px;"><span class="badge badge-green">✓ Pré-requisito atendido: ${esc(chosenFeatOut.prerequisite)}</span></div>`
                                  : chosenPrereq?.status === "unmet"
                                    ? renderWarning(`Pré-requisito não atendido: ${chosenFeatOut.prerequisite}`)
                                    : `<div style="color:var(--accent-gold);margin-bottom:4px;">Pré-requisito (verificação manual): ${esc(chosenFeatOut.prerequisite)}</div>`
                              ) : ""}
                              ${chosenFeat.ability ? `
                                <div style="margin-bottom:6px;">
                                  <label class="field-label">Bônus de atributo do talento (+${chosenFeat.ability.amount})</label>
                                  <select data-feat-ability="${lvl}" aria-label="Bônus de atributo do talento do nível ${lvl}" style="width:180px;">
                                    <option value="">-- Escolher --</option>
                                    ${chosenFeat.ability.options.map((ab) => `
                                      <option value="${ab}" ${(choice.featAbility || (chosenFeat.ability.options.length === 1 ? chosenFeat.ability.options[0] : "")) === ab ? "selected" : ""}>${R.ABILITY_LABELS[ab]?.pt || ab.toUpperCase()} (+${chosenFeat.ability.amount})</option>
                                    `).join("")}
                                  </select>
                                </div>
                              ` : ""}
                              ${chosenFeat.name === "Weapon Master" ? (() => {
                                const baseWeapons = (R.getData().items || [])
                                  .filter((it) => it.category === "weapon" && (!it.rarity || it.rarity === "none") && (it.weaponCategory === "simple" || it.weaponCategory === "martial") && R.matchesSourceFilter(it.source, char.sourceFilter))
                                  .sort((a, b) => a.name.localeCompare(b.name));
                                const selectedWeapons = Array.isArray(choice.featWeapons) ? choice.featWeapons : [];
                                return `
                                  <div style="margin-bottom:8px;">
                                    <label class="field-label">4 armas proficientes (Weapon Master)</label>
                                    <div class="grid-2-sm">
                                      ${[0, 1, 2, 3].map((slotIdx) => {
                                        const curVal = selectedWeapons[slotIdx] || "";
                                        return `
                                          <select data-feat-weapon-slot="${slotIdx}" data-feat-weapon-lvl="${lvl}" aria-label="Arma proficiente #${slotIdx + 1} do talento Weapon Master (nível ${lvl})">
                                            <option value="">-- Arma ${slotIdx + 1} --</option>
                                            ${baseWeapons.map((w) => `
                                              <option value="${esc(w.id)}" ${curVal === w.id ? "selected" : ""}>${esc(I.tItem(w).name)}</option>
                                            `).join("")}
                                          </select>
                                        `;
                                      }).join("")}
                                    </div>
                                  </div>
                                `;
                              })() : ""}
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
                                  ${renderAbilitySelect(`data-asi-slot="asiAb1" data-asi-lvl="${lvl}" aria-label="Atributo +1 (1º) do nível ${lvl}"`, choice.asiAb1 || "", R.ABILITY_KEYS, asiDup)}
                                </div>
                                <div>
                                  <label class="field-label">Atributo +1 (2º)</label>
                                  ${renderAbilitySelect(`data-asi-slot="asiAb2" data-asi-lvl="${lvl}" aria-label="Atributo +1 (2º) do nível ${lvl}"`, choice.asiAb2 || "", R.ABILITY_KEYS, asiDup)}
                                </div>
                              </div>
                              ${asiDup ? renderWarning("Os dois bônus de +1 não podem ir para o mesmo atributo. Use o modo '+2 em 1 Atributo' ou escolha atributos diferentes.") : ""}
                            `
                            : `
                              <div style="max-width:240px;">
                                <label class="field-label">Atributo +2</label>
                                ${renderAbilitySelect(`data-asi-slot="asiAb1" data-asi-lvl="${lvl}" aria-label="Atributo +2 do nível ${lvl}"`, choice.asiAb1 || "", R.ABILITY_KEYS, false)}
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
      const lvl = inp.getAttribute("data-feat-search");
      const debouncedFeatSearch = debounce(() => {
        const selEl = container.querySelector(`[data-feat-select="${lvl}"]`);
        if (!selEl) {
          actions.renderStepPreserveFocus(`[data-feat-search="${lvl}"]`);
          return;
        }
        const allFeats = R.getData().feats.filter((f) => R.matchesSourceFilter(f, char.sourceFilter));
        const featSearchNorm = normSearch(uiState.featSearchByLevel[lvl] || "");
        const filteredFeats = allFeats.filter((f) => {
          if (!featSearchNorm) return true;
          const fOut = I.tFeat(f);
          return normSearch(f.name).includes(featSearchNorm) || normSearch(fOut.name).includes(featSearchNorm);
        });
        const derived = R.computeDerived(char);
        const selectedFeatId = char.asiChoices?.[String(lvl)]?.featId || "";
        selEl.innerHTML = renderFeatSelectOptionsHtml(filteredFeats, selectedFeatId, char, derived);
      }, 150);

      inp.addEventListener("input", (e) => {
        uiState.featSearchByLevel[lvl] = e.target.value;
        debouncedFeatSearch();
      });
    });

    container.querySelectorAll("[data-feat-select]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const lvl = sel.getAttribute("data-feat-select");
        char.asiChoices[lvl] = char.asiChoices[lvl] || { type: "feat" };
        char.asiChoices[lvl].featId = e.target.value;
        char.asiChoices[lvl].featAbility = "";
        char.asiChoices[lvl].featWeapons = [];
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

    container.querySelectorAll("[data-feat-weapon-slot]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const lvl = sel.getAttribute("data-feat-weapon-lvl");
        const slotIdx = parseInt(sel.getAttribute("data-feat-weapon-slot"), 10);
        if (char.asiChoices[lvl]) {
          const list = Array.isArray(char.asiChoices[lvl].featWeapons) ? [...char.asiChoices[lvl].featWeapons] : ["", "", "", ""];
          list[slotIdx] = e.target.value;
          char.asiChoices[lvl].featWeapons = list;
          actions.commit();
        }
      });
    });
  }


  global.DND_WIZARD_STEPS = global.DND_WIZARD_STEPS || {};
  global.DND_WIZARD_STEPS[3] = {
    id: 3,
    title: 'Classe & Nível',
    desc: 'Selecione classe, subclasse, perícias da classe, ASI e talentos (Feats).',
    render: renderStep3,
    bind: bindStep3,
  };
})(window);
