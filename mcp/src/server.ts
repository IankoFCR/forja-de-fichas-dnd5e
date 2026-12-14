import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  exportSingleCharacter,
  normalizeCharacter,
  validateImportPayload,
} from "../../src/domain/state";
import type { Character } from "../../src/types/dnd";
import {
  applyRest,
  calculateCharacter,
  createCharacter,
  deleteCharacter,
  exportCharacterMarkdown,
  getCharacter,
  listCharacters,
  rollAbilities,
  rollCheck,
  rollHp,
  rollWealth,
  updateCharacter,
  updateSession,
} from "./characterOps";
import {
  getCompendiumEntry,
  listSources,
  searchCompendium,
} from "./compendium";
import { loadMcpData } from "./loader";
import { resolveSheetsDir } from "./storage";

export {
  exportSingleCharacter,
  loadMcpData,
  normalizeCharacter,
  resolveSheetsDir,
  validateImportPayload,
};

export interface CreateMcpServerOptions {
  sheetsDir?: string;
  dataDir?: string;
  i18nDir?: string;
}

const langSchema = z.enum(["pt", "en"]).optional().describe("Idioma de resposta: 'pt' (padrão) ou 'en'.");
const abilityKeySchema = z.enum(["str", "dex", "con", "int", "wis", "cha"]);
const compendiumTypeSchema = z.enum([
  "race",
  "class",
  "subclass",
  "background",
  "feat",
  "item",
  "spell",
]);

function okResult(payload: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(payload, null, 2),
      },
    ],
  };
}

function errResult(err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  return {
    isError: true,
    content: [
      {
        type: "text" as const,
        text: message,
      },
    ],
  };
}

