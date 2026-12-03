# Guia de Formatos JSON — Forja de Fichas (D&D 5e 2014)

Este documento explica como os arquivos da pasta `data/` funcionam, como criar seus próprios JSONs customizados em `data/homebrew/` (mesmo que não existam no 5etools) e qual é o formato final consumido pelo site.

---

## 1. Estrutura da pasta `data/`

```text
data/
├── FORMATOS_JSON.md   # Este guia
├── homebrew/          # ENTRADA: seus JSONs customizados (formato 5etools)
├── json/              # SAÍDA: dados normalizados (oficiais + homebrew)
└── js/                # SAÍDA: mesmos dados em window.DND_DATA[...] para rodar via file://
```

### Fluxo de atualização
- **Apenas mesclar homebrews (offline, rápido):**
  ```bash
  python3 scripts/fetch_5etools_data.py --homebrew
  ```
  Recarrega os JSONs oficiais já salvos em `data/json/`, remove homebrews antigos (`"homebrew": true`), processa tudo em `data/homebrew/*.json` e regera `data/json/` e `data/js/`.
- **Baixar novamente os dados oficiais de 2014 + mesclar homebrews (requer internet):**
  ```bash
  python3 scripts/fetch_5etools_data.py
  ```

> **Importante:** Nunca edite manualmente os arquivos de `data/json/` ou `data/js/`, pois eles são sobrescritos pelo script. Sempre coloque conteúdo novo em `data/homebrew/`.

---

## 2. Formato de Entrada (`data/homebrew/*.json`)

Qualquer arquivo `.json` salvo em `data/homebrew/` é lido pelo script. Um único arquivo pode conter uma ou várias categorias ao mesmo tempo (`race`, `class`, `subclass`, `background`, `feat`, `item`, `spell`, etc.).

> **Tags do 5etools:** Se você copiar textos do 5etools contendo `{@spell Fireball}`, `{@dice 2d6}`, `{@dc 14}`, `{@hit 5}`, etc., não precisa limpar manualmente — o script converte tudo para texto limpo automaticamente.

---

### 2.1. Raças e Sub-raças (`race` e `subrace`)

#### Raça simples ou base
```json
{
  "race": [
    {
      "name": "Meio-Dragão",
      "source": "MeuHB",
      "size": ["M"],
      "speed": 30,
      "darkvision": 60,
      "ability": [{ "str": 2, "cha": 1 }],
      "resist": ["fire"],
      "skillProficiencies": [{ "intimidation": true }],
      "languageProficiencies": [{ "common": true, "draconic": true, "anyStandard": 1 }],
      "entries": [
        { "name": "Sopro de Fogo", "entries": ["Você pode exalar fogo em um cone de 15 pés..."] }
      ]
    }
  ]
}
```

#### Opções importantes de `race`:
- **`ability`**:
  - Fixo: `[{ "dex": 2, "wis": 1 }]`
  - Escolha da própria raça: `[{ "cha": 2, "choose": { "from": ["str", "dex", "con", "int", "wis"], "count": 2, "amount": 1 } }]`
  - Flexível por padrão (regra Tasha `+2/+1` ou `+1/+1/+1`): `[]` (array vazio) ou omitido.
- **`speed`**: número inteiro em pés (`30`) ou objeto com modos extras: `{ "walk": 30, "fly": 30, "swim": 30, "climb": 20 }`.
- **`size`**: `["M"]` (Medium), `["S"]` (Small) ou `["S", "M"]`.
- **`skillProficiencies`**: lista de objetos, ex: `[{ "perception": true }]` ou `[{ "choose": { "from": ["stealth", "survival"], "count": 1 } }]` ou `[{ "any": 1 }]`.
- **`languageProficiencies`**: `[{ "common": true, "elvish": true, "anyStandard": 1 }]`.

#### Sub-raça (`subrace`)
Mescla automaticamente com a raça pai (`raceName` + `raceSource`):
```json
{
  "subrace": [
    {
      "name": "Sub-raça do Norte",
      "source": "MeuHB",
      "raceName": "Meio-Dragão",
      "raceSource": "MeuHB",
      "ability": [{ "con": 1 }],
      "darkvision": 120,
      "entries": [
        { "name": "Sangue Glacial", "entries": ["Resistência a dano de frio."] }
      ],
      "overwrite": { "ability": false }
    }
  ]
}
```
> Se `"overwrite": { "ability": true, "skillProficiencies": true, "languageProficiencies": true }` for usado, os campos da sub-raça substituem os da raça base em vez de somar.

---

