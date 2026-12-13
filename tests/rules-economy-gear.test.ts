import { beforeAll, describe, expect, it } from "vitest";
import * as R from "../src/domain/rules";
import { createDefaultCharacter } from "../src/domain/state";
import type { AbilityBreakdown, AbilityKey } from "../src/types/dnd";
import { ensureTestCatalogs } from "./setup";

function makeModOnlyAbilities(mods: Record<AbilityKey, number>): Record<AbilityKey, AbilityBreakdown> {
  return {
    str: { base: 10, race: 0, asi: 0, total: 10, mod: mods.str },
    dex: { base: 10, race: 0, asi: 0, total: 10, mod: mods.dex },
    con: { base: 10, race: 0, asi: 0, total: 10, mod: mods.con },
    int: { base: 10, race: 0, asi: 0, total: 10, mod: mods.int },
    wis: { base: 10, race: 0, asi: 0, total: 10, mod: mods.wis },
    cha: { base: 10, race: 0, asi: 0, total: 10, mod: mods.cha },
  };
}

describe("DND_RULES - Moedas, Equipamento e Maestria de Armas", () => {
  beforeAll(async () => {
    await ensureTestCatalogs();
  });

  describe("Moedas, Compras e Estornos", () => {
    it("faz parse de custo em várias unidades (cp, sp, ep, gp, pp, po)", () => {
      expect(R.parseItemCostCp("5 cp")).toBe(5);
      expect(R.parseItemCostCp("2 sp")).toBe(20);
      expect(R.parseItemCostCp("1 ep")).toBe(50);
      expect(R.parseItemCostCp("15 gp")).toBe(1500);
      expect(R.parseItemCostCp("15 po")).toBe(1500);
      expect(R.parseItemCostCp("1 pp")).toBe(1000);
      expect(R.parseItemCostCp("1,5 gp")).toBe(150);
      expect(R.parseItemCostCp("grátis")).toBeNull();
      expect(R.parseItemCostCp(null)).toBeNull();
    });

    it("calcula total em cobre e formata moedas corretamente", () => {
      expect(R.getTotalCurrencyCp({ pp: 1, gp: 2, ep: 1, sp: 3, cp: 4 })).toBe(1284);
      expect(R.formatCpAsCoins(0)).toBe("0 gp");
      expect(R.formatCpAsCoins(1523)).toBe("15 gp, 2 sp, 3 cp");
    });

    it("deduz compra com troco correto e bloqueia quando saldo é insuficiente", () => {
      const wallet = { pp: 0, gp: 10, ep: 0, sp: 0, cp: 0 };
      const buyOk = R.deductCurrencyCp(wallet, 150);
      expect(buyOk.ok).toBe(true);
      if (buyOk.ok) {
        expect(R.getTotalCurrencyCp(buyOk.currency)).toBe(850);
        expect(buyOk.currency.gp).toBe(8);
        expect(buyOk.currency.sp).toBe(5);
      }

      const buyFail = R.deductCurrencyCp(wallet, 1200);
      expect(buyFail.ok).toBe(false);
      if (!buyFail.ok) {
        expect(buyFail.missingCp).toBe(200);
      }
    });

    it("estorna moedas corretamente via addCurrencyCp", () => {
      const wallet = { pp: 0, gp: 8, ep: 0, sp: 5, cp: 0 };
      const refunded = R.addCurrencyCp(wallet, 150);
      expect(R.getTotalCurrencyCp(refunded)).toBe(1000);
      expect(refunded.gp).toBe(9);
      expect(refunded.sp).toBe(10);
      expect(refunded.cp).toBe(0);
    });
  });

  describe("Parser de Equipamento Inicial", () => {
    it("identifica linhas de escolha (a)/(b) e wildcards de armas", () => {
      const fighter = R.getClassById("fighter__phb")!;
      const parsed = R.parseStartingEquipment(fighter);

      expect(parsed.length).toBeGreaterThanOrEqual(4);
      const choiceLines = parsed.filter((l) => l.type === "choice");
      expect(choiceLines.length).toBeGreaterThanOrEqual(3);

      const hasMartialPicker = choiceLines.some(
        (line) =>
          line.type === "choice" &&
          line.options.some((opt) => opt.pickers.some((p) => p.kind === "martial"))
      );
      expect(hasMartialPicker).toBe(true);
    });

    it("resolve entradas de equipamento inicial da classe e antecedente", () => {
      const fighter = R.getClassById("fighter__phb")!;
      const parsed = R.parseStartingEquipment(fighter);
      const soldier = R.getData().backgrounds.find((b) => b.name === "Soldier") ?? null;
      const longsword = R.getData().items.find(
        (i) => i.id === "longsword__phb" || i.name === "Longsword"
      )!;

      const subPicks: Record<string, string> = {};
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
      expect(resolved.items.length).toBeGreaterThan(0);
      expect(resolved.bgGp).toBeGreaterThan(0);
      expect(
        resolved.items.some(
          (e) => e.id === longsword.id || e.name.toLowerCase().includes("longsword")
        )
      ).toBe(true);
    });
  });

  describe("Maestria de Armas", () => {
    it("calcula quantidade máxima de maestrias por classe e nível", () => {
      const fighter = R.getClassById("fighter__phb")!;
      const barbarian = R.getClassById("barbarian__phb")!;
      const wizard = R.getClassById("wizard__phb")!;
      const abilities = makeModOnlyAbilities({ str: 3, dex: 2, con: 2, int: 0, wis: 1, cha: 0 });

      expect(R.getWeaponMasteryConfig(createDefaultCharacter({ level: 1 }), fighter, null, abilities).maxCount).toBe(3);
      expect(R.getWeaponMasteryConfig(createDefaultCharacter({ level: 4 }), fighter, null, abilities).maxCount).toBe(4);
      expect(R.getWeaponMasteryConfig(createDefaultCharacter({ level: 10 }), fighter, null, abilities).maxCount).toBe(5);
      expect(R.getWeaponMasteryConfig(createDefaultCharacter({ level: 16 }), fighter, null, abilities).maxCount).toBe(6);

      expect(R.getWeaponMasteryConfig(createDefaultCharacter({ level: 1 }), barbarian, null, abilities).maxCount).toBe(2);
      expect(R.getWeaponMasteryConfig(createDefaultCharacter({ level: 10 }), barbarian, null, abilities).maxCount).toBe(4);

      expect(R.getWeaponMasteryConfig(createDefaultCharacter({ level: 5 }), wizard, null, abilities).maxCount).toBe(0);
    });

    it("filtra armas elegíveis e ativa maestria no computeDerived", () => {
      const fighter = R.getClassById("fighter__phb")!;
      const abilities = makeModOnlyAbilities({ str: 3, dex: 2, con: 2, int: 0, wis: 1, cha: 0 });
      const char = createDefaultCharacter({
        level: 1,
        classId: fighter.id,
      });

      const eligible = R.getEligibleMasteryWeapons(char, fighter, null, abilities);
      expect(eligible.length).toBeGreaterThan(0);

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
      expect(derived.weaponMastery.maxCount).toBe(3);
      expect(derived.weaponMastery.selectedIds).toEqual([picked.id]);
      expect(derived.weapons[0].masteryActive).toBe(true);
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

      expect(R.getRaceById(sampleRace.id)).toBe(sampleRace);
      expect(R.getRaceById("dragonborn__phb")?.id).toBe("dragonborn-gold__phb");
      expect(R.getClassById(sampleClass.id)).toBe(sampleClass);
      expect(R.getBackgroundById(sampleBg.id)).toBe(sampleBg);
      expect(R.getFeatById(sampleFeat.id)).toBe(sampleFeat);
      expect(R.getItemById(sampleItem.id)).toBe(sampleItem);
      expect(R.getItemByName(sampleItem.name.toUpperCase())?.name.toLowerCase()).toBe(
        sampleItem.name.toLowerCase()
      );
      expect(R.getSpellById(sampleSpell.id)).toBe(sampleSpell);

      expect(R.getRaceById("inexistente")).toBeNull();
      expect(R.getClassById("")).toBeNull();
      expect(R.getItemById("inexistente")).toBeNull();
      expect(R.getSpellById("inexistente")).toBeNull();
    });

    it("mantém resolveEquipmentEntries consistente e com cache em chamadas repetidas", () => {
      const rogue = R.getClassById("rogue__phb")!;
      const criminal = R.getBackgroundById("criminal__phb")!;
      const char = createDefaultCharacter({
        classId: rogue.id,
        backgroundId: criminal.id,
        startingGearChoices: { "0": "a", "1": "a", "2": "a" },
      });

      const first = R.resolveEquipmentEntries(char, rogue, criminal);
      const second = R.resolveEquipmentEntries(char, rogue, criminal);

      expect(first.items.length).toBeGreaterThan(0);
      expect(first.items.map((i) => ({ id: i.id, qty: i.qty }))).toEqual(
        second.items.map((i) => ({ id: i.id, qty: i.qty }))
      );
      expect(
        first.items.some((i) => i.name.toLowerCase().includes("dagger") && i.qty === 2)
      ).toBe(true);
      expect(first.items.some((i) => i.name.toLowerCase().includes("thieves"))).toBe(true);
    });
  });
});
