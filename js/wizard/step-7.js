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
              <select data-gear-subpick="${esc(pickKey)}" aria-label="Escolher ${esc(pk.label)}">
                <option value="">-- Escolher ${esc(pk.label)} --</option>
                ${list.map((it) => `<option value="${esc(it.id)}" ${cur === it.id ? "selected" : ""}>${esc(I.tItem(it).name)}</option>`).join("")}
              </select>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  function getFilteredCatalogItems() {
    const items = R.getData().items;
    const itemSearchNorm = normSearch(uiState.itemSearch);
    return items.filter((it) => {
      if (uiState.itemCat !== "ALL" && it.category !== uiState.itemCat) return false;
      const itRarity = it.rarity || "none";
      if (uiState.itemRarity !== "ALL" && itRarity !== uiState.itemRarity) return false;
      if (itemSearchNorm) {
        const itOut = I.tItem(it);
        if (!normSearch(it.name).includes(itemSearchNorm) && !normSearch(itOut.name).includes(itemSearchNorm)) return false;
      }
      return true;
    }).slice(0, 80);
  }

  function renderCatalogRowsHtml(filtered, totalCp) {
    return filtered.map((it) => {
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
    }).join("");
  }

  function renderStep7(char, derived) {
    if (global.DND_DATA_LOADER && !global.DND_DATA_LOADER.isItemsLoaded()) {
      return `<div class="panel"><p class="muted">Carregando catálogo de equipamentos...</p></div>`;
    }
    const items = R.getData().items;
    const filtered = getFilteredCatalogItems();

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
              <tbody id="item-catalog-tbody">
                ${renderCatalogRowsHtml(filtered, totalCp)}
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
                        <input type="number" min="1" value="${eq.qty || 1}" data-eq-qty="${idx}" aria-label="Quantidade de ${esc(eqOut.name)}" style="width:58px;padding:4px 6px;" />
                      </td>
                      <td>
                        ${(eq.category === "weapon" || eq.category === "armor" || eq.category === "gear")
                          ? `<input type="checkbox" data-eq-equipped="${idx}" aria-label="Equipar ${esc(eqOut.name)}" ${eq.equipped ? "checked" : ""} style="width:auto;" />`
                          : `<span class="muted">-</span>`
                        }
                      </td>
                      <td><button type="button" class="btn btn-sm btn-danger" data-eq-del="${idx}" aria-label="Remover ${esc(eqOut.name)}">✕</button></td>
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
                  <input type="number" min="0" value="${char.currency?.[coin] || 0}" data-coin="${coin}" aria-label="Moedas ${coin.toUpperCase()}" />
                </div>
              `).join("")}
            </div>
          </div>
        </div>
      </div>
    `;
  }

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

  function bindCatalogRows(container, char, actions) {
    const root = container.querySelector("#item-catalog-tbody") || container;

    root.querySelectorAll("[data-buy-item]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-buy-item");
        const it = R.getItemById(id);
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

    root.querySelectorAll("[data-add-item]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-add-item");
        const it = R.getItemById(id);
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

    root.querySelectorAll("[data-toggle-catalog-item]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-toggle-catalog-item");
        const it = R.getItemById(id);
        const desc = it ? I.tItem(it).description : "";
        if (!desc) return;
        toggleItemDescRow(btn, uiState.expandedCatalogItems, id, desc);
      });
    });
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
      const it = R.getItemById(itemId);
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

    const debouncedItemSearch = debounce(() => {
      const tbody = container.querySelector("#item-catalog-tbody");
      if (!tbody) {
        actions.renderStepPreserveFocus("#item-search");
        return;
      }
      const filtered = getFilteredCatalogItems();
      const totalCp = R.getTotalCurrencyCp(char.currency);
      tbody.innerHTML = renderCatalogRowsHtml(filtered, totalCp);
      bindCatalogRows(container, char, actions);
    }, 150);

    container.querySelector("#item-search")?.addEventListener("input", (e) => {
      uiState.itemSearch = e.target.value;
      debouncedItemSearch();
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

    bindCatalogRows(container, char, actions);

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


  global.DND_WIZARD_STEPS = global.DND_WIZARD_STEPS || {};
  global.DND_WIZARD_STEPS[7] = {
    id: 7,
    title: "Equipamento",
    desc: "Escolha equipamento inicial ou ouro inicial, adicione itens e gerencie o inventário.",
    render: renderStep7,
    bind: bindStep7,
  };
})(window);
