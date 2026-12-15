#!/usr/bin/env python3
"""Fetch and normalize official D&D 5e (2014) data from 5etools-mirror-3/5etools-2014-src."""

import argparse
import copy
import json
import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

BASE_URL = "https://raw.githubusercontent.com/5etools-mirror-3/5etools-2014-src/main/data/"

ROOT_DIR = Path(__file__).resolve().parent.parent
JSON_OUT_DIR = ROOT_DIR / "data" / "json"
HOMEBREW_DIR = ROOT_DIR / "data" / "homebrew"

# Official 2014 WotC books/adventures/supplements to allow (explicit allowlist + prefix exclusion)
OFFICIAL_2014_SOURCES = {
    "PHB", "DMG", "MM", "SCAG", "EEPC", "VGM", "XGE", "MTF", "GGR", "AI",
    "ERLW", "EGW", "MOT", "IDRotF", "TCE", "VRGR", "WBtW", "FTD", "SCC",
    "MPMM", "AAG", "BAM", "DSotDQ", "BGG", "PaBTSO", "SatO", "BMT", "LLK",
    "DoIP", "LMoP", "CoS", "ToA", "OotA", "SKT", "RoT", "HotDQ", "PotA",
    "WDH", "WDMM", "GoS", "BGDIA", "CM", "JttRC", "KftGV", "QftIS", "VEoR",
    "SLW", "SDW", "DC", "DIP", "HftT", "GotSF", "ToD", "CRCotN", "DoSI",
    "KftGV", "LoX", "SjA", "TDCSR", "OGA", "TTP", "RMBRE", "IMR", "SAC",
    "MFF", "MGELFT", "SADS", "NRH", "HF", "AZfyT", "EET", "RMR"
}

EXCLUDED_SOURCE_PREFIXES = ("UA", "_", "XPHB", "XDMG", "XMM", "PS", "Stream", "Twitter", "AL", "3pp", "HW")

OFFICIAL_CLASSES = {
    "Artificer", "Barbarian", "Bard", "Cleric", "Druid", "Fighter",
    "Monk", "Paladin", "Ranger", "Rogue", "Sorcerer", "Warlock", "Wizard"
}

ABILITY_KEYS = ("str", "dex", "con", "int", "wis", "cha")

SCHOOL_MAP = {
    "A": "Abjuration",
    "C": "Conjuration",
    "D": "Divination",
    "E": "Enchantment",
    "V": "Evocation",
    "I": "Illusion",
    "N": "Necromancy",
    "T": "Transmutation",
}


