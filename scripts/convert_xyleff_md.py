#!/usr/bin/env python3
"""Convert Xyleff Sualky Markdown files in Racas/ and Classes/ into 5etools homebrew JSONs."""

import json
import re
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
RACAS_DIR = ROOT_DIR / "Racas"
CLASSES_DIR = ROOT_DIR / "Classes"
OUT_DIR = ROOT_DIR / "data" / "homebrew"

SOURCE = "Xyleff"

ABILITY_PT_MAP = {
    "força": "str",
    "forca": "str",
    "destreza": "dex",
    "constituição": "con",
    "constituicao": "con",
    "inteligência": "int",
    "inteligencia": "int",
    "sabedoria": "wis",
    "carisma": "cha",
}

SKILL_PT_MAP = {
    "acrobacia": "acrobatics",
    "adestrar animais": "animal handling",
    "lidar com animais": "animal handling",
    "arcanismo": "arcana",
    "atletismo": "athletics",
    "atuação": "performance",
    "atuacao": "performance",
    "enganação": "deception",
    "enganacao": "deception",
    "furtividade": "stealth",
    "história": "history",
    "historia": "history",
    "intimidação": "intimidation",
    "intimidacao": "intimidation",
    "intuição": "insight",
    "intuicao": "insight",
    "investigação": "investigation",
    "investigacao": "investigation",
    "medicina": "medicine",
    "natureza": "nature",
    "percepção": "perception",
    "percepcao": "perception",
    "persuasão": "persuasion",
    "persuasao": "persuasion",
    "prestidigitação": "sleight of hand",
    "prestidigitacao": "sleight of hand",
    "religião": "religion",
    "religiao": "religion",
    "sobrevivência": "survival",
    "sobrevivencia": "survival",
}

COUNT_WORDS = {
    "uma": 1, "um": 1, "duas": 2, "dois": 2, "três": 3, "tres": 3, "quatro": 4, "cinco": 5
}


def strip_frontmatter(text: str):
    m = re.match(r"^---\n(.*?)\n---\n", text, re.S)
    if not m:
        return {}, text
    return m.group(1), text[m.end():]


