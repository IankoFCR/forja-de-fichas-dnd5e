# Servidor MCP Local — Forja de Fichas D&D 5e (2014)

Servidor **Model Context Protocol (MCP)** via transporte `stdio` para que assistentes de IA consultem o compêndio, criem, editem, validem, rolem dados/descansos e exportem fichas de personagens D&D 5e localmente — reutilizando exatamente as mesmas regras de cálculo (`src/domain/*`) e traduções (`src/i18n/*`) da aplicação web.

## Pré-requisitos

- **Node.js 20+** e **npm**

## Instalação, Build e Testes

```bash
cd mcp
npm install
npm run build
npm test
```

O comando `npm run build` gera `mcp/dist/index.js` (servidor `stdio`) e `mcp/dist/server.js`.
Para verificar tipos TypeScript:

```bash
cd mcp
npm run typecheck
```

## Variáveis de Ambiente

| Variável | Padrão | Descrição |
|---|---|---|
| `SHEETS_DIR` | `./fichas/` (na raiz do repo) | Pasta local onde as fichas `.json` (e `.md` exportados) são salvas e lidas. Ignorada no `.gitignore`. |
| `DND_DATA_DIR` | `./data/json/` | Pasta com os catálogos JSON gerados por `scripts/fetch_5etools_data.py`. |

## Configuração `stdio` em Clientes MCP

Substitua `/CAMINHO/ABSOLUTO/para/forja-de-fichas-dnd5e` pelo caminho local do repositório (e opcionalmente ajuste `SHEETS_DIR`).

### Antigravity (`mcp_config.json`)

```json
{
  "mcpServers": {
    "forja-dnd5e": {
      "command": "node",
      "args": [
        "/CAMINHO/ABSOLUTO/para/forja-de-fichas-dnd5e/mcp/dist/index.js"
      ],
      "env": {
        "SHEETS_DIR": "/CAMINHO/ABSOLUTO/para/forja-de-fichas-dnd5e/fichas"
      }
    }
  }
}
```

### Claude Desktop (`claude_desktop_config.json`)

```json
{
  "mcpServers": {
    "forja-dnd5e": {
      "command": "node",
      "args": [
        "/CAMINHO/ABSOLUTO/para/forja-de-fichas-dnd5e/mcp/dist/index.js"
      ],
      "env": {
        "SHEETS_DIR": "/CAMINHO/ABSOLUTO/para/forja-de-fichas-dnd5e/fichas"
      }
    }
  }
}
```

### Cursor (`.cursor/mcp.json`)

```json
{
  "mcpServers": {
    "forja-dnd5e": {
      "command": "node",
      "args": [
        "/CAMINHO/ABSOLUTO/para/forja-de-fichas-dnd5e/mcp/dist/index.js"
      ],
      "env": {
        "SHEETS_DIR": "/CAMINHO/ABSOLUTO/para/forja-de-fichas-dnd5e/fichas"
      }
    }
  }
}
```

## Tools Disponíveis (16)

### Compêndio
- `list_sources` — lista livros oficiais e fontes homebrew disponíveis e contagens do catálogo.
- `search_compendium` — busca raças, classes, subclasses, antecedentes, talentos, itens e magias com filtros (`query` em PT-BR/EN, `source`, `spellLevel`, `className`, `category`, `rarity`, `lang`).
- `get_compendium_entry` — retorna detalhes completos de um item do compêndio por `type` e `id` (incluindo grupos de escolhas de classe e subclasse).

### Gerenciamento de Fichas (CRUD em `SHEETS_DIR`)
- `list_characters` — lista todas as fichas `.json` válidas na pasta local.
- `get_character` — carrega ficha completa, estatísticas derivadas (`computeDerived`), resumo e `warnings` de validação.
- `create_character` — cria e normaliza uma nova ficha (`<id>.json`, `schemaVersion: 1`).
- `update_character` — atualiza incrementalmente atributos, classes/multiclasse, perícias, ASI/talentos, equipamentos, moedas, magias, notas e overrides.
- `delete_character` — remove o `.json` local da ficha pelo `id`.

### Rolagens e Cálculos
- `roll_abilities` — rola conjunto `4d6` descarta o menor (`roll4d6DropLowest`) e opcionalmente aplica à ficha.
- `roll_hp` — rola dados de vida por nível (incluindo multiclasse) e opcionalmente persiste `hpRolls`.
- `roll_wealth` — rola riqueza inicial (`starting`) ou de níveis altos (`higher_level`) e opcionalmente soma a `currency.gp`.
- `calculate_character` — recalcula todas as estatísticas derivadas e `warnings` sem salvar em disco.

### Modo Jogo (Sessão & Rolagens)
- `roll_check` — rola perícia, salvaguarda, teste de atributo, iniciativa, ataque/dano de arma, ataque mágico ou expressão de dano customizada (com suporte a `normal` / `advantage` / `disadvantage`).
- `update_session` — aplica dano (absorvendo PV temporários primeiro), cura, ajuste de PV/PV temporários, testes contra morte e gasto/restauração de espaços de magia ou pacto.
- `apply_rest` — aplica Descanso Curto (`short`, gastando Dados de Vida e restaurando espaços de Pacto) ou Descanso Longo (`long`, restaurando PV, espaços e metade dos Dados de Vida).

### Exportação
- `export_character_markdown` — gera a ficha em Markdown compatível com Obsidian (`buildCharacterMarkdown`) com opção de salvar em disco (`<slug-nome>.md`).

## Resources Disponíveis (3)

- `dnd://meta/sources` — fontes e contagens do compêndio (`application/json`).
- `dnd://characters` — lista resumida das fichas em `SHEETS_DIR` (`application/json`).
- `dnd://characters/{id}` — ficha completa, estatísticas derivadas e `warnings` por ID (`application/json`).

## Interoperabilidade Web ↔ MCP e Homebrews

- **MCP → Web:** qualquer `<id>.json` salvo em `SHEETS_DIR` usa o mesmo formato de `exportSingleCharacter` (`schemaVersion: 1`) e pode ser importado diretamente na interface web via **Importar JSON**.
- **Web → MCP:** arquivos `.json` exportados da interface web via **Exportar JSON** podem ser colocados em `SHEETS_DIR` (com qualquer nome de arquivo `.json`); o servidor localiza a ficha pelo `id` interno, permite edição e exporta para `.md` sem perda de dados.
- **Homebrews:** como o servidor lê `data/json/*.json` dinamicamente em tempo de execução, basta atualizar o catálogo com `python3 scripts/fetch_5etools_data.py --homebrew` e reiniciar o servidor MCP.