### 2.2. Classes (`class` e `classFeature`)

```json
{
  "class": [
    {
      "name": "Espadachim Arcano",
      "source": "MeuHB",
      "hd": { "faces": 10 },
      "proficiency": ["dex", "int"],
      "spellcastingAbility": "int",
      "casterProgression": "1/2",
      "subclassTitle": "Ordem Arcana",
      "startingProficiencies": {
        "armor": ["light", "medium", "shield"],
        "weapons": ["simple", "martial"],
        "tools": ["one type of artisan's tools of your choice"],
        "skills": [
          {
            "choose": {
              "from": ["acrobatics", "arcana", "athletics", "insight", "perception"],
              "count": 2
            }
          }
        ]
      },
      "startingEquipment": {
        "default": [
          "(a) a rapier or (b) a longsword",
          "(a) scale mail or (b) leather armor",
          "(a) a dungeoneer's pack or (b) an explorer's pack",
          "A component pouch and two daggers"
        ]
      },
      "classFeatures": [
        "Lâmina Rúnica|Espadachim Arcano|MeuHB|1",
        "Conjuração|Espadachim Arcano|MeuHB|2",
        { "classFeature": "Ordem Arcana|Espadachim Arcano|MeuHB|3", "gainSubclassFeature": true },
        "Ability Score Improvement|Espadachim Arcano|MeuHB|4",
        "Ataque Extra|Espadachim Arcano|MeuHB|5"
      ],
      "classTableGroups": [
        {
          "colLabels": ["Cantrips Known", "Spells Known"],
          "rows": [
            [0, 0], [2, 2], [2, 3], [2, 3], [2, 4]
          ]
        }
      ]
    }
  ],
  "classFeature": [
    {
      "name": "Lâmina Rúnica",
      "className": "Espadachim Arcano",
      "classSource": "MeuHB",
      "level": 1,
      "entries": ["Texto completo da habilidade de nível 1..."]
    },
    {
      "name": "Ordem Arcana",
      "className": "Espadachim Arcano",
      "classSource": "MeuHB",
      "level": 3,
      "entries": ["No 3º nível você escolhe sua Ordem Arcana."]
    },
    {
      "name": "Ability Score Improvement",
      "className": "Espadachim Arcano",
      "classSource": "MeuHB",
      "level": 4,
      "entries": ["Aumente um atributo em +2, dois em +1 ou escolha um talento."]
    }
  ]
}
```

#### Detalhes importantes de `class`:
- **`proficiency`**: array com as 2 salvaguardas (ex.: `["str", "con"]`).
- **`casterProgression`**: `"full"`, `"1/2"`, `"1/3"`, `"artificer"`, `"pact"`, `"pact-1/3"` ou omitido/`null` para classes não conjuradoras.
- **`classFeatures`**:
  - O formato da referência é `"Nome da Feature|Nome da Classe|Source|Nível"`.
  - Marque **apenas** a feature do nível em que a subclasse é escolhida com `"gainSubclassFeature": true` (o site usa a primeira ocorrência para detectar o `subclassLevel`).
  - Features cujo nome contenha `"Ability Score Improvement"` definem automaticamente os níveis de **ASI / Talento** da classe!
- **`startingEquipment.default`**:
  - Use `(a) ... or (b) ...` (ou `(c)`) para gerar botões de escolha na Etapa 7 do site.
  - Frases como `any simple weapon`, `any martial weapon`, `any martial melee weapon`, `two simple weapons`, `two martial weapons` e `any other musical instrument` abrem automaticamente `<select>`s de escolha na interface.
- **`classTableGroups`**: colunas chamadas `"Cantrips Known"` e `"Spells Known"` alimentam automaticamente os limites de truques/magias conhecidos por nível (1 a 20).

---

### 2.3. Subclasses (`subclass` e `subclassFeature`)

Serve tanto para subclasses de uma **nova classe homebrew** quanto para adicionar uma subclasse a uma **classe oficial** (como `Fighter`, `Wizard`, `Rogue`, etc.).

```json
{
  "subclass": [
    {
      "name": "Cavaleiro do Eco",
      "shortName": "Echo",
      "source": "MeuHB",
      "className": "Fighter",
      "classSource": "PHB",
      "spellcastingAbility": null,
      "casterProgression": null,
      "subclassFeatures": [
        "Manifestar Eco|Fighter|PHB|Echo|MeuHB|3",
        "Avatar do Eco|Fighter|PHB|Echo|MeuHB|7"
      ]
    }
  ],
  "subclassFeature": [
    {
      "name": "Manifestar Eco",
      "className": "Fighter",
      "classSource": "PHB",
      "subclassShortName": "Echo",
      "subclassSource": "MeuHB",
      "level": 3,
      "entries": ["Você pode manifestar um eco translúcido de si mesmo..."]
    },
    {
      "name": "Avatar do Eco",
      "className": "Fighter",
      "classSource": "PHB",
      "subclassShortName": "Echo",
      "subclassSource": "MeuHB",
      "level": 7,
      "entries": ["Você pode transferir seus sentidos para o eco..."]
    }
  ]
}
```