def clean_md(text: str) -> str:
    if not text:
        return ""
    # Obsidian links: [[Page#Section|Display]] -> Display, [[Page|Display]] -> Display, [[Page]] -> Page
    text = re.sub(r"\[\[[^|\]]+\|([^\]]+)\]\]", r"\1", text)
    text = re.sub(r"\[\[([^\]]+)\]\]", lambda m: m.group(1).split("#")[-1], text)
    # Remove Obsidian callout prefixes like > [!quote] Title
    lines = []
    for line in text.splitlines():
        line = re.sub(r"^>\s*\[![^\]]+\]\s*", "", line)
        line = re.sub(r"^>\s?", "", line)
        lines.append(line)
    text = "\n".join(lines)
    # Strip bold/italic/code markers lightly for clean readable text
    text = text.replace("**", "").replace("`", "")
    # Clean single *italic* carefully (not bullets starting with *)
    text = re.sub(r"(?<!\s)\*([^*\n]+)\*", r"\1", text)
    text = re.sub(r"\*([^*\n]+)\*", r"\1", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def split_sections(body: str, level_prefix: str = "## "):
    """Split markdown body into ordered list of (heading, content)."""
    sections = []
    cur_h = ""
    cur_lines = []
    for line in body.splitlines():
        if line.startswith(level_prefix):
            if cur_h or cur_lines:
                sections.append((cur_h, "\n".join(cur_lines).strip()))
            cur_h = line[len(level_prefix):].strip()
            cur_lines = []
        else:
            cur_lines.append(line)
    if cur_h or cur_lines:
        sections.append((cur_h, "\n".join(cur_lines).strip()))
    return sections


def parse_level_num(text: str):
    m = re.search(r"(\d+)\s*[ºo°]?", text)
    return int(m.group(1)) if m else None


# --- RACES CONVERTER ---
def convert_races():
    races_out = []
    subraces_out = []

    race_configs = {
        "Geminar": {
            "ability": [{"choose": {"from": ["str", "dex", "int", "wis"], "count": 1, "amount": 2}}],
            "darkvision": 0,
            "languages": [{"common": True, "anyStandard": 1}],
            "resist": [],
        },
        "Gênio": {
            "ability": [{"cha": 2, "con": 1}],
            "darkvision": 60,
            "languages": [{"common": True, "anyStandard": 1}],
            "resist": [],
        },
        "Omnimorfo": {
            "ability": [{"con": 2, "str": 1}],
            "darkvision": 0,
            "languages": [{"common": True, "anyStandard": 1}],
            "resist": [],
        },
        "Petralith": {
            "ability": [{"str": 2, "con": 1}],
            "darkvision": 0,
            "languages": [{"common": True, "anyStandard": 1}],
            "resist": [],
        },
    }

    for path in sorted(RACAS_DIR.glob("*.md")):
        raw = path.read_text(encoding="utf-8")
        _fm, body = strip_frontmatter(raw)
        name = path.stem
        cfg = race_configs.get(name, {
            "ability": [],
            "darkvision": 0,
            "languages": [{"common": True, "anyStandard": 1}],
            "resist": [],
        })

        h2_sections = split_sections(body, "## ")
        entries = []
        subrace_blocks = []

        for h2, content in h2_sections:
            low = h2.lower()
            if not h2 or "origem" in low or "cultura" in low or "nomes" in low:
                continue
            if "sub-raças" in low or "sub-racas" in low:
                for sub_h, sub_c in split_sections(content, "### "):
                    if sub_h:
                        subrace_blocks.append((sub_h, sub_c))
                continue

            # Check if section has ### subsections (like Prisão dos Gênios, Corpo Geológico, Características Compartilhadas)
            sub_secs = split_sections(content, "### ")
            if len(sub_secs) > 1 or (len(sub_secs) == 1 and sub_secs[0][0]):
                for sh, sc in sub_secs:
                    title = sh or h2
                    cleaned = clean_md(sc)
                    if cleaned:
                        entries.append({"type": "entries", "name": title, "entries": [cleaned]})
            else:
                cleaned = clean_md(content)
                if cleaned:
                    entries.append({"type": "entries", "name": h2, "entries": [cleaned]})

        race_obj = {
            "name": name,
            "source": SOURCE,
            "size": ["M"],
            "speed": 30,
            "ability": cfg["ability"],
            "languageProficiencies": cfg["languages"],
            "entries": entries,
        }
        if cfg["darkvision"]:
            race_obj["darkvision"] = cfg["darkvision"]
        if cfg["resist"]:
            race_obj["resist"] = cfg["resist"]

        races_out.append(race_obj)

        for sr_name, sr_content in subrace_blocks:
            sr_obj = {
                "name": sr_name,
                "source": SOURCE,
                "raceName": name,
                "raceSource": SOURCE,
                "entries": [{"type": "entries", "name": sr_name, "entries": [clean_md(sr_content)]}],
            }
            if sr_name == "Aromorfo":
                sr_obj["speed"] = {"walk": 30, "fly": 15}
            subraces_out.append(sr_obj)

    return {"race": races_out, "subrace": subraces_out}


# --- CLASSES CONVERTER ---
CLASS_SPELL_CONFIG = {
    "Runomante": {"ability": "int", "progression": "full"},
    "Invocador": {"ability": "int", "progression": "artificer"},
    "Mártir": {"ability": "cha", "progression": "artificer"},
    "Xamã": {"ability": "wis", "progression": "pact"},
}

SUBCLASS_SPELL_CONFIG = {
    ("Forjador", "Forja Arcana"): {"ability": "int", "progression": "1/3"},
}

ARCHETYPE_TITLES = {
    "Aventureiro": "Gênero da História",
    "Cozinheiro": "Arquétipo do Cozinheiro",
    "Curandeiro": "Doutorado em Medicina",
    "Forjador": "Arquétipo de Forjador",
    "Infiltrador": "Arquétipo do Infiltrador",
    "Invocador": "Especialidade de Invocação",
    "Lutador": "Estilo de Luta",
    "Mártir": "Fardo de Mártir",
    "Runomante": "Arquétipo de Runomante",
    "Shinobi": "Tradição do Clã",
    "Xamã": "Guia Espiritual",
}


def parse_saving_throws(line: str):
    low = line.lower()
    if "escolha dois" in low or "quaisquer" in low:
        return ["str", "dex"]
    saves = []
    for pt, key in ABILITY_PT_MAP.items():
        if re.search(rf"\b{pt}\b", low) and key not in saves:
            saves.append(key)
    return saves


def parse_skill_choices(line: str):
    low = line.lower()
    count = 2
    for word, num in COUNT_WORDS.items():
        if re.search(rf"\b{word}\b", low):
            count = num
            break
    if "quaisquer" in low or "qualquer" in low:
        return [{"any": count}]
    found = []
    for pt, en in SKILL_PT_MAP.items():
        if pt in low and en not in found:
            found.append(en)
    if not found:
        return [{"any": count}]
    return [{"choose": {"from": found, "count": count}}]


def parse_starting_equipment(line: str):
    txt = clean_md(line)
    # Strip trailing Riqueza part
    txt = re.split(r"(?:^|[.;])\s*Riqueza[^:]*:", txt, flags=re.I)[0].strip()
    parts = [p.strip(" .;:") for p in txt.split(";") if p.strip(" .;:")]
    return parts


def parse_class_table(body: str):
    m = re.search(r"(\| *Nível *\|[^\n]+\n\|[^\n]+\n(?:\|[^\n]+\n)+)", body)
    if not m:
        return [], {}, [], None
    lines = [l.strip() for l in m.group(1).strip().splitlines()]
    headers = [clean_md(h).strip().lower() for h in lines[0].strip("|").split("|")]
    rows = lines[2:]

    feat_col = next((i for i, h in enumerate(headers) if "caracter" in h), 2)
    cantrip_col = next((i for i, h in enumerate(headers) if "truque" in h), None)
    spells_col = next((i for i, h in enumerate(headers) if "magias conhecidas" in h or "magias preparadas" in h), None)

    asi_levels = []
    cantrips = []
    spells_known = []
    table_features = {}

    for idx, r in enumerate(rows, start=1):
        cells = [clean_md(c).strip() for c in r.strip("|").split("|")]
        lvl = parse_level_num(cells[0]) or idx
        if feat_col < len(cells):
            fcell = cells[feat_col]
            if "incremento no valor de habilidade" in fcell.lower():
                asi_levels.append(lvl)
            # Extract feature names from row
            names = [x.strip() for x in fcell.split(",") if x.strip() and x.strip() not in ("—", "-")]
            table_features[lvl] = names
        if cantrip_col is not None and cantrip_col < len(cells):
            val = cells[cantrip_col]
            cantrips.append(int(val) if val.isdigit() else 0)
        if spells_col is not None and spells_col < len(cells):
            val = cells[spells_col]
            spells_known.append(int(val) if val.isdigit() else 0)

    table_data = {}
    if cantrips:
        table_data["cantripsKnown"] = cantrips
    if spells_known:
        table_data["spellsKnown"] = spells_known

    return asi_levels, table_data, table_features


def extract_class_features(cls_name: str, body: str, asi_levels: list, subclass_level: int):
    """Extract all level-associated class features + supplementary catalogs."""
    features = {}  # (lvl, name) -> text

    # Split H2 sections
    h2_sections = split_sections(body, "## ")
    extra_catalogs = []

    for h2, content in h2_sections:
        low_h2 = h2.lower()
        if any(k in low_h2 for k in ("catálogo", "catalogo", "runas de modificação", "conjurações herbáceas", "invocações ancestrais")):
            extra_catalogs.append((h2, clean_md(content)))
            continue
        if "características de classe" not in low_h2 and "caracteristicas de classe" not in low_h2:
            continue

        # Parse H3 blocks inside Características de Classe
        for h3, h3_content in split_sections(content, "### "):
            if not h3:
                continue
            low_h3 = h3.lower()
            if "pontos de vida" in low_h3 or "proficiências" in low_h3 or "equipamento inicial" in low_h3:
                continue

            if "progressão de níveis" in low_h3 or "progressao de niveis" in low_h3:
                # Parse bulleted level features: - **Name (Nº Nível):** text
                cur_name = None
                cur_lvl = None
                cur_lines = []
                for line in h3_content.splitlines():
                    bm = re.match(r"^-\s+\*\*([^(]+)\((\d+)[ºo°]?\s*Nível\)\s*:?\*\*:?\s*(.*)$", line.strip(), re.I)
                    if bm:
                        if cur_name and cur_lvl:
                            features[(cur_lvl, cur_name)] = clean_md("\n".join(cur_lines))
                        cur_name = clean_md(bm.group(1)).strip(" :")
                        cur_lvl = int(bm.group(2))
                        cur_lines = [bm.group(3)] if bm.group(3) else []
                    elif cur_name:
                        cur_lines.append(line)
                if cur_name and cur_lvl:
                    features[(cur_lvl, cur_name)] = clean_md("\n".join(cur_lines))
                continue

            # Regular H3 feature, possibly with (Nº Nível)
            lm = re.search(r"\((\d+)[ºo°]?\s*Nível\)", h3, re.I)
            lvl = int(lm.group(1)) if lm else 1
            clean_name = re.sub(r"\s*\(\d+[ºo°]?\s*Nível\)", "", h3, flags=re.I).strip()
            text = clean_md(h3_content)
            if (lvl, clean_name) in features:
                features[(lvl, clean_name)] += "\n\n" + text
            else:
                features[(lvl, clean_name)] = text

    # Attach extra catalogs as level 1 or level 2 reference features
    for cat_title, cat_text in extra_catalogs:
        if cat_text:
            features[(2 if "runas" in cat_title.lower() or "mutações" in cat_title.lower() or "narrativos" in cat_title.lower() else 1, cat_title)] = cat_text

    # Add standard ASI features for each asi_level
    for lvl in asi_levels:
        features[(lvl, "Ability Score Improvement")] = (
            "Você pode aumentar um valor de habilidade em +2, dois valores de habilidade em +1 (máximo 20), "
            "ou escolher um Talento (Feat)."
        )

    # Ensure subclass unlock slot feature exists at subclass_level
    arch_title = ARCHETYPE_TITLES.get(cls_name, "Arquétipo")
    has_sc_slot = any(l == subclass_level and (arch_title.lower() in n.lower() or "arquétipo" in n.lower() or "tradiç" in n.lower() or "guia" in n.lower() or "fardo" in n.lower() or "gênero" in n.lower() or "doutorado" in n.lower() or "especialidade" in n.lower() or "estilo" in n.lower()) for (l, n) in features)
    if not has_sc_slot:
        features[(subclass_level, arch_title)] = f"No {subclass_level}º nível, você escolhe sua especialização ({arch_title})."

    # Build refs and classFeature entries
    refs = []
    cf_objs = []
    seen_sc_slot = False
    for (lvl, fname) in sorted(features.keys(), key=lambda x: (x[0], x[1])):
        ref_str = f"{fname}|{cls_name}|{SOURCE}|{lvl}"
        is_sc = (
            not seen_sc_slot
            and lvl == subclass_level
            and fname != "Ability Score Improvement"
            and (
                arch_title.lower() in fname.lower()
                or any(k in fname.lower() for k in ("arquétipo", "tradiç", "guia", "fardo", "gênero", "doutorado", "especialidade", "estilo de luta"))
            )
        )
        if is_sc:
            seen_sc_slot = True
            refs.append({"classFeature": ref_str, "gainSubclassFeature": True})
        else:
            refs.append(ref_str)

        cf_objs.append({
            "name": fname,
            "className": cls_name,
            "classSource": SOURCE,
            "level": lvl,
            "entries": [features[(lvl, fname)]] if features[(lvl, fname)] else ["Consulte a descrição da classe."],
        })

    return refs, cf_objs


def extract_subclasses(cls_name: str, body: str):
    subclasses = []
    scf_objs = []
    min_sc_level = None

    h2_sections = split_sections(body, "## ")
    for h2, content in h2_sections:
        if not any(k in h2.lower() for k in ("arquétipo", "tradiç", "guia", "fardo", "especialidade", "doutorado", "gênero")):
            continue

        for sc_h3, sc_content in split_sections(content, "### "):
            if not sc_h3:
                continue
            sc_name = clean_md(re.sub(r"\*\([^)]+\)\*", "", sc_h3)).strip()
            short_name = sc_name

            # Parse features inside sc_content (bullets `- **Name (Nº Nível):** ...` or `- **Name:** ...`)
            feats = []
            cur_fname = None
            cur_lvl = None
            cur_lines = []

            def flush_feat():
                nonlocal cur_fname, cur_lvl, cur_lines
                if cur_fname:
                    lvl = cur_lvl or 3
                    feats.append((lvl, cur_fname, clean_md("\n".join(cur_lines))))
                cur_fname = None
                cur_lvl = None
                cur_lines = []

            for line in sc_content.splitlines():
                bm_lvl = re.match(r"^-\s+\*\*([^*]+?)\s*\((\d+)[ºo°]?\s*Nível[^)]*\)\s*:?\*\*:?\s*(.*)$", line.strip(), re.I)
                bm_plain = re.match(r"^-\s+\*\*([^*:]+?)\s*:?\*\*:?\s*(.*)$", line.strip())
                if bm_lvl:
                    flush_feat()
                    cur_fname = clean_md(bm_lvl.group(1)).strip(" :")
                    cur_lvl = int(bm_lvl.group(2))
                    cur_lines = [bm_lvl.group(3)] if bm_lvl.group(3) else []
                elif bm_plain and not line.strip().startswith("- **Resumo"):
                    # Could be Magias Expandidas or sub-bullet; keep as feature at level 3 if top-level bullet
                    flush_feat()
                    cur_fname = clean_md(bm_plain.group(1)).strip(" :")
                    cur_lvl = 3
                    cur_lines = [bm_plain.group(2)] if bm_plain.group(2) else []
                elif cur_fname:
                    cur_lines.append(line)
            flush_feat()

            # Fallback if archetype used prose/tables instead of standard bullets
            if not feats and sc_content.strip():
                feats.append((3, sc_name, clean_md(sc_content)))

            refs = []
            for lvl, fname, ftext in feats:
                if min_sc_level is None or lvl < min_sc_level:
                    min_sc_level = lvl
                refs.append(f"{fname}|{cls_name}|{SOURCE}|{short_name}|{SOURCE}|{lvl}")
                scf_objs.append({
                    "name": fname,
                    "className": cls_name,
                    "classSource": SOURCE,
                    "subclassShortName": short_name,
                    "subclassSource": SOURCE,
                    "level": lvl,
                    "entries": [ftext] if ftext else [fname],
                })

            sc_obj = {
                "name": sc_name,
                "shortName": short_name,
                "source": SOURCE,
                "className": cls_name,
                "classSource": SOURCE,
                "subclassFeatures": refs,
            }
            sp_cfg = SUBCLASS_SPELL_CONFIG.get((cls_name, sc_name))
            if sp_cfg:
                sc_obj["spellcastingAbility"] = sp_cfg["ability"]
                sc_obj["casterProgression"] = sp_cfg["progression"]

            subclasses.append(sc_obj)

    return subclasses, scf_objs, (min_sc_level or 3)


def convert_classes():
    classes_out = []
    subclasses_out = []
    cf_out = []
    scf_out = []

    for path in sorted(CLASSES_DIR.glob("*.md")):
        raw = path.read_text(encoding="utf-8")
        fm_txt, body = strip_frontmatter(raw)
        cls_name = path.stem

        # HD
        hd_m = re.search(r"dado_de_vida:\s*1?d(\d+)", fm_txt) or re.search(r"Dado de Vida:\*\*\s*1?d(\d+)", body)
        hd_faces = int(hd_m.group(1)) if hd_m else 8

        # Extract proficiencies lines
        armor_line = ""
        weapon_line = ""
        tool_line = ""
        save_line = ""
        skill_line = ""
        equip_lines = []

        in_equip = False
        for line in body.splitlines():
            st = line.strip()
            if st.startswith("- **Armaduras:**"):
                armor_line = st.split(":**", 1)[1].strip()
            elif st.startswith("- **Armas:**"):
                weapon_line = st.split(":**", 1)[1].strip()
            elif st.startswith("- **Ferramentas:**"):
                tool_line = st.split(":**", 1)[1].strip()
            elif st.startswith("- **Testes de Resistência:**"):
                save_line = st.split(":**", 1)[1].strip()
            elif st.startswith("- **Perícias:**"):
                skill_line = st.split(":**", 1)[1].strip()
            elif st.startswith("- **Equipamento Inicial:**"):
                equip_lines.extend(parse_starting_equipment(st.split(":**", 1)[1]))
            elif st.startswith("### Equipamento Inicial"):
                in_equip = True
                continue
            elif in_equip:
                if st.startswith("---") or st.startswith("###"):
                    in_equip = False
                elif st.startswith("- ") and "riqueza" not in st.lower():
                    equip_lines.append(clean_md(st[2:].strip()))

        saves = parse_saving_throws(save_line)
        skills = parse_skill_choices(skill_line)

        armor_profs = [] if "nenhuma" in armor_line.lower()[:12] else [clean_md(armor_line)] if armor_line else []
        weapon_profs = [clean_md(weapon_line)] if weapon_line else []
        tool_profs = [] if not tool_line or "nenhuma" in tool_line.lower()[:12] else [clean_md(tool_line)]

        asi_levels, table_data, _tbl_feats = parse_class_table(body)
        subclasses, scf_objs, sc_lvl = extract_subclasses(cls_name, body)
        cf_refs, cf_objs = extract_class_features(cls_name, body, asi_levels, sc_lvl)

        cls_obj = {
            "name": cls_name,
            "source": SOURCE,
            "hd": {"faces": hd_faces},
            "proficiency": saves,
            "subclassTitle": ARCHETYPE_TITLES.get(cls_name, "Arquétipo"),
            "startingProficiencies": {
                "armor": armor_profs,
                "weapons": weapon_profs,
                "tools": tool_profs,
                "skills": skills,
            },
            "startingEquipment": {
                "default": equip_lines,
            },
            "classFeatures": cf_refs,
        }

        sp_cfg = CLASS_SPELL_CONFIG.get(cls_name)
        if sp_cfg:
            cls_obj["spellcastingAbility"] = sp_cfg["ability"]
            cls_obj["casterProgression"] = sp_cfg["progression"]

        if table_data:
            cols = []
            num_rows = 20
            row_cols = []
            if "cantripsKnown" in table_data:
                cols.append("Cantrips Known")
                row_cols.append(table_data["cantripsKnown"])
            if "spellsKnown" in table_data:
                cols.append("Spells Known")
                row_cols.append(table_data["spellsKnown"])
            rows = []
            for i in range(num_rows):
                rows.append([rc[i] if i < len(rc) else 0 for rc in row_cols])
            cls_obj["classTableGroups"] = [{"colLabels": cols, "rows": rows}]

        classes_out.append(cls_obj)
        subclasses_out.extend(subclasses)
        cf_out.extend(cf_objs)
        scf_out.extend(scf_objs)

    return {
        "class": classes_out,
        "subclass": subclasses_out,
        "classFeature": cf_out,
        "subclassFeature": scf_out,
    }


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    racas_data = convert_races()
    classes_data = convert_classes()

    racas_path = OUT_DIR / "xyleff-racas.json"
    classes_path = OUT_DIR / "xyleff-classes.json"

    racas_path.write_text(json.dumps(racas_data, ensure_ascii=False, indent=2), encoding="utf-8")
    classes_path.write_text(json.dumps(classes_data, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"Saved {racas_path.name}: {len(racas_data['race'])} races, {len(racas_data['subrace'])} subraces")
    print(
        f"Saved {classes_path.name}: {len(classes_data['class'])} classes, "
        f"{len(classes_data['subclass'])} subclasses, "
        f"{len(classes_data['classFeature'])} classFeatures, "
        f"{len(classes_data['subclassFeature'])} subclassFeatures"
    )


if __name__ == "__main__":
    main()
