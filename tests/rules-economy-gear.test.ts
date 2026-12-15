import { beforeAll, describe, expect, it } from "vitest";
import { buildCharacterMarkdown } from "../src/domain/markdown";
import * as R from "../src/domain/rules";
import { createDefaultCharacter, normalizeCharacter } from "../src/domain/state";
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

  describe("carga, sintonização e itens personalizados", () => {
    it("calcula peso total (itens x qtd + moedas), capacidade por FOR/tamanho e sobrecarga", () => {
      const char = createDefaultCharacter({
        baseAbilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
        currency: { pp: 0, gp: 100, ep: 0, sp: 0, cp: 0 }, // 100 moedas = 2 lb
        equipment: [
          {
            uid: "eq1",
            id: "plate",
            name: "Armadura de Placas",
            category: "armor",
            weight: 65,
            qty: 1,
            equipped: true,
          },
          {
            uid: "eq2",
            id: "ration",
            name: "Ração",
            category: "gear",
            weight: 2,
            qty: 5,
            equipped: false,
          },
        ],
      });

      const derived = R.computeDerived(char);
      expect(derived.encumbrance.itemsWeightLb).toBe(75);
      expect(derived.encumbrance.coinsWeightLb).toBe(2);
      expect(derived.encumbrance.totalWeightLb).toBe(77);
      expect(derived.encumbrance.capacityLb).toBe(150);
      expect(derived.encumbrance.isOverencumbered).toBe(false);

      // Sobrecarga quando excede FOR x 15
      const overloadedChar = {
        ...char,
        equipment: [
          ...char.equipment,
          {
            uid: "eq3",
            id: "anvil",
            name: "Bigorna",
            category: "gear",
            weight: 80,
            qty: 1,
            equipped: false,
          },
        ],
      };
      const overloaded = R.computeDerived(overloadedChar);
      expect(overloaded.encumbrance.totalWeightLb).toBe(157);
      expect(overloaded.encumbrance.isOverencumbered).toBe(true);

      // Ajuste de tamanho (Miúdo = 0.5x, Grande = 2x)
      expect(R.computeEncumbrance(char, 10, "T").capacityLb).toBe(75);
      expect(R.computeEncumbrance(char, 10, "L").capacityLb).toBe(300);
    });

    it("aplica traços de carga (Powerful Build e Aspecto da Besta: Urso)", () => {
      const goliath = R.getData().races.find((r) =>
        (r.traits || []).some((t) => t.name === "Powerful Build")
      )!;
      expect(goliath).toBeTruthy();

      const goliathChar = createDefaultCharacter({
        raceId: goliath.id,
        baseAbilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      });
      const derivedGoliath = R.computeDerived(goliathChar);
      expect(derivedGoliath.encumbrance.capacityLb).toBe(
        derivedGoliath.abilities.str.total * 15 * 2
      );

      const barb = R.getClassById("barbarian__phb")!;
      const totem = barb.subclasses.find((s) => s.name.toLowerCase().includes("totem"))!;
      const bearBarb = createDefaultCharacter({
        level: 6,
        raceId: goliath.id,
        classId: barb.id,
        subclassId: totem.id,
        subclassChoices: { "aspect-of-the-beast": ["bear"] },
        baseAbilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      });
      const derivedBear = R.computeDerived(bearBarb);
      expect(derivedBear.encumbrance.capacityLb).toBe(
        derivedBear.abilities.str.total * 15 * 4
      );
    });

    it("conta itens sintonizados e sinaliza quando ultrapassa o limite de 3", () => {
      const makeAttuned = (n: number, attuned: boolean) => ({
        uid: `att-${n}`,
        id: `att-${n}`,
        name: `Anel ${n}`,
        category: "gear",
        qty: 1,
        equipped: true,
        attunement: true,
        attuned,
      });

      const okChar = createDefaultCharacter({
        equipment: [
          makeAttuned(1, true),
          makeAttuned(2, true),
          makeAttuned(3, true),
          makeAttuned(4, false),
        ],
      });
      const derivedOk = R.computeDerived(okChar);
      expect(derivedOk.attunement.count).toBe(3);
      expect(derivedOk.attunement.limit).toBe(3);
      expect(derivedOk.attunement.isOverLimit).toBe(false);

      const overChar = createDefaultCharacter({
        equipment: [
          makeAttuned(1, true),
          makeAttuned(2, true),
          makeAttuned(3, true),
          makeAttuned(4, true),
        ],
      });
      const derivedOver = R.computeDerived(overChar);
      expect(derivedOver.attunement.count).toBe(4);
      expect(derivedOver.attunement.isOverLimit).toBe(true);
    });

    it("itens personalizados de arma e armadura participam dos cálculos de ataque e CA", () => {
      const fighter = R.getClassById("fighter__phb")!;
      const char = createDefaultCharacter({
        level: 1,
        classId: fighter.id,
        baseAbilities: { str: 16, dex: 14, con: 12, int: 10, wis: 10, cha: 10 }, // FOR +3, DES +2, Prof +2
        equipment: [
          {
            uid: "cw1",
            id: "custom_sword",
            name: "Lâmina Solar",
            category: "weapon",
            type: "Melee Weapon",
            weaponCategory: "martial",
            dmg1: "1d8",
            dmgType: "radiante",
            bonusWeapon: 1,
            qty: 1,
            equipped: true,
            custom: true,
          },
          {
            uid: "ca1",
            id: "custom_armor",
            name: "Peitoral Rúnico",
            category: "armor",
            armorType: "MA",
            ac: 14,
            bonusAc: 1,
            qty: 1,
            equipped: true,
            custom: true,
          },
        ],
      });

      const derived = R.computeDerived(char);
      // CA = 14 + DES (2, máx 2) + 1 (mágico) = 17
      expect(derived.ac).toBe(17);
      // Ataque = FOR (+3) + Prof (+2) + Mágico (+1) = +6; Dano = 1d8 + 4 radiante
      expect(derived.weapons.length).toBe(1);
      expect(derived.weapons[0].attack.hitBonus).toBe(6);
      expect(derived.weapons[0].attack.dmgStr).toContain("1d8 + 4");
      expect(derived.weapons[0].attack.dmgStr).toContain("radiante");
    });
  });

  describe("Preços Sugeridos e Compra Ajustável", () => {
    it("calcula preço sugerido DMG/XGE por raridade e preserva preço oficial", () => {
      const longsword = R.getItemById("longsword__phb")!;
      const official = R.getItemPricingInfo(longsword);
      expect(official.kind).toBe("official");
      expect(official.costCp).toBe(1500);
      expect(official.source).toBe("official");

      expect(R.getItemPricingInfo({ value: "-", rarity: "common", type: "Wondrous Item" })).toMatchObject({
        kind: "suggested",
        costCp: 10000,
        range: "50–100 gp",
        isConsumableDiscount: false,
      });
      expect(R.getItemPricingInfo({ value: "-", rarity: "uncommon", type: "Ring" })).toMatchObject({
        kind: "suggested",
        costCp: 50000,
        range: "101–500 gp",
      });
      expect(R.getItemPricingInfo({ value: "-", rarity: "rare", type: "Melee Weapon" })).toMatchObject({
        kind: "suggested",
        costCp: 500000,
        range: "501–5.000 gp",
      });
      expect(R.getItemPricingInfo({ value: "-", rarity: "very rare", type: "Shield" })).toMatchObject({
        kind: "suggested",
        costCp: 5000000,
        range: "5.001–50.000 gp",
      });
      expect(R.getItemPricingInfo({ value: "-", rarity: "legendary", type: "Staff" })).toMatchObject({
        kind: "suggested",
        costCp: 10000000,
        range: "50.001+ gp",
      });
    });

    it("aplica desconto de 50% para consumíveis mágicos (Potion, Scroll, Ammunition)", () => {
      expect(R.isConsumableMagicItem({ type: "Potion" })).toBe(true);
      expect(R.isConsumableMagicItem({ type: "Scroll" })).toBe(true);
      expect(R.isConsumableMagicItem({ type: "Ammunition" })).toBe(true);
      expect(R.isConsumableMagicItem({ type: "Ring" })).toBe(false);

      const uncommonPotion = R.getItemPricingInfo({
        value: "-",
        rarity: "uncommon",
        type: "Potion",
      });
      expect(uncommonPotion.kind).toBe("suggested");
      expect(uncommonPotion.costCp).toBe(25000);
      expect(uncommonPotion.range).toBe("50–250 gp");
      expect(uncommonPotion.isConsumableDiscount).toBe(true);

      const rareScroll = R.getItemPricingInfo({
        value: "-",
        rarity: "rare",
        type: "Scroll",
      });
      expect(rareScroll.costCp).toBe(250000);
      expect(rareScroll.isConsumableDiscount).toBe(true);
    });

    it("carrega preços de referência curados no catálogo e trata artefatos/sem preço com segurança", () => {
      const birdpipes = R.getItemById("birdpipes__scag")!;
      const birdpipesInfo = R.getItemPricingInfo(birdpipes);
      expect(birdpipesInfo.kind).toBe("suggested");
      expect(birdpipesInfo.source).toBe("reference");
      expect(birdpipesInfo.costCp).toBe(1200);

      const artifact = R.getItemPricingInfo({ value: "-", rarity: "artifact", type: "Wondrous Item" });
      expect(artifact.kind).toBe("priceless");
      expect(artifact.costCp).toBeNull();
      expect(artifact.label).toBe("Inestimável");

      const trinket = R.getItemById("trinket__phb")!;
      const trinketInfo = R.getItemPricingInfo(trinket);
      expect(trinketInfo.kind).toBe("none");
      expect(trinketInfo.costCp).toBeNull();
    });

    it("faz parse flexível de preço ajustável na compra (com ou sem unidade)", () => {
      expect(R.parseFlexiblePriceCp("250")).toBe(25000);
      expect(R.parseFlexiblePriceCp("250 gp")).toBe(25000);
      expect(R.parseFlexiblePriceCp("50 sp")).toBe(500);
      expect(R.parseFlexiblePriceCp("1,5 gp")).toBe(150);
      expect(R.parseFlexiblePriceCp("0")).toBeNull();
      expect(R.parseFlexiblePriceCp("abc")).toBeNull();
      expect(R.parseFlexiblePriceCp("")).toBeNull();
    });
  });

  describe("Materiais Especiais (Xyleff)", () => {
    it("carrega os 68 materiais do Xyleff e respeita sourceFilter", () => {
      const allMats = R.getAvailableMaterials("ALL");
      expect(allMats.length).toBe(68);
      expect(R.getAvailableMaterials(["Xyleff"]).length).toBe(68);
      expect(R.getAvailableMaterials(["PHB"]).length).toBe(0);
    });

    it("aplica modificador, dano extra, maestria, peso e preço em armas", () => {
      const mithral = R.getMaterialById("mithral__xyleff")!;
      const dlarun = R.getMaterialById("dlarun__xyleff")!;
      const ebano = R.getMaterialById("bano__xyleff")!;
      expect(mithral).toBeTruthy();
      expect(dlarun).toBeTruthy();
      expect(ebano).toBeTruthy();

      const char = createDefaultCharacter({
        level: 1,
        sourceFilter: "ALL",
        baseAbilities: { str: 16, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, // FOR +3, Prof +2
        equipment: [
          {
            uid: "w1",
            id: "longsword__phb",
            name: "Longsword",
            category: "weapon",
            type: "Melee Weapon",
            weaponCategory: "martial",
            dmg1: "1d8",
            dmgType: "S",
            weight: 3,
            value: "15 gp",
            qty: 1,
            equipped: true,
            materialIds: ["bano__xyleff", "dlarun__xyleff"],
          },
        ],
      });

      const derived = R.computeDerived(char);
      // Maior modificador entre Ébano (+3) e Dlarun (0) = +3
      // Ataque = FOR (+3) + Prof (+2) + Material (+3) = +8
      expect(derived.weapons[0].attack.hitBonus).toBe(8);
      // Dano = 1d8 + 6 S +1 frio
      expect(derived.weapons[0].attack.dmgStr).toContain("1d8 + 6");
      expect(derived.weapons[0].attack.dmgStr).toContain("+1 frio");
      // Maestria Crítico adicionada pelo Ébano
      expect(derived.weapons[0].masteryName).toContain("Crítico");
      // Peso: Ébano divide pela metade (3 * 0.5 = 1.5 lb)
      expect(derived.encumbrance.itemsWeightLb).toBe(1.5);
      // Custo: 15 gp (1500 cp) * (500 + 30) = 795000 cp (7.950 gp)
      expect(R.getMaterialAdjustedCostCp(1500, [ebano, dlarun])).toBe(795000);
    });

    it("aplica efeitos em armadura/escudo (CA, req. Força, Furtividade e resistência)", () => {
      const char = createDefaultCharacter({
        level: 1,
        sourceFilter: "ALL",
        baseAbilities: { str: 10, dex: 14, con: 10, int: 10, wis: 10, cha: 10 }, // DES +2
        equipment: [
          {
            uid: "a1",
            id: "plate_armor__phb",
            name: "Plate Armor",
            category: "armor",
            armorType: "HA",
            ac: 18,
            strength: 15,
            stealth: true,
            weight: 65,
            qty: 1,
            equipped: true,
            materialIds: ["mithral__xyleff", "dlarun__xyleff"],
          },
          {
            uid: "s1",
            id: "shield__phb",
            name: "Shield",
            category: "armor",
            armorType: "S",
            ac: 2,
            weight: 6,
            qty: 1,
            equipped: true,
            materialIds: ["adamante__xyleff"],
          },
        ],
      });

      const derived = R.computeDerived(char);
      // CA = 18 + 2 (Mithral) + 2 (Escudo) + 3 (Adamante) = 25
      expect(derived.ac).toBe(25);
      // Mithral remove req. Força e desvantagem em Furtividade
      expect(R.getEffectiveItemStrengthReq(char.equipment[0], char.sourceFilter)).toBeNull();
      expect(R.getEffectiveItemStealthDisadvantage(char.equipment[0], char.sourceFilter)).toBe(false);
      // Dlarun concede resistência a frio
      expect(derived.resistances).toContain("cold");
    });

    it("respeita limite de 4 materiais e regra Tier SS (extras só Gerais/Material Vivo)", () => {
      const eff = R.resolveItemMaterialEffects(
        {
          category: "weapon",
          type: "Melee Weapon",
          materialIds: [
            "adamante__xyleff",
            "bano__xyleff",
            "dlarun__xyleff",
            "ouro__xyleff",
          ],
        },
        "ALL"
      )!;
      expect(eff.isTierSS).toBe(true);
      expect(eff.modifier).toBe(3);
      expect(eff.hardness).toBe("∞");
      // Dlarun é o 3º material além dos 2 Tier S, então não aplica +1 dano frio de arma
      expect(eff.extraDamageParts).toEqual([]);
      // Ouro (weightMultiplier 2) * Ébano (weightMultiplier 0.5) = 1
      expect(eff.weightMultiplier).toBe(1);
    });

    it("mantém retrocompatibilidade em normalizeCharacter e oculta quando Xyleff desativado", () => {
      const legacyChar = normalizeCharacter({
        name: "Legado",
        sourceFilter: ["PHB"],
        equipment: [
          {
            uid: "old1",
            id: "dagger__phb",
            name: "Dagger",
            category: "weapon",
            dmg1: "1d4",
            dmgType: "P",
            weight: 1,
            qty: 1,
            equipped: true,
          },
          {
            uid: "old2",
            id: "longsword__phb",
            name: "Longsword",
            category: "weapon",
            dmg1: "1d8",
            dmgType: "S",
            weight: 3,
            qty: 1,
            equipped: true,
            materialId: "a-o__xyleff",
          },
        ],
      });

      expect(legacyChar.equipment[0].materialIds).toBeUndefined();
      expect(legacyChar.equipment[1].materialIds).toEqual(["a-o__xyleff"]);

      // Com sourceFilter ["PHB"], os materiais Xyleff ficam ocultos sem quebrar a ficha
      const derivedPhb = R.computeDerived(legacyChar);
      expect(derivedPhb.weapons[1].attack.hitBonus).toBe(4); // FOR +2 + Prof +2, sem +1 do Aço

      // Com Xyleff ativo, aparece no cálculo e no Markdown
      const xyleffChar = { ...legacyChar, sourceFilter: "ALL" as const };
      const derivedXyl = R.computeDerived(xyleffChar);
      expect(derivedXyl.weapons[1].attack.hitBonus).toBe(5); // FOR +2 + Prof +2 + Aço +1
      const md = buildCharacterMarkdown(xyleffChar, derivedXyl);
      expect(md).toContain("Aço");
    });
  });
});
