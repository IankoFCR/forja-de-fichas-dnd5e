"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { loadAppContext } = require("./helpers");

describe("DND_SHEET.buildCharacterMarkdown", () => {
  const ctx = loadAppContext();
  const R = ctx.DND_RULES;
  const SH = ctx.DND_SHEET;
  const { createDefaultCharacter } = ctx.DND_STATE;

  it("gera Markdown com frontmatter YAML, atributos, combate, perícias e equipamento", () => {
    const race = R.getRaceById("human__phb");
    const cls = R.getClassById("fighter__phb");
    const bg = R.getData().backgrounds.find((b) => b.name === "Soldier");
    const longsword = R.getData().items.find((i) => i.id === "longsword__phb" || i.name === "Longsword");

    const char = createDefaultCharacter({
      name: 'Kaelen "Lâmina" Vance',
      playerName: "Ianko",
      level: 3,
      raceId: race.id,
      classId: cls.id,
      backgroundId: bg.id,
      skillProficiencies: ["perception"],
      currency: { pp: 0, gp: 25, ep: 0, sp: 4, cp: 0 },
      equipment: [
        { uid: "eq1", id: longsword.id, name: longsword.name, category: "weapon", damage: "1d8", damageType: "S", qty: 1, equipped: true },
      ],
      notes: {
        personality: "Calmo em batalha",
        ideals: "Proteger os inocentes",
        bonds: "Minha companhia",
        flaws: "Teimoso",
        appearance: "Cicatriz no rosto",
        backstory: "Veterano de fronteira",
      },
    });

    const derived = R.computeDerived(char);
    const md = SH.buildCharacterMarkdown(char, derived);

    assert.ok(md.startsWith("---\n"));
    assert.ok(md.includes('nome: "Kaelen \\"Lâmina\\" Vance"'));
    assert.ok(md.includes("nivel: 3"));
    assert.ok(md.includes("Nível 3"));
    assert.ok(md.includes("## 🧾 Ficha de Personagem"));
    assert.ok(md.includes("### Atributos"));
    assert.ok(md.includes("### Salvaguardas e Perícias"));
    assert.ok(md.includes("### Ações"));
    assert.ok(md.includes("### Equipamento e Itens Mágicos"));
    assert.ok(md.includes("- PO: 25"));
    assert.ok(md.includes("- PP: 4"));
    assert.ok(md.includes("### 🎭 Personalidade"));
    assert.ok(md.includes("Calmo em batalha"));
  });

  it("inclui dados de Conjuração e descrições quando o personagem possui magias", () => {
    const wizard = R.getClassById("wizard__phb");
    const spells = R.getData().spells.filter((sp) => sp.level <= 1).slice(0, 2);

    const char = createDefaultCharacter({
      name: "Lyra",
      level: 1,
      classId: wizard.id,
      spells: spells.map((s) => s.id),
      bonusSpells: [spells[0].id],
    });

    const derived = R.computeDerived(char);
    const md = SH.buildCharacterMarkdown(char, derived);
    const html = SH.renderFinalSheet(char, derived);

    assert.ok(md.includes("### Conjuração"));
    assert.ok(md.includes("- **CD de salvaguarda:**"));
    assert.ok(md.includes("#### Descrições das Magias"));
    assert.ok(md.includes(ctx.DND_I18N.tSpell(spells[0]).name));
    assert.ok(md.includes("(Bônus)"));
    assert.ok(html.includes("(Bônus)"));
  });

  it("sanitiza hpOverride e acOverride inválidos em bindFinalSheet", () => {
    const char = createDefaultCharacter({ name: "Teste", level: 1 });
    const listeners = {};
    const fakeInput = (id) => ({
      addEventListener: (ev, fn) => {
        listeners[`${id}:${ev}`] = fn;
      },
    });
    const fakeContainer = {
      querySelector: (sel) => fakeInput(sel),
    };
    let commits = 0;
    SH.bindFinalSheet(fakeContainer, char, { commit: () => { commits += 1; } });

    listeners["#sheet-hp-override:change"]({ target: { value: "abc" } });
    assert.equal(char.hpOverride, null);
    listeners["#sheet-hp-override:change"]({ target: { value: "-5" } });
    assert.equal(char.hpOverride, null);
    listeners["#sheet-hp-override:change"]({ target: { value: "42" } });
    assert.equal(char.hpOverride, 42);

    listeners["#sheet-ac-override:change"]({ target: { value: "NaN" } });
    assert.equal(char.acOverride, null);
    listeners["#sheet-ac-override:change"]({ target: { value: "19" } });
    assert.equal(char.acOverride, 19);
    assert.equal(commits, 5);
  });
});