def fetch_json(rel_path: str):
    url = BASE_URL + rel_path.lstrip("/")
    req = urllib.request.Request(url, headers={"User-Agent": "dnd5e-sheet-creator/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        print(f"HTTP Error {e.code} fetching {url}", file=sys.stderr)
        raise


def is_official_2014(entry: dict) -> bool:
    if not isinstance(entry, dict):
        return False
    if entry.get("edition") == "one":
        return False
    source = entry.get("source", "")
    if not source:
        return False
    for pref in EXCLUDED_SOURCE_PREFIXES:
        if source.startswith(pref):
            return False
    # Exclude explicit 2024 reprints or UA flags
    if entry.get("reprintedAs"):
        # Note: some 2014 PHB/XGE entries have reprintedAs: ["...|XPHB"], that's fine! They are still 2014 entries.
        pass
    if source in OFFICIAL_2014_SOURCES:
        return True
    # Also allow minor official WotC adventures/supplements if not UA/PS/2024/partnered
    if entry.get("_isCopy") or source in ("MCV1SC", "MCV2DC", "MCV3MC", "MCV4EC"):
        return True
    return False


def slugify(text: str) -> str:
    s = re.sub(r"[^a-zA-Z0-9]+", "-", text.lower()).strip("-")
    return s


def make_id(name: str, source: str) -> str:
    return f"{slugify(name)}__{slugify(source)}"


# --- Tag cleaner ---
TAG_RE = re.compile(r"\{@([a-zA-Z0-9]+)(?:\s+([^}]*?))?\}")


def _replace_tag(match: re.Match) -> str:
    tag = match.group(1)
    body = (match.group(2) or "").strip()

    if tag == "h":
        return "Hit: "
    if tag == "atk":
        parts = [p.strip() for p in body.split(",")]
        labels = []
        for p in parts:
            if p == "mw":
                labels.append("Melee Weapon Attack:")
            elif p == "rw":
                labels.append("Ranged Weapon Attack:")
            elif p == "ms":
                labels.append("Melee Spell Attack:")
            elif p == "rs":
                labels.append("Ranged Spell Attack:")
            elif p == "m":
                labels.append("Melee Attack:")
            elif p == "r":
                labels.append("Ranged Attack:")
            else:
                labels.append(p)
        return " or ".join(labels) + " "
    if tag == "dc":
        return f"DC {body}"
    if tag == "hit":
        if body.startswith("-") or body.startswith("+"):
            return body
        return f"+{body}"
    if tag == "recharge":
        if not body:
            return "(Recharge 6)"
        return f"(Recharge {body}-6)" if body.isdigit() and int(body) < 6 else f"(Recharge {body})"
    if tag == "chance":
        parts = body.split("|")
        return f"{parts[0]}%"
    if tag in ("scaledamage", "scaledice"):
        parts = body.split("|")
        return parts[-1] if parts else body

    if not body:
        return ""

    if tag == "filter":
        return body.split("|")[0].strip()

    parts = body.split("|")
    # For {@tag name|source|displayText} -> displayText if non-empty, else name
    if len(parts) >= 3 and parts[2].strip():
        return parts[2].strip()
    return parts[0].strip()


def clean_tags(text) -> str:
    if text is None:
        return ""
    if not isinstance(text, str):
        text = str(text)
    prev = None
    cur = text
    # Iteratively strip nested tags
    for _ in range(6):
        if "{@" not in cur or cur == prev:
            break
        prev = cur
        cur = TAG_RE.sub(_replace_tag, cur)
    # Clean stray multiple spaces
    cur = re.sub(r" {2,}", " ", cur)
    return cur.strip()


def flatten_entries(entries, depth: int = 0) -> str:
    if not entries:
        return ""
    if isinstance(entries, str):
        return clean_tags(entries)
    if isinstance(entries, dict):
        entries = [entries]
    if not isinstance(entries, list):
        return clean_tags(str(entries))

    chunks = []
    for item in entries:
        if isinstance(item, str):
            txt = clean_tags(item)
            if txt:
                chunks.append(txt)
        elif isinstance(item, dict):
            etype = item.get("type", "")
            if etype in ("entries", "section", "inset", "insetReadaloud", "quote"):
                name = clean_tags(item.get("name", ""))
                inner = flatten_entries(item.get("entries", []), depth + 1)
                if name and inner:
                    chunks.append(f"{name}. {inner}")
                elif inner:
                    chunks.append(inner)
                elif name:
                    chunks.append(name)
            elif etype == "list":
                items = item.get("items", [])
                lines = []
                for li in items:
                    if isinstance(li, str):
                        lines.append("• " + clean_tags(li))
                    elif isinstance(li, dict):
                        lname = clean_tags(li.get("name", ""))
                        lentry = flatten_entries(li.get("entries") or li.get("entry") or "", depth + 1)
                        if lname and lentry:
                            lines.append(f"• {lname}: {lentry}")
                        elif lentry:
                            lines.append(f"• {lentry}")
                        elif lname:
                            lines.append(f"• {lname}")
                if lines:
                    chunks.append("\n".join(lines))
            elif etype == "item":
                lname = clean_tags(item.get("name", ""))
                lentry = flatten_entries(item.get("entries") or item.get("entry") or "", depth + 1)
                if lname and lentry:
                    chunks.append(f"{lname}: {lentry}")
                elif lentry:
                    chunks.append(lentry)
            elif etype == "table":
                caption = clean_tags(item.get("caption", ""))
                cols = [clean_tags(c) for c in item.get("colLabels", [])]
                rows = item.get("rows", [])
                tlines = []
                if caption:
                    tlines.append(f"[{caption}]")
                if cols:
                    tlines.append(" | ".join(cols))
                for r in rows[:25]:
                    if isinstance(r, dict) and r.get("type") == "row":
                        r = r.get("row", [])
                    if isinstance(r, list):
                        cells = []
                        for cell in r:
                            if isinstance(cell, dict) and "roll" in cell:
                                roll = cell["roll"]
                                if "exact" in roll:
                                    cells.append(str(roll["exact"]))
                                else:
                                    cells.append(f"{roll.get('min','')}-{roll.get('max','')}")
                            else:
                                cells.append(flatten_entries(cell, depth + 1))
                        tlines.append(" | ".join(cells))
                if tlines:
                    chunks.append("\n".join(tlines))
            elif etype == "abilityDc":
                name = clean_tags(item.get("name", "Save"))
                attrs = "/".join(a.upper() for a in item.get("attributes", []))
                chunks.append(f"{name} save DC = 8 + your proficiency bonus + your {attrs} modifier.")
            elif etype == "abilityAttackMod":
                name = clean_tags(item.get("name", "Attack"))
                attrs = "/".join(a.upper() for a in item.get("attributes", []))
                chunks.append(f"{name} attack modifier = your proficiency bonus + your {attrs} modifier.")
            elif etype in ("refClassFeature", "refSubclassFeature", "refOptionalfeature"):
                # Reference tag, skip or show name if string
                pass
            else:
                if "entries" in item:
                    inner = flatten_entries(item["entries"], depth + 1)
                    if inner:
                        chunks.append(inner)
                elif "entry" in item:
                    inner = flatten_entries(item["entry"], depth + 1)
                    if inner:
                        chunks.append(inner)
    return "\n\n".join(chunks).strip()


# --- Races ---
def extract_speed(speed_raw):
    if isinstance(speed_raw, int):
        return {"walk": speed_raw, "text": f"{speed_raw} ft."}
    if isinstance(speed_raw, dict):
        walk = speed_raw.get("walk", 30)
        parts = [f"{walk} ft."]
        for k in ("fly", "swim", "climb", "burrow"):
            val = speed_raw.get(k)
            if val is True:
                parts.append(f"{k} (equal to walk)")
            elif isinstance(val, int):
                parts.append(f"{k} {val} ft.")
        return {"walk": walk, "text": ", ".join(parts)}
    return {"walk": 30, "text": "30 ft."}


def extract_skill_profs(raw_skills):
    fixed = []
    seen_fixed = set()
    choices = []
    if not isinstance(raw_skills, list):
        return {"fixed": fixed, "choices": choices}
    for obj in raw_skills:
        if not isinstance(obj, dict):
            continue
        for k, v in obj.items():
            if k == "choose":
                if isinstance(v, dict):
                    choices.append({
                        "from": v.get("from", []),
                        "count": v.get("count", 1)
                    })
            elif k == "any":
                choices.append({"from": "any", "count": int(v) if isinstance(v, int) else 1})
            elif v is True:
                if k not in seen_fixed:
                    seen_fixed.add(k)
                    fixed.append(k)
    return {"fixed": fixed, "choices": choices}


def extract_prof_names(raw_profs):
    """Extract fixed armor/weapon proficiency names from 5etools proficiency arrays."""
    out = []
    seen = set()
    if not isinstance(raw_profs, list):
        return out
    for obj in raw_profs:
        if isinstance(obj, str):
            val = clean_tags(obj.split("|")[0]).strip()
            if val and val.lower() not in seen:
                seen.add(val.lower())
                out.append(val)
        elif isinstance(obj, dict):
            for k, v in obj.items():
                if k in ("choose", "any"):
                    continue
                if v is True:
                    val = clean_tags(k.split("|")[0]).strip()
                    if val and val.lower() not in seen:
                        seen.add(val.lower())
                        out.append(val)
    return out


def extract_languages(raw_langs, lineage=None):
    fixed = []
    seen_fixed = set()
    choose_count = 0
    if isinstance(raw_langs, list) and raw_langs:
        for obj in raw_langs:
            if not isinstance(obj, dict):
                continue
            for k, v in obj.items():
                if k == "anyStandard":
                    choose_count += int(v) if isinstance(v, int) else 1
                elif k == "choose":
                    if isinstance(v, dict):
                        choose_count += v.get("count", 1)
                elif v is True:
                    label = k.title()
                    if label not in seen_fixed:
                        seen_fixed.add(label)
                        fixed.append(label)
    elif lineage == "VRGR":
        # Post-Tasha VRGR/FTD/MPMM/AAG lineage rule: Common + 1 language of your choice
        fixed = ["Common"]
        choose_count = 1
    return {"fixed": fixed, "choose": choose_count}


def extract_traits(entries, include_origin=False):
    traits = []
    seen_pairs = set()
    if not isinstance(entries, list):
        return traits
    for e in entries:
        origin = None
        if isinstance(e, dict):
            origin = e.get("_origin")
            if "_raw_str" in e:
                txt = clean_tags(e["_raw_str"])
                if not txt:
                    continue
                # Merge consecutive/additional bare-string notes under "Trait" to avoid duplicate trait titles
                existing_trait = next(
                    (t for t in traits if t["name"] == "Trait" and t.get("origin") == (origin if include_origin else None)),
                    None,
                )
                if existing_trait:
                    if txt not in existing_trait["text"]:
                        existing_trait["text"] = f"{existing_trait['text']}\n\n{txt}"
                    continue
                item = {"name": "Trait", "text": txt}
                if include_origin and origin in ("base", "subrace"):
                    item["origin"] = origin
                traits.append(item)
            elif e.get("name"):
                t_name = clean_tags(e["name"])
                t_text = flatten_entries(e.get("entries", []))
                pair_key = (t_name.lower(), t_text)
                if pair_key in seen_pairs:
                    continue
                seen_pairs.add(pair_key)
                item = {"name": t_name, "text": t_text}
                if include_origin and origin in ("base", "subrace"):
                    item["origin"] = origin
                traits.append(item)
        elif isinstance(e, str):
            txt = clean_tags(e)
            if not txt:
                continue
            existing_trait = next((t for t in traits if t["name"] == "Trait"), None)
            if existing_trait:
                if txt not in existing_trait["text"]:
                    existing_trait["text"] = f"{existing_trait['text']}\n\n{txt}"
                continue
            traits.append({"name": "Trait", "text": txt})
    return traits


def tag_entry_origin(entry, origin):
    """Attach internal _origin metadata to an entry (wrapping bare strings when needed)."""
    if not origin:
        return copy.deepcopy(entry)
    if isinstance(entry, dict):
        cloned = copy.deepcopy(entry)
        cloned["_origin"] = origin
        return cloned
    if isinstance(entry, str):
        return {"_raw_str": entry, "_origin": origin}
    return copy.deepcopy(entry)


def render_template_obj(obj, variables):
    """Recursively substitute {{var}} placeholders inside dicts/lists."""
    if isinstance(obj, str):
        out = obj
        for k, v in variables.items():
            if isinstance(v, (str, int, float)):
                out = out.replace(f"{{{{{k}}}}}", str(v))
        return out
    if isinstance(obj, list):
        return [render_template_obj(x, variables) for x in obj]
    if isinstance(obj, dict):
        return {k: render_template_obj(v, variables) for k, v in obj.items()}
    return obj


def apply_entries_mod(entries, mod_spec, mark_origin=None):
    """Apply 5etools _mod.entries operations (removeArr, replaceArr, appendArr, prependArr) to an entries copy."""
    result = copy.deepcopy(list(entries or []))
    if not mod_spec:
        return result
    ops = mod_spec if isinstance(mod_spec, list) else [mod_spec]
    for op in ops:
        if not isinstance(op, dict):
            continue
        mode = op.get("mode")
        if mode == "removeArr":
            names = op.get("names", [])
            if isinstance(names, str):
                names = [names]
            name_set = set(names)
            result = [
                e for e in result
                if not (isinstance(e, dict) and e.get("name") in name_set)
            ]
        elif mode == "replaceArr":
            target = op.get("replace")
            replacement = op.get("items")
            raw_list = replacement if isinstance(replacement, list) else ([replacement] if replacement is not None else [])
            rep_list = [tag_entry_origin(item, mark_origin) for item in raw_list]
            new_result = []
            replaced = False
            for e in result:
                if isinstance(e, dict) and e.get("name") == target:
                    new_result.extend(rep_list)
                    replaced = True
                else:
                    new_result.append(e)
            if not replaced:
                new_result.extend(rep_list)
            result = new_result
        elif mode == "appendArr":
            items = op.get("items")
            raw_list = items if isinstance(items, list) else ([items] if items is not None else [])
            result.extend(tag_entry_origin(item, mark_origin) for item in raw_list)
        elif mode == "prependArr":
            items = op.get("items")
            raw_list = items if isinstance(items, list) else ([items] if items is not None else [])
            result = [tag_entry_origin(item, mark_origin) for item in raw_list] + result
    return result


def merge_subrace_entries(base_entries, sr_entries, tag_origin=False):
    """Combine base race entries and subrace entries, respecting data.overwrite and optionally tagging _origin."""
    base_origin = "base" if tag_origin else None
    sub_origin = "subrace" if tag_origin else None
    combined = [tag_entry_origin(item, base_origin) for item in (base_entries or [])]
    for sr_item in (sr_entries or []):
        sr_copy = tag_entry_origin(sr_item, sub_origin)
        overwrite_name = None
        if isinstance(sr_copy, dict):
            overwrite_name = (sr_copy.get("data") or {}).get("overwrite")
        if isinstance(overwrite_name, str) and overwrite_name:
            replaced = False
            next_combined = []
            for item in combined:
                if isinstance(item, dict) and item.get("name") == overwrite_name:
                    if not replaced:
                        next_combined.append(sr_copy)
                        replaced = True
                else:
                    next_combined.append(item)
            if not replaced:
                next_combined.append(sr_copy)
            combined = next_combined
        else:
            combined.append(sr_copy)
    return combined


def expand_versions(raw_obj):
    """Expand 5etools _versions (direct overlays or _abstract/_implementations) into concrete dicts."""
    if not isinstance(raw_obj, dict):
        return []
    versions = raw_obj.get("_versions")
    if not isinstance(versions, list) or not versions:
        return []
    expanded = []
    for v in versions:
        if not isinstance(v, dict):
            continue
        if "_abstract" in v:
            abstract = v["_abstract"]
            for impl in v.get("_implementations", []):
                if not isinstance(impl, dict):
                    continue
                variables = impl.get("_variables") or {}
                overlay = render_template_obj(copy.deepcopy(abstract), variables)
                for k, val in impl.items():
                    if k != "_variables":
                        overlay[k] = copy.deepcopy(val)
                if "resist" not in overlay and isinstance(variables.get("resist"), list):
                    overlay["resist"] = list(variables["resist"])
                expanded.append(overlay)
        else:
            expanded.append(copy.deepcopy(v))
    return expanded


def normalize_races_data(base_races, subraces, filter_official=True, is_homebrew=False):
    # Index base races by (name, source) for subrace merging and _copy resolution
    base_map = {}
    for r in base_races:
        if not isinstance(r, dict):
            continue
        base_map[(r.get("name"), r.get("source"))] = r

    # Resolve _copy (including _copy._mod.entries) on base races
    resolved_bases = []
    for r in base_races:
        if "_copy" in r:
            cp = r["_copy"]
            parent = base_map.get((cp.get("name"), cp.get("source")))
            if parent:
                merged = copy.deepcopy(parent)
                merged.update({k: copy.deepcopy(v) for k, v in r.items() if k != "_copy"})
                if "entries" not in r and "entries" in parent:
                    merged["entries"] = copy.deepcopy(parent["entries"])
                copy_mod_entries = (cp.get("_mod") or {}).get("entries")
                if copy_mod_entries:
                    merged["entries"] = apply_entries_mod(merged.get("entries", []), copy_mod_entries)
                r = merged
                base_map[(r.get("name"), r.get("source"))] = r
        resolved_bases.append(r)

    # Group subraces by parent race (raceName, raceSource)
    subraces_by_parent = {}
    for sr in subraces:
        if filter_official and not is_official_2014(sr):
            continue
        key = (sr.get("raceName"), sr.get("raceSource"))
        subraces_by_parent.setdefault(key, []).append(sr)

    output = []
    seen_ids = set()

    def build_entry_from_raw(
        race_obj, sr, full_name, source, merged_ability, raw_speed, raw_size,
        raw_darkvision, raw_skills, raw_langs, raw_resist, raw_entries,
        raw_armor_profs=None, raw_weapon_profs=None, lineage=None, include_origin=False
    ):
        speed = extract_speed(raw_speed)
        size = raw_size or ["M"]
        darkvision = raw_darkvision or 0
        traits = extract_traits(raw_entries, include_origin=include_origin)
        resist = []
        seen_resist = set()
        for x in (raw_resist or []):
            if isinstance(x, str) and x.lower() not in seen_resist:
                seen_resist.add(x.lower())
                resist.append(x)
        clean_base_name = re.sub(r"\s*\([^)]*\)\s*$", "", race_obj["name"]).strip()
        armor_profs = extract_prof_names(raw_armor_profs)
        weapon_profs = extract_prof_names(raw_weapon_profs)

        entry = {
            "id": make_id(full_name, source),
            "name": full_name,
            "baseName": clean_base_name,
            "source": source,
            "size": size if isinstance(size, list) else [size],
            "speed": speed["walk"],
            "speedText": speed["text"],
            "ability": merged_ability,
            "darkvision": darkvision,
            "skills": extract_skill_profs(raw_skills),
            "languages": extract_languages(raw_langs, lineage=lineage),
            "resist": resist,
            "traits": traits,
        }
        if armor_profs:
            entry["armorProficiencies"] = armor_profs
        if weapon_profs:
            entry["weaponProficiencies"] = weapon_profs
        if is_homebrew:
            entry["homebrew"] = True
        return entry

    def build_merged_races(race_obj, sr=None):
        has_named_subrace = bool(sr and sr.get("name"))
        if has_named_subrace:
            base_full_name = f"{race_obj['name']} ({sr['name']})"
            base_source = sr.get("source", race_obj["source"])
        else:
            base_full_name = race_obj["name"]
            base_source = race_obj["source"]

        overwrite = (sr.get("overwrite") or {}) if sr else {}
        lineage = (sr.get("lineage") if sr else None) or race_obj.get("lineage")
        versions = expand_versions(sr) if sr else expand_versions(race_obj)
        should_tag_origin = has_named_subrace or bool(versions)

        if sr:
            if overwrite.get("ability"):
                merged_ability = list(sr.get("ability") or [])
            else:
                merged_ability = []
                if race_obj.get("ability"):
                    merged_ability.extend(race_obj["ability"])
                if sr.get("ability"):
                    merged_ability.extend(sr["ability"])
                if len(merged_ability) >= 2 and all("choose" not in a for a in merged_ability):
                    combined = {}
                    for a in merged_ability:
                        for k, v in a.items():
                            combined[k] = combined.get(k, 0) + v
                    merged_ability = [combined]
        else:
            merged_ability = list(race_obj.get("ability") or [])

        raw_speed = (sr.get("speed") if sr else None) or race_obj.get("speed")
        raw_size = (sr.get("size") if sr else None) or race_obj.get("size") or ["M"]
        raw_darkvision = (sr.get("darkvision") if sr else None) or race_obj.get("darkvision") or 0

        if sr:
            raw_skills = (
                list(sr.get("skillProficiencies") or [])
                if overwrite.get("skillProficiencies")
                else (race_obj.get("skillProficiencies") or []) + (sr.get("skillProficiencies") or [])
            )
            raw_langs = (
                list(sr.get("languageProficiencies") or [])
                if overwrite.get("languageProficiencies")
                else (race_obj.get("languageProficiencies") or []) + (sr.get("languageProficiencies") or [])
            )
            raw_armor_profs = (
                list(sr.get("armorProficiencies") or [])
                if overwrite.get("armorProficiencies")
                else (race_obj.get("armorProficiencies") or []) + (sr.get("armorProficiencies") or [])
            )
            raw_weapon_profs = (
                list(sr.get("weaponProficiencies") or [])
                if overwrite.get("weaponProficiencies")
                else (race_obj.get("weaponProficiencies") or []) + (sr.get("weaponProficiencies") or [])
            )
            raw_entries = merge_subrace_entries(
                race_obj.get("entries", []),
                sr.get("entries", []),
                tag_origin=should_tag_origin,
            )
            if "resist" in sr and sr.get("resist") is None:
                raw_resist = []
            else:
                raw_resist = []
                for res_src in (race_obj.get("resist"), sr.get("resist")):
                    if isinstance(res_src, list):
                        for x in res_src:
                            if isinstance(x, str):
                                raw_resist.append(x)
        else:
            raw_skills = race_obj.get("skillProficiencies") or []
            raw_langs = race_obj.get("languageProficiencies") or []
            raw_armor_profs = race_obj.get("armorProficiencies") or []
            raw_weapon_profs = race_obj.get("weaponProficiencies") or []
            raw_entries = [
                tag_entry_origin(item, "base" if should_tag_origin else None)
                for item in (race_obj.get("entries") or [])
            ]
            raw_resist = [x for x in (race_obj.get("resist") or []) if isinstance(x, str)]

        if not versions:
            return [build_entry_from_raw(
                race_obj, sr, base_full_name, base_source, merged_ability,
                raw_speed, raw_size, raw_darkvision, raw_skills, raw_langs,
                raw_resist, raw_entries,
                raw_armor_profs=raw_armor_profs,
                raw_weapon_profs=raw_weapon_profs,
                lineage=lineage,
                include_origin=should_tag_origin,
            )]

        results = []
        for ver in versions:
            v_name = ver.get("name") or base_full_name
            if sr and not v_name.startswith(race_obj["name"]):
                full_name = f"{race_obj['name']} ({v_name})"
            else:
                full_name = v_name
            source = ver.get("source") or base_source
            v_lineage = ver.get("lineage") if "lineage" in ver else lineage

            v_ability = copy.deepcopy(merged_ability)
            if "ability" in ver:
                v_ability = list(ver.get("ability") or []) if ver.get("ability") is not None else []

            v_speed = ver["speed"] if "speed" in ver else raw_speed
            if "speed" in ver and ver["speed"] is None:
                v_speed = 30

            v_size = ver["size"] if "size" in ver else raw_size
            if "size" in ver and ver["size"] is None:
                v_size = ["M"]

            v_darkvision = ver["darkvision"] if "darkvision" in ver else raw_darkvision
            if "darkvision" in ver and ver["darkvision"] is None:
                v_darkvision = 0

            if "skillProficiencies" in ver:
                v_skills = list(ver.get("skillProficiencies") or []) if ver.get("skillProficiencies") is not None else []
            else:
                v_skills = raw_skills

            if "languageProficiencies" in ver:
                v_langs = list(ver.get("languageProficiencies") or []) if ver.get("languageProficiencies") is not None else []
            else:
                v_langs = raw_langs

            if "armorProficiencies" in ver:
                v_armor_profs = list(ver.get("armorProficiencies") or []) if ver.get("armorProficiencies") is not None else []
            else:
                v_armor_profs = raw_armor_profs

            if "weaponProficiencies" in ver:
                v_weapon_profs = list(ver.get("weaponProficiencies") or []) if ver.get("weaponProficiencies") is not None else []
            else:
                v_weapon_profs = raw_weapon_profs

            if "resist" in ver:
                v_resist = list(ver.get("resist") or []) if ver.get("resist") is not None else []
            else:
                v_resist = raw_resist

            mod_entries = (ver.get("_mod") or {}).get("entries")
            v_entries = (
                apply_entries_mod(raw_entries, mod_entries, mark_origin="subrace")
                if mod_entries
                else copy.deepcopy(raw_entries)
            )

            results.append(build_entry_from_raw(
                race_obj, sr, full_name, source, v_ability,
                v_speed, v_size, v_darkvision, v_skills, v_langs,
                v_resist, v_entries,
                raw_armor_profs=v_armor_profs,
                raw_weapon_profs=v_weapon_profs,
                lineage=v_lineage,
                include_origin=should_tag_origin,
            ))
        return results

    for r in resolved_bases:
        if filter_official and not is_official_2014(r):
            continue
        key = (r.get("name"), r.get("source"))
        srs = subraces_by_parent.get(key, [])

        unnamed_srs = [s for s in srs if not s.get("name")]
        named_srs = [s for s in srs if s.get("name")]
        has_required_core_subrace = any(
            s.get("source") == r["source"] and "variant" not in s.get("name", "").lower()
            for s in named_srs
        )

        if unnamed_srs:
            for base_entry in build_merged_races(r, unnamed_srs[0]):
                if base_entry["id"] not in seen_ids:
                    seen_ids.add(base_entry["id"])
                    output.append(base_entry)
        elif (len(named_srs) == 0) or (not has_required_core_subrace):
            for base_entry in build_merged_races(r, None):
                if base_entry["id"] not in seen_ids:
                    seen_ids.add(base_entry["id"])
                    output.append(base_entry)

        for sr in named_srs:
            for entry in build_merged_races(r, sr):
                if entry["id"] not in seen_ids:
                    seen_ids.add(entry["id"])
                    output.append(entry)

    output.sort(key=lambda x: (x["name"], x["source"]))
    return output


def process_races():
    raw = fetch_json("races.json")
    return normalize_races_data(raw.get("race", []), raw.get("subrace", []), filter_official=True)


# --- Classes ---
def parse_class_feature_ref(ref):
    """Parse 'Feature Name|Class|Source|Level' or object."""
    if isinstance(ref, dict):
        ref = ref.get("classFeature", "")
    if not isinstance(ref, str):
        return None
    parts = ref.split("|")
    if len(parts) >= 4:
        return {
            "name": parts[0],
            "className": parts[1],
            "classSource": parts[2] or "PHB",
            "level": int(parts[3]) if parts[3].isdigit() else 1,
            "source": parts[4] if len(parts) > 4 and parts[4] else (parts[2] or "PHB"),
        }
    return None


def parse_subclass_feature_ref(ref):
    if isinstance(ref, dict):
        ref = ref.get("subclassFeature", "")
    if not isinstance(ref, str):
        return None
    parts = ref.split("|")
    if len(parts) >= 6:
        return {
            "name": parts[0],
            "className": parts[1],
            "classSource": parts[2] or "PHB",
            "subclassShortName": parts[3],
            "subclassSource": parts[4] or "PHB",
            "level": int(parts[5]) if parts[5].isdigit() else 3,
            "source": parts[6] if len(parts) > 6 and parts[6] else (parts[4] or "PHB"),
        }
    return None


def process_classes():
    idx = fetch_json("class/index.json")
    classes_out = []

    for cls_key, filename in sorted(idx.items()):
        if cls_key.startswith("generic") or cls_key.startswith("sidekick") or "mystic" in cls_key or "rune-scribe" in cls_key:
            continue
        raw = fetch_json(f"class/{filename}")
        cls_list = raw.get("class", [])
        sub_list = raw.get("subclass", [])
        cf_list = raw.get("classFeature", [])
        scf_list = raw.get("subclassFeature", [])

def normalize_subclass_obj(sc, cls_name, cls_source, scf_map, is_homebrew=False):
    sc_name = sc.get("name", "")
    sc_short = sc.get("shortName", sc_name)
    sc_source = sc.get("source", cls_source)
    sc_id = make_id(f"{cls_name}-{sc_name}", sc_source)

    sc_feats_by_lvl = {}
    for scf_ref in sc.get("subclassFeatures", []):
        parsed = parse_subclass_feature_ref(scf_ref)
        if not parsed:
            continue
        lvl = parsed["level"]
        scf_obj = scf_map.get((
            parsed["name"],
            parsed["className"],
            parsed["classSource"],
            parsed["subclassShortName"],
            parsed["subclassSource"],
            lvl,
        ))
        if not scf_obj:
            for (fn, fc, _fcs, fsc, _fscs, fl), obj in scf_map.items():
                if (
                    fn == parsed["name"]
                    and fc.lower() == parsed["className"].lower()
                    and fsc.lower() == parsed["subclassShortName"].lower()
                    and fl == lvl
                ):
                    scf_obj = obj
                    break
        text = flatten_entries(scf_obj.get("entries", [])) if scf_obj else ""
        sc_feats_by_lvl.setdefault(str(lvl), []).append({
            "name": clean_tags(parsed["name"]),
            "text": text,
        })

    caster_prog = sc.get("casterProgression")
    if sc.get("spellcastingAbility") and not caster_prog:
        # Detect 1/3 Pact Magic (e.g., Order of the Profane Soul) or 1/3 casting from subclassTableGroups
        is_pact = False
        for grp in sc.get("subclassTableGroups", []):
            cols = " ".join(clean_tags(c).lower() for c in grp.get("colLabels", []))
            if "spell slots" in cols and "spell level" in cols:
                is_pact = True
                break
        caster_prog = "pact-1/3" if is_pact else "1/3"

    sc_table_data = {}
    if isinstance(sc.get("cantripProgression"), list):
        sc_table_data["cantripsKnown"] = [int(x) if isinstance(x, int) else 0 for x in sc["cantripProgression"]]
    if isinstance(sc.get("spellsKnownProgression"), list):
        sc_table_data["spellsKnown"] = [int(x) if isinstance(x, int) else 0 for x in sc["spellsKnownProgression"]]

    out = {
        "id": sc_id,
        "name": sc_name,
        "shortName": sc_short,
        "source": sc_source,
        "spellcastingAbility": sc.get("spellcastingAbility"),
        "casterProgression": caster_prog,
        "featuresByLevel": sc_feats_by_lvl,
    }
    if sc_table_data:
        out["tableData"] = sc_table_data
    if is_homebrew:
        out["homebrew"] = True
    return out


def normalize_class_obj(cls, cf_map, sub_list, scf_map, filter_official=True, is_homebrew=False):
    cls_name = cls["name"]
    cls_source = cls["source"]
    hd = cls.get("hd", {}).get("faces", 8)
    saves = cls.get("proficiency") or cls.get("savingThrows") or []
    prof = cls.get("startingProficiencies", {})

    def fmt_prof_item(p):
        if isinstance(p, str):
            return clean_tags(p)
        if isinstance(p, dict):
            label = clean_tags(p.get("proficiency") or p.get("full") or "")
            if p.get("optional") and label:
                return f"{label} (optional)"
            return label
        return ""

    armor_profs = [x for x in (fmt_prof_item(a) for a in prof.get("armor", [])) if x]
    weapon_profs = [x for x in (fmt_prof_item(w) for w in prof.get("weapons", [])) if x]
    tool_profs = [x for x in (fmt_prof_item(t) for t in prof.get("tools", [])) if x]

    skill_choices = {"from": [], "count": 2}
    for sk in prof.get("skills", []):
        if isinstance(sk, dict) and "choose" in sk:
            ch = sk["choose"]
            skill_choices = {
                "from": ch.get("from", []),
                "count": ch.get("count", 2)
            }
            break
        elif isinstance(sk, dict) and "any" in sk:
            skill_choices = {"from": "any", "count": sk["any"]}
            break

    start_eq = []
    for eq in cls.get("startingEquipment", {}).get("default", []):
        start_eq.append(clean_tags(eq))

    features_by_level = {}
    subclass_level = None
    asi_levels = []

    for ref in cls.get("classFeatures", []):
        is_sc = isinstance(ref, dict) and ref.get("gainSubclassFeature")
        parsed = parse_class_feature_ref(ref)
        if not parsed:
            continue
        lvl = parsed["level"]
        if is_sc and subclass_level is None:
            subclass_level = lvl
        if "Ability Score Improvement" in parsed["name"]:
            if lvl not in asi_levels:
                asi_levels.append(lvl)
        cf_obj = cf_map.get((parsed["name"], parsed["className"], parsed["classSource"], lvl))
        if not cf_obj:
            for (fn, fc, _fsrc, fl), obj in cf_map.items():
                if fn == parsed["name"] and fc.lower() == parsed["className"].lower() and fl == lvl:
                    cf_obj = obj
                    break
        text = flatten_entries(cf_obj.get("entries", [])) if cf_obj else ""
        features_by_level.setdefault(str(lvl), []).append({
            "name": clean_tags(parsed["name"]),
            "text": text,
            "isSubclassSlot": bool(is_sc),
        })

    table_data = {}
    for grp in cls.get("classTableGroups", []):
        col_labels = [clean_tags(c) for c in grp.get("colLabels", [])]
        rows = grp.get("rows") or grp.get("rowsSpellProgression") or []
        for col_i, label in enumerate(col_labels):
            low = label.lower()
            if "cantrip" in low:
                table_data["cantripsKnown"] = [
                    r[col_i] if col_i < len(r) and isinstance(r[col_i], int) else 0
                    for r in rows
                ]
            elif "spells known" in low:
                table_data["spellsKnown"] = [
                    r[col_i] if col_i < len(r) and isinstance(r[col_i], int) else 0
                    for r in rows
                ]

    subclasses_out = []
    seen_sub_ids = set()
    for sc in sub_list:
        if filter_official and not is_official_2014(sc):
            continue
        if (sc.get("className") or "").lower() != cls_name.lower():
            continue
        sc_obj = normalize_subclass_obj(sc, cls_name, cls_source, scf_map, is_homebrew=is_homebrew)
        if sc_obj["id"] in seen_sub_ids:
            continue
        seen_sub_ids.add(sc_obj["id"])
        subclasses_out.append(sc_obj)

    subclasses_out.sort(key=lambda s: (s["name"], s["source"]))

    out = {
        "id": make_id(cls_name, cls_source),
        "name": cls_name,
        "source": cls_source,
        "hd": hd,
        "savingThrows": saves,
        "spellcastingAbility": cls.get("spellcastingAbility"),
        "casterProgression": cls.get("casterProgression"),
        "armorProficiencies": armor_profs,
        "weaponProficiencies": weapon_profs,
        "toolProficiencies": tool_profs,
        "skillChoices": skill_choices,
        "startingEquipment": start_eq,
        "subclassTitle": cls.get("subclassTitle", "Subclass"),
        "subclassLevel": subclass_level if subclass_level is not None else 3,
        "asiLevels": sorted(asi_levels),
        "featuresByLevel": features_by_level,
        "tableData": table_data,
        "subclasses": subclasses_out,
    }
    if is_homebrew:
        out["homebrew"] = True
    return out


def build_feature_maps(cf_list, scf_list, filter_official=True):
    cf_map = {}
    for cf in cf_list:
        if filter_official and not is_official_2014(cf):
            continue
        key = (cf.get("name"), cf.get("className"), cf.get("classSource", "PHB"), cf.get("level"))
        cf_map[key] = cf

    scf_map = {}
    for scf in scf_list:
        if filter_official and not is_official_2014(scf):
            continue
        key = (
            scf.get("name"),
            scf.get("className"),
            scf.get("classSource", "PHB"),
            scf.get("subclassShortName"),
            scf.get("subclassSource", "PHB"),
            scf.get("level"),
        )
        scf_map[key] = scf
    return cf_map, scf_map


def process_classes():
    idx = fetch_json("class/index.json")
    classes_out = []

    for cls_key, filename in sorted(idx.items()):
        if cls_key.startswith("generic") or cls_key.startswith("sidekick") or "mystic" in cls_key or "rune-scribe" in cls_key:
            continue
        raw = fetch_json(f"class/{filename}")
        cls_list = raw.get("class", [])
        sub_list = raw.get("subclass", [])
        cf_map, scf_map = build_feature_maps(raw.get("classFeature", []), raw.get("subclassFeature", []), filter_official=True)

        for cls in cls_list:
            if not is_official_2014(cls):
                continue
            if cls.get("name") not in OFFICIAL_CLASSES:
                continue
            classes_out.append(normalize_class_obj(cls, cf_map, sub_list, scf_map, filter_official=True, is_homebrew=False))

    classes_out.sort(key=lambda c: c["name"])
    return classes_out


# --- Backgrounds ---
def normalize_background_obj(bg, is_homebrew=False):
    name = bg.get("name", "")
    source = bg.get("source", "")
    bid = make_id(name, source)

    skills = extract_skill_profs(bg.get("skillProficiencies") or [])
    langs = extract_languages(bg.get("languageProficiencies") or [])

    tools = []
    for t_obj in bg.get("toolProficiencies") or []:
        if isinstance(t_obj, dict):
            for k, v in t_obj.items():
                if k == "choose" and isinstance(v, dict):
                    tools.append(f"Choice of {v.get('count', 1)} tool(s)")
                elif k == "anyArtisansTool":
                    tools.append("One type of artisan's tools")
                elif k == "anyMusicalInstrument":
                    tools.append("One musical instrument")
                elif k == "anyGamingSet":
                    tools.append("One gaming set")
                elif v is True:
                    tools.append(k.title())

    feature = {"name": "", "text": ""}
    equipment_text = ""
    for e in bg.get("entries", []):
        if not isinstance(e, dict):
            continue
        ename = e.get("name", "")
        if ename.startswith("Feature:"):
            feature = {
                "name": clean_tags(ename.replace("Feature:", "").strip()),
                "text": flatten_entries(e.get("entries", []))
            }
        elif e.get("type") == "list":
            for li in e.get("items", []):
                if isinstance(li, dict) and "Equipment" in (li.get("name") or ""):
                    equipment_text = flatten_entries(li.get("entries") or li.get("entry") or "")

    if not equipment_text and bg.get("startingEquipment"):
        eq_parts = []
        for eq_block in bg["startingEquipment"]:
            if isinstance(eq_block, dict) and "_" in eq_block:
                for item in eq_block["_"]:
                    if isinstance(item, str):
                        eq_parts.append(item.split("|")[0])
                    elif isinstance(item, dict):
                        if "item" in item:
                            qty = item.get("quantity", 1)
                            iname = item["item"].split("|")[0]
                            eq_parts.append(f"{qty}x {iname}" if qty > 1 else iname)
                        elif "special" in item:
                            eq_parts.append(item["special"])
                        elif "value" in item:
                            gp = item["value"] // 100
                            if gp:
                                eq_parts.append(f"{gp} gp")
        equipment_text = ", ".join(eq_parts)

    out = {
        "id": bid,
        "name": name,
        "source": source,
        "skills": skills,
        "tools": tools,
        "languageCount": langs["choose"],
        "languagesFixed": langs["fixed"],
        "equipment": clean_tags(equipment_text),
        "feature": feature,
    }
    if is_homebrew:
        out["homebrew"] = True
    return out


def process_backgrounds():
    raw = fetch_json("backgrounds.json")
    bg_list = raw.get("background", [])
    bg_map = {(b.get("name"), b.get("source")): b for b in bg_list if isinstance(b, dict)}

    out = []
    seen_ids = set()

    for bg in bg_list:
        if "_copy" in bg:
            cp = bg["_copy"]
            parent = bg_map.get((cp.get("name"), cp.get("source")))
            if parent:
                merged = dict(parent)
                merged.update({k: v for k, v in bg.items() if k != "_copy"})
                bg = merged
        if not is_official_2014(bg):
            continue

        obj = normalize_background_obj(bg, is_homebrew=False)
        if obj["id"] in seen_ids:
            continue
        seen_ids.add(obj["id"])
        out.append(obj)

    out.sort(key=lambda x: (x["name"], x["source"]))
    return out


# --- Feats ---
def format_prerequisite(prereqs):
    if not prereqs or not isinstance(prereqs, list):
        return ""
    parts = []
    for p in prereqs:
        if not isinstance(p, dict):
            continue
        p_bits = []
        if "level" in p:
            p_bits.append(f"Level {p['level']}")
        if "race" in p:
            races = [r.get("name", "") for r in p["race"] if isinstance(r, dict)]
            if races:
                p_bits.append(" or ".join(races))
        if "ability" in p:
            abs_list = []
            for ab in p["ability"]:
                for k, v in ab.items():
                    abs_list.append(f"{k.upper()} {v}+")
            if abs_list:
                p_bits.append(" or ".join(abs_list))
        if p.get("spellcasting") or p.get("spellcasting2020"):
            p_bits.append("Spellcasting or Pact Magic")
        if "proficiency" in p:
            profs = []
            for pr in p["proficiency"]:
                for k, v in pr.items():
                    profs.append(f"{v} {k}" if isinstance(v, str) else k)
            if profs:
                p_bits.append("Proficiency with " + ", ".join(profs))
        if "other" in p:
            p_bits.append(clean_tags(p["other"]))
        if p_bits:
            parts.append(", ".join(p_bits))
    return "; ".join(parts)


def extract_feat_ability(raw_ab):
    """Return {options: ['str', ...], amount: 1} if feat grants ability score increase."""
    if not raw_ab or not isinstance(raw_ab, list):
        return None
    opts = []
    amount = 1
    for ab in raw_ab:
        if not isinstance(ab, dict):
            continue
        if "choose" in ab and isinstance(ab["choose"], dict):
            ch = ab["choose"]
            opts.extend(ch.get("from", []))
            amount = ch.get("amount", 1)
        else:
            for k, v in ab.items():
                if k in ABILITY_KEYS:
                    opts.append(k)
                    amount = v
    opts = list(dict.fromkeys(opts))
    if opts:
        return {"options": opts, "amount": amount}
    return None


def normalize_feat_obj(f, is_homebrew=False):
    name = f.get("name", "")
    source = f.get("source", "")
    out = {
        "id": make_id(name, source),
        "name": name,
        "source": source,
        "prerequisite": format_prerequisite(f.get("prerequisite")),
        "ability": extract_feat_ability(f.get("ability")),
        "description": flatten_entries(f.get("entries", [])),
    }
    if is_homebrew:
        out["homebrew"] = True
    return out


def process_feats():
    raw = fetch_json("feats.json")
    out = []
    seen_ids = set()

    for f in raw.get("feat", []):
        if not is_official_2014(f):
            continue
        obj = normalize_feat_obj(f, is_homebrew=False)
        if obj["id"] in seen_ids:
            continue
        seen_ids.add(obj["id"])
        out.append(obj)

    out.sort(key=lambda x: (x["name"], x["source"]))
    return out


# --- Items ---
ITEM_TYPE_LABELS = {
    "M": "Melee Weapon",
    "R": "Ranged Weapon",
    "LA": "Light Armor",
    "MA": "Medium Armor",
    "HA": "Heavy Armor",
    "S": "Shield",
    "A": "Ammunition",
    "AF": "Ammunition (Firearm)",
    "AT": "Artisan's Tools",
    "G": "Adventuring Gear",
    "GS": "Gaming Set",
    "INS": "Musical Instrument",
    "SCF": "Spellcasting Focus",
    "T": "Tools",
    "P": "Potion",
    "FD": "Food & Drink",
    "MNT": "Mount",
    "VEH": "Vehicle",
    "SHP": "Vehicle (Water)",
    "AIR": "Vehicle (Air)",
    "SPC": "Vehicle (Space)",
    "TG": "Trade Good",
    "RG": "Ring",
    "RD": "Rod",
    "WD": "Wand",
    "SC": "Scroll",
    "ST": "Staff",
    "$G": "Gemstone",
    "$A": "Art Object",
    "$C": "Coinage",
    "TAH": "Tack and Harness",
    "EXP": "Explosive",
    "OTH": "Other",
    "GV": "Generic Variant",
}

PROP_MAP = {
    "L": "Light",
    "F": "Finesse",
    "H": "Heavy",
    "2H": "Two-Handed",
    "V": "Versatile",
    "T": "Thrown",
    "A": "Ammunition",
    "LD": "Loading",
    "R": "Reach",
    "S": "Special",
}

DMG_TYPE_MAP = {
    "S": "Slashing",
    "P": "Piercing",
    "B": "Bludgeoning",
    "R": "Radiant",
    "N": "Necrotic",
    "F": "Fire",
    "C": "Cold",
    "L": "Lightning",
    "A": "Acid",
    "T": "Thunder",
    "O": "Force",
    "Y": "Psychic",
    "I": "Poison",
}


def _apply_item_entries_mod(entries, mod):
    result = copy.deepcopy(list(entries or []))
    ops = mod if isinstance(mod, list) else [mod]
    for op in ops:
        if not isinstance(op, dict):
            continue
        mode = op.get("mode")
        items = copy.deepcopy(op.get("items"))
        item_list = items if isinstance(items, list) else ([items] if items is not None else [])
        if mode == "appendArr":
            result.extend(item_list)
        elif mode == "insertArr":
            idx = op.get("index", len(result))
            if idx < 0:
                idx = max(0, len(result) + idx + 1)
            result[idx:idx] = item_list
        elif mode == "replaceArr":
            rep = op.get("replace")
            if isinstance(rep, dict) and "index" in rep:
                idx = rep["index"]
                if 0 <= idx < len(result):
                    result[idx:idx + 1] = item_list
            elif isinstance(rep, str):
                new_res = []
                replaced = False
                for e in result:
                    if isinstance(e, dict) and e.get("name") == rep and not replaced:
                        new_res.extend(item_list)
                        replaced = True
                    else:
                        new_res.append(e)
                if not replaced:
                    new_res.extend(item_list)
                result = new_res
        elif mode == "removeArr":
            names = op.get("names", [])
            if isinstance(names, str):
                names = [names]
            name_set = set(names)
            result = [e for e in result if not (isinstance(e, dict) and e.get("name") in name_set)]
    return result


def resolve_item_copy(it, item_lookup, depth=0):
    if "_copy" not in it or depth > 5:
        return it
    cp = it["_copy"]
    parent = item_lookup.get((cp.get("name"), cp.get("source")))
    if not parent:
        return it
    parent_resolved = resolve_item_copy(parent, item_lookup, depth + 1)
    merged = copy.deepcopy(parent_resolved)
    for k, v in it.items():
        if k != "_copy":
            merged[k] = copy.deepcopy(v)
    mod = cp.get("_mod") or {}
    if "entries" in mod and "entries" not in it:
        merged["entries"] = _apply_item_entries_mod(parent_resolved.get("entries", []), mod["entries"])
    return merged


def resolve_item_entries(raw_entries, it, item_entry_map):
    if not raw_entries or not item_entry_map:
        return raw_entries
    variables = {}
    for k, v in it.items():
        if isinstance(v, list):
            variables[f"item.{k}"] = ", ".join(str(x) for x in v)
        elif isinstance(v, (str, int, float)):
            variables[f"item.{k}"] = v
    resolved = []
    for e in raw_entries:
        if isinstance(e, str) and e.strip().startswith("{#itemEntry "):
            inner = e.strip()[len("{#itemEntry "):-1].strip()
            parts = inner.split("|")
            ie_name = parts[0].strip()
            ie_src = parts[1].strip() if len(parts) > 1 else None
            tpl = item_entry_map.get((ie_name, ie_src)) or next(
                (v for (n, _), v in item_entry_map.items() if n == ie_name), None
            )
            if tpl:
                rendered = render_template_obj(copy.deepcopy(tpl.get("entriesTemplate", [])), variables)
                resolved.extend(rendered)
                continue
        resolved.append(e)
    return resolved


CONSUMABLE_ITEM_TYPES = {"potion", "scroll", "ammunition"}

RARITY_SUGGESTED_PRICING = {
    "common": {"gp": 100, "range": "50–100 gp", "consumable_gp": 50, "consumable_range": "25–50 gp"},
    "uncommon": {"gp": 500, "range": "101–500 gp", "consumable_gp": 250, "consumable_range": "50–250 gp"},
    "rare": {"gp": 5000, "range": "501–5.000 gp", "consumable_gp": 2500, "consumable_range": "250–2.500 gp"},
    "very rare": {"gp": 50000, "range": "5.001–50.000 gp", "consumable_gp": 25000, "consumable_range": "2.500–25.000 gp"},
    "legendary": {"gp": 100000, "range": "50.001+ gp", "consumable_gp": 50000, "consumable_range": "25.000+ gp"},
}

_MUNDANE_PRICES_CACHE = None


def load_mundane_prices():
    global _MUNDANE_PRICES_CACHE
    if _MUNDANE_PRICES_CACHE is not None:
        return _MUNDANE_PRICES_CACHE
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "mundane_prices.json")
    if os.path.exists(p):
        with open(p, "r", encoding="utf-8") as f:
            _MUNDANE_PRICES_CACHE = json.load(f)
    else:
        _MUNDANE_PRICES_CACHE = {}
    return _MUNDANE_PRICES_CACHE


def apply_suggested_pricing(entry):
    """Preenche metadados opcionais de preço sugerido para itens sem valor oficial."""
    for key in ("suggestedValue", "suggestedValueCp", "priceRange", "priceSource"):
        entry.pop(key, None)

    val = (entry.get("value") or "").strip()
    if val and val != "-":
        return entry

    mundane_prices = load_mundane_prices()
    ref = mundane_prices.get(entry.get("id"))
    if ref:
        entry["suggestedValue"] = ref["value"]
        entry["suggestedValueCp"] = int(ref["cp"])
        entry["priceSource"] = ref.get("source", "reference")
        return entry

    rarity = (entry.get("rarity") or "none").strip().lower()
    tier = RARITY_SUGGESTED_PRICING.get(rarity)
    if tier:
        is_consumable = (entry.get("type") or "").strip().lower() in CONSUMABLE_ITEM_TYPES
        gp = tier["consumable_gp"] if is_consumable else tier["gp"]
        price_range = tier["consumable_range"] if is_consumable else tier["range"]
        entry["suggestedValue"] = f"{gp} gp"
        entry["suggestedValueCp"] = gp * 100
        entry["priceRange"] = price_range
        entry["priceSource"] = "dmg-xge"

    return entry


def normalize_item_obj(it, is_homebrew=False, item_entry_map=None):
    name = it.get("name", "")
    source = it.get("source", "PHB")
    itype = (it.get("type") or "").split("|")[0]

    if it.get("weapon") or itype in ("M", "R"):
        cat = "weapon"
    elif it.get("armor") or itype in ("LA", "MA", "HA", "S"):
        cat = "armor"
    else:
        cat = "gear"

    if itype in ITEM_TYPE_LABELS:
        type_label = ITEM_TYPE_LABELS[itype]
    elif itype:
        type_label = itype
    elif it.get("staff"):
        type_label = "Staff"
    elif it.get("poison"):
        type_label = "Poison"
    elif it.get("tattoo"):
        type_label = "Wondrous Item (Tattoo)"
    elif it.get("wondrous"):
        type_label = "Wondrous Item"
    else:
        type_label = "Gear"

    raw_rarity = (it.get("rarity") or "none").strip()
    rarity = "none" if raw_rarity.lower() in ("", "none") else raw_rarity.lower()

    iid = make_id(name, source)
    val_cp = it.get("value", 0) or 0
    if val_cp >= 100 and val_cp % 100 == 0:
        val_str = f"{val_cp // 100} gp"
    elif val_cp >= 10 and val_cp % 10 == 0:
        val_str = f"{val_cp // 10} sp"
    elif val_cp > 0:
        val_str = f"{val_cp} cp"
    else:
        val_str = "-"

    entry = {
        "id": iid,
        "name": name,
        "source": source,
        "category": cat,
        "type": type_label,
        "rarity": rarity,
        "weight": it.get("weight", 0) or 0,
        "value": val_str,
    }
    if is_homebrew:
        entry["homebrew"] = True

    req_attune = it.get("reqAttune")
    if req_attune:
        entry["attunement"] = clean_tags(req_attune) if isinstance(req_attune, str) else True

    raw_entries = list(it.get("entries") or [])
    if it.get("additionalEntries"):
        raw_entries.extend(it["additionalEntries"])
    raw_entries = resolve_item_entries(raw_entries, it, item_entry_map)
    desc = flatten_entries(raw_entries)
    if it.get("packContents"):
        pack_items = []
        for pk in it["packContents"]:
            if isinstance(pk, str):
                pack_items.append(pk.split("|")[0])
            elif isinstance(pk, dict) and "item" in pk:
                q = pk.get("quantity", 1)
                iname = pk["item"].split("|")[0]
                pack_items.append(f"{q}x {iname}" if q > 1 else iname)
        if pack_items:
            desc = ("Includes: " + ", ".join(pack_items) + ("\n" + desc if desc else "")).strip()

    if cat == "weapon":
        props = []
        for p in it.get("property", []):
            pk = p.split("|")[0]
            props.append(PROP_MAP.get(pk, pk))
        entry.update({
            "weaponCategory": it.get("weaponCategory", "martial" if it.get("firearm") else "simple"),
            "dmg1": it.get("dmg1", ""),
            "dmg2": it.get("dmg2", ""),
            "dmgType": DMG_TYPE_MAP.get(it.get("dmgType", ""), it.get("dmgType", "")),
            "properties": props,
            "range": it.get("range", ""),
            "mastery": it.get("mastery", ""),
        })
        if desc:
            entry["description"] = desc
    elif cat == "armor":
        entry.update({
            "armorType": itype,
            "ac": it.get("ac", 10),
            "strength": it.get("strength", ""),
            "stealth": bool(it.get("stealth", False)),
        })
        if desc:
            entry["description"] = desc
    else:
        entry["description"] = desc

    return apply_suggested_pricing(entry)


def process_items():
    raw_base = fetch_json("items-base.json")
    raw_items = fetch_json("items.json")

    item_entry_map = {
        (ie.get("name"), ie.get("source")): ie
        for ie in raw_base.get("itemEntry", [])
        if isinstance(ie, dict)
    }

    raw_list = [
        it for it in (raw_base.get("baseitem", []) + raw_items.get("item", []))
        if isinstance(it, dict)
    ]
    item_lookup = {(it.get("name"), it.get("source")): it for it in raw_list}

    all_raw = []
    for it in raw_list:
        if not is_official_2014(it):
            continue
        all_raw.append(resolve_item_copy(it, item_lookup))

    out = []
    seen_ids = set()

    for it in all_raw:
        entry = normalize_item_obj(it, is_homebrew=False, item_entry_map=item_entry_map)
        if not entry or entry["id"] in seen_ids:
            continue
        seen_ids.add(entry["id"])
        out.append(entry)

    out.sort(key=lambda x: (x["category"], x["name"]))
    return out


# --- Spells ---
def format_spell_time(times):
    if not times or not isinstance(times, list):
        return "1 action"
    t = times[0]
    num = t.get("number", 1)
    unit = t.get("unit", "action")
    if unit == "bonus":
        unit = "bonus action"
    elif unit == "reaction":
        cond = clean_tags(t.get("condition", ""))
        return f"1 reaction ({cond})" if cond else "1 reaction"
    return f"{num} {unit}{'s' if num > 1 and not unit.endswith('s') else ''}"


def format_spell_range(rng):
    if not isinstance(rng, dict):
        return "Self"
    rtype = rng.get("type", "point")
    dist = rng.get("distance", {})
    dtype = dist.get("type", "")
    amount = dist.get("amount", "")
    if dtype in ("self", "touch", "sight", "unlimited"):
        base = dtype.title()
    elif amount:
        base = f"{amount} {dtype}"
    else:
        base = dtype or "Self"

    if rtype == "point":
        return base
    return f"Self ({amount}-{dtype} {rtype})" if amount else f"Self ({rtype})"


def format_spell_components(comp):
    if not isinstance(comp, dict):
        return ""
    parts = []
    if comp.get("v"):
        parts.append("V")
    if comp.get("s"):
        parts.append("S")
    if comp.get("m"):
        m = comp["m"]
        m_txt = m.get("text", "") if isinstance(m, dict) else str(m)
        parts.append(f"M ({clean_tags(m_txt)})")
    return ", ".join(parts)


def format_spell_duration(durs):
    if not durs or not isinstance(durs, list):
        return "Instantaneous", False
    d = durs[0]
    dtype = d.get("type", "instant")
    conc = bool(d.get("concentration", False))
    if dtype == "instant":
        return "Instantaneous", conc
    if dtype == "permanent":
        return "Until dispelled", conc
    if dtype == "special":
        return "Special", conc
    if dtype == "timed":
        dur = d.get("duration", {})
        amt = dur.get("amount", 1)
        unit = dur.get("type", "minute")
        txt = f"{amt} {unit}{'s' if amt > 1 else ''}"
        return (f"Concentration, up to {txt}" if conc else txt), conc
    return dtype.title(), conc


def process_spells():
    idx = fetch_json("spells/index.json")

    # Fetch spell-to-class lookup
    class_lookup = {}
    try:
        sources_lookup = fetch_json("generated/gendata-spell-source-lookup.json")
        # Structure: {sourceLower: {spellNameLower: {class: {classSource: {className: True}}}}}
        for src_lower, spells_dict in sources_lookup.items():
            if not isinstance(spells_dict, dict):
                continue
            for sp_name_lower, data_dict in spells_dict.items():
                if not isinstance(data_dict, dict):
                    continue
                cls_map = data_dict.get("class", {})
                classes_set = class_lookup.setdefault((sp_name_lower, src_lower), set())
                for cls_src, cls_names in cls_map.items():
                    if cls_src.startswith("UA") or cls_src.startswith("XPHB"):
                        continue
                    if isinstance(cls_names, dict):
                        for cname in cls_names.keys():
                            if cname in OFFICIAL_CLASSES:
                                classes_set.add(cname)
    except Exception as e:
        print(f"Warning: could not load spell source lookup ({e}), trying spells/sources.json", file=sys.stderr)

    # Also try spells/sources.json as backup/supplement
    try:
        sp_sources = fetch_json("spells/sources.json")
        for src, sp_dict in sp_sources.items():
            if src.startswith("UA") or src.startswith("XPHB"):
                continue
            if not isinstance(sp_dict, dict):
                continue
            for sp_name, info in sp_dict.items():
                if not isinstance(info, dict):
                    continue
                cls_set = class_lookup.setdefault((sp_name.lower(), src.lower()), set())
                for c_obj in info.get("class", []):
                    if isinstance(c_obj, dict):
                        cname = c_obj.get("name")
                        csrc = c_obj.get("source", "PHB")
                        if cname in OFFICIAL_CLASSES and not csrc.startswith("UA") and not csrc.startswith("XPHB"):
                            cls_set.add(cname)
    except Exception:
        pass

    out = []
    seen_ids = set()

    for src_key, filename in sorted(idx.items()):
        if src_key.startswith("UA") or src_key.startswith("X") or "ua" in filename.lower():
            continue
        raw = fetch_json(f"spells/{filename}")
        for sp in raw.get("spell", []):
            if not is_official_2014(sp):
                continue
            name = sp.get("name", "")
            source = sp.get("source", "")
            sid = make_id(name, source)
            if sid in seen_ids:
                continue
            seen_ids.add(sid)

            dur_text, conc = format_spell_duration(sp.get("duration"))
            ritual = bool(sp.get("meta", {}).get("ritual", False))

            cls_set = set(class_lookup.get((name.lower(), source.lower()), set()))
            # Also check inline classes if present
            inline_cls = sp.get("classes", {}).get("fromClassList", [])
            for c_obj in inline_cls:
                if isinstance(c_obj, dict):
                    cname = c_obj.get("name")
                    csrc = c_obj.get("source", "PHB")
                    if cname in OFFICIAL_CLASSES and not csrc.startswith("UA") and not csrc.startswith("XPHB"):
                        cls_set.add(cname)

            desc = flatten_entries(sp.get("entries", []))
            higher = flatten_entries(sp.get("entriesHigherLevel", []))
            if higher:
                desc = f"{desc}\n\n{higher}".strip()

            out.append({
                "id": sid,
                "name": name,
                "source": source,
                "level": sp.get("level", 0),
                "school": SCHOOL_MAP.get(sp.get("school", ""), sp.get("school", "")),
                "time": format_spell_time(sp.get("time")),
                "range": format_spell_range(sp.get("range")),
                "components": format_spell_components(sp.get("components")),
                "duration": dur_text,
                "concentration": conc,
                "ritual": ritual,
                "classes": sorted(cls_set),
                "description": desc,
            })

    out.sort(key=lambda x: (x["level"], x["name"], x["source"]))
    return out


def merge_homebrew(races, classes, backgrounds, feats, items, spells, materials=None):
    materials = list(materials or [])
    if not HOMEBREW_DIR.exists():
        return races, classes, backgrounds, feats, items, spells, materials

    hb_files = sorted(HOMEBREW_DIR.glob("*.json"))
    if not hb_files:
        return races, classes, backgrounds, feats, items, spells, materials

    # Collect all raw homebrew data across files so cross-file references also work
    hb_races, hb_subraces = [], []
    hb_classes, hb_subclasses = [], []
    hb_cf, hb_scf = [], []
    hb_bgs, hb_feats, hb_items, hb_spells, hb_materials = [], [], [], [], []

    for path in hb_files:
        try:
            raw = json.loads(path.read_text(encoding="utf-8"))
        except Exception as e:
            print(f"Warning: could not parse homebrew {path.name}: {e}", file=sys.stderr)
            continue
        if not isinstance(raw, dict):
            continue
        hb_races.extend(raw.get("race", []))
        hb_subraces.extend(raw.get("subrace", []))
        hb_classes.extend(raw.get("class", []))
        hb_subclasses.extend(raw.get("subclass", []))
        hb_cf.extend(raw.get("classFeature", []))
        hb_scf.extend(raw.get("subclassFeature", []))
        hb_bgs.extend(raw.get("background", []))
        hb_feats.extend(raw.get("feat", []))
        hb_items.extend(raw.get("baseitem", []))
        hb_items.extend(raw.get("item", []))
        hb_spells.extend(raw.get("spell", []))
        hb_materials.extend(raw.get("specialMaterial", []))

    # 1. Races
    if hb_races or hb_subraces:
        race_map = {r["id"]: r for r in races}
        for r in normalize_races_data(hb_races, hb_subraces, filter_official=False, is_homebrew=True):
            race_map[r["id"]] = r
        races = sorted(race_map.values(), key=lambda x: (x["name"], x["source"]))

    # 2. Classes & Subclasses
    cf_map, scf_map = build_feature_maps(hb_cf, hb_scf, filter_official=False)
    cls_by_id = {c["id"]: c for c in classes}
    cls_by_name = {}
    for c in classes:
        cls_by_name.setdefault(c["name"].lower(), []).append(c)

    # First ingest homebrew classes (with any matching homebrew subclasses)
    attached_sub_keys = set()
    for cls in hb_classes:
        if not isinstance(cls, dict) or not cls.get("name"):
            continue
        norm_cls = normalize_class_obj(cls, cf_map, hb_subclasses, scf_map, filter_official=False, is_homebrew=True)
        cls_by_id[norm_cls["id"]] = norm_cls
        cls_by_name.setdefault(norm_cls["name"].lower(), []).append(norm_cls)
        for sc in norm_cls["subclasses"]:
            attached_sub_keys.add(sc["id"])

    # Then attach standalone homebrew subclasses (e.g. Fighter -> Gunslinger) to matching existing classes
    for sc in hb_subclasses:
        if not isinstance(sc, dict) or not sc.get("className"):
            continue
        cname = sc["className"]
        targets = cls_by_name.get(cname.lower(), [])
        for target_cls in targets:
            sc_obj = normalize_subclass_obj(sc, target_cls["name"], target_cls["source"], scf_map, is_homebrew=True)
            if sc_obj["id"] in attached_sub_keys and not target_cls.get("homebrew"):
                continue
            existing_subs = {s["id"]: s for s in target_cls.get("subclasses", [])}
            existing_subs[sc_obj["id"]] = sc_obj
            target_cls["subclasses"] = sorted(existing_subs.values(), key=lambda s: (s["name"], s["source"]))

    classes = sorted(cls_by_id.values(), key=lambda c: c["name"])

    # 3. Backgrounds
    if hb_bgs:
        bg_map = {b["id"]: b for b in backgrounds}
        for b in hb_bgs:
            if isinstance(b, dict) and b.get("name"):
                obj = normalize_background_obj(b, is_homebrew=True)
                bg_map[obj["id"]] = obj
        backgrounds = sorted(bg_map.values(), key=lambda x: (x["name"], x["source"]))

    # 4. Feats
    if hb_feats:
        feat_map = {f["id"]: f for f in feats}
        for f in hb_feats:
            if isinstance(f, dict) and f.get("name"):
                obj = normalize_feat_obj(f, is_homebrew=True)
                feat_map[obj["id"]] = obj
        feats = sorted(feat_map.values(), key=lambda x: (x["name"], x["source"]))

    # 5. Items
    if hb_items:
        item_map = {i["id"]: i for i in items}
        for it in hb_items:
            if not isinstance(it, dict) or not it.get("name"):
                continue
            rarity = it.get("rarity", "none")
            if rarity not in ("none", "None", "", "unknown"):
                continue
            obj = normalize_item_obj(it, is_homebrew=True)
            if obj:
                item_map[obj["id"]] = obj
        items = sorted(item_map.values(), key=lambda x: (x["category"], x["name"]))

    # 6. Spells
    if hb_spells:
        sp_map = {s["id"]: s for s in spells}
        for sp in hb_spells:
            if not isinstance(sp, dict) or not sp.get("name"):
                continue
            name = sp.get("name", "")
            source = sp.get("source", "HB")
            dur_text, conc = format_spell_duration(sp.get("duration"))
            ritual = bool(sp.get("meta", {}).get("ritual", False))
            cls_list = []
            for c_obj in sp.get("classes", {}).get("fromClassList", []):
                if isinstance(c_obj, dict) and c_obj.get("name"):
                    cls_list.append(c_obj["name"])
            desc = flatten_entries(sp.get("entries", []))
            higher = flatten_entries(sp.get("entriesHigherLevel", []))
            if higher:
                desc = f"{desc}\n\n{higher}".strip()
            obj = {
                "id": make_id(name, source),
                "name": name,
                "source": source,
                "level": sp.get("level", 0),
                "school": SCHOOL_MAP.get(sp.get("school", ""), sp.get("school", "")),
                "time": format_spell_time(sp.get("time")),
                "range": format_spell_range(sp.get("range")),
                "components": format_spell_components(sp.get("components")),
                "duration": dur_text,
                "concentration": conc,
                "ritual": ritual,
                "classes": sorted(set(cls_list)),
                "description": desc,
                "homebrew": True,
            }
            sp_map[obj["id"]] = obj
        spells = sorted(sp_map.values(), key=lambda x: (x["level"], x["name"], x["source"]))

    # 7. Special Materials
    if hb_materials:
        mat_map = {m["id"]: m for m in materials}
        for mat in hb_materials:
            if not isinstance(mat, dict) or not mat.get("name"):
                continue
            name = mat.get("name", "")
            source = mat.get("source", "HB")
            obj = dict(mat)
            obj["id"] = mat.get("id") or make_id(name, source)
            obj["source"] = source
            obj["homebrew"] = True
            mat_map[obj["id"]] = obj
        materials = sorted(
            mat_map.values(),
            key=lambda x: (x.get("category", ""), x.get("costMultiplier", 0), x.get("name", "")),
        )

    print(f"Merged {len(hb_files)} homebrew file(s) from {HOMEBREW_DIR}")
    return races, classes, backgrounds, feats, items, spells, materials


def strip_homebrew(races, classes, backgrounds, feats, items, spells):
    races = [r for r in races if not r.get("homebrew")]
    clean_classes = []
    for c in classes:
        if c.get("homebrew"):
            continue
        c = dict(c)
        c["subclasses"] = [s for s in c.get("subclasses", []) if not s.get("homebrew")]
        clean_classes.append(c)
    backgrounds = [b for b in backgrounds if not b.get("homebrew")]
    feats = [f for f in feats if not f.get("homebrew")]
    items = [i for i in items if not i.get("homebrew")]
    spells = [s for s in spells if not s.get("homebrew")]
    return races, clean_classes, backgrounds, feats, items, spells


def load_existing_json(key: str):
    p = JSON_OUT_DIR / f"{key}.json"
    if not p.exists():
        raise FileNotFoundError(f"Missing {p}. Run without --homebrew first to download base 2014 data.")
    return json.loads(p.read_text(encoding="utf-8"))


def save_dataset(key: str, data):
    JSON_OUT_DIR.mkdir(parents=True, exist_ok=True)

    json_path = JSON_OUT_DIR / f"{key}.json"
    json_path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Saved {key}: {len(data) if isinstance(data, list) else 'meta'} items -> {json_path.stat().st_size / 1024:.1f} KB")


def main():
    parser = argparse.ArgumentParser(description="Fetch 5etools 2014 data and merge local homebrews.")
    parser.add_argument("--homebrew", action="store_true", help="Only re-merge data/homebrew/*.json into existing local JSONs (offline).")
    parser.add_argument("--races-only", action="store_true", help="Re-fetch races from 5etools and reuse existing classes/backgrounds/feats/items/spells JSONs.")
    parser.add_argument("--items-only", action="store_true", help="Re-fetch items from 5etools and reuse existing races/classes/backgrounds/feats/spells JSONs.")
    args = parser.parse_args()

    if args.homebrew:
        print("Reloading existing 2014 data and merging data/homebrew/*.json...")
        races = load_existing_json("races")
        classes = load_existing_json("classes")
        backgrounds = load_existing_json("backgrounds")
        feats = load_existing_json("feats")
        items = load_existing_json("items")
        spells = load_existing_json("spells")
        races, classes, backgrounds, feats, items, spells = strip_homebrew(
            races, classes, backgrounds, feats, items, spells
        )
    elif args.races_only:
        print("Fetching 5etools 2014 races and reloading other local datasets...")
        races = process_races()
        classes = load_existing_json("classes")
        backgrounds = load_existing_json("backgrounds")
        feats = load_existing_json("feats")
        items = load_existing_json("items")
        spells = load_existing_json("spells")
        _, classes, backgrounds, feats, items, spells = strip_homebrew(
            [], classes, backgrounds, feats, items, spells
        )
    elif args.items_only:
        print("Fetching 5etools 2014 items and reloading other local datasets...")
        races = load_existing_json("races")
        classes = load_existing_json("classes")
        backgrounds = load_existing_json("backgrounds")
        feats = load_existing_json("feats")
        items = process_items()
        spells = load_existing_json("spells")
        races, classes, backgrounds, feats, _, spells = strip_homebrew(
            races, classes, backgrounds, feats, [], spells
        )
    else:
        print("Fetching 5etools 2014 data...")
        races = process_races()
        classes = process_classes()
        backgrounds = process_backgrounds()
        feats = process_feats()
        items = process_items()
        spells = process_spells()

    materials = []
    races, classes, backgrounds, feats, items, spells, materials = merge_homebrew(
        races, classes, backgrounds, feats, items, spells, materials
    )

    # Collect all distinct sources used
    sources = sorted({
        *(x["source"] for x in races),
        *(x["source"] for x in classes),
        *(sc["source"] for c in classes for sc in c["subclasses"]),
        *(x["source"] for x in backgrounds),
        *(x["source"] for x in feats),
        *(x["source"] for x in items),
        *(x["source"] for x in spells),
        *(x["source"] for x in materials),
    })

    meta = {
        "sources": sources,
        "counts": {
            "races": len(races),
            "classes": len(classes),
            "subclasses": sum(len(c["subclasses"]) for c in classes),
            "backgrounds": len(backgrounds),
            "feats": len(feats),
            "items": len(items),
            "spells": len(spells),
            "materials": len(materials),
        },
    }

    save_dataset("races", races)
    save_dataset("classes", classes)
    save_dataset("backgrounds", backgrounds)
    save_dataset("feats", feats)
    save_dataset("items", items)
    save_dataset("spells", spells)
    save_dataset("materials", materials)
    save_dataset("meta", meta)

    # Check for stray {@ tags
    stray = 0
    for name, ds in [("races", races), ("classes", classes), ("backgrounds", backgrounds), ("feats", feats), ("items", items), ("spells", spells)]:
        txt = json.dumps(ds, ensure_ascii=False)
        hits = txt.count("{@")
        if hits:
            print(f"WARNING: {name} still has {hits} '{{@' occurrences!", file=sys.stderr)
            stray += hits
    print(f"Done! Counts: {meta['counts']} | Stray tags: {stray}")


if __name__ == "__main__":
    main()
