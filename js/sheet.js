(function (global) {
  "use strict";

  const R = global.DND_RULES;
  const I = global.DND_I18N;
  const esc = (s) => global.DND_WIZARD.esc(s);

  function renderFinalSheet(char, derived) {
    const sc = derived.spellcasting;
    const allSpells = R.getData().spells;
    const selectedSpells = allSpells.filter((sp) => (char.spells || []).includes(sp.id));
    const bonusSpellSet = new Set(char.bonusSpells || []);

    const classDisplay = derived.cls ? I.tClassName(derived.cls) : "Sem Classe";
    const subDisplay = derived.subclass && char.level >= derived.cls.subclassLevel
      ? ` (${I.tSubclassName(derived.subclass)})`
      : "";
    const classLabel = `${classDisplay}${subDisplay}`;
    const raceDisplay = derived.race ? I.tRaceName(derived.race) : "-";
    const raceBaseDisplay = derived.race ? I.tRaceBaseName(derived.race) : "";
    const bgDisplay = derived.bg ? I.tBgName(derived.bg) : "-";
    const bgFeat = derived.bg?.feature ? I.tBgFeature(derived.bg.feature) : null;

    const langs = [
      ...(derived.race?.languages?.fixed || []),
      ...(derived.bg?.languagesFixed || []),
      ...(char.languages || []),
      ...(char.extraLanguages || []),
    ].filter(Boolean);
    const uniqueLangs = [...new Set(langs.length ? langs : ["Common"])].map(I.tLanguage);

    const tools = [
      ...R.getFixedTools(derived.cls, derived.bg),
      ...(char.toolProficiencies || []),
      ...(char.extraTools || []),
    ].filter(Boolean);
    const uniqueTools = [...new Set(tools)];

    return `
      <div class="no-print" style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px;flex-wrap:wrap;">
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
          <label style="font-size:12px;display:flex;align-items:center;gap:6px;">
            <span class="text-secondary">PV Máx (override):</span>
            <input type="number" id="sheet-hp-override" placeholder="${derived.maxHp}" value="${char.hpOverride ?? ""}" style="width:76px;padding:4px 8px;" />
          </label>
          <label style="font-size:12px;display:flex;align-items:center;gap:6px;">
            <span class="text-secondary">CA (override):</span>
            <input type="number" id="sheet-ac-override" placeholder="${derived.ac}" value="${char.acOverride ?? ""}" style="width:76px;padding:4px 8px;" />
          </label>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary" id="btn-sheet-export-md">Exportar MD</button>
          <button type="button" class="btn btn-primary" id="btn-sheet-print">Imprimir / Salvar PDF</button>
        </div>
      </div>

      <section class="printable-sheet">
        <!-- Header Banner -->
        <div class="sheet-banner">
          <div>
            <div class="sheet-name">${esc(char.name || "Sem Nome")}</div>
            <div class="text-secondary" style="font-size:13px;">
              Nível ${char.level} ${esc(derived.race ? raceDisplay : "Sem Raça")} • ${esc(classLabel)}
            </div>
          </div>
          <div class="sheet-meta-grid">
            <div class="sheet-meta-cell"><div class="lbl">Classe &amp; Nível</div><div class="val">${esc(classLabel)} (${char.level})</div></div>
            <div class="sheet-meta-cell"><div class="lbl">Antecedente</div><div class="val">${esc(bgDisplay)}</div></div>
            <div class="sheet-meta-cell"><div class="lbl">Raça</div><div class="val">${esc(raceDisplay)}</div></div>
            <div class="sheet-meta-cell"><div class="lbl">Alinhamento</div><div class="val">${esc(I.tAlignment(char.alignment))}</div></div>
            <div class="sheet-meta-cell"><div class="lbl">Jogador</div><div class="val">${esc(char.playerName || "-")}</div></div>
            <div class="sheet-meta-cell"><div class="lbl">Bônus de Proficiência</div><div class="val">${R.formatMod(derived.profBonus)}</div></div>
          </div>
        </div>

        <!-- 3-Column Sheet Grid -->
        <div class="sheet-columns">
          <!-- Column 1: Abilities, Saves, Skills -->
          <div>
            <div class="sheet-abilities-col">
              ${R.ABILITY_KEYS.map((k) => {
                const ab = derived.abilities[k];
                return `
                  <div class="sheet-ab-box">
                    <div class="lbl">${R.ABILITY_LABELS[k].pt}</div>
                    <div class="mod">${R.formatMod(ab.mod)}</div>
                    <div class="score">${ab.total}</div>
                  </div>
                `;
              }).join("")}
            </div>

            <div class="sheet-box">
              <div class="sheet-box-title">Salvaguardas (Saving Throws)</div>
              ${R.ABILITY_KEYS.map((k) => {
                const sv = derived.saves[k];
                return `
                  <div class="sheet-line-row">
                    <span>
                      <span class="prof-dot ${sv.proficient ? "filled" : ""}" aria-hidden="true"></span>
                      <span class="visually-hidden">${sv.proficient ? "Proficiente" : "Não proficiente"} — </span>${R.ABILITY_LABELS[k].pt} (${R.ABILITY_LABELS[k].short})
                    </span>
                    <strong>${R.formatMod(sv.bonus)}</strong>
                  </div>
                `;
              }).join("")}
            </div>

            <div class="sheet-box">
              <div class="sheet-box-title">Perícias (Skills)</div>
              ${derived.skills.list.map((sk) => `
                <div class="sheet-line-row">
                  <span>
                    <span class="prof-dot ${sk.expertise ? "double" : sk.proficient ? "filled" : ""}" aria-hidden="true"></span>
                    <span class="visually-hidden">${sk.expertise ? "Especialização" : sk.proficient ? "Proficiente" : "Não proficiente"} — </span>${esc(sk.pt)} <span class="muted">(${R.ABILITY_LABELS[sk.ability].short})</span>
                  </span>
                  <strong>${R.formatMod(sk.bonus)}</strong>
                </div>
              `).join("")}
              <div class="sheet-line-row" style="margin-top:6px;border-top:1px solid var(--border-subtle);padding-top:6px;">
                <span>Percepção Passiva</span>
                <strong>${derived.skills.passivePerception}</strong>
              </div>
            </div>
          </div>

          <!-- Column 2: Combat, Attacks, Equipment, Proficiencies -->
          <div>
            <div class="combat-stats-row">
              <div class="combat-pill"><div class="val">${derived.ac}</div><div class="lbl">Classe Armadura</div></div>
              <div class="combat-pill"><div class="val">${R.formatMod(derived.initiative)}</div><div class="lbl">Iniciativa</div></div>
              <div class="combat-pill"><div class="val">${I.tSpeedNum(derived.speed)}</div><div class="lbl">Desloc.</div></div>
              <div class="combat-pill"><div class="val">${derived.maxHp}</div><div class="lbl">PV Máx</div></div>
            </div>

            <div class="sheet-box">
              <div class="sheet-box-title">Dados de Vida &amp; Recursos</div>
              <div class="sheet-line-row">
                <span>Dados de Vida</span>
                <strong>${char.level}d${derived.cls?.hd || 8}</strong>
              </div>
              <div class="sheet-line-row">
                <span>Deslocamento</span>
                <strong>${esc(I.tSpeed(derived.speedText))}</strong>
              </div>
              ${derived.race?.darkvision ? `
                <div class="sheet-line-row">
                  <span>Visão no Escuro</span>
                  <strong>${esc(I.tSpeedNum(derived.race.darkvision))}</strong>
                </div>
              ` : ""}
              ${derived.race?.resist?.length ? `
                <div class="sheet-line-row">
                  <span>Resistências</span>
                  <strong>${esc(derived.race.resist.map(I.tResistance).join(", "))}</strong>
                </div>
              ` : ""}
            </div>

            <div class="sheet-box">
              <div class="sheet-box-title">Ataques &amp; Armas</div>
              ${derived.weapons.length === 0
                ? `<div class="muted" style="font-size:12px;">Nenhuma arma no inventário.</div>`
                : `
                  <div class="table-scroll">
                  <table class="list-table">
                    <caption class="visually-hidden">Ataques e Conjuração</caption>
                    <thead><tr><th scope="col">Arma</th><th scope="col">Acerto</th><th scope="col">Dano</th><th scope="col">Maestria</th></tr></thead>
                    <tbody>
                      ${derived.weapons.map((w) => {
                        const masteryDesc = w.masteryName ? (R.WEAPON_MASTERY_DESCRIPTIONS[w.masteryName] || "") : "";
                        const masteryCell = w.masteryActive && w.masteryName
                          ? `<span class="badge badge-gold" style="font-size:10.5px;" title="${esc(masteryDesc)}">${esc(w.masteryName)}</span>`
                          : w.masteryName
                            ? `<span class="muted" style="font-size:11px;" title="${esc(masteryDesc)}">${esc(w.masteryName)}</span>`
                            : `<span class="muted">-</span>`;
                        return `
                        <tr>
                          <td><strong>${esc(I.tItem(w).name)}</strong>${w.equipped ? "" : ' <span class="muted">(guardada)</span>'}</td>
                          <td><strong>${R.formatMod(w.attack.hitBonus)}</strong></td>
                          <td>${esc(w.attack.dmgStr)}</td>
                          <td>${masteryCell}</td>
                        </tr>
                      `;
                      }).join("")}
                    </tbody>
                  </table>
                  </div>
                `
              }
            </div>

            <div class="sheet-box">
              <div class="sheet-box-title">Equipamento &amp; Moedas</div>
              <div style="font-size:12px;margin-bottom:8px;">
                ${char.equipment.length === 0
                  ? `<span class="muted">Inventário vazio.</span>`
                  : char.equipment.map((e) => `${e.qty > 1 ? `${e.qty}x ` : ""}${esc(I.tItem(e).name)}${e.equipped ? " (Eq)" : ""}`).join(", ")
                }
              </div>
              <div style="font-size:12px;border-top:1px solid var(--border-subtle);padding-top:6px;">
                <strong>Moedas:</strong>
                ${["pp","gp","ep","sp","cp"].map((c) => `${char.currency?.[c] || 0} ${c.toUpperCase()}`).join(" • ")}
              </div>
            </div>

            <div class="sheet-box">
              <div class="sheet-box-title">Proficiências &amp; Idiomas</div>
              <div style="font-size:12px;">
                <div><strong>Armaduras:</strong> ${esc(I.tProfList(derived.cls?.armorProficiencies).join(", ") || "-")}</div>
                <div><strong>Armas:</strong> ${esc(I.tProfList(derived.cls?.weaponProficiencies).join(", ") || "-")}</div>
                <div><strong>Ferramentas:</strong> ${esc(uniqueTools.join(", ") || "-")}</div>
                <div><strong>Idiomas:</strong> ${esc(uniqueLangs.join(", "))}</div>
                ${derived.weaponMastery?.weapons?.length ? `
                  <div style="margin-top:4px;"><strong>Maestrias de Armas (${derived.weaponMastery.weapons.length}/${derived.weaponMastery.maxCount}):</strong>
                    ${derived.weaponMastery.weapons.map((w) => `<span title="${esc(R.WEAPON_MASTERY_DESCRIPTIONS[w.mastery] || "")}">${esc(I.tItem(w).name)} (<em>${esc(w.mastery)}</em>)</span>`).join(", ")}
                  </div>
                ` : ""}
              </div>
            </div>
          </div>

          <!-- Column 3: Features, Feats, Spells, Notes -->
          <div>
            <div class="sheet-box">
              <div class="sheet-box-title">Traços Raciais &amp; Habilidades</div>
              ${derived.race?.traits?.length ? derived.race.traits.filter((t) => !["Age", "Alignment", "Size", "Language"].includes(t.name)).map((t) => {
                const trOut = I.tRaceTrait(t);
                return `
                  <div class="trait-item">
                    <h4>${esc(trOut.name)} <span class="muted">(${esc(raceBaseDisplay)})</span></h4>
                    <div class="trait-text">${esc(trOut.text)}</div>
                  </div>
                `;
              }).join("") : ""}
              ${derived.features.map((f) => {
                const fOut = I.tClassFeature(f);
                const srcLbl = f.isSubclass && derived.subclass ? I.tSubclassName(derived.subclass) : classDisplay;
                return `
                  <div class="trait-item">
                    <h4>Nv.${f.level} ${esc(fOut.name)} <span class="muted">(${esc(srcLbl)})</span></h4>
                    ${fOut.text ? `<div class="trait-text">${esc(fOut.text)}</div>` : ""}
                  </div>
                `;
              }).join("")}
              ${derived.feats.map((f) => {
                const featOut = I.tFeat(f.feat);
                return `
                  <div class="trait-item">
                    <h4>Talento (Nv.${f.level}): ${esc(featOut.name)}</h4>
                    <div class="trait-text">${esc(featOut.description)}</div>
                  </div>
                `;
              }).join("")}
              ${bgFeat?.name ? `
                <div class="trait-item">
                  <h4>Antecedente: ${esc(bgFeat.name)}</h4>
                  <div class="trait-text">${esc(bgFeat.text)}</div>
                </div>
              ` : ""}
            </div>

            ${(sc.enabled || selectedSpells.length > 0) ? `
              <div class="sheet-box">
                <div class="sheet-box-title">Conjuração &amp; Magias</div>
                ${sc.enabled ? `
                  <div style="display:flex;gap:12px;margin-bottom:8px;font-size:12px;flex-wrap:wrap;">
                    <span><strong>Atributo:</strong> ${R.ABILITY_LABELS[sc.ability]?.short || sc.ability.toUpperCase()}</span>
                    <span><strong>CD:</strong> ${sc.saveDC}</span>
                    <span><strong>Ataque:</strong> ${R.formatMod(sc.attackBonus)}</span>
                  </div>
                  <div style="font-size:11.5px;margin-bottom:8px;" class="text-secondary">
                    ${sc.pact ? `<strong>Pact Slots:</strong> ${sc.pact.slots}x (Nv.${sc.pact.slotLevel}) ` : ""}
                    ${sc.slots.map((cnt, i) => cnt > 0 ? `[${i + 1}º: ${cnt}]` : "").filter(Boolean).join(" ")}
                  </div>
                ` : ""}
                ${selectedSpells.length === 0
                  ? `<div class="muted" style="font-size:12px;">Nenhuma magia selecionada.</div>`
                  : `${[0,1,2,3,4,5,6,7,8,9].map((lvl) => {
                      const grp = selectedSpells.filter((s) => s.level === lvl);
                      if (!grp.length) return "";
                      return `
                        <div style="margin-bottom:6px;font-size:12px;">
                          <strong>${lvl === 0 ? "Truques" : `${lvl}º Círculo`}:</strong>
                          ${grp.map((s) => `${esc(I.tSpell(s).name)}${s.concentration ? " (C)" : ""}${s.ritual ? " (R)" : ""}${bonusSpellSet.has(s.id) ? " (Bônus)" : ""}`).join(", ")}
                        </div>
                      `;
                    }).join("")}
                    <div style="margin-top:10px;border-top:1px solid var(--border-color);padding-top:8px;">
                      ${selectedSpells
                        .slice()
                        .sort((a, b) => a.level - b.level || I.tSpell(a).name.localeCompare(I.tSpell(b).name))
                        .map((s) => {
                          const spOut = I.tSpell(s);
                          const lvlLbl = s.level === 0 ? "Truque" : `${s.level}º Círculo`;
                          const bonusTag = bonusSpellSet.has(s.id) ? " • Bônus" : "";
                          return `
                            <div class="trait-item">
                              <h4>${esc(spOut.name)} <span class="muted">(${lvlLbl} • ${esc(spOut.school)}${s.concentration ? " • C" : ""}${s.ritual ? " • R" : ""}${bonusTag})</span></h4>
                              <div class="muted" style="font-size:11px;margin-bottom:3px;">${esc(spOut.time)} • ${esc(spOut.range)} • ${esc(spOut.components || "-")} • ${esc(spOut.duration)}</div>
                              <div class="trait-text">${esc(spOut.description)}</div>
                            </div>
                          `;
                        }).join("")}
                    </div>`
                }
              </div>
            ` : ""}

            ${(char.notes.personality || char.notes.ideals || char.notes.bonds || char.notes.flaws || char.notes.appearance || char.notes.backstory) ? `
              <div class="sheet-box">
                <div class="sheet-box-title">Personalidade &amp; Notas</div>
                <div style="font-size:12px;white-space:pre-line;">
                  ${char.notes.personality ? `<div><strong>Personalidade:</strong> ${esc(char.notes.personality)}</div>` : ""}
                  ${char.notes.ideals ? `<div><strong>Ideais:</strong> ${esc(char.notes.ideals)}</div>` : ""}
                  ${char.notes.bonds ? `<div><strong>Vínculos:</strong> ${esc(char.notes.bonds)}</div>` : ""}
                  ${char.notes.flaws ? `<div><strong>Defeitos:</strong> ${esc(char.notes.flaws)}</div>` : ""}
                  ${char.notes.appearance ? `<div><strong>Aparência:</strong> ${esc(char.notes.appearance)}</div>` : ""}
                  ${char.notes.backstory ? `<div style="margin-top:6px;"><strong>História:</strong> ${esc(char.notes.backstory)}</div>` : ""}
                </div>
              </div>
            ` : ""}
          </div>
        </div>
      </section>
    `;
  }

  function yamlQuote(val) {
    const s = String(val ?? "").replace(/"/g, '\\"').trim();
    return s ? `"${s}"` : "";
  }

  function buildCharacterMarkdown(char, derived) {
    const sc = derived.spellcasting;
    const allSpells = R.getData().spells;
    const selectedSpells = allSpells.filter((sp) => (char.spells || []).includes(sp.id));
    const bonusSpellSet = new Set(char.bonusSpells || []);

    const charName = (char.name || "Novo Aventureiro").trim();
    const raceDisplay = derived.race ? I.tRaceName(derived.race) : "";
    const raceBaseDisplay = derived.race ? I.tRaceBaseName(derived.race) : "";
    const classDisplay = derived.cls ? I.tClassName(derived.cls) : "";
    const subDisplay = derived.subclass && char.level >= (derived.cls?.subclassLevel || 3)
      ? I.tSubclassName(derived.subclass)
      : "";
    const bgDisplay = derived.bg ? I.tBgName(derived.bg) : "";
    const alignDisplay = char.alignment ? I.tAlignment(char.alignment) : "";

    const langs = [
      ...(derived.race?.languages?.fixed || []),
      ...(derived.bg?.languagesFixed || []),
      ...(char.languages || []),
      ...(char.extraLanguages || []),
    ].filter(Boolean);
    const uniqueLangs = [...new Set(langs.length ? langs : ["Common"])].map(I.tLanguage);

    const tools = [
      ...R.getFixedTools(derived.cls, derived.bg),
      ...(char.toolProficiencies || []),
      ...(char.extraTools || []),
    ].filter(Boolean);
    const uniqueTools = [...new Set(tools)];

    const profSaves = R.ABILITY_KEYS
      .filter((k) => derived.saves[k]?.proficient)
      .map((k) => `${R.ABILITY_LABELS[k].pt} (${R.formatMod(derived.saves[k].bonus)})`);

    const profSkills = derived.skills.list
      .filter((sk) => sk.proficient)
      .map((sk) => `${sk.pt} ${R.formatMod(sk.bonus)}${sk.expertise ? " (2x)" : ""}`);

    const resistList = (derived.race?.resist || []).map(I.tResistance);

    const equippedGear = (char.equipment || [])
      .filter((e) => e.equipped)
      .map((e) => {
        const name = I.tItem(e).name;
        return e.qty > 1 ? `${e.qty}x ${name}` : name;
      });

    const summaryLine = [
      raceDisplay || "Aventureiro",
      classDisplay ? `${classDisplay}${subDisplay ? ` (${subDisplay})` : ""}` : null,
      `Nível ${char.level}`,
    ].filter(Boolean).join(" • ");

    const raceTraitsLines = (derived.race?.traits || [])
      .filter((t) => !["Age", "Alignment", "Size", "Language"].includes(t.name))
      .map((t) => {
        const trOut = I.tRaceTrait(t);
        const cleanTxt = String(trOut.text || "").replace(/\s+/g, " ").trim();
        return `  - **${trOut.name}:** ${cleanTxt}`;
      });

    const classFeaturesLines = (derived.features || []).map((f) => {
      const fOut = I.tClassFeature(f);
      const srcLbl = f.isSubclass && derived.subclass ? I.tSubclassName(derived.subclass) : classDisplay;
      const cleanTxt = String(fOut.text || "").replace(/\s+/g, " ").trim();
      return `  - **Nv.${f.level} ${fOut.name}** (${srcLbl})${cleanTxt ? `: ${cleanTxt}` : ""}`;
    });

    const featLines = (derived.feats || []).map((f) => {
      const featOut = I.tFeat(f.feat);
      const cleanTxt = String(featOut.description || "").replace(/\s+/g, " ").trim();
      return `  - **${featOut.name}** (Nv.${f.level}): ${cleanTxt}`;
    });

    const bgFeat = derived.bg?.feature ? I.tBgFeature(derived.bg.feature) : null;

    // Actions from weapons
    const weaponLines = derived.weapons.map((w, idx) => {
      const hit = R.formatMod(w.attack.hitBonus);
      const rng = w.range ? `${w.range} ft.` : "corpo a corpo (1,5 m)";
      const masteryTag = w.masteryActive && w.masteryName ? ` | Maestria: ${w.masteryName}` : "";
      return `- **Ataque ${idx + 1} (${I.tItem(w).name}):** ${hit} para acertar, alcance ${rng}, ${w.attack.dmgStr}${masteryTag}`;
    });
    if (weaponLines.length === 0) {
      weaponLines.push("- **Ataque 1:** +_ para acertar, alcance _, _d_ + _ de dano _");
      weaponLines.push("- **Ataque 2:** ");
    } else if (weaponLines.length === 1) {
      weaponLines.push("- **Ataque 2:** ");
    }

    // Spell table rows
    const spellRows = [];
    const cantrips = selectedSpells
      .filter((s) => s.level === 0)
      .map((s) => `${I.tSpell(s).name}${bonusSpellSet.has(s.id) ? " (Bônus)" : ""}`);
    spellRows.push(`| Truques | – | ${cantrips.join(", ")} |`);
    const maxLvlToRender = Math.max(
      3,
      sc.maxSpellLevel || 0,
      ...selectedSpells.map((s) => s.level || 0)
    );
    for (let lvl = 1; lvl <= maxLvlToRender; lvl++) {
      let slotStr = "";
      if (sc.enabled) {
        if (sc.pact && sc.pact.slotLevel === lvl) {
          slotStr = `${sc.pact.slots} (Pacto)`;
        } else if (sc.slots[lvl - 1] > 0) {
          slotStr = String(sc.slots[lvl - 1]);
        }
      }
      const spNames = selectedSpells
        .filter((s) => s.level === lvl)
        .map((s) => `${I.tSpell(s).name}${s.concentration ? " (C)" : ""}${s.ritual ? " (R)" : ""}${bonusSpellSet.has(s.id) ? " (Bônus)" : ""}`)
        .join(", ");
      if (lvl <= 3 || slotStr || spNames) {
        spellRows.push(`| ${lvl}º | ${slotStr} | ${spNames} |`);
      }
    }

    const spellDetailLines = selectedSpells
      .slice()
      .sort((a, b) => a.level - b.level || I.tSpell(a).name.localeCompare(I.tSpell(b).name))
      .map((s) => {
        const spOut = I.tSpell(s);
        const lvlLbl = s.level === 0 ? "Truque" : `${s.level}º círculo`;
        const tags = `${s.concentration ? " (C)" : ""}${s.ritual ? " (R)" : ""}${bonusSpellSet.has(s.id) ? " (Bônus)" : ""}`;
        const cleanDesc = String(spOut.description || "").replace(/\s+/g, " ").trim();
        const meta = [lvlLbl, spOut.school, spOut.time, spOut.range, spOut.components, spOut.duration].filter(Boolean).join(" • ");
        return `- **${spOut.name}**${tags} *(${meta})*: ${cleanDesc}`;
      });

    const equipLines = (char.equipment || []).length > 0
      ? char.equipment.map((e) => `- ${e.qty > 1 ? `${e.qty}x ` : ""}${I.tItem(e).name}${e.equipped ? " *(Equipado)*" : ""}`)
      : ["- "];

    const cur = char.currency || {};
    const moneyLines = [`- PO: ${cur.gp || 0}`];
    if (cur.pp) moneyLines.push(`- PL: ${cur.pp}`);
    if (cur.ep) moneyLines.push(`- PE: ${cur.ep}`);
    if (cur.sp) moneyLines.push(`- PP: ${cur.sp}`);
    if (cur.cp) moneyLines.push(`- PC: ${cur.cp}`);

    const lines = [
      "---",
      "tipo: npc",
      "categoria: aventureiro",
      `nome: ${yamlQuote(charName)}`,
      "aliases: []",
      `raca: ${yamlQuote(raceDisplay)}`,
      `classe: ${yamlQuote(classDisplay)}`,
      `subclasse: ${yamlQuote(subDisplay)}`,
      `nivel: ${char.level}`,
      `tendencia: ${yamlQuote(alignDisplay)}`,
      `antecedente: ${yamlQuote(bgDisplay)}`,
      "idade: ",
      "status: vivo",
      "atitude: neutro",
      'localizacao: "[[ ]]"',
      "faccoes: []",
      "campanha: ",
      "tags: [npc, aventureiro]",
      "---",
      "<!-- status: vivo | morto | desaparecido | desconhecido ; atitude: aliado | amigavel | neutro | hostil | inimigo -->",
      "",
      "# `= this.nome`",
      "",
      "![[imagem-do-npc.png|250]]",
      "",
      "### 📖 Resumo",
      `> ${summaryLine}`,
      "",
      "### 🧍 Aparência",
      `- **Altura / Peso:** ${derived.race ? `Tamanho ${I.tSize(derived.race.size)}` : ""}`,
      `- **Traços marcantes:** ${char.notes.appearance || ""}`,
      `- **Vestimenta / Equipamento visível:** ${equippedGear.join(", ")}`,
      "",
      "### 🎭 Personalidade",
      `- **Traço de personalidade:** ${char.notes.personality || ""}`,
      `- **Ideal:** ${char.notes.ideals || ""}`,
      `- **Vínculo:** ${char.notes.bonds || ""}`,
      `- **Defeito:** ${char.notes.flaws || ""}`,
      "- **Maneirismo / Voz:** ",
      "",
      "### 🎯 Motivações e Segredos",
      "- **Objetivo atual:** ",
      "- **Objetivo de longo prazo:** ",
      "- **Segredo:** ",
      "- **Medo:** ",
      "",
      "### 📜 História",
      `- **Origem:** ${bgDisplay ? `Antecedente ${bgDisplay}` : ""}`,
      `- **Eventos importantes:** ${char.notes.backstory || ""}`,
      "- **Como se tornou aventureiro:** ",
      "",
      "### 🤝 Relações",
      "| Personagem / Grupo | Relação | Notas |",
      "|---|---|---|",
      "| [[ ]] | | |",
      "",
      "### 🗺️ Participação na Campanha",
      "- **Primeiro encontro:** [[ ]]",
      "- **Aparições:** ",
      "- **Possíveis ganchos de aventura:** ",
      "  - ",
      "- **Reação aos PJs:** ",
      "",
      "---",
      "",
      "## 🧾 Ficha de Personagem",
      "",
      "### Básico",
      "| CA | PV | Deslocamento | Bônus de Prof. | Iniciativa |",
      "|---|---|---|---|---|",
      `| ${derived.ac} | ${derived.maxHp} | ${I.tSpeed(derived.speedText)} | ${R.formatMod(derived.profBonus)} | ${R.formatMod(derived.initiative)} |`,
      "",
      `**Dados de vida:** ${char.level}d${derived.cls?.hd || 8}`,
      `**Percepção passiva:** ${derived.skills.passivePerception}`,
      "",
      "### Atributos",
      "| FOR | DES | CON | INT | SAB | CAR |",
      "|:-:|:-:|:-:|:-:|:-:|:-:|",
      `| ${R.ABILITY_KEYS.map((k) => `${derived.abilities[k].total} (${R.formatMod(derived.abilities[k].mod)})`).join(" | ")} |`,
      "",
      "### Salvaguardas e Perícias",
      `- **Salvaguardas proficientes:** ${profSaves.join(", ")}`,
      `- **Perícias proficientes:** ${profSkills.join(", ")}`,
      `- **Ferramentas:** ${uniqueTools.join(", ")}`,
      `- **Idiomas:** ${uniqueLangs.join(", ")}`,
      "",
      "### Defesas",
      `- **Resistências:** ${resistList.join(", ")}`,
      "- **Imunidades:** ",
      "- **Vulnerabilidades:** ",
      "",
      "### Características de Raça e Classe",
      `- **Raça:** ${raceDisplay}${raceBaseDisplay && raceBaseDisplay !== raceDisplay ? ` (${raceBaseDisplay})` : ""}`,
      ...raceTraitsLines,
      `- **Classe / Subclasse:** ${classDisplay}${subDisplay ? ` / ${subDisplay}` : ""}`,
      ...classFeaturesLines,
      ...(bgFeat?.name ? [`- **Antecedente (${bgFeat.name}):** ${String(bgFeat.text || "").replace(/\s+/g, " ").trim()}`] : []),
      `- **Talentos:** ${(derived.feats || []).map((f) => I.tFeat(f.feat).name).join(", ")}`,
      ...featLines,
      "",
      "### Ações",
      ...weaponLines,
      "- **Ação bônus:** ",
      "- **Reação:** ",
      "",
      "### Conjuração",
      `- **Atributo de conjuração:** ${sc.enabled ? (R.ABILITY_LABELS[sc.ability]?.pt || sc.ability.toUpperCase()) : ""}`,
      `- **CD de salvaguarda:** ${sc.enabled ? sc.saveDC : ""}`,
      `- **Bônus de ataque mágico:** ${sc.enabled ? R.formatMod(sc.attackBonus) : ""}`,
      "",
      "| Nível | Espaços | Magias |",
      "|---|---|---|",
      ...spellRows,
      ...(spellDetailLines.length ? ["", "#### Descrições das Magias", ...spellDetailLines] : []),
      "",
      "### Equipamento e Itens Mágicos",
      ...equipLines,
      "",
      "### Tesouro / Dinheiro",
      ...moneyLines,
      "",
      "### Notas de Combate",
      "- **Tática:** ",
      "- **ND estimado:** ",
    ];

    return lines.join("\n") + "\n";
  }

  function parseNumericOverride(rawValue) {
    if (rawValue === "" || rawValue === null || rawValue === undefined) return null;
    const parsed = Number.parseInt(String(rawValue).trim(), 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  }

  function bindFinalSheet(container, char, actions) {
    container.querySelector("#sheet-hp-override")?.addEventListener("change", (e) => {
      char.hpOverride = parseNumericOverride(e.target.value);
      actions.commit();
    });
    container.querySelector("#sheet-ac-override")?.addEventListener("change", (e) => {
      char.acOverride = parseNumericOverride(e.target.value);
      actions.commit();
    });
    container.querySelector("#btn-sheet-export-md")?.addEventListener("click", () => {
      actions.exportMd?.();
    });
    container.querySelector("#btn-sheet-print")?.addEventListener("click", () => {
      window.print();
    });
  }

  global.DND_SHEET = {
    renderFinalSheet,
    bindFinalSheet,
    buildCharacterMarkdown,
  };
})(window);