#### Detalhes importantes de `subclass`:
- O formato da referência em `subclassFeatures` tem **6 partes** separadas por `|`:
  `"Nome da Feature|Nome da Classe|Source da Classe|shortName da Subclasse|Source da Subclasse|Nível"`.
- Se a subclasse conceder magias (como Eldritch Knight / Arcane Trickster / Profane Soul):
  - Defina `"spellcastingAbility": "int"` (ou `"wis"`/`"cha"`).
  - Defina `"casterProgression": "1/3"` (ou `"pact-1/3"`).
  - Opcionalmente informe `"cantripProgression": [0, 0, 2, ...]` e `"spellsKnownProgression": [0, 0, 3, ...]` (arrays de 20 posições).

---

### 2.4. Antecedentes (`background`)

```json
{
  "background": [
    {
      "name": "Caçador de Recompensas",
      "source": "MeuHB",
      "skillProficiencies": [{ "investigation": true, "survival": true }],
      "toolProficiencies": [{ "thieves' tools": true }, { "anyGamingSet": true }],
      "languageProficiencies": [{ "anyStandard": 1 }],
      "entries": [
        {
          "type": "list",
          "items": [
            {
              "type": "item",
              "name": "Equipment",
              "entry": "Algemas, capa escura, 15 gp"
            }
          ]
        },
        {
          "type": "entries",
          "name": "Feature: Rede de Informantes",
          "entries": ["Você conhece contatos no submundo de qualquer cidade grande."]
        }
      ]
    }
  ]
}
```
> O nome da característica narrativa deve começar com `"Feature: "` para ser extraído como habilidade do antecedente.

---

### 2.5. Talentos (`feat`)

```json
{
  "feat": [
    {
      "name": "Mestre das Lâminas Duplas",
      "source": "MeuHB",
      "prerequisite": [
        { "level": 4, "ability": [{ "dex": 13 }] }
      ],
      "ability": [{ "choose": { "from": ["str", "dex"], "amount": 1 } }],
      "entries": [
        "Você domina o combate com duas armas:",
        {
          "type": "list",
          "items": [
            "Aumente sua Força ou Destreza em 1, até o máximo de 20.",
            "Você ganha +1 na CA enquanto empunhar duas armas corpo-a-corpo."
          ]
        }
      ]
    }
  ]
}
```
> Se o talento for um **half-feat**, preencher `"ability"` faz o site exibir automaticamente o `<select>` para somar o `+1` na Etapa 3!

---

### 2.6. Itens (`item` e `baseitem`)

```json
{
  "item": [
    {
      "name": "Sabre Lunar",
      "source": "MeuHB",
      "type": "M",
      "weapon": true,
      "weaponCategory": "martial",
      "dmg1": "1d8",
      "dmgType": "S",
      "property": ["F", "L"],
      "weight": 2,
      "value": 3500,
      "rarity": "none"
    },
    {
      "name": "Cota de Escamas Reforçada",
      "source": "MeuHB",
      "type": "MA",
      "armor": true,
      "ac": 15,
      "stealth": true,
      "weight": 40,
      "value": 12000,
      "rarity": "none"
    }
  ]
}
```

