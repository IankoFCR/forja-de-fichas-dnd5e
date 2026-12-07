(function (global) {
  "use strict";

  const S = global.DND_STATE;
  const R = global.DND_RULES;
  const W = global.DND_WIZARD;
  const SH = global.DND_SHEET;
  const I = global.DND_I18N;
  const esc = W.esc;

  let store = S.loadStore();
  let currentStep = 1;
  let lastAnimatedStep = null;

  const ALL_STEPS = [
    ...W.steps,
    { id: 10, title: "Ficha Final", desc: "Visualize a ficha completa calculada automaticamente e imprima ou exporte em PDF." },
  ];

  function getActiveChar() {
    let found = store.characters.find((c) => c.id === store.activeId);
    if (!found) {
      found = store.characters[0];
      store.activeId = found.id;
    }
    return found;
  }

  function showToast(msg) {
    const box = document.getElementById("toast-container");
    if (!box) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  function isStepCompleted(stepId, char, derived) {
    switch (stepId) {
      case 1: return Boolean(char.name && char.name.trim().length > 0);
      case 2: return Boolean(derived.race);
      case 3: return Boolean(derived.cls);
      case 4: return Boolean(derived.bg);
      case 5: return true;
      case 6: return true;
      case 7: return char.equipment.length > 0;
      case 8: return !derived.spellcasting.enabled || char.spells.length > 0;
      case 9: return Boolean(char.notes.personality || char.notes.ideals || char.notes.bonds || char.notes.flaws || char.notes.appearance || char.notes.backstory);
      case 10: return Boolean(derived.race && derived.cls);
      default: return false;
    }
  }

  function renderStepper(char, derived) {
    const progressEl = document.getElementById("stepper-progress");
    const nav = document.getElementById("stepper-nav");
    if (!nav) return;

    const completedCount = ALL_STEPS.filter((st) => isStepCompleted(st.id, char, derived)).length;
    if (progressEl) {
      const pct = Math.round((completedCount / ALL_STEPS.length) * 100);
      progressEl.innerHTML = `
        <div class="stepper-progress-meta">
          <span>Progresso</span>
          <strong>${completedCount}/${ALL_STEPS.length}</strong>
        </div>
        <div class="stepper-progress-bar">
          <div class="stepper-progress-fill" style="width:${pct}%"></div>
        </div>
      `;
    }

    nav.innerHTML = ALL_STEPS.map((st) => {
      const active = st.id === currentStep;
      const done = !active && isStepCompleted(st.id, char, derived);
      return `
        <button type="button" class="step-btn ${active ? "active" : ""} ${done ? "completed" : ""}" data-goto-step="${st.id}">
          <span class="step-num">${done ? "✓" : st.id}</span>
          <span>${esc(st.title)}</span>
        </button>
      `;
    }).join("");

    nav.querySelectorAll("[data-goto-step]").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentStep = parseInt(btn.getAttribute("data-goto-step"), 10);
        renderAll();
      });
    });
  }

  function renderTopbarBadge(char, derived) {
    const badge = document.getElementById("topbar-char-badge");
    if (!badge) return;
    const clsName = derived.cls ? I.tClassName(derived.cls) : "Sem Classe";
    const raceName = derived.race ? I.tRaceBaseName(derived.race) : "Sem Raça";
    badge.innerHTML = `
      <strong>${esc(char.name || "Sem Nome")}</strong>
      <span class="badge badge-gold">Nv. ${char.level}</span>
      <span class="text-secondary">${esc(raceName)} • ${esc(clsName)}</span>
    `;
  }

  function renderSummarySidebar(char, derived) {
    const box = document.getElementById("sidebar-summary");
    if (!box) return;
    const sc = derived.spellcasting;
    const raceDisplay = derived.race ? I.tRaceName(derived.race) : "Escolha uma Raça";
    const clsDisplay = derived.cls ? I.tClassName(derived.cls) : "Escolha uma Classe";
    const scDisplay = derived.subclass && char.level >= (derived.cls?.subclassLevel || 3)
      ? ` (${I.tSubclassName(derived.subclass)})`
      : "";
    box.innerHTML = `
      <div class="summary-drawer-header">
        <strong>Resumo da Ficha</strong>
        <button type="button" class="btn-icon" id="btn-close-summary" aria-label="Fechar resumo">✕</button>
      </div>
      <div class="summary-card">
        <div class="summary-title">Resumo do Personagem</div>
        <div style="font-size:15px;font-weight:700;margin-bottom:2px;">${esc(char.name || "Sem Nome")}</div>
        <div class="text-secondary" style="font-size:12px;margin-bottom:10px;">
          Nível ${char.level} • ${esc(raceDisplay)}<br/>
          ${esc(clsDisplay)}${esc(scDisplay)}
        </div>
        <div class="summary-kv-grid">
          <div class="summary-stat"><div class="val">${derived.maxHp}</div><div class="lbl">PV Máx</div></div>
          <div class="summary-stat"><div class="val">${derived.ac}</div><div class="lbl">CA</div></div>
          <div class="summary-stat"><div class="val">${R.formatMod(derived.profBonus)}</div><div class="lbl">Proficiência</div></div>
          <div class="summary-stat"><div class="val">${I.tSpeedNum(derived.speed)}</div><div class="lbl">Desloc.</div></div>
        </div>
      </div>

      <div class="summary-card">
        <div class="summary-title">Atributos</div>
        <div class="summary-abilities">
          ${R.ABILITY_KEYS.map((k) => {
            const ab = derived.abilities[k];
            return `
              <div class="ab-mini">
                <div class="ab-name">${R.ABILITY_LABELS[k].short}</div>
                <div class="ab-mod">${R.formatMod(ab.mod)}</div>
                <div class="ab-score">${ab.total}</div>
              </div>
            `;
          }).join("")}
        </div>
      </div>

      ${sc.enabled ? `
        <div class="summary-card">
          <div class="summary-title">Conjuração</div>
          <div class="summary-kv-grid">
            <div class="summary-stat"><div class="val">${sc.saveDC}</div><div class="lbl">CD Magia</div></div>
            <div class="summary-stat"><div class="val">${R.formatMod(sc.attackBonus)}</div><div class="lbl">Ataque</div></div>
          </div>
        </div>
      ` : ""}

      <div class="summary-card">
        <div class="summary-title">Percepção &amp; Iniciativa</div>
        <div class="sheet-line-row"><span>Iniciativa</span><strong>${R.formatMod(derived.initiative)}</strong></div>
        <div class="sheet-line-row"><span>Percepção Passiva</span><strong>${derived.skills.passivePerception}</strong></div>
        <div class="sheet-line-row"><span>Dado de Vida</span><strong>${char.level}d${derived.cls?.hd || 8}</strong></div>
      </div>

      ${currentStep !== 10 ? `
        <button type="button" class="btn btn-secondary" id="btn-summary-sheet" style="width:100%;">
          Ver Ficha Final &rarr;
        </button>
      ` : ""}
    `;
    box.querySelector("#btn-summary-sheet")?.addEventListener("click", () => {
      currentStep = 10;
      closeSummaryDrawer({ restoreFocus: false });
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    box.querySelector("#btn-close-summary")?.addEventListener("click", () => closeSummaryDrawer());
  }

  function renderWizardContent(char, derived) {
    const header = document.getElementById("wizard-header");
    const body = document.getElementById("wizard-body");
    const footer = document.getElementById("wizard-footer");
    const stepDef = ALL_STEPS.find((s) => s.id === currentStep);

    if (header) {
      header.innerHTML = `
        <div>
          <div class="brand-sub" style="margin-bottom:2px;">Etapa ${stepDef.id} de ${ALL_STEPS.length}</div>
          <h2>${esc(stepDef.title)}</h2>
          <p>${esc(stepDef.desc)}</p>
        </div>
      `;
    }

    const actions = {
      saveSilent: () => {
        char.updatedAt = Date.now();
        S.saveStore(store);
        const d = R.computeDerived(char);
        renderTopbarBadge(char, d);
        renderSummarySidebar(char, d);
      },
      saveAndRefreshSummary: () => {
        char.updatedAt = Date.now();
        S.saveStore(store);
        const d = R.computeDerived(char);
        renderTopbarBadge(char, d);
        renderSummarySidebar(char, d);
        renderStepper(char, d);
      },
      commit: () => {
        char.updatedAt = Date.now();
        S.saveStore(store);
        renderAll();
      },
      renderStepOnly: () => {
        const d = R.computeDerived(char);
        renderWizardContent(char, d);
      },
      renderStepPreserveFocus: (selector) => {
        const activeEl = body?.querySelector(selector);
        const pos = activeEl && typeof activeEl.selectionStart === "number" ? activeEl.selectionStart : null;
        const d = R.computeDerived(char);
        renderWizardContent(char, d);
        const newEl = body?.querySelector(selector);
        if (newEl) {
          newEl.focus();
          if (pos !== null && typeof newEl.setSelectionRange === "function") {
            newEl.setSelectionRange(pos, pos);
          }
        }
      },
      toast: showToast,
      exportMd: exportActiveCharacterMd,
    };

    if (body) {
      if (lastAnimatedStep !== currentStep) {
        body.classList.remove("step-enter");
        void body.offsetWidth;
        body.classList.add("step-enter");
        lastAnimatedStep = currentStep;
      }
      if (currentStep === 10) {
        body.innerHTML = SH.renderFinalSheet(char, derived);
        SH.bindFinalSheet(body, char, actions);
      } else {
        body.innerHTML = stepDef.render(char, derived, actions);
        stepDef.bind(body, char, actions);
      }
    }

    if (footer) {
      footer.innerHTML = `
        <button type="button" class="btn btn-secondary" id="btn-prev-step" ${currentStep === 1 ? "disabled" : ""}>← Anterior</button>
        <div class="muted" style="font-size:12px;">Salvo automaticamente no navegador</div>
        ${currentStep < ALL_STEPS.length
          ? `<button type="button" class="btn btn-primary" id="btn-next-step">Próximo →</button>`
          : `<button type="button" class="btn btn-primary" id="btn-footer-print">Imprimir / PDF</button>`
        }
      `;
      footer.querySelector("#btn-prev-step")?.addEventListener("click", () => {
        if (currentStep > 1) {
          currentStep--;
          renderAll();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
      footer.querySelector("#btn-next-step")?.addEventListener("click", () => {
        if (currentStep < ALL_STEPS.length) {
          currentStep++;
          renderAll();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
      footer.querySelector("#btn-footer-print")?.addEventListener("click", () => window.print());
    }
  }

  function updateDocumentTitle(char) {
    const stepDef = ALL_STEPS.find((s) => s.id === currentStep);
    const stepLabel = stepDef ? stepDef.title : "Forja";
    const charName = char?.name?.trim() || "Novo Personagem";
    document.title = `${stepLabel} · ${charName} | Forja de Fichas — D&D 5e`;
  }

  function renderAll() {
    const char = getActiveChar();
    const derived = R.computeDerived(char);
    updateDocumentTitle(char);
    renderTopbarBadge(char, derived);
    renderStepper(char, derived);
    renderSummarySidebar(char, derived);
    renderWizardContent(char, derived);
  }

  // --- Character Manager Modal ---
  function openCharsModal() {
    const modal = document.getElementById("chars-modal");
    const listEl = document.getElementById("chars-modal-list");
    if (!modal || !listEl) return;

    listEl.innerHTML = store.characters.map((c) => {
      const r = R.getRaceById(c.raceId);
      const cl = R.getClassById(c.classId);
      const isActive = c.id === store.activeId;
      return `
        <div class="char-list-item">
          <div>
            <strong>${esc(c.name || "Sem Nome")}</strong>
            ${isActive ? `<span class="badge badge-gold" style="margin-left:6px;">Ativa</span>` : ""}
            <div class="text-secondary" style="font-size:12px;">
              Nível ${c.level} • ${esc(r ? I.tRaceName(r) : "Sem Raça")} • ${esc(cl ? I.tClassName(cl) : "Sem Classe")}
            </div>
          </div>
          <div style="display:flex;gap:6px;">
            ${!isActive ? `<button type="button" class="btn btn-sm btn-primary" data-load-char="${esc(c.id)}">Abrir</button>` : ""}
            <button type="button" class="btn btn-sm btn-secondary" data-dup-char="${esc(c.id)}">Duplicar</button>
            ${store.characters.length > 1 ? `<button type="button" class="btn btn-sm btn-danger" data-del-char="${esc(c.id)}">Excluir</button>` : ""}
          </div>
        </div>
      `;
    }).join("");

    listEl.querySelectorAll("[data-load-char]").forEach((btn) => {
      btn.addEventListener("click", () => {
        store.activeId = btn.getAttribute("data-load-char");
        S.saveStore(store);
        modal.close();
        renderAll();
      });
    });

    listEl.querySelectorAll("[data-dup-char]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const orig = store.characters.find((x) => x.id === btn.getAttribute("data-dup-char"));
        if (!orig) return;
        const copy = S.normalizeCharacter({
          ...structuredClone(orig),
          id: S.generateId(),
          name: `${orig.name} (Cópia)`,
          updatedAt: Date.now(),
        });
        store.characters.unshift(copy);
        store.activeId = copy.id;
        S.saveStore(store);
        openCharsModal();
        renderAll();
        showToast("Ficha duplicada!");
      });
    });

    listEl.querySelectorAll("[data-del-char]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-char");
        if (store.characters.length <= 1) return;
        store.characters = store.characters.filter((x) => x.id !== id);
        if (store.activeId === id) {
          store.activeId = store.characters[0].id;
        }
        S.saveStore(store);
        openCharsModal();
        renderAll();
        showToast("Ficha excluída.");
      });
    });

    if (!modal.open) {
      modal.showModal();
    }
  }

  function exportActiveCharacterMd() {
    const char = getActiveChar();
    const derived = R.computeDerived(char);
    const md = SH.buildCharacterMarkdown(char, derived);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const safeName = (char.name || "personagem").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "personagem";
    a.download = `${safeName}.md`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Ficha exportada em Markdown (.md)!");
  }

  const mobileDrawerMq = window.matchMedia("(max-width: 1180px)");

  function setDrawerBackgroundInert(isInert) {
    document.querySelector(".topbar")?.toggleAttribute("inert", isInert);
    document.querySelector(".sidebar-stepper")?.toggleAttribute("inert", isInert);
    document.getElementById("main-content")?.toggleAttribute("inert", isInert);
  }

  function syncDrawerInert() {
    const box = document.getElementById("sidebar-summary");
    if (!box) return;
    if (mobileDrawerMq.matches) {
      const isOpen = box.classList.contains("open");
      box.inert = !isOpen;
      setDrawerBackgroundInert(isOpen);
    } else {
      box.classList.remove("open");
      document.getElementById("summary-backdrop")?.classList.add("hidden");
      document.getElementById("btn-toggle-summary")?.setAttribute("aria-expanded", "false");
      box.inert = false;
      setDrawerBackgroundInert(false);
    }
  }

  function closeSummaryDrawer({ restoreFocus = true } = {}) {
    const box = document.getElementById("sidebar-summary");
    const backdrop = document.getElementById("summary-backdrop");
    const btn = document.getElementById("btn-toggle-summary");
    const wasOpen = box?.classList.contains("open");
    box?.classList.remove("open");
    backdrop?.classList.add("hidden");
    btn?.setAttribute("aria-expanded", "false");
    if (mobileDrawerMq.matches && box) {
      box.inert = true;
      setDrawerBackgroundInert(false);
    }
    if (restoreFocus && wasOpen) {
      btn?.focus();
    }
  }

  function toggleSummaryDrawer() {
    const box = document.getElementById("sidebar-summary");
    const backdrop = document.getElementById("summary-backdrop");
    const btn = document.getElementById("btn-toggle-summary");
    if (!box) return;
    const willOpen = !box.classList.contains("open");
    box.classList.toggle("open", willOpen);
    backdrop?.classList.toggle("hidden", !willOpen);
    btn?.setAttribute("aria-expanded", String(willOpen));
    if (mobileDrawerMq.matches) {
      box.inert = !willOpen;
      setDrawerBackgroundInert(willOpen);
      if (willOpen) {
        box.querySelector("#btn-close-summary")?.focus();
      } else {
        btn?.focus();
      }
    }
  }

  function updateLangButton() {
    const btn = document.getElementById("btn-toggle-lang");
    if (btn) {
      const lbl = btn.querySelector(".lang-label");
      const text = I.isPt() ? "PT-BR" : "EN";
      if (lbl) lbl.textContent = text;
      else btn.textContent = text;
    }
  }

  function initTopbarEvents() {
    updateLangButton();

    document.getElementById("btn-toggle-summary")?.addEventListener("click", toggleSummaryDrawer);
    document.getElementById("summary-backdrop")?.addEventListener("click", () => closeSummaryDrawer());
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && document.getElementById("sidebar-summary")?.classList.contains("open")) {
        closeSummaryDrawer();
      }
    });
    mobileDrawerMq.addEventListener("change", syncDrawerInert);
    syncDrawerInert();

    const actionsBar = document.getElementById("topbar-actions");
    const actionsToggle = document.getElementById("btn-toggle-actions");
    actionsToggle?.addEventListener("click", () => {
      const willOpen = !actionsBar?.classList.contains("open");
      actionsBar?.classList.toggle("open", willOpen);
      actionsToggle.setAttribute("aria-expanded", String(willOpen));
    });
    actionsBar?.querySelectorAll("button, label").forEach((el) => {
      el.addEventListener("click", () => {
        if (window.innerWidth <= 768) {
          actionsBar.classList.remove("open");
          actionsToggle?.setAttribute("aria-expanded", "false");
        }
      });
    });

    document.getElementById("btn-toggle-lang")?.addEventListener("click", () => {
      const next = I.toggleLang();
      updateLangButton();
      renderAll();
      showToast(next === "pt" ? "Idioma alterado para Português (PT-BR)" : "Idioma alterado para Inglês (EN)");
    });

    document.getElementById("btn-my-chars")?.addEventListener("click", openCharsModal);
    const charsModal = document.getElementById("chars-modal");
    if (charsModal && !("closedBy" in HTMLDialogElement.prototype)) {
      const outside = (e) => {
        const r = charsModal.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      charsModal.addEventListener("pointerdown", (e) => {
        pressedOutside = outside(e);
      });
      charsModal.addEventListener("pointerup", (e) => {
        if (pressedOutside && outside(e)) {
          charsModal.close();
        }
      });
    }

    document.getElementById("btn-new-char")?.addEventListener("click", () => {
      const fresh = S.createDefaultCharacter();
      store.characters.unshift(fresh);
      store.activeId = fresh.id;
      S.saveStore(store);
      currentStep = 1;
      renderAll();
      showToast("Nova ficha criada!");
    });

    document.getElementById("btn-export-json")?.addEventListener("click", () => {
      const char = getActiveChar();
      const blob = new Blob([JSON.stringify(char, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const safeName = (char.name || "personagem").toLowerCase().replace(/[^a-z0-9]+/g, "-");
      a.download = `${safeName}-dnd5e.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Ficha exportada em JSON!");
    });

    document.getElementById("btn-export-md")?.addEventListener("click", exportActiveCharacterMd);

    document.getElementById("input-import-json")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const imported = S.normalizeCharacter({
            ...parsed,
            id: S.generateId(),
            updatedAt: Date.now(),
          });
          store.characters.unshift(imported);
          store.activeId = imported.id;
          S.saveStore(store);
          currentStep = 10;
          renderAll();
          showToast(`Ficha "${imported.name}" importada!`);
        } catch (err) {
          showToast("Arquivo JSON inválido.");
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    });

    document.getElementById("btn-print")?.addEventListener("click", () => {
      if (currentStep !== 10) {
        currentStep = 10;
        renderAll();
      }
      setTimeout(() => window.print(), 100);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initTopbarEvents();
    renderAll();
  });
})(window);
