import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import {
  createMcpServer,
  exportSingleCharacter,
  normalizeCharacter,
  validateImportPayload,
} from "../dist/server.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mcpRoot = path.resolve(__dirname, "..");

function parseToolJson(result) {
  assert.equal(Boolean(result.isError), false, `Erro inesperado: ${result.content?.[0]?.text}`);
  const text = result.content?.[0]?.text;
  assert.equal(typeof text, "string");
  return JSON.parse(text);
}

async function createInMemoryClient(sheetsDir) {
  const server = createMcpServer({ sheetsDir });
  const client = new Client({ name: "mcp-test-client", version: "1.0.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([
    server.connect(serverTransport),
    client.connect(clientTransport),
  ]);
  return {
    client,
    server,
    close: async () => {
      await Promise.all([client.close(), server.close()]);
    },
  };
}

describe("Forja de Fichas D&D 5e — Servidor MCP", () => {
  let tempDir;
  let conn;

  before(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "dnd-mcp-test-"));
    conn = await createInMemoryClient(tempDir);
  });

  after(async () => {
    if (conn) await conn.close();
    if (tempDir && fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it("1. Compêndio: lista fontes oficiais/homebrew, busca em PT-BR/EN e obtém detalhes", async () => {
    const sourcesRes = parseToolJson(
      await conn.client.callTool({ name: "list_sources", arguments: {} })
    );
    assert.ok(Array.isArray(sourcesRes.sources));
    const codes = sourcesRes.sources.map((s) => s.code);
    assert.ok(codes.includes("PHB"));
    assert.ok(codes.includes("BH2022"));
    assert.ok(sourcesRes.counts.races > 0);
    assert.ok(sourcesRes.counts.spells > 0);

    // Search spell in PT-BR ("Bola de Fogo")
    const spellPt = parseToolJson(
      await conn.client.callTool({
        name: "search_compendium",
        arguments: {
          type: "spell",
          query: "Bola de Fogo",
          spellLevel: 3,
          className: "Wizard",
          lang: "pt",
        },
      })
    );
    assert.ok(spellPt.total >= 1);
    assert.ok(spellPt.results.some((s) => s.id === "fireball__phb"));

    // Search spell in EN
    const spellEn = parseToolJson(
      await conn.client.callTool({
        name: "search_compendium",
        arguments: {
          type: "spell",
          query: "Fireball",
          lang: "en",
        },
      })
    );
    assert.ok(spellEn.results.some((s) => s.id === "fireball__phb" && s.name === "Fireball"));

    // Search items by category
    const weaponSearch = parseToolJson(
      await conn.client.callTool({
        name: "search_compendium",
        arguments: {
          type: "item",
          query: "Longsword",
          category: "weapon",
          lang: "en",
        },
      })
    );
    assert.ok(weaponSearch.results.some((i) => i.id === "longsword__phb"));

    // Get class entry with choice groups
    const fighterEntry = parseToolJson(
      await conn.client.callTool({
        name: "get_compendium_entry",
        arguments: {
          type: "class",
          id: "fighter__phb",
          lang: "pt",
        },
      })
    );
    assert.equal(fighterEntry.entry.id, "fighter__phb");
    assert.ok(Array.isArray(fighterEntry.entry.choiceGroups));
    assert.ok(fighterEntry.entry.choiceGroups.some((g) => g.id === "fighter-fighting-style"));

    // Get subclass entry via classId:subclassId
    const subEntry = parseToolJson(
      await conn.client.callTool({
        name: "get_compendium_entry",
        arguments: {
          type: "subclass",
          id: "fighter__phb:fighter-battle-master__phb",
          lang: "en",
        },
      })
    );
    assert.equal(subEntry.entry.id, "fighter-battle-master__phb");
    assert.equal(subEntry.entry.classId, "fighter__phb");
  });

  it("2. CRUD de fichas, syncCharacterClasses em atualização incremental, multiclasse e enriquecimento de itens", async () => {
    const created = parseToolJson(
      await conn.client.callTool({
        name: "create_character",
        arguments: {
          data: {
            name: "Aldric Valor",
            level: 1,
            raceId: "dwarf-hill__phb",
            classId: "fighter__phb",
            backgroundId: "acolyte__phb",
            baseAbilities: { str: 15, dex: 12, con: 14, int: 10, wis: 13, cha: 8 },
            skillProficiencies: ["athletics", "intimidation"],
            languages: ["Elvish"],
            classChoices: { "fighter-fighting-style": ["defense"] },
            equipment: [
              { id: "longsword__phb", qty: 1, equipped: true },
              { id: "chain-mail__phb", qty: 1, equipped: true },
              { id: "shield__phb", qty: 1, equipped: true },
            ],
          },
        },
      })
    );

    assert.ok(created.id);
    assert.ok(fs.existsSync(path.join(tempDir, `${created.id}.json`)));
    assert.equal(created.derived.ac, 19); // Chain Mail 16 + Shield 2 + Defense 1
    assert.equal(created.derived.weapons.length, 1);
    assert.equal(created.derived.weapons[0].id, "longsword__phb");

    // List characters
    const listed = parseToolJson(
      await conn.client.callTool({ name: "list_characters", arguments: {} })
    );
    assert.equal(listed.count, 1);
    assert.equal(listed.characters[0].id, created.id);

    // Update top-level level + subclassId (tests syncCharacterClasses propagation!)
    const updated = parseToolJson(
      await conn.client.callTool({
        name: "update_character",
        arguments: {
          id: created.id,
          patch: {
            level: 3,
            subclassId: "fighter-battle-master__phb",
          },
        },
      })
    );
    assert.equal(updated.character.level, 3);
    assert.equal(updated.character.classes[0].level, 3);
    assert.equal(updated.character.classes[0].subclassId, "fighter-battle-master__phb");
    assert.equal(updated.derived.subclass?.id, "fighter-battle-master__phb");

    // Update to multiclass
    const multiclassed = parseToolJson(
      await conn.client.callTool({
        name: "update_character",
        arguments: {
          id: created.id,
          patch: {
            classes: [
              {
                classId: "fighter__phb",
                level: 3,
                subclassId: "fighter-battle-master__phb",
                classChoices: { "fighter-fighting-style": ["defense"] },
                skillProficiencies: ["athletics", "intimidation"],
              },
              {
                classId: "wizard__phb",
                level: 2,
                subclassId: "wizard-bladesinging__tce",
              },
            ],
            spells: ["fire-bolt__phb"],
          },
        },
      })
    );
    assert.equal(multiclassed.character.level, 5);
    assert.equal(multiclassed.derived.isMulticlass, true);
    assert.equal(multiclassed.derived.spellcasting.enabled, true);

    // Get character
    const fetched = parseToolJson(
      await conn.client.callTool({
        name: "get_character",
        arguments: { id: created.id },
      })
    );
    assert.equal(fetched.character.name, "Aldric Valor");

    // Delete character
    const deleted = parseToolJson(
      await conn.client.callTool({
        name: "delete_character",
        arguments: { id: created.id },
      })
    );
    assert.equal(deleted.deleted, true);
    assert.equal(fs.existsSync(path.join(tempDir, `${created.id}.json`)), false);
  });

  it("3. Compatibilidade JSON bidirecional com Importar/Exportar JSON da interface web", async () => {
    // 3a. MCP -> Web Import
    const created = parseToolJson(
      await conn.client.callTool({
        name: "create_character",
        arguments: {
          data: {
            name: "Lyra Starwind",
            level: 5,
            raceId: "astral-elf__aag",
            classId: "wizard__phb",
            subclassId: "wizard-bladesinging__tce",
            backgroundId: "acolyte__phb",
            baseAbilities: { str: 8, dex: 14, con: 13, int: 15, wis: 12, cha: 10 },
            spells: ["fire-bolt__phb", "fireball__phb"],
          },
        },
      })
    );

    const diskJson = JSON.parse(
      fs.readFileSync(path.join(tempDir, `${created.id}.json`), "utf8")
    );
    assert.equal(diskJson.schemaVersion, 1);
    const validated = validateImportPayload(diskJson);
    assert.equal(validated.ok, true);
    assert.equal(validated.kind, "single");
    const webNormalized = normalizeCharacter(validated.characters[0]);
    assert.equal(webNormalized.id, created.character.id);
    assert.deepEqual(webNormalized.spells, created.character.spells);

    // 3b. Web Export (custom filename dropped into SHEETS_DIR) -> MCP read, update, markdown
    const webChar = normalizeCharacter({
      id: "char_web_thorin_1",
      name: "Thorin Escudo de Carvalho",
      level: 4,
      raceId: "dwarf-hill__phb",
      classId: "fighter__phb",
      subclassId: "fighter-battle-master__phb",
      backgroundId: "acolyte__phb",
      baseAbilities: { str: 15, dex: 10, con: 15, int: 8, wis: 13, cha: 10 },
      equipment: [{ uid: "eq_1", id: "longsword__phb", name: "Longsword", category: "weapon", dmg1: "1d8", dmgType: "slashing", qty: 1, equipped: true }],
    });
    const webPayload = exportSingleCharacter(webChar);
    const customPath = path.join(tempDir, "Thorin.json");
    fs.writeFileSync(customPath, JSON.stringify(webPayload, null, 2), "utf8");

    const listed = parseToolJson(
      await conn.client.callTool({ name: "list_characters", arguments: {} })
    );
    assert.ok(listed.characters.some((c) => c.id === "char_web_thorin_1" && c.fileName === "Thorin.json"));

    const updatedThorin = parseToolJson(
      await conn.client.callTool({
        name: "update_character",
        arguments: {
          id: "char_web_thorin_1",
          patch: { notes: { appearance: "Barba longa trançada" } },
        },
      })
    );
    assert.equal(updatedThorin.filePath, customPath);
    assert.equal(updatedThorin.character.notes.appearance, "Barba longa trançada");

    const mdOut = parseToolJson(
      await conn.client.callTool({
        name: "export_character_markdown",
        arguments: { characterId: "char_web_thorin_1", saveToFile: true },
      })
    );
    assert.ok(mdOut.markdown.includes("Thorin Escudo de Carvalho"));
    assert.ok(mdOut.savedPath.endsWith("thorin-escudo-de-carvalho.md"));
    assert.ok(fs.existsSync(mdOut.savedPath));
  });

  it("4. Validação flexível: retorna warnings sem bloquear overrides ou criação", async () => {
    const res = parseToolJson(
      await conn.client.callTool({
        name: "calculate_character",
        arguments: {
          character: {
            name: "Teste Warnings",
            level: 2,
            raceId: "raca-inexistente",
            classId: "fighter__phb",
            abilityMethod: "pointbuy",
            baseAbilities: { str: 15, dex: 15, con: 15, int: 15, wis: 15, cha: 15 },
            spells: ["fireball__phb"],
            hpOverride: 42,
            acOverride: 21,
            equipment: [
              { id: "animated-shield__dmg", qty: 1, equipped: true, attuned: true },
              { id: "armor-of-invulnerability__dmg", qty: 1, equipped: false, attuned: true },
              { id: "armor-of-vulnerability-bludgeoning__dmg", qty: 1, equipped: false, attuned: true },
              { id: "armor-of-vulnerability-piercing__dmg", qty: 1, equipped: false, attuned: true },
              { id: "chain-mail__phb", qty: 10, equipped: false },
            ],
          },
          lang: "pt",
        },
      })
    );

    const codes = new Set(res.warnings.map((w) => w.code));
    assert.ok(codes.has("INVALID_RACE_ID"));
    assert.ok(codes.has("POINT_BUY_EXCEEDED"));
    assert.ok(codes.has("SPELLS_WITHOUT_SPELLCASTING"));
    assert.ok(codes.has("ATTUNEMENT_OVER_LIMIT"));
    assert.ok(codes.has("OVERENCUMBERED"));
    assert.ok(codes.has("HP_OVERRIDE_ACTIVE"));
    assert.ok(codes.has("AC_OVERRIDE_ACTIVE"));
    assert.equal(res.derived.maxHp, 42);
    assert.equal(res.derived.ac, 21);
  });

  it("5. Rolagens e cálculos: roll_abilities, roll_hp, roll_wealth e calculate_character", async () => {
    const created = parseToolJson(
      await conn.client.callTool({
        name: "create_character",
        arguments: {
          data: {
            name: "Kaelen Roll",
            level: 3,
            raceId: "dwarf-hill__phb",
            classId: "fighter__phb",
          },
        },
      })
    );

    const rolledAb = parseToolJson(
      await conn.client.callTool({
        name: "roll_abilities",
        arguments: {
          characterId: created.id,
          apply: true,
          assignOrder: ["str", "con", "dex", "wis", "cha", "int"],
        },
      })
    );
    assert.equal(rolledAb.pool.length, 6);
    assert.equal(rolledAb.applied, true);
    assert.equal(rolledAb.characterResult.character.abilityMethod, "roll");
    assert.ok(
      rolledAb.characterResult.derived.abilities.str.base >=
        rolledAb.characterResult.derived.abilities.int.base
    );

    const rolledHp = parseToolJson(
      await conn.client.callTool({
        name: "roll_hp",
        arguments: {
          characterId: created.id,
          apply: true,
        },
      })
    );
    assert.equal(rolledHp.rolls.length, 2); // levels 2 and 3
    assert.equal(rolledHp.characterResult.character.hpMethod, "roll");

    const rolledGold = parseToolJson(
      await conn.client.callTool({
        name: "roll_wealth",
        arguments: {
          characterId: created.id,
          mode: "starting",
          apply: true,
        },
      })
    );
    assert.ok(rolledGold.result.total >= 50);
    assert.equal(rolledGold.characterResult.character.currency.gp, rolledGold.result.total);

    const dmgGold = parseToolJson(
      await conn.client.callTool({
        name: "roll_wealth",
        arguments: {
          mode: "higher_level",
          level: 10,
        },
      })
    );
    assert.ok(dmgGold.result.total >= dmgGold.result.baseGp);
  });

  it("6. Modo Jogo: roll_check, update_session e apply_rest (curto e longo)", async () => {
    const warlock = parseToolJson(
      await conn.client.callTool({
        name: "create_character",
        arguments: {
          data: {
            name: "Malakor Pacto",
            level: 3,
            raceId: "astral-elf__aag",
            classId: "warlock__phb",
            subclassId: "warlock-the-archfey__phb",
            baseAbilities: { str: 8, dex: 14, con: 14, int: 10, wis: 10, cha: 15 },
            skillProficiencies: ["deception", "arcana"],
            equipment: [{ id: "longsword__phb", qty: 1, equipped: true }],
            spells: ["fireball__phb"],
          },
        },
      })
    );

    const maxHp = warlock.derived.maxHp;

    // Checks
    const skillRoll = parseToolJson(
      await conn.client.callTool({
        name: "roll_check",
        arguments: { characterId: warlock.id, kind: "skill", target: "arcana", mode: "advantage" },
      })
    );
    assert.equal(skillRoll.kind, "d20");
    assert.equal(skillRoll.d20Rolls.length, 2);

    const initRoll = parseToolJson(
      await conn.client.callTool({
        name: "roll_check",
        arguments: { characterId: warlock.id, kind: "initiative" },
      })
    );
    assert.equal(initRoll.modifier, warlock.derived.initiative);

    const weaponAtk = parseToolJson(
      await conn.client.callTool({
        name: "roll_check",
        arguments: { characterId: warlock.id, kind: "weapon_attack", target: "Longsword" },
      })
    );
    assert.equal(weaponAtk.kind, "d20");

    const weaponDmg = parseToolJson(
      await conn.client.callTool({
        name: "roll_check",
        arguments: { characterId: warlock.id, kind: "weapon_damage", target: "Longsword" },
      })
    );
    assert.equal(weaponDmg.kind, "damage");

    const spellAtk = parseToolJson(
      await conn.client.callTool({
        name: "roll_check",
        arguments: { characterId: warlock.id, kind: "spell_attack" },
      })
    );
    assert.equal(spellAtk.modifier, warlock.derived.spellcasting.attackBonus);

    const customDmg = parseToolJson(
      await conn.client.callTool({
        name: "roll_check",
        arguments: { kind: "custom_damage", target: "2d6+4" },
      })
    );
    assert.ok(customDmg.total >= 6 && customDmg.total <= 16);

    // Session updates: temp HP + damage + heal + pact slot
    await conn.client.callTool({
      name: "update_session",
      arguments: { characterId: warlock.id, action: "set_temp_hp", amount: 5 },
    });
    const afterDmg = parseToolJson(
      await conn.client.callTool({
        name: "update_session",
        arguments: { characterId: warlock.id, action: "damage", amount: 12 },
      })
    );
    assert.equal(afterDmg.session.tempHp, 0);
    assert.equal(afterDmg.effectiveHp, maxHp - 7);

    const afterPact = parseToolJson(
      await conn.client.callTool({
        name: "update_session",
        arguments: { characterId: warlock.id, action: "spend_pact_slot" },
      })
    );
    assert.equal(afterPact.session.pactSlotsSpent, 1);

    // Short rest restores pact slots & spends 1 hit die
    const shortRest = parseToolJson(
      await conn.client.callTool({
        name: "apply_rest",
        arguments: {
          characterId: warlock.id,
          type: "short",
          hitDiceToSpend: { "8": 1 },
        },
      })
    );
    assert.equal(shortRest.diceSpentCount, 1);
    assert.equal(shortRest.session.pactSlotsSpent, 0);
    assert.equal(shortRest.session.hitDiceSpent["8"], 1);

    // Long rest restores full HP and clears hitDiceSpent (half of 3 = min 1)
    const longRest = parseToolJson(
      await conn.client.callTool({
        name: "apply_rest",
        arguments: { characterId: warlock.id, type: "long" },
      })
    );
    assert.equal(longRest.effectiveHp, maxHp);
    assert.deepEqual(longRest.session.hitDiceSpent, {});
  });

  it("7. MCP Resources: dnd://meta/sources, dnd://characters e dnd://characters/{id}", async () => {
    const created = parseToolJson(
      await conn.client.callTool({
        name: "create_character",
        arguments: {
          data: {
            name: "Sora Resource",
            level: 2,
            raceId: "dwarf-hill__phb",
            classId: "cleric__phb",
          },
        },
      })
    );

    const listed = await conn.client.listResources();
    const uris = listed.resources.map((r) => r.uri);
    assert.ok(uris.includes("dnd://meta/sources"));
    assert.ok(uris.includes("dnd://characters"));
    assert.ok(uris.includes(`dnd://characters/${encodeURIComponent(created.id)}`));

    const sourcesRes = await conn.client.readResource({ uri: "dnd://meta/sources" });
    const sourcesData = JSON.parse(sourcesRes.contents[0].text);
    assert.ok(Array.isArray(sourcesData.sources));

    const charsRes = await conn.client.readResource({ uri: "dnd://characters" });
    const charsData = JSON.parse(charsRes.contents[0].text);
    assert.ok(charsData.characters.some((c) => c.id === created.id));

    const singleRes = await conn.client.readResource({
      uri: `dnd://characters/${encodeURIComponent(created.id)}`,
    });
    const singleData = JSON.parse(singleRes.contents[0].text);
    assert.equal(singleData.id, created.id);
    assert.equal(singleData.character.name, "Sora Resource");
  });

  it("8. E2E stdio: sobe node mcp/dist/index.js e executa handshake + listTools + callTool", async () => {
    const stdioDir = fs.mkdtempSync(path.join(os.tmpdir(), "dnd-mcp-stdio-"));
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [path.join(mcpRoot, "dist", "index.js")],
      env: {
        ...process.env,
        SHEETS_DIR: stdioDir,
      },
    });
    const stdioClient = new Client({ name: "stdio-e2e-client", version: "1.0.0" });

    try {
      await stdioClient.connect(transport);
      const tools = await stdioClient.listTools();
      assert.equal(tools.tools.length, 16);

      const resources = await stdioClient.listResources();
      assert.ok(resources.resources.some((r) => r.uri === "dnd://meta/sources"));

      const res = parseToolJson(
        await stdioClient.callTool({ name: "list_sources", arguments: {} })
      );
      assert.ok(res.sources.some((s) => s.code === "PHB"));
    } finally {
      await stdioClient.close();
      fs.rmSync(stdioDir, { recursive: true, force: true });
    }
  });
});
