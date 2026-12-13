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

  function debounce(fn, delay = 150) {
    let timer = null;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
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
    spellVisibleLimit: 60,
    expandedSpells: new Set(),
    expandedSelectedSpells: new Set(),
    expandedCatalogItems: new Set(),
    expandedInventoryItems: new Set(),
    featSearchByLevel: {},
    dmgMagicDrafts: {},
    catalogAlert: "",
  };


  global.DND_WIZARD_SHARED = {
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
  };
  global.DND_WIZARD_STEPS = global.DND_WIZARD_STEPS || {};
})(window);