#### Campos de `item`:
- **`rarity`**: mantenha `"none"` (ou `"unknown"` / omitido) para itens mundanos entrarem no catálogo do criador de fichas.
- **`value`**: valor em **peças de cobre (`cp`)** (`100` = `1 gp`, `10` = `1 sp`).
- **`type`**:
  - Armas: `"M"` (Melee Weapon), `"R"` (Ranged Weapon)
  - Armaduras/Escudos: `"LA"` (Light), `"MA"` (Medium), `"HA"` (Heavy), `"S"` (Shield)
  - Equipamentos: `"G"` (Adventuring Gear), `"AT"` (Artisan's Tools), `"GS"` (Gaming Set), `"INS"` (Musical Instrument), `"SCF"` (Spellcasting Focus), `"T"` (Tools), `"A"` (Ammo), `"AF"` (Firearm Ammo), `"P"` (Potion), `"MNT"` (Mount), `"VEH"` (Vehicle).

---

### 2.7. Magias (`spell`)

```json
{
  "spell": [
    {
      "name": "Lança Sombria",
      "source": "MeuHB",
      "level": 2,
      "school": "N",
      "time": [{ "number": 1, "unit": "action" }],
      "range": { "type": "point", "distance": { "type": "feet", "amount": 60 } },
      "components": { "v": true, "s": true, "m": "um fragmento de obsidiana" },
      "duration": [{ "type": "timed", "duration": { "type": "minute", "amount": 1 }, "concentration": true }],
      "meta": { "ritual": false },
      "classes": {
        "fromClassList": [
          { "name": "Warlock", "source": "PHB" },
          { "name": "Wizard", "source": "PHB" }
        ]
      },
      "entries": ["Você conjura uma lança de energia sombria..."],
      "entriesHigherLevel": [
        { "type": "entries", "name": "At Higher Levels", "entries": ["O dano aumenta em 1d8 por círculo acima do 2º."] }
      ]
    }
  ]
}
```

---

## 3. Formato Normalizado de Saída (`data/json/*.json`)

O script [fetch_5etools_data.py](file:///home/ianko/Documentos/Dnd/Criador%20de%20fichas/scripts/fetch_5etools_data.py) transforma os arquivos brutos do 5etools e de `data/homebrew/` no schema enxuto abaixo, usado pelo JavaScript do site (`js/rules.js`, `js/wizard.js`, `js/sheet.js`):

- **ID padrão**: `slug(name) + "__" + slug(source)` (ex.: `"human__phb"`, `"blood-hunter__bh2022"`).
- **Flag `"homebrew": true`**: adicionada em todo item vindo de `data/homebrew/*.json` para exibição do selo `HB` na interface e limpeza automática ao rodar `--homebrew`.

| Arquivo | Estrutura principal de cada objeto |
| :--- | :--- |
| `races.json` | `id`, `name`, `baseName`, `source`, `size`, `speed`, `speedText`, `ability`, `darkvision`, `skills` (`{fixed, choices}`), `languages` (`{fixed, choose}`), `resist`, `traits` (`[{name, text}]`) |
| `classes.json` | `id`, `name`, `source`, `hd`, `savingThrows`, `spellcastingAbility`, `casterProgression`, `armorProficiencies`, `weaponProficiencies`, `toolProficiencies`, `skillChoices`, `startingEquipment`, `subclassTitle`, `subclassLevel`, `asiLevels`, `featuresByLevel`, `tableData`, `subclasses` |
| `backgrounds.json` | `id`, `name`, `source`, `skills`, `tools`, `languageCount`, `languagesFixed`, `equipment`, `feature` (`{name, text}`) |
| `feats.json` | `id`, `name`, `source`, `prerequisite`, `ability` (`{options, amount}` ou `null`), `description` |
| `items.json` | `id`, `name`, `source`, `category` (`weapon`/`armor`/`gear`), `type`, `weight`, `value`, + campos específicos de arma (`dmg1`, `dmgType`, `properties`, `weaponCategory`, `range`) ou armadura (`armorType`, `ac`, `strength`, `stealth`) |
| `spells.json` | `id`, `name`, `source`, `level` (`0`–`9`), `school`, `time`, `range`, `components`, `duration`, `concentration`, `ritual`, `classes`, `description` |
| `meta.json` | `sources` (lista de códigos de livros presentes) e `counts` (totais por categoria) |

---

## 4. Tabelas de Códigos de Referência

### Atributos
`str` (Força) • `dex` (Destreza) • `con` (Constituição) • `int` (Inteligência) • `wis` (Sabedoria) • `cha` (Carisma)

### Escolas de Magia (`spell.school`)
`A` = Abjuration • `C` = Conjuration • `D` = Divination • `E` = Enchantment • `V` = Evocation • `I` = Illusion • `N` = Necromancy • `T` = Transmutation

### Tipos de Dano (`item.dmgType`)
`S` = Slashing • `P` = Piercing • `B` = Bludgeoning • `F` = Fire • `C` = Cold • `L` = Lightning • `A` = Acid • `T` = Thunder • `R` = Radiant • `N` = Necrotic • `O` = Force • `Y` = Psychic • `I` = Poison

### Propriedades de Armas (`item.property`)
`L` = Light • `F` = Finesse • `H` = Heavy • `2H` = Two-Handed • `V` = Versatile • `T` = Thrown • `A` = Ammunition • `LD` = Loading • `R` = Reach • `S` = Special
