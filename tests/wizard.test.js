"use strict";

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { ROOT_DIR, loadAppContext } = require("./helpers");

describe("DND_WIZARD - Modularização", () => {
  const ctx = loadAppContext();

  const wizardFiles = [
    "js/wizard/shared.js",
    "js/wizard/step-1.js",
    "js/wizard/step-2.js",
    "js/wizard/step-3.js",
    "js/wizard/step-4.js",
    "js/wizard/step-5.js",
    "js/wizard/step-6.js",
    "js/wizard/step-7.js",
    "js/wizard/step-8.js",
    "js/wizard/step-9.js",
    "js/wizard.js",
  ];

  for (const rel of wizardFiles) {
    const abs = path.join(ROOT_DIR, rel);
    vm.runInThisContext(fs.readFileSync(abs, "utf8"), { filename: abs });
  }

  it("carrega todas as 9 etapas em ordem com render e bind", () => {
    const W = ctx.DND_WIZARD;
    assert.equal(typeof W.esc, "function");
    assert.equal(W.esc('<a & "b">'), "&lt;a &amp; &quot;b&quot;&gt;");
    assert.equal(W.steps.length, 9);

    W.steps.forEach((step, idx) => {
      assert.equal(step.id, idx + 1);
      assert.ok(step.title.length > 0);
      assert.ok(step.desc.length > 0);
      assert.equal(typeof step.render, "function");
      assert.equal(typeof step.bind, "function");
    });
  });

  it("renderiza etapas para personagem padrão sem erros", () => {
    const W = ctx.DND_WIZARD;
    const R = ctx.DND_RULES;
    const char = ctx.DND_STATE.createDefaultCharacter({ name: "Teste" });
    const derived = R.computeDerived(char);

    for (const step of W.steps) {
      const html = step.render(char, derived);
      assert.equal(typeof html, "string");
      assert.ok(html.length > 0, `Etapa ${step.id} retornou HTML vazio`);
    }
  });

  it("renderiza etapa de classe e nível (Step 3) no nível 4+ com ASI desbloqueado", () => {
    const W = ctx.DND_WIZARD;
    const R = ctx.DND_RULES;
    const step3 = W.steps.find((s) => s.id === 3);
    const firstClass = R.getData().classes[0];
    const char = ctx.DND_STATE.createDefaultCharacter({
      name: "Teste Nível 4",
      level: 4,
      classId: firstClass.id,
      asiChoices: {
        4: { type: "asi", asiMode: "1_1", asiAb1: "str", asiAb2: "con" },
      },
    });
    const derived = R.computeDerived(char);

    const html = step3.render(char, derived);
    assert.equal(typeof html, "string");
    assert.ok(html.includes('data-asi-slot="asiAb1"'));
    assert.ok(html.includes('data-asi-slot="asiAb2"'));
  });

  it("Step 8 exibe paginação quando há mais de 60 magias e exclui bonusSpells dos limites", () => {
    const W = ctx.DND_WIZARD;
    const R = ctx.DND_RULES;
    const step8 = W.steps.find((s) => s.id === 8);
    const wizard = R.getClassById("wizard__phb");
    const wizLevel1 = R.getData().spells.filter((sp) => sp.level === 1 && sp.classes.includes("Wizard"));
    assert.ok(wizLevel1.length >= 6);

    const char = ctx.DND_STATE.createDefaultCharacter({
      name: "Arcana",
      level: 1,
      classId: wizard.id,
      baseAbilities: { str: 8, dex: 14, con: 14, int: 15, wis: 10, cha: 10 }, // INT +2 => max 3 preparadas
      spells: wizLevel1.slice(0, 5).map((s) => s.id),
      bonusSpells: wizLevel1.slice(3, 5).map((s) => s.id), // 2 bônus => 3 preparadas (no limite, sem alerta)
    });
    const derived = R.computeDerived(char);
    ctx.DND_WIZARD_SHARED.uiState.spellClassOnly = true;
    ctx.DND_WIZARD_SHARED.uiState.spellLevel = "ALL";
    ctx.DND_WIZARD_SHARED.uiState.spellSchool = "ALL";
    ctx.DND_WIZARD_SHARED.uiState.spellSearch = "";
    ctx.DND_WIZARD_SHARED.uiState.spellVisibleLimit = 60;

    const html = step8.render(char, derived);
    assert.ok(html.includes('id="btn-load-more-spells"'));
    assert.ok(html.includes('id="btn-show-all-spells"'));
    assert.ok(html.includes("+2 bônus/sempre preparada(s) — fora do limite"));
    assert.ok(!html.includes("acima do limite de"));
  });

  it("Step 7 renderiza painel de itens mágicos (DMG) para nível 5+ sem erros", () => {
    const W = ctx.DND_WIZARD;
    const R = ctx.DND_RULES;
    const step7 = W.steps.find((s) => s.id === 7);
    const char = ctx.DND_STATE.createDefaultCharacter({
      name: "Veterano",
      level: 5,
      classId: R.getClassById("fighter__phb").id,
    });
    const derived = R.computeDerived(char);
    const html = step7.render(char, derived);
    assert.ok(html.includes('id="item-catalog-tbody"'));
    assert.ok(html.includes('data-dmg-slot-select'));
  });
});
