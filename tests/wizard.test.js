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
});
