# Forja de Fichas — D&D 5e (2014)

Criador de fichas de personagens para **D&D 5e (regras 2014)** construído em **HTML, CSS e JavaScript puros** (sem dependências ou etapa de build), funcionando tanto diretamente via `file://` quanto em qualquer servidor estático ou GitHub Pages.

## Funcionalidades
- **Assistente em 10 etapas:** Conceito & Nível (1–20), Raça, Classe & Subclasse, Antecedente, Atributos & PV, Proficiências, Equipamento, Magias, Personalidade e Ficha Final.
- **Cálculos automáticos:** modificadores, bônus de proficiência, PV (Média ou Rolagem por nível), CA (armaduras, escudos e defesas sem armadura), salvaguardas, 18 perícias (incluindo Especialização e Versatilidade), ataques com armas e espaços de magia / CD / bônus de ataque.
- **Métodos de atributos:** Point Buy (27 pts), Standard Array, Rolagem 4d6 (descarta menor) e Manual.
- **Bilíngue (PT-BR / EN):** tradução de raças, classes, subclasses, antecedentes e descrições do PHB com botão rápido no topo.
- **Dados do 5etools (2014) + Homebrews locais:** inclui livros oficiais de 2014, Blood Hunter (2022) & Gunslinger (Matthew Mercer) e raças/classes homebrew em `data/homebrew/`.
- **Exportação e Persistência:** salvamento automático no `localStorage`, múltiplas fichas, Exportar/Importar JSON, Exportar Markdown (`.md` no formato Obsidian) e versão limpa para Impressão / PDF.

## Como usar
Abra o arquivo `index.html` diretamente no navegador ou inicie um servidor local:
```bash
python3 -m http.server 8000
```

## Adicionando novos Homebrews
Coloque arquivos `.json` no formato 5etools dentro de `data/homebrew/` (veja `data/FORMATOS_JSON.md`) e execute:
```bash
python3 scripts/fetch_5etools_data.py --homebrew
```
