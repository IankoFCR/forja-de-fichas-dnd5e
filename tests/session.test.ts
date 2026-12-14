import { describe, expect, it } from "vitest";
import {
  applyDamage,
  applyHealing,
  applyLongRest,
  applyShortRest,
  resetDeathSaves,
  resolveSession,
  rollD20Check,
  rollDamageExpression,
  toggleDeathSave,
  toggleHitDieSpent,
  togglePactSlot,
  toggleSpellSlot,
} from "../src/domain/session";
import { createDefaultSessionState, normalizeCharacter } from "../src/domain/state";
import type { DerivedCharacter } from "../src/types/dnd";

describe("DND_SESSION / Estado de sessão, descansos e rolador de dados", () => {
  it("normalizeCharacter inicializa e sanitiza session mantendo retrocompatibilidade", () => {
    const legacy = normalizeCharacter({ name: "Legacy" });
    expect(legacy.session).toEqual(createDefaultSessionState());

    const dirty = normalizeCharacter({
      name: "Dirty",
      session: {
        currentHp: -10,
        tempHp: -5,
        hitDiceSpent: { "8": 2, "10": 0, bad: -3 },
        deathSaves: { successes: 5, failures: -2 },
        spellSlotsSpent: { "1": 3, "2": 0 },
        pactSlotsSpent: -1,
      },
    });
    expect(dirty.session).toEqual({
      currentHp: 0,
      tempHp: 0,
      hitDiceSpent: { "8": 2 },
      deathSaves: { successes: 3, failures: 0 },
      spellSlotsSpent: { "1": 3 },
      pactSlotsSpent: 0,
    });
  });

  it("applyDamage absorve com PV temporários primeiro e applyHealing respeita PV máx e reseta death saves", () => {
    let s = createDefaultSessionState();
    s.tempHp = 5;

    // 12 de dano em 20 PV máx + 5 PV temp => temp=0, currentHp=13
    s = applyDamage(s, 20, 12);
    expect(s.tempHp).toBe(0);
    expect(s.currentHp).toBe(13);

    // Dano letal reduz para 0 (não negativo)
    s = applyDamage(s, 20, 99);
    expect(s.currentHp).toBe(0);

    // Marca death saves em 0 PV
    s = toggleDeathSave(s, 20, "failures", 2);
    expect(s.deathSaves.failures).toBe(2);

    // Curar de 0 PV reseta death saves e limita ao máximo
    s = applyHealing(s, 20, 50);
    expect(s.currentHp).toBe(20);
    expect(s.deathSaves).toEqual({ successes: 0, failures: 0 });
  });

  it("alterna checkboxes de death saves, dados de vida, spell slots e pact slots", () => {
    let s = createDefaultSessionState();
    s = toggleDeathSave(s, 25, "successes", 2);
    expect(s.deathSaves.successes).toBe(2);
    s = toggleDeathSave(s, 25, "successes", 2);
    expect(s.deathSaves.successes).toBe(1);
    s = resetDeathSaves(s, 25);
    expect(s.deathSaves).toEqual({ successes: 0, failures: 0 });

    s = toggleSpellSlot(s, 25, 1, 3, 4);
    expect(s.spellSlotsSpent["1"]).toBe(3);
    s = toggleSpellSlot(s, 25, 1, 3, 4);
    expect(s.spellSlotsSpent["1"]).toBe(2);

    s = togglePactSlot(s, 25, 2, 2);
    expect(s.pactSlotsSpent).toBe(2);
    s = togglePactSlot(s, 25, 1, 2);
    expect(s.pactSlotsSpent).toBe(0);

    s = toggleHitDieSpent(s, 25, 10, 2, 3);
    expect(s.hitDiceSpent["10"]).toBe(2);
  });

  it("applyShortRest gasta Dados de Vida, rola 1dHD + CON e restaura Pact Slots", () => {
    const derivedMock = {
      maxHp: 30,
      hitDice: [
        { hd: 10, count: 2 },
        { hd: 8, count: 2 },
      ],
      abilities: {
        con: { mod: 2 },
      },
    } as unknown as DerivedCharacter;

    const initial = {
      ...createDefaultSessionState(),
      currentHp: 10,
      pactSlotsSpent: 2,
      hitDiceSpent: { "10": 1 },
    };

    // rng retorna 0.5 -> d10 = 6 (+2 CON = 8), d8 = 5 (+2 CON = 7) => +15 PV
    const outcome = applyShortRest(initial, derivedMock, { 10: 2, 8: 1 }, () => 0.5);
    expect(outcome.diceSpentCount).toBe(2); // só havia 1 d10 disponível + 1 d8
    expect(outcome.hpRecovered).toBe(15);
    expect(outcome.session.currentHp).toBe(25);
    expect(outcome.session.pactSlotsSpent).toBe(0);
    expect(outcome.session.hitDiceSpent).toEqual({ "10": 2, "8": 1 });
  });

  it("applyLongRest restaura PV máximos, zera slots/death saves e recupera metade dos Dados de Vida", () => {
    const derivedMock = {
      maxHp: 40,
      hitDice: [
        { hd: 10, count: 3 },
        { hd: 8, count: 1 },
      ],
    } as unknown as DerivedCharacter;

    const initial = {
      currentHp: 5,
      tempHp: 7,
      hitDiceSpent: { "10": 3, "8": 1 },
      deathSaves: { successes: 2, failures: 1 },
      spellSlotsSpent: { "1": 4, "2": 2 },
      pactSlotsSpent: 2,
    };

    // Total 4 dados de vida -> recupera floor(4/2) = 2 (priorizando d10)
    const after = applyLongRest(initial, derivedMock);
    expect(after.currentHp).toBe(40);
    expect(after.tempHp).toBe(0);
    expect(after.deathSaves).toEqual({ successes: 0, failures: 0 });
    expect(after.spellSlotsSpent).toEqual({});
    expect(after.pactSlotsSpent).toBe(0);
    expect(after.hitDiceSpent).toEqual({ "10": 1, "8": 1 });

    // resolveSession com currentHp null assume maxHp
    expect(resolveSession(undefined, 40).effectiveHp).toBe(40);
  });

  it("rollD20Check suporta normal, vantagem, desvantagem e rollDamageExpression calcula fórmulas", () => {
    const seq = [0.95, 0.0]; // 20 e 1
    let idx = 0;
    const rng = () => seq[idx++ % seq.length];

    const adv = rollD20Check("Ataque", 5, "advantage", rng);
    expect(adv.d20Rolls).toEqual([20, 1]);
    expect(adv.chosenD20).toBe(20);
    expect(adv.total).toBe(25);
    expect(adv.isCrit).toBe(true);
    expect(adv.isFumble).toBe(false);

    idx = 0;
    const dis = rollD20Check("Furtividade", 3, "disadvantage", rng);
    expect(dis.d20Rolls).toEqual([20, 1]);
    expect(dis.chosenD20).toBe(1);
    expect(dis.total).toBe(4);
    expect(dis.isFumble).toBe(true);

    // 1d8+3 com rng=0.5 -> roll=5, total=8
    const dmg = rollDamageExpression("Espada Longa", "1d8+3 Cortante", () => 0.5);
    expect(dmg.diceRolls).toEqual([5]);
    expect(dmg.modifier).toBe(3);
    expect(dmg.total).toBe(8);
  });
});
