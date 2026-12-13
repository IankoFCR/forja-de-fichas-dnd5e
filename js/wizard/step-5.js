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
                    <button type="button" data-pb-dec="${k}" aria-label="Diminuir ${R.ABILITY_LABELS[k].pt}" ${v <= 8 ? "disabled" : ""}>-</button>
                    <strong style="min-width:24px;display:inline-block;">${v}</strong>
                    <button type="button" data-pb-inc="${k}" aria-label="Aumentar ${R.ABILITY_LABELS[k].pt}" ${v >= 15 || remaining < nextCost ? "disabled" : ""}>+</button>
                  </div>
                `;
              } else if (method === "standard") {
                const cur = Number(char.standardAssignments?.[k] ?? 10);
                inputCell = `
                  <select data-std-select="${k}" aria-label="Valor padrão para ${R.ABILITY_LABELS[k].pt}" class="${stdDups.has(String(cur)) ? "select-duplicate" : ""}" style="width:110px;">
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
                  <select data-roll-select="${k}" aria-label="Rolagem atribuída para ${R.ABILITY_LABELS[k].pt}" class="${hasDup ? "select-duplicate" : ""}" style="width:140px;">
                    <option value="">-- Escolher --</option>
                    ${pool.map((r, i) => {
                      const taken = usedRollIdx.has(String(i)) && String(curIdx) !== String(i);
                      return `<option value="${i}" ${String(curIdx) === String(i) ? "selected" : ""}>#${i + 1}: ${r.total}${taken ? " (trocar)" : ""}</option>`;
                    }).join("")}
                  </select>
                `;
              } else {
                inputCell = `<input type="number" min="3" max="20" value="${b.base}" data-manual-ab="${k}" aria-label="Valor manual de ${R.ABILITY_LABELS[k].pt}" style="width:76px;text-align:center;" />`;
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
                            <input type="number" min="1" max="${hd}" placeholder="${avgPerLvl}" value="${esc(val)}" data-hp-input-lvl="${lvl}" aria-label="Pontos de vida rolados no nível ${lvl}" style="padding:4px 6px;" />
                            <button type="button" class="btn btn-sm btn-secondary" data-hp-roll-lvl="${lvl}" aria-label="Rolar 1d${hd} para o nível ${lvl}" title="Rolar 1d${hd}">🎲</button>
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


  global.DND_WIZARD_STEPS = global.DND_WIZARD_STEPS || {};
  global.DND_WIZARD_STEPS[5] = {
    id: 5,
    title: 'Atributos',
    desc: 'Defina seus 6 atributos por Point Buy, Standard Array, Rolagem 4d6 ou Manual.',
    render: renderStep5,
    bind: bindStep5,
  };
})(window);
