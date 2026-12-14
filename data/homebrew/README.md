# Como adicionar Homebrews (formato 5etools JSON)

Você pode adicionar qualquer classe, subclasse, raça, antecedente, talento (feat), item ou magia em formato JSON do **5etools** (por exemplo, arquivos do repositório [TheGiddyLimit/homebrew](https://github.com/TheGiddyLimit/homebrew)) colocando o arquivo `.json` aqui dentro da pasta `data/homebrew/`.

## Arquivos já incluídos
- `blood-hunter-2022.json` — Classe **Blood Hunter (2022)** de Matthew Mercer + 4 subclasses (*Order of the Ghostslayer*, *Order of the Lycan*, *Order of the Mutant*, *Order of the Profane Soul*).
- `fighter-gunslinger.json` — Subclasse de Fighter **Gunslinger** de Matthew Mercer + talento *Firearm Specialist* e armas de fogo.
- `kp-ratfolk.json` — Raça **Ratfolk** (Kobold Press — *Midgard Heroes Handbook* / *Tome of Heroes*).
- `dmtuz-amphibian.json` — Raça **Amphibian / Axalote** (DM Tuz) com as sub-raças *Axylotl (Axalote)*, *Brekkek* e *Salamander (Salamandra)*.

## Passos para adicionar um novo Homebrew
1. Baixe o arquivo `.json` no formato 5etools e salve nesta pasta (`data/homebrew/meu-homebrew.json`).
2. Na raiz do projeto, execute no terminal (não precisa de internet):
   ```bash
   python3 scripts/fetch_5etools_data.py --homebrew
   ```
3. Recarregue o `index.html` no navegador.

> **Dica:** Para remover um homebrew, basta apagar o `.json` correspondente desta pasta e rodar novamente `python3 scripts/fetch_5etools_data.py --homebrew`.
