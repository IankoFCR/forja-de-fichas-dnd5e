(function (global) {
  "use strict";

  const scriptPromises = new Map();
  let itemsPromise = null;
  let spellsPromise = null;
  let idleScheduled = false;

  function loadScript(src) {
    if (scriptPromises.has(src)) return scriptPromises.get(src);
    if (typeof document === "undefined") {
      return Promise.resolve();
    }

    const promise = new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing) {
        if (existing.dataset.loaded === "1") {
          resolve();
          return;
        }
        existing.addEventListener("load", () => resolve(), { once: true });
        existing.addEventListener("error", () => reject(new Error(`Falha ao carregar ${src}`)), { once: true });
        return;
      }

      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.onload = () => {
        script.dataset.loaded = "1";
        resolve();
      };
      script.onerror = () => reject(new Error(`Falha ao carregar ${src}`));
      document.head.appendChild(script);
    });

    scriptPromises.set(src, promise);
    return promise;
  }

  function isItemsLoaded() {
    return Array.isArray(global.DND_DATA?.items) && Boolean(global.DND_I18N_ITEMS);
  }

  function isSpellsLoaded() {
    return Array.isArray(global.DND_DATA?.spells) && Boolean(global.DND_I18N_SPELLS);
  }

  function ensureItemsLoaded() {
    if (isItemsLoaded()) return Promise.resolve();
    if (!itemsPromise) {
      itemsPromise = Promise.all([
        loadScript("data/js/items.js"),
        loadScript("js/i18n-items.js"),
      ]).catch((err) => {
        itemsPromise = null;
        throw err;
      });
    }
    return itemsPromise;
  }

  function ensureSpellsLoaded() {
    if (isSpellsLoaded()) return Promise.resolve();
    if (!spellsPromise) {
      spellsPromise = Promise.all([
        loadScript("data/js/spells.js"),
        loadScript("js/i18n-spells.js"),
      ]).catch((err) => {
        spellsPromise = null;
        throw err;
      });
    }
    return spellsPromise;
  }

  function scheduleIdlePreload(onReady) {
    if (idleScheduled || (isItemsLoaded() && isSpellsLoaded())) return;
    idleScheduled = true;

    const runPreload = () => {
      Promise.all([ensureItemsLoaded(), ensureSpellsLoaded()])
        .then(() => {
          if (typeof onReady === "function") onReady();
        })
        .catch(() => {});
    };

    if (typeof global.requestIdleCallback === "function") {
      global.requestIdleCallback(runPreload, { timeout: 1500 });
    } else {
      setTimeout(runPreload, 400);
    }
  }

  global.DND_DATA_LOADER = {
    isItemsLoaded,
    isSpellsLoaded,
    ensureItemsLoaded,
    ensureSpellsLoaded,
    scheduleIdlePreload,
  };
})(window);