export function createMcpServer(options: CreateMcpServerOptions = {}): McpServer {
  loadMcpData({
    dataDir: options.dataDir,
    i18nDir: options.i18nDir,
  });
  const sheetsDir = resolveSheetsDir(options.sheetsDir);

  const server = new McpServer({
    name: "forja-de-fichas-dnd5e",
    version: "1.0.0",
  });

  // =========================================================================
  // Compendium Tools (3)
  // =========================================================================
  server.registerTool(
    "list_sources",
    {
      description:
        "Lista os livros oficiais de D&D 5e (2014) e fontes homebrew disponíveis no catálogo, junto com as contagens por tipo.",
      inputSchema: {},
    },
    async () => {
      try {
        return okResult(listSources());
      } catch (err) {
        return errResult(err);
      }
    }
  );

  server.registerTool(
    "search_compendium",
    {
      description:
        "Busca raças, classes, subclasses, antecedentes, talentos, itens ou magias no compêndio com filtros em PT-BR/EN.",
      inputSchema: {
        type: compendiumTypeSchema.describe("Tipo de entrada do compêndio."),
        query: z.string().optional().describe("Texto de busca (nome em PT-BR ou EN, sem acentos obrigatórios)."),
        source: z.string().optional().describe("Código da fonte/livro (ex.: PHB, XGE, TCE, BH2022)."),
        spellLevel: z.number().int().min(0).max(9).optional().describe("Círculo da magia (0 = truque, 1–9)."),
        className: z.string().optional().describe("Nome/ID da classe (para filtrar magias ou subclasses)."),
        category: z.string().optional().describe("Categoria ou tipo do item (ex.: weapon, armor, gear)."),
        rarity: z.string().optional().describe("Raridade do item (ex.: common, uncommon, rare)."),
        lang: langSchema,
        limit: z.number().int().min(1).max(100).optional().describe("Máximo de resultados (padrão 25, máx. 100)."),
        offset: z.number().int().min(0).optional().describe("Deslocamento para paginação."),
      },
    },
    async (args) => {
      try {
        return okResult(searchCompendium(args));
      } catch (err) {
        return errResult(err);
      }
    }
  );

  server.registerTool(
    "get_compendium_entry",
    {
      description:
        "Obtém os detalhes completos de uma entrada do compêndio por tipo e id (incluindo grupos de escolhas de classe/subclasse).",
      inputSchema: {
        type: compendiumTypeSchema.describe("Tipo da entrada."),
        id: z.string().describe("ID exato da entrada (para subclasse aceita 'classId:subclassId')."),
        classId: z.string().optional().describe("ID da classe pai (opcional ao consultar subclasse)."),
        lang: langSchema,
      },
    },
    async (args) => {
      try {
        return okResult(getCompendiumEntry(args));
      } catch (err) {
        return errResult(err);
      }
    }
  );

  // =========================================================================
  // Character CRUD Tools (5)
  // =========================================================================
  server.registerTool(
    "list_characters",
    {
      description:
        "Lista todas as fichas .json válidas salvas em SHEETS_DIR com resumo de raça, classe, nível, CA, PV e atualização.",
      inputSchema: {
        lang: langSchema,
      },
    },
    async (args) => {
      try {
        return okResult(listCharacters(sheetsDir, args.lang));
      } catch (err) {
        return errResult(err);
      }
    }
  );

  server.registerTool(
    "get_character",
    {
      description:
        "Carrega uma ficha completa pelo id, incluindo estatísticas derivadas (computeDerived), resumo e avisos de validação.",
      inputSchema: {
        id: z.string().describe("ID da ficha."),
        lang: langSchema,
      },
    },
    async (args) => {
      try {
        return okResult(getCharacter(sheetsDir, args.id, args.lang));
      } catch (err) {
        return errResult(err);
      }
    }
  );

  server.registerTool(
    "create_character",
    {
      description:
        "Cria uma nova ficha D&D 5e (do zero ou com dados iniciais), normaliza, salva em <id>.json compatível com a UI web e retorna estatísticas e avisos.",
      inputSchema: {
        data: z
          .record(z.unknown())
          .optional()
          .describe("Campos iniciais da ficha (ex.: name, level, raceId, classId, subclassId, backgroundId, baseAbilities, skillProficiencies, equipment, spells, notes)."),
        lang: langSchema,
      },
    },
    async (args) => {
      try {
        return okResult(
          createCharacter(
            sheetsDir,
            (args.data || {}) as Partial<Character>,
            args.lang
          )
        );
      } catch (err) {
        return errResult(err);
      }
    }
  );

  server.registerTool(
    "update_character",
    {
      description:
        "Atualiza incrementalmente os campos de uma ficha existente, recalcula estatísticas derivadas e persiste o JSON.",
      inputSchema: {
        id: z.string().describe("ID da ficha a atualizar."),
        patch: z
          .record(z.unknown())
          .describe("Campos a atualizar/mesclar na ficha (nível, raça, classe/classes, atributos, perícias, ASI/talentos, equipamentos, moedas, magias, notas, overrides)."),
        lang: langSchema,
      },
    },
    async (args) => {
      try {
        return okResult(
          updateCharacter(
            sheetsDir,
            args.id,
            args.patch as Partial<Character>,
            args.lang
          )
        );
      } catch (err) {
        return errResult(err);
      }
    }
  );

  server.registerTool(
    "delete_character",
    {
      description: "Remove o arquivo .json de uma ficha local pelo id.",
      inputSchema: {
        id: z.string().describe("ID da ficha a remover."),
      },
    },
    async (args) => {
      try {
        return okResult(deleteCharacter(sheetsDir, args.id));
      } catch (err) {
        return errResult(err);
      }
    }
  );

  // =========================================================================
  // Rolls & Calculations Tools (4)
  // =========================================================================
  server.registerTool(
    "roll_abilities",
    {
      description:
        "Rola um conjunto de 6 atributos usando 4d6 descarta o menor e, opcionalmente, aplica o pool rolado a uma ficha existente.",
      inputSchema: {
        characterId: z.string().optional().describe("ID da ficha para aplicar os valores (necessário se apply=true)."),
        apply: z.boolean().optional().describe("Se true, salva abilityMethod='roll', rolledPool e rolledAssignments na ficha."),
        assignOrder: z
          .array(abilityKeySchema)
          .optional()
          .describe("Ordem de atributos do maior para o menor valor rolado (ex.: ['str','con','dex','wis','cha','int'])."),
        lang: langSchema,
      },
    },
    async (args) => {
      try {
        return okResult(rollAbilities(sheetsDir, args));
      } catch (err) {
        return errResult(err);
      }
    }
  );

  server.registerTool(
    "roll_hp",
    {
      description:
        "Rola dado(s) de vida para os níveis da ficha (ou um dado avulso) e opcionalmente persiste hpMethod='roll' e hpRolls.",
      inputSchema: {
        characterId: z.string().optional().describe("ID da ficha (usa a timeline de classes por nível)."),
        hd: z.number().int().min(4).max(12).optional().describe("Dado de vida avulso (ex.: 8, 10, 12) quando sem characterId."),
        levels: z.array(z.number().int().min(2).max(20)).optional().describe("Níveis específicos para rolar (padrão: 2..nível atual)."),
        apply: z.boolean().optional().describe("Se false, apenas simula sem salvar (padrão true quando characterId é informado)."),
        lang: langSchema,
      },
    },
    async (args) => {
      try {
        return okResult(rollHp(sheetsDir, args));
      } catch (err) {
        return errResult(err);
      }
    }
  );

  server.registerTool(
    "roll_wealth",
    {
      description:
        "Rola riqueza inicial por classe (PHB) ou riqueza para níveis altos (DMG) e opcionalmente aplica à ficha.",
      inputSchema: {
        characterId: z.string().optional().describe("ID da ficha alvo (opcional)."),
        mode: z.enum(["starting", "higher_level"]).optional().describe("Modo de riqueza: 'starting' (padrão) ou 'higher_level'."),
        className: z.string().optional().describe("Nome da classe em inglês para riqueza inicial (ex.: Fighter)."),
        level: z.number().int().min(1).max(20).optional().describe("Nível para tabela higher_level."),
        apply: z.boolean().optional().describe("Se true, salva o resultado na ficha."),
        addToCurrency: z.boolean().optional().describe("Se true (padrão quando apply=true), soma o ouro obtido em currency.gp."),
        lang: langSchema,
      },
    },
    async (args) => {
      try {
        return okResult(rollWealth(sheetsDir, args));
      } catch (err) {
        return errResult(err);
      }
    }
  );

  server.registerTool(
    "calculate_character",
    {
      description:
        "Recalcula todas as estatísticas derivadas (atributos, PV, CA, salvaguardas, 18 perícias, ataques, conjuração, carga, sintonização) e avisos sem salvar em disco.",
      inputSchema: {
        characterId: z.string().optional().describe("ID de ficha salva para recalcular."),
        character: z.record(z.unknown()).optional().describe("Objeto parcial/completo de ficha para cálculo avulso."),
        lang: langSchema,
      },
    },
    async (args) => {
      try {
        return okResult(
          calculateCharacter(sheetsDir, {
            characterId: args.characterId,
            character: args.character as Partial<Character> | undefined,
            lang: args.lang,
          })
        );
      } catch (err) {
        return errResult(err);
      }
    }
  );

  // =========================================================================
  // Game Mode Tools (3)
  // =========================================================================
  server.registerTool(
    "roll_check",
    {
      description:
        "Modo Jogo: executa rolagens de perícia, salvaguarda, teste de atributo, iniciativa, ataque/dano com arma, ataque mágico ou dano customizado.",
      inputSchema: {
        characterId: z.string().optional().describe("ID da ficha (obrigatório exceto para custom_damage)."),
        kind: z
          .enum([
            "skill",
            "save",
            "ability",
            "initiative",
            "weapon_attack",
            "weapon_damage",
            "spell_attack",
            "custom_damage",
          ])
          .describe("Tipo da rolagem."),
        target: z
          .string()
          .optional()
          .describe("Alvo: chave/nome da perícia, atributo, nome/id da arma, classe conjuradora ou expressão de dano (para custom_damage)."),
        mode: z
          .enum(["normal", "advantage", "disadvantage"])
          .optional()
          .describe("Modo da rolagem d20 (padrão 'normal')."),
        extraBonus: z.number().int().optional().describe("Modificador situacional adicional."),
        lang: langSchema,
      },
    },
    async (args) => {
      try {
        return okResult(rollCheck(sheetsDir, args));
      } catch (err) {
        return errResult(err);
      }
    }
  );

  server.registerTool(
    "update_session",
    {
      description:
        "Modo Jogo: atualiza o estado de sessão da ficha (dano com absorção de PV temp, cura, PV atual/temp, testes contra morte, espaços de magia/pacto).",
      inputSchema: {
        characterId: z.string().describe("ID da ficha."),
        action: z
          .enum([
            "damage",
            "heal",
            "set_hp",
            "set_temp_hp",
            "death_save",
            "reset_death_saves",
            "spend_spell_slot",
            "restore_spell_slot",
            "spend_pact_slot",
            "restore_pact_slot",
          ])
          .describe("Ação de sessão a executar."),
        amount: z.number().int().min(0).optional().describe("Valor numérico para damage, heal, set_hp ou set_temp_hp."),
        deathSaveKind: z.enum(["successes", "failures"]).optional().describe("Tipo de teste contra morte para action='death_save'."),
        spellLevel: z.number().int().min(1).max(9).optional().describe("Círculo da magia (1–9) para spend_spell_slot / restore_spell_slot."),
        lang: langSchema,
      },
    },
    async (args) => {
      try {
        return okResult(updateSession(sheetsDir, args));
      } catch (err) {
        return errResult(err);
      }
    }
  );

  server.registerTool(
    "apply_rest",
    {
      description:
        "Modo Jogo: aplica Descanso Curto (gasta Dados de Vida e restaura espaços de Pacto) ou Descanso Longo (restaura PV, espaços e metade dos Dados de Vida).",
      inputSchema: {
        characterId: z.string().describe("ID da ficha."),
        type: z.enum(["short", "long"]).describe("Tipo de descanso: 'short' ou 'long'."),
        hitDiceToSpend: z
          .record(z.number().int().min(0))
          .optional()
          .describe("Mapa opcional para descanso curto indicando quantos dados gastar por tamanho (ex.: { \"10\": 2 })."),
        lang: langSchema,
      },
    },
    async (args) => {
      try {
        return okResult(applyRest(sheetsDir, args));
      } catch (err) {
        return errResult(err);
      }
    }
  );

  // =========================================================================
  // Export Tool (1)
  // =========================================================================
  server.registerTool(
    "export_character_markdown",
    {
      description:
        "Gera a ficha em Markdown compatível com Obsidian (buildCharacterMarkdown) e opcionalmente salva em disco (<slug-nome>.md).",
      inputSchema: {
        characterId: z.string().describe("ID da ficha."),
        lang: langSchema,
        saveToFile: z.boolean().optional().describe("Se true, salva o .md em SHEETS_DIR/<slug-nome>.md."),
        outputPath: z.string().optional().describe("Caminho personalizado (absoluto ou relativo a SHEETS_DIR) para salvar o .md."),
      },
    },
    async (args) => {
      try {
        return okResult(exportCharacterMarkdown(sheetsDir, args));
      } catch (err) {
        return errResult(err);
      }
    }
  );

  // =========================================================================
  // MCP Resources (3)
  // =========================================================================
  server.registerResource(
    "compendium-sources",
    "dnd://meta/sources",
    {
      title: "Fontes do Compêndio D&D 5e",
      description: "Lista de livros oficiais, homebrews disponíveis e contagens do catálogo.",
      mimeType: "application/json",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify(listSources(), null, 2),
        },
      ],
    })
  );

  server.registerResource(
    "characters-list",
    "dnd://characters",
    {
      title: "Lista de Fichas Locais",
      description: "Resumo das fichas salvas na pasta local configurada em SHEETS_DIR.",
      mimeType: "application/json",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify(listCharacters(sheetsDir, "pt"), null, 2),
        },
      ],
    })
  );

  server.registerResource(
    "character-by-id",
    new ResourceTemplate("dnd://characters/{id}", {
      list: async () => {
        const list = listCharacters(sheetsDir, "pt");
        return {
          resources: list.characters.map((ch) => ({
            uri: `dnd://characters/${encodeURIComponent(ch.id)}`,
            name: ch.name || ch.id,
            title: `${ch.name} (Nv.${ch.level})`,
            mimeType: "application/json",
          })),
        };
      },
    }),
    {
      title: "Ficha de Personagem por ID",
      description: "Dados completos, estatísticas derivadas e avisos de validação de uma ficha específica.",
      mimeType: "application/json",
    },
    async (uri, variables) => {
      const rawId = Array.isArray(variables.id)
        ? variables.id[0] || ""
        : String(variables.id || "");
      const id = decodeURIComponent(rawId);
      const data = getCharacter(sheetsDir, id, "pt");
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: "application/json",
            text: JSON.stringify(data, null, 2),
          },
        ],
      };
    }
  );

  return server;
}
