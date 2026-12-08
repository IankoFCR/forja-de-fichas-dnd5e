"use strict";

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT_DIR = path.resolve(__dirname, "..");

const DATA_FILES = [
  "data/js/meta.js",
  "data/js/races.js",
  "data/js/classes.js",
  "data/js/backgrounds.js",
  "data/js/feats.js",
  "data/js/items.js",
  "data/js/spells.js",
];

const APP_FILES = [
  "js/i18n-race-traits.js",
  "js/i18n-class-features.js",
  "js/i18n-subclass-features.js",
  "js/i18n-feats.js",
  "js/i18n-items.js",
  "js/i18n-spells.js",
  "js/i18n.js",
  "js/state.js",
  "js/rules.js",
  "js/sheet.js",
];

let loaded = false;

function createStorageStub() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

function runScript(relPath) {
  const absPath = path.join(ROOT_DIR, relPath);
  const code = fs.readFileSync(absPath, "utf8");
  vm.runInThisContext(code, { filename: absPath });
}

function loadAppContext() {
  if (loaded) {
    globalThis.localStorage.clear();
    return globalThis;
  }

  globalThis.window = globalThis;
  globalThis.localStorage = createStorageStub();
  globalThis.DND_WIZARD = {
    esc: (str) =>
      String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;"),
  };

  for (const file of DATA_FILES) {
    runScript(file);
  }
  for (const file of APP_FILES) {
    runScript(file);
  }

  loaded = true;
  return globalThis;
}

module.exports = {
  ROOT_DIR,
  loadAppContext,
};
