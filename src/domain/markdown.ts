import * as I from "../i18n";
import * as R from "./rules";
import {
  formatClassesLabel,
  formatRaceDisplayLabel,
  getSheetRaceTraits,
} from "./wizardHelpers";
import type { Character, DerivedCharacter } from "../types/dnd";

function yamlQuote(val: unknown): string {
  const s = String(val ?? "").replace(/"/g, '\\"').trim();
  return s ? `"${s}"` : "";
}

export function parseNumericOverride(rawValue: unknown): number | null {
  if (rawValue === "" || rawValue === null || rawValue === undefined) return null;
  const parsed = Number.parseInt(String(rawValue).trim(), 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function buildCharacterMarkdown(char: Character, derived: DerivedCharacter): string {
  const sc = derived.spellcasting;
  const allSpells = R.getData().spells;
  const selectedSpells = allSpells.filter((sp) => (char.spells || []).includes(sp.id));
  const raceCantrip = derived.raceCantrip;
  const raceSpellSet = new Set(raceCantrip ? [raceCantrip.id] : []);
  const allSelectedSpells =
    raceCantrip && !selectedSpells.some((sp) => sp.id === raceCantrip.id)
      ? [...selectedSpells, raceCantrip]
      : selectedSpells;
  const bonusSpellSet = new Set(char.bonusSpells || []);

  const charName = (char.name || "Novo Aventureiro").trim();
  const acInfo = derived.ancestryCulture;
  const raceDisplay = formatRaceDisplayLabel(char, derived, "");
  const raceBaseDisplay = acInfo?.enabled
    ? acInfo.autoLabel || ""
    : derived.race
      ? I.tRaceBaseName(derived.race)
      : "";
  const classDisplay = derived.cls ? I.tClassName(derived.cls) : "";
  const subDisplay = derived.subclass && char.level >= (derived.cls?.subclassLevel || 3)
    ? I.tSubclassName(derived.subclass)
    : "";
  const allClassesLabel = formatClassesLabel(derived, char.level, "");
  const allSubclassesLabel = (derived.classes || [])
    .filter((dc) => dc.subclass && dc.subclassUnlocked)
    .map((dc) => I.tSubclassName(dc.subclass!))
    .join(" / ");
  const bgDisplay = derived.bg ? I.tBgName(derived.bg) : "";
  const alignDisplay = char.alignment ? I.tAlignment(char.alignment) : "";

  const langs = [
    ...(derived.race?.languages?.fixed || []),
    ...(derived.bg?.languagesFixed || []),
    ...R.getSubclassChoiceLanguages(derived.subclassChoices, char.level),
    ...(char.languages || []),
    ...(char.extraLanguages || []),
  ].filter(Boolean);
  const uniqueLangs = [...new Set(langs.length ? langs : ["Common"])].map((l) => I.tLanguage(l));

  const raceTool = R.getResolvedRaceTool(char, derived.race);
  const tools = [
    ...(raceTool ? [raceTool] : []),
    ...R.getFixedTools(derived.classes?.length ? derived.classes : derived.cls, derived.bg),
    ...(char.toolProficiencies || []),
    ...(char.extraTools || []),
  ].filter(Boolean);
  const uniqueTools = [...new Set(tools)];

  const profSaves = R.ABILITY_KEYS
    .filter((k) => derived.saves[k]?.proficient)
    .map((k) => `${R.ABILITY_LABELS[k].pt} (${R.formatMod(derived.saves[k].bonus)})`);

  const profSkills = derived.skills.list
    .filter((sk) => sk.proficient)
    .map((sk) => `${sk.pt} ${R.formatMod(sk.bonus)}${sk.expertise ? " (2x)" : ""}`);

  const resistList = (derived.resistances || []).map((r) => I.tResistance(r));

  const equippedGear = (char.equipment || [])
    .filter((e) => e.equipped)
    .map((e) => {
      const name = I.tItem(e).name;
      const matEff = R.resolveItemMaterialEffects(e, char.sourceFilter);
      const matTag = matEff ? ` [${R.formatMaterialNamesLabel(matEff.materials)}]` : "";
      return `${e.qty > 1 ? `${e.qty}x ` : ""}${name}${matTag}`;
    });

  const summaryLine = [
    raceDisplay || "Aventureiro",
    allClassesLabel || null,
    `Nível ${char.level}`,
  ].filter(Boolean).join(" • ");

  const sheetRaceTraits = acInfo?.enabled ? [] : getSheetRaceTraits(derived.race);
  const showRaceTraitOriginInMd = sheetRaceTraits.some((entry) => entry.isSubraceOrigin);

  const raceTraitsLines = acInfo?.enabled
    ? [
        ...acInfo.ancestryTraits.map((entry) => {
          const trOut = I.tRaceTrait(entry.trait);
          const cleanTxt = String(trOut.text || "").replace(/\s+/g, " ").trim();
          return `  - **${trOut.name}** *(Ancestralidade: ${entry.originLabel})*: ${cleanTxt}`;
        }),
        ...acInfo.cultureTraits.map((entry) => {
          const trOut = I.tRaceTrait(entry.trait);
          const cleanTxt = String(trOut.text || "").replace(/\s+/g, " ").trim();
          return `  - **${trOut.name}** *(Cultura: ${entry.originLabel})*: ${cleanTxt}`;
        }),
      ]
    : sheetRaceTraits.map((entry) => {
        const trOut = I.tRaceTrait(entry.trait);
        const cleanTxt = String(trOut.text || "").replace(/\s+/g, " ").trim();
        return showRaceTraitOriginInMd
          ? `  - **${trOut.name}** *(${entry.originLabel})*: ${cleanTxt}`
          : `  - **${trOut.name}:** ${cleanTxt}`;
      });

  const classFeaturesLines = (derived.features || []).map((f) => {
    const fOut = I.tClassFeature(f);
    const dc = f.classId
      ? (derived.classes || []).find((c) => c.cls.id === f.classId)
      : derived.classes?.[0];
    const srcLbl =
      f.isSubclass && dc?.subclass
        ? I.tSubclassName(dc.subclass)
        : dc
          ? I.tClassName(dc.cls)
          : f.isSubclass && derived.subclass
            ? I.tSubclassName(derived.subclass)
            : classDisplay;
    const cleanTxt = String(fOut.text || "").replace(/\s+/g, " ").trim();
    return `  - **Nv.${f.level} ${fOut.name}** (${srcLbl})${cleanTxt ? `: ${cleanTxt}` : ""}`;
  });

  const featLines = (derived.feats || []).map((f) => {
    const featOut = I.tFeat(f.feat);
    const cleanTxt = String(featOut.description || "").replace(/\s+/g, " ").trim();
    const tag = f.source === "race" ? "Raça" : `Nv.${f.level}`;
    return `  - **${featOut.name}** (${tag}): ${cleanTxt}`;
  });

  const bgFeat = derived.bg?.feature ? I.tBgFeature(derived.bg.feature) : null;

  const weaponLines = derived.weapons.map((w, idx) => {
    const hit = R.formatMod(w.attack.hitBonus);
    const rng = w.range ? `${w.range} ft.` : "corpo a corpo (1,5 m)";
    const masteryTag = w.masteryActive && w.masteryName ? ` | Maestria: ${w.masteryName}` : "";
    const matEff = R.resolveItemMaterialEffects(w, char.sourceFilter);
    const matTag = matEff ? ` [${R.formatMaterialNamesLabel(matEff.materials)}]` : "";
    return `- **Ataque ${idx + 1} (${I.tItem(w).name}${matTag}):** ${hit} para acertar, alcance ${rng}, ${w.attack.dmgStr}${masteryTag}`;
  });
  if (weaponLines.length === 0) {
    weaponLines.push("- **Ataque 1:** +_ para acertar, alcance _, _d_ + _ de dano _");
    weaponLines.push("- **Ataque 2:** ");
  } else if (weaponLines.length === 1) {
    weaponLines.push("- **Ataque 2:** ");
  }

  const spellRows: string[] = [];
  const cantrips = allSelectedSpells
    .filter((s) => s.level === 0)
    .map((s) => `${I.tSpell(s).name}${bonusSpellSet.has(s.id) ? " (Bônus)" : ""}${raceSpellSet.has(s.id) ? " (Raça)" : ""}`);
  spellRows.push(`| Truques | – | ${cantrips.join(", ")} |`);
  const maxLvlToRender = Math.max(
    3,
    sc.maxSpellLevel || 0,
    ...allSelectedSpells.map((s) => s.level || 0)
  );
  for (let lvl = 1; lvl <= maxLvlToRender; lvl++) {
    let slotStr = "";
    if (sc.enabled) {
      if (sc.pact && sc.pact.slotLevel === lvl) {
        slotStr = `${sc.pact.slots} (Pacto)`;
      } else if (sc.slots[lvl - 1] > 0) {
        slotStr = String(sc.slots[lvl - 1]);
      }
    }
    const spNames = allSelectedSpells
      .filter((s) => s.level === lvl)
      .map((s) => `${I.tSpell(s).name}${s.concentration ? " (C)" : ""}${s.ritual ? " (R)" : ""}${bonusSpellSet.has(s.id) ? " (Bônus)" : ""}`)
      .join(", ");
    if (lvl <= 3 || slotStr || spNames) {
      spellRows.push(`| ${lvl}º | ${slotStr} | ${spNames} |`);
    }
  }

  const spellDetailLines = allSelectedSpells
    .slice()
    .sort((a, b) => a.level - b.level || I.tSpell(a).name.localeCompare(I.tSpell(b).name))
    .map((s) => {
      const spOut = I.tSpell(s);
      const lvlLbl = s.level === 0 ? "Truque" : `${s.level}º círculo`;
      const tags = `${s.concentration ? " (C)" : ""}${s.ritual ? " (R)" : ""}${bonusSpellSet.has(s.id) ? " (Bônus)" : ""}${raceSpellSet.has(s.id) ? " (Raça)" : ""}`;
      const cleanDesc = String(spOut.description || "").replace(/\s+/g, " ").trim();
      const meta = [lvlLbl, spOut.school, spOut.time, spOut.range, spOut.components, spOut.duration].filter(Boolean).join(" • ");
      return `- **${spOut.name}**${tags} *(${meta})*: ${cleanDesc}`;
    });

  const equipLines = (char.equipment || []).length > 0
    ? char.equipment.map((e) => {
        const matEff = R.resolveItemMaterialEffects(e, char.sourceFilter);
        const matTag = matEff ? ` [${R.formatMaterialNamesLabel(matEff.materials)}]` : "";
        const matDesc =
          matEff && matEff.effectSummaries.length > 0
            ? ` — *${matEff.effectSummaries.join("; ")}*`
            : "";
        return `- ${e.qty > 1 ? `${e.qty}x ` : ""}${I.tItem(e).name}${matTag}${e.equipped ? " *(Equipado)*" : ""}${e.attunement && e.attuned ? " *(Sintonizado)*" : ""}${matDesc}`;
      })
    : ["- "];
  equipLines.push(
    `- **Carga:** ${R.formatWeight(derived.encumbrance.totalWeightLb)} / ${R.formatWeight(derived.encumbrance.capacityLb)}${derived.encumbrance.isOverencumbered ? " *(Sobrecarga)*" : ""}`
  );
  if (derived.attunement.count > 0) {
    equipLines.push(`- **Sintonização:** ${derived.attunement.count} / ${derived.attunement.limit}`);
  }

  const cur = char.currency || {};
  const moneyLines = [`- PO: ${cur.gp || 0}`];
  if (cur.pp) moneyLines.push(`- PL: ${cur.pp}`);
  if (cur.ep) moneyLines.push(`- PE: ${cur.ep}`);
  if (cur.sp) moneyLines.push(`- PP: ${cur.sp}`);
  if (cur.cp) moneyLines.push(`- PC: ${cur.cp}`);

  const lines = [
    "---",
    "tipo: npc",
    "categoria: aventureiro",
    `nome: ${yamlQuote(charName)}`,
    "aliases: []",
    `raca: ${yamlQuote(raceDisplay)}`,
    `classe: ${yamlQuote(derived.isMulticlass ? allClassesLabel : classDisplay)}`,
    `subclasse: ${yamlQuote(derived.isMulticlass ? allSubclassesLabel : subDisplay)}`,
    `nivel: ${char.level}`,
    `tendencia: ${yamlQuote(alignDisplay)}`,
    `antecedente: ${yamlQuote(bgDisplay)}`,
    "idade: ",
    "status: vivo",
    "atitude: neutro",
    'localizacao: "[[ ]]"',
    "faccoes: []",
    "campanha: ",
    "tags: [npc, aventureiro]",
    "---",
    "<!-- status: vivo | morto | desaparecido | desconhecido ; atitude: aliado | amigavel | neutro | hostil | inimigo -->",
    "",
    "# `= this.nome`",
    "",
    "![[imagem-do-npc.png|250]]",
    "",
    "### 📖 Resumo",
    `> ${summaryLine}`,
    "",
    "### 🧍 Aparência",
    `- **Altura / Peso:** ${derived.race ? `Tamanho ${I.tSize([derived.size])}` : ""}`,
    `- **Traços marcantes:** ${char.notes.appearance || ""}`,
    `- **Vestimenta / Equipamento visível:** ${equippedGear.join(", ")}`,
    "",
    "### 🎭 Personalidade",
    `- **Traço de personalidade:** ${char.notes.personality || ""}`,
    `- **Ideal:** ${char.notes.ideals || ""}`,
    `- **Vínculo:** ${char.notes.bonds || ""}`,
    `- **Defeito:** ${char.notes.flaws || ""}`,
    "- **Maneirismo / Voz:** ",
    "",
    "### 🎯 Motivações e Segredos",
    "- **Objetivo atual:** ",
    "- **Objetivo de longo prazo:** ",
    "- **Segredo:** ",
    "- **Medo:** ",
    "",
    "### 📜 História",
    `- **Origem:** ${bgDisplay ? `Antecedente ${bgDisplay}` : ""}`,
    `- **Eventos importantes:** ${char.notes.backstory || ""}`,
    "- **Como se tornou aventureiro:** ",
    "",
    "### 🤝 Relações",
    "| Personagem / Grupo | Relação | Notas |",
    "|---|---|---|",
    "| [[ ]] | | |",
    "",
    "### 🗺️ Participação na Campanha",
    "- **Primeiro encontro:** [[ ]]",
    "- **Aparições:** ",
    "- **Possíveis ganchos de aventura:** ",
    "  - ",
    "- **Reação aos PJs:** ",
    "",
    "---",
    "",
    "## 🧾 Ficha de Personagem",
    "",
    "### Básico",
    "| CA | PV | Deslocamento | Bônus de Prof. | Iniciativa |",
    "|---|---|---|---|---|",
    `| ${derived.ac} | ${derived.maxHp} | ${I.tSpeed(derived.speedText)} | ${R.formatMod(derived.profBonus)} | ${R.formatMod(derived.initiative)} |`,
    "",
    `**Dados de vida:** ${derived.hitDiceDisplay || `${char.level}d${derived.cls?.hd || 8}`}`,
    `**Percepção passiva:** ${derived.skills.passivePerception}`,
    "",
    "### Atributos",
    "| FOR | DES | CON | INT | SAB | CAR |",
    "|:-:|:-:|:-:|:-:|:-:|:-:|",
    `| ${R.ABILITY_KEYS.map((k) => `${derived.abilities[k].total} (${R.formatMod(derived.abilities[k].mod)})`).join(" | ")} |`,
    "",
    "### Salvaguardas e Perícias",
    `- **Salvaguardas proficientes:** ${profSaves.join(", ")}`,
    `- **Perícias proficientes:** ${profSkills.join(", ")}`,
    `- **Ferramentas:** ${uniqueTools.join(", ")}`,
    `- **Idiomas:** ${uniqueLangs.join(", ")}`,
    "",
    "### Defesas",
    `- **Resistências:** ${resistList.join(", ")}`,
    "- **Imunidades:** ",
    "- **Vulnerabilidades:** ",
    "",
    "### Características de Raça e Classe",
    `- **Raça:** ${raceDisplay}${raceBaseDisplay && raceBaseDisplay !== raceDisplay ? ` (${raceBaseDisplay})` : ""}`,
    ...raceTraitsLines,
    `- **Classe / Subclasse:** ${derived.isMulticlass ? allClassesLabel : `${classDisplay}${subDisplay ? ` / ${subDisplay}` : ""}`}`,
    ...classFeaturesLines,
    ...(bgFeat?.name ? [`- **Antecedente (${bgFeat.name}):** ${String(bgFeat.text || "").replace(/\s+/g, " ").trim()}`] : []),
    `- **Talentos:** ${(derived.feats || []).map((f) => I.tFeat(f.feat).name).join(", ")}`,
    ...featLines,
    "",
    "### Ações",
    ...weaponLines,
    "- **Ação bônus:** ",
    "- **Reação:** ",
    "",
    "### Conjuração",
    ...((sc.casters || []).length > 1
      ? [
          `- **Atributo de conjuração:** ${(sc.casters || [])
            .map((c) => {
              const clsObj = R.getClassById(c.classId);
              return `${clsObj ? I.tClassName(clsObj) : c.className}: ${R.ABILITY_LABELS[c.ability]?.pt || c.ability.toUpperCase()}`;
            })
            .join(" | ")}`,
          `- **CD de salvaguarda:** ${(sc.casters || [])
            .map((c) => {
              const clsObj = R.getClassById(c.classId);
              return `${clsObj ? I.tClassName(clsObj) : c.className}: ${c.saveDC}`;
            })
            .join(" | ")}`,
          `- **Bônus de ataque mágico:** ${(sc.casters || [])
            .map((c) => {
              const clsObj = R.getClassById(c.classId);
              return `${clsObj ? I.tClassName(clsObj) : c.className}: ${R.formatMod(c.attackBonus)}`;
            })
            .join(" | ")}`,
        ]
      : [
          `- **Atributo de conjuração:** ${sc.enabled && sc.ability ? (R.ABILITY_LABELS[sc.ability]?.pt || sc.ability.toUpperCase()) : ""}`,
          `- **CD de salvaguarda:** ${sc.enabled ? sc.saveDC : ""}`,
          `- **Bônus de ataque mágico:** ${sc.enabled && sc.attackBonus !== null ? R.formatMod(sc.attackBonus) : ""}`,
        ]),
    "",
    "| Nível | Espaços | Magias |",
    "|---|---|---|",
    ...spellRows,
    ...(spellDetailLines.length ? ["", "#### Descrições das Magias", ...spellDetailLines] : []),
    "",
    "### Equipamento e Itens Mágicos",
    ...equipLines,
    "",
    "### Tesouro / Dinheiro",
    ...moneyLines,
    "",
    "### Notas de Combate",
    "- **Tática:** ",
    "- **ND estimado:** ",
  ];

  return lines.join("\n") + "\n";
}
