"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { loadAppContext } = require("./helpers");

describe("DND_RULES - Moedas, Equipamento e Maestria de Armas", () => {
  const ctx = loadAppContext();
  const R = ctx.DND_RULES;
  const { createDefaultCharacter } = ctx.DND_STATE;

  describe("Moedas, Compras e Estornos", () => {
    it("faz parse de custo em várias unidades (cp, sp, ep, gp, pp, po)", () => {
      assert.equal(R.parseItemCostCp("5 cp"), 5);
      assert.equal(R.parseItemCostCp("2 sp"), 20);
      assert.equal(R.parseItemCostCp("1 ep"), 50);
      assert.equal(R.parseItemCostCp("15 gp"), 1500);
      assert.equal(R.parseItemCostCp("15 po"), 1500);
      assert.equal(R.parseItemCostCp("1 pp"), 1000);
      assert.equal(R.parseItemCostCp("1,5 gp"), 150);
      assert.equal(R.parseItemCostCp("grátis"), null);
      assert.equal(R.parseItemCostCp(null), null);
    });

    it("calcula total em cobre e formata moedas corretamente", () => {
      assert.equal(R.getTotalCurrencyCp({ pp: 1, gp: 2, ep: 1, sp: 3, cp: 4 }), 1284);
      assert.equal(R.formatCpAsCoins(0), "0 gp");
      assert.equal(R.formatCpAsCoins(1523), "15 gp, 2 sp, 3 cp");
    });

    it("deduz compra com troco correto e bloqueia quando saldo é insuficiente", () => {
      const wallet = { pp: 0, gp: 10, ep: 0, sp: 0, cp: 0 }; // 1000 cp
      // Compra de 15 sp (150 cp) -> sobra 850 cp = 8 gp, 5 sp
      const buyOk = R.deductCurrencyCp(wallet, 150);
      assert.equal(buyOk.ok, true);
      assert.equal(R.getTotalCurrencyCp(buyOk.currency), 850);
      assert.equal(buyOk.currency.gp, 8);
      assert.equal(buyOk.currency.sp, 5);

      // Compra acima do saldo
      const buyFail = R.deductCurrencyCp(wallet, 1200);
      assert.equal(buyFail.ok, false);
      assert.equal(buyFail.missingCp, 200);
    });

    it("estorna moedas corretamente via addCurrencyCp", () => {
      const wallet = { pp: 0, gp: 8, ep: 0, sp: 5, cp: 0 };
      const refunded = R.addCurrencyCp(wallet, 150);
      assert.equal(R.getTotalCurrencyCp(refunded), 1000);
      assert.equal(refunded.gp, 9);
      assert.equal(refunded.sp, 10);
      assert.equal(refunded.cp, 0);
    });
  });

  describe("Parser de Equipamento Inicial", () => {
    it("identifica linhas de escolha (a)/(b) e wildcards de armas", () => {
      const fighter = R.getClassById("fighter__phb");
      const parsed = R.parseStartingEquipment(fighter);

      assert.ok(parsed.length >= 4);
      const choiceLines = parsed.filter((l) => l.type === "choice");
      assert.ok(choiceLines.length >= 3);

      // Fighter possui escolha com "a martial weapon"
      const hasMartialPicker = choiceLines.some((line) =>
        line.options.some((opt) => opt.pickers.some((p) => p.kind === "martial"))
      );
      assert.equal(hasMartialPicker, true);
    });

    it("resolve entradas de equipamento inicial da classe e antecedente", () => {
      const fighter = R.getClassById("fighter__phb");
      const parsed = R.parseStartingEquipment(fighter);
      const soldier = R.getData().backgrounds.find((b) => b.name === "Soldier");
      const longsword = R.getData().items.find((i) => i.id === "longsword__phb" || i.name === "Longsword");

      const subPicks = {};
      for (const line of parsed) {
        if (line.type === "choice" && line.options[0]?.pickers?.length) {
          for (const pk of line.options[0].pickers) {
            subPicks[`${line.index}_${line.options[0].key}_${pk.suffix}`] = longsword.id;
          }
        }
      }

      const char = createDefaultCharacter({
        classId: fighter.id,
        backgroundId: soldier?.id || "",
        startingGearChoices: { "0": "a", "1": "a", "2": "a", "3": "a" },
        startingGearSubPicks: subPicks,
      });

      const resolved = R.resolveEquipmentEntries(char, fighter, soldier);
      assert.ok(resolved.items.length > 0);
      assert.ok(resolved.bgGp > 0);
      assert.ok(resolved.items.some((e) => e.id === longsword.id || e.name.toLowerCase().includes("longsword")));
    });
  });

  describe("Maestria de Armas", () => {
    it("calcula quantidade máxima de maestrias por classe e nível", () => {
      const fighter = R.getClassById("fighter__phb");
      const barbarian = R.getClassById("barbarian__phb");
      const wizard = R.getClassById("wizard__phb");
      const abilities = { str: { mod: 3 }, dex: { mod: 2 }, con: { mod: 2 }, int: { mod: 0 }, wis: { mod: 1 }, cha: { mod: 0 } };

      assert.equal(R.getWeaponMasteryConfig(createDefaultCharacter({ level: 1 }), fighter, null, abilities).maxCount, 3);
      assert.equal(R.getWeaponMasteryConfig(createDefaultCharacter({ level: 4 }), fighter, null, abilities).maxCount, 4);
      assert.equal(R.getWeaponMasteryConfig(createDefaultCharacter({ level: 10 }), fighter, null, abilities).maxCount, 5);
      assert.equal(R.getWeaponMasteryConfig(createDefaultCharacter({ level: 16 }), fighter, null, abilities).maxCount, 6);

      assert.equal(R.getWeaponMasteryConfig(createDefaultCharacter({ level: 1 }), barbarian, null, abilities).maxCount, 2);
      assert.equal(R.getWeaponMasteryConfig(createDefaultCharacter({ level: 10 }), barbarian, null, abilities).maxCount, 4);

      assert.equal(R.getWeaponMasteryConfig(createDefaultCharacter({ level: 5 }), wizard, null, abilities).maxCount, 0);
    });

    it("filtra armas elegíveis e ativa maestria no computeDerived", () => {
      const fighter = R.getClassById("fighter__phb");
      const abilities = { str: { mod: 3 }, dex: { mod: 2 }, con: { mod: 2 }, int: { mod: 0 }, wis: { mod: 1 }, cha: { mod: 0 } };
      const char = createDefaultCharacter({
        level: 1,
        classId: fighter.id,
      });

      const eligible = R.getEligibleMasteryWeapons(char, fighter, null, abilities);
      assert.ok(eligible.length > 0);

      const picked = eligible[0];
      const charWithMastery = createDefaultCharacter({
        level: 1,
        classId: fighter.id,
        weaponMasteries: [picked.id],
        equipment: [
          { uid: "w1", id: picked.id, name: picked.name, category: "weapon", qty: 1, equipped: true },
        ],
      });

      const derived = R.computeDerived(charWithMastery);
      assert.equal(derived.weaponMastery.maxCount, 3);
      assert.deepEqual(derived.weaponMastery.selectedIds, [picked.id]);
      assert.equal(derived.weapons[0].masteryActive, true);
    });
  });

  describe("Índices Map de Catálogos e Equipamento Inicial", () => {
    it("consulta raças (incluindo legado), classes, antecedentes, talentos, itens e magias em O(1)", () => {
      const data = R.getData();
      const sampleRace = data.races[0];
      const sampleClass = data.classes[0];
      const sampleBg = data.backgrounds[0];
      const sampleFeat = data.feats[0];
      const sampleItem = data.items[0];
      const sampleSpell = data.spells[0];

      assert.equal(R.getRaceById(sampleRace.id), sampleRace);
      assert.equal(R.getRaceById("dragonborn__phb")?.id, "dragonborn-gold__phb");
      assert.equal(R.getClassById(sampleClass.id), sampleClass);
      assert.equal(R.getBackgroundById(sampleBg.id), sampleBg);
      assert.equal(R.getFeatById(sampleFeat.id), sampleFeat);
      assert.equal(R.getItemById(sampleItem.id), sampleItem);
      assert.equal(R.getItemByName(sampleItem.name.toUpperCase())?.name.toLowerCase(), sampleItem.name.toLowerCase());
      assert.equal(R.getSpellById(sampleSpell.id), sampleSpell);

      assert.equal(R.getRaceById("inexistente"), null);
      assert.equal(R.getClassById(""), null);
      assert.equal(R.getItemById("inexistente"), null);
      assert.equal(R.getSpellById("inexistente"), null);
    });

    it("mantém resolveEquipmentEntries consistente e com cache em chamadas repetidas", () => {
      const rogue = R.getClassById("rogue__phb");
      const criminal = R.getBackgroundById("criminal__phb");
      const char = createDefaultCharacter({
        classId: rogue.id,
        backgroundId: criminal.id,
        startingGearChoices: { "0": "a", "1": "a", "2": "a" },
      });

      const first = R.resolveEquipmentEntries(char, rogue, criminal);
      const second = R.resolveEquipmentEntries(char, rogue, criminal);

      assert.ok(first.items.length > 0);
      assert.deepEqual(
        first.items.map((i) => ({ id: i.id, qty: i.qty })),
        second.items.map((i) => ({ id: i.id, qty: i.qty }))
      );
      assert.ok(first.items.some((i) => i.name.toLowerCase().includes("dagger") && i.qty === 2));
      assert.ok(first.items.some((i) => i.name.toLowerCase().includes("thieves")));
    });
  });
});
