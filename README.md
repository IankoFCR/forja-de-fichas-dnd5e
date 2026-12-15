# Forja de Fichas — D&D 5e (2014)

Criador de fichas de personagens para **D&D 5e (regras 2014)** construído com **React, Vite e TypeScript**, 100% *client-side* e compatível com hospedagem estática gratuita no **GitHub Pages**.

## Funcionalidades
- **Assistente em 10 etapas:** Conceito & Nível (1–20), Raça, Antecedente, Classe & Subclasse, Atributos & PV, Proficiências, Equipamento, Magias, Personalidade e Ficha Final.
- **Cálculos automáticos:** modificadores, bônus de proficiência, PV (Média ou Rolagem por nível), CA (armaduras, escudos e defesas sem armadura), salvaguardas, 18 perícias (incluindo Especialização e Versatilidade), ataques com armas, Maestria de Armas e espaços de magia / CD / bônus de ataque.
- **Métodos de atributos:** Point Buy (27 pts), Standard Array, Rolagem 4d6 (descarta menor) e Manual.
- **Bilíngue (PT-BR / EN) & Tema Claro/Escuro:** tradução de raças, classes, subclasses, antecedentes, talentos, itens e magias com alternância rápida no topo.
- **Dados do 5etools (2014) + Homebrews locais:** inclui livros oficiais de 2014, Blood Hunter (2022) & Gunslinger (Matthew Mercer) e raças/classes homebrew em `data/homebrew/`, com carregamento sob demanda para catálogos pesados.
- **Exportação e Persistência:** salvamento automático no `localStorage`, múltiplas fichas, Exportar/Importar JSON, Backup completo da biblioteca, Exportar Markdown (`.md` no formato Obsidian) e versão limpa para Impressão / PDF.

## Desenvolvimento e Build

Requisitos: Node.js 20+ e npm.

```bash
npm install
npm run dev       # Inicia servidor de desenvolvimento Vite
npm run typecheck # Verifica tipos TypeScript
npm test          # Executa a suíte de testes com Vitest
npm run build     # Gera os arquivos estáticos em dist/
npm run build:official # Gera build estático apenas com regras oficiais (sem homebrews)
```

## Build e Release Oficial (Regras 5e 2014)
Para gerar localmente a versão limpa contendo **apenas os livros oficiais de D&D 5e (2014)** (removendo Xyleff, Blood Hunter, Gunslinger e demais homebrews do bundle):

```bash
npm run build:official
```

- Por padrão, o build oficial usa `base: "./"` (caminhos relativos) para funcionar em qualquer subpasta ou servidor local. Caso queira outro caminho base, defina `VITE_BASE_PATH=/meu-caminho/ npm run build:official`.
- Para regenerar os JSONs em `data/json/` sem homebrews: `python3 scripts/fetch_5etools_data.py --homebrew --official-only`.
- Para publicar uma nova **GitHub Release** oficial automaticamente via `.github/workflows/release-official.yml`, crie e envie uma tag no padrão `official-vX.Y.Z` a partir da `main`:
  ```bash
  git tag official-v1.0.0
  git push origin official-v1.0.0
  ```

## Deploy (GitHub Pages)
O projeto está configurado com `base: "/forja-de-fichas-dnd5e/"` em `vite.config.ts` e workflow automático em `.github/workflows/deploy.yml` para publicar `dist/` no GitHub Pages a cada push na branch `main`.

## Adicionando novos Homebrews
Coloque arquivos `.json` no formato 5etools dentro de `data/homebrew/` (veja `data/FORMATOS_JSON.md`) e execute:
```bash
python3 scripts/fetch_5etools_data.py --homebrew
```

## Servidor MCP Local
O repositório inclui um servidor **Model Context Protocol (MCP)** local (`stdio`) em `mcp/` para criar, editar, validar, simular sessões e exportar fichas via assistentes de IA mantendo compatibilidade total com os arquivos `.json` do **Importar/Exportar JSON** da interface web.

Instalação e build rápidos:
```bash
cd mcp
npm install
npm run build
```

Consulte [mcp/README.md](mcp/README.md) para a lista completa de tools/resources e exemplos de configuração para **Antigravity**, **Claude Desktop** e **Cursor**.
