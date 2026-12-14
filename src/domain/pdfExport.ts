import {
  PDFDocument,
  PDFFont,
  PDFPage,
  PageSizes,
  StandardFonts,
  rgb,
  type PDFForm,
} from "pdf-lib";
import * as I from "../i18n";
import type { Character, DerivedCharacter } from "../types/dnd";
import * as R from "./rules";
import { resolveSession } from "./session";
import { formatClassesLabel } from "./wizardHelpers";

const PAGE_W = PageSizes.A4[0]; // 595.28
const PAGE_H = PageSizes.A4[1]; // 841.89
const MARGIN = 24;
const CONTENT_W = PAGE_W - MARGIN * 2; // 547.28

const COLOR_TEXT = rgb(0.1, 0.1, 0.1);
const COLOR_MUTED = rgb(0.42, 0.42, 0.42);
const COLOR_CRIMSON = rgb(0.49, 0.12, 0.12);
const COLOR_BORDER = rgb(0.32, 0.32, 0.32);
const COLOR_SUBTLE = rgb(0.78, 0.78, 0.78);
const COLOR_HEADER_BG = rgb(0.95, 0.94, 0.91);
const COLOR_FIELD_BG = rgb(0.99, 0.99, 0.99);

/**
 * Normalizes text so pdf-lib StandardFonts (WinAnsi) never fail on unsupported Unicode glyphs.
 */
export function toWinAnsiSafe(text: string | number | null | undefined): string {
  if (text === null || text === undefined) return "";
  return String(text)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2022/g, "*")
    .replace(/\u2026/g, "...")
    .replace(/\u00A0/g, " ")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, "");
}

export interface PdfDrawCtx {
  doc: PDFDocument;
  form: PDFForm;
  fontRegular: PDFFont;
  fontBold: PDFFont;
}

export function drawSectionBox(
  page: PDFPage,
  ctx: PdfDrawCtx,
  x: number,
  topY: number,
  w: number,
  h: number,
  title: string
): number {
  const bottomY = topY - h;
  page.drawRectangle({
    x,
    y: bottomY,
    width: w,
    height: h,
    borderColor: COLOR_BORDER,
    borderWidth: 0.9,
    color: rgb(1, 1, 1),
  });
  page.drawRectangle({
    x,
    y: topY - 16,
    width: w,
    height: 16,
    color: COLOR_HEADER_BG,
    borderColor: COLOR_SUBTLE,
    borderWidth: 0.5,
  });
  page.drawText(toWinAnsiSafe(title.toUpperCase()), {
    x: x + 6,
    y: topY - 11.5,
    size: 7.5,
    font: ctx.fontBold,
    color: COLOR_CRIMSON,
  });
  return topY - 20;
}

export function addTextField(
  page: PDFPage,
  ctx: PdfDrawCtx,
  name: string,
  x: number,
  topY: number,
  w: number,
  h: number,
  value: string,
  opts: {
    fontSize?: number;
    multiline?: boolean;
    align?: "left" | "center" | "right";
    border?: boolean;
  } = {}
) {
  const field = ctx.form.createTextField(name);
  const safeVal = toWinAnsiSafe(value);
  if (opts.multiline) {
    field.enableMultiline();
  }
  field.setText(safeVal);
  field.setFontSize(opts.fontSize ?? 8.5);
  field.addToPage(page, {
    x,
    y: topY - h,
    width: w,
    height: h,
    textColor: COLOR_TEXT,
    backgroundColor: COLOR_FIELD_BG,
    borderColor: opts.border === false ? undefined : COLOR_SUBTLE,
    borderWidth: opts.border === false ? 0 : 0.5,
  });
}

export function addCheckBox(
  page: PDFPage,
  ctx: PdfDrawCtx,
  name: string,
  x: number,
  topY: number,
  size: number,
  checked: boolean
) {
  const cb = ctx.form.createCheckBox(name);
  if (checked) cb.check();
  cb.addToPage(page, {
    x,
    y: topY - size,
    width: size,
    height: size,
    borderColor: COLOR_BORDER,
    borderWidth: 0.7,
    backgroundColor: rgb(1, 1, 1),
    textColor: COLOR_CRIMSON,
  });
}

function drawLabeledField(
  page: PDFPage,
  ctx: PdfDrawCtx,
  name: string,
  label: string,
  value: string,
  x: number,
  topY: number,
  w: number,
  fieldH = 15,
  fontSize = 8.5
) {
  page.drawText(toWinAnsiSafe(label), {
    x,
    y: topY - 7,
    size: 6.5,
    font: ctx.fontBold,
    color: COLOR_MUTED,
  });
  addTextField(page, ctx, name, x, topY - 9, w, fieldH, value, { fontSize });
}

function drawPage1(
  page: PDFPage,
  ctx: PdfDrawCtx,
  char: Character,
  derived: DerivedCharacter
) {
  const session = resolveSession(char.session, derived.maxHp);
  const classLabel = formatClassesLabel(derived, char.level, "Sem Classe");
  const raceDisplay = derived.race ? I.tRaceName(derived.race) : "-";
  const bgDisplay = derived.bg ? I.tBgName(derived.bg) : "-";

  // Top Header Banner
  const bannerTop = PAGE_H - MARGIN;
  const bannerH = 74;
  page.drawRectangle({
    x: MARGIN,
    y: bannerTop - bannerH,
    width: CONTENT_W,
    height: bannerH,
    borderColor: COLOR_CRIMSON,
    borderWidth: 1.2,
    color: COLOR_HEADER_BG,
  });

  // Character Name (left)
  page.drawText("FORJA DE FICHAS D&D 5E", {
    x: MARGIN + 8,
    y: bannerTop - 11,
    size: 7,
    font: ctx.fontBold,
    color: COLOR_CRIMSON,
  });
  drawLabeledField(
    page,
    ctx,
    "char_name",
    "Nome do Personagem",
    char.name || "Sem Nome",
    MARGIN + 8,
    bannerTop - 16,
    180,
    20,
    11
  );
  drawLabeledField(
    page,
    ctx,
    "player_name",
    "Jogador",
    char.playerName || "",
    MARGIN + 8,
    bannerTop - 44,
    100,
    14,
    8
  );
  drawLabeledField(
    page,
    ctx,
    "prof_bonus",
    "Proficiência",
    R.formatMod(derived.profBonus),
    MARGIN + 114,
    bannerTop - 44,
    74,
    14,
    8.5
  );

  // Meta grid (right)
  const metaX = MARGIN + 198;
  const metaW = CONTENT_W - 206;
  const colW = (metaW - 8) / 2;
  drawLabeledField(
    page,
    ctx,
    "class_level",
    "Classe & Nível",
    `${classLabel} (${char.level})`,
    metaX,
    bannerTop - 10,
    colW,
    15,
    8.5
  );
  drawLabeledField(
    page,
    ctx,
    "background",
    "Antecedente",
    bgDisplay,
    metaX + colW + 8,
    bannerTop - 10,
    colW,
    15,
    8.5
  );
  drawLabeledField(
    page,
    ctx,
    "race",
    "Raça",
    raceDisplay,
    metaX,
    bannerTop - 40,
    colW,
    15,
    8.5
  );
  drawLabeledField(
    page,
    ctx,
    "alignment",
    "Alinhamento",
    I.tAlignment(char.alignment),
    metaX + colW + 8,
    bannerTop - 40,
    colW,
    15,
    8.5
  );

  // 3-column body below banner
  const bodyTop = bannerTop - bannerH - 10;
  const gap = 8;
  const col1W = 166;
  const col2W = 190;
  const col3W = CONTENT_W - col1W - col2W - gap * 2; // 175.28
  const col1X = MARGIN;
  const col2X = col1X + col1W + gap;
  const col3X = col2X + col2W + gap;

  // --- Column 1: Abilities, Saves, Skills ---
  // Abilities (2x3 grid)
  const abH = 128;
  let curY1 = drawSectionBox(page, ctx, col1X, bodyTop, col1W, abH, "Atributos");
  const abBoxW = (col1W - 18) / 2;
  const abBoxH = 31;
  R.ABILITY_KEYS.forEach((k, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const bx = col1X + 6 + col * (abBoxW + 6);
    const by = curY1 - row * (abBoxH + 4);
    const ab = derived.abilities[k];
    page.drawRectangle({
      x: bx,
      y: by - abBoxH,
      width: abBoxW,
      height: abBoxH,
      borderColor: COLOR_SUBTLE,
      borderWidth: 0.6,
      color: COLOR_HEADER_BG,
    });
    page.drawText(toWinAnsiSafe(R.ABILITY_LABELS[k].short), {
      x: bx + 4,
      y: by - 9,
      size: 6.8,
      font: ctx.fontBold,
      color: COLOR_CRIMSON,
    });
    addTextField(page, ctx, `ab_${k}_mod`, bx + 4, by - 12, 32, 15, R.formatMod(ab.mod), {
      fontSize: 9,
    });
    addTextField(page, ctx, `ab_${k}_score`, bx + 39, by - 12, abBoxW - 43, 15, String(ab.total), {
      fontSize: 8.5,
    });
  });

  // Saving Throws
  const savesTop = bodyTop - abH - 8;
  const savesH = 104;
  curY1 = drawSectionBox(page, ctx, col1X, savesTop, col1W, savesH, "Salvaguardas");
  R.ABILITY_KEYS.forEach((k, idx) => {
    const ry = curY1 - idx * 13.5;
    const sv = derived.saves[k];
    addCheckBox(page, ctx, `save_${k}_prof`, col1X + 6, ry - 1, 9, sv.proficient);
    page.drawText(toWinAnsiSafe(`${R.ABILITY_LABELS[k].pt} (${R.ABILITY_LABELS[k].short})`), {
      x: col1X + 19,
      y: ry - 8.5,
      size: 7.5,
      font: ctx.fontRegular,
      color: COLOR_TEXT,
    });
    addTextField(page, ctx, `save_${k}_bonus`, col1X + col1W - 34, ry, 28, 11.5, R.formatMod(sv.bonus), {
      fontSize: 7.8,
    });
  });

  // Skills (18 skills + Passive Perception)
  const skillsTop = savesTop - savesH - 8;
  const skillsH = skillsTop - MARGIN;
  curY1 = drawSectionBox(page, ctx, col1X, skillsTop, col1W, skillsH, "Perícias");
  derived.skills.list.forEach((sk, idx) => {
    const ry = curY1 - idx * 13.8;
    addCheckBox(
      page,
      ctx,
      `skill_${sk.key}_prof`,
      col1X + 6,
      ry - 1,
      8.5,
      sk.proficient || sk.expertise
    );
    const label = `${sk.pt} (${R.ABILITY_LABELS[sk.ability].short})${sk.expertise ? " *" : ""}`;
    page.drawText(toWinAnsiSafe(label), {
      x: col1X + 18,
      y: ry - 8,
      size: 7,
      font: ctx.fontRegular,
      color: COLOR_TEXT,
    });
    addTextField(
      page,
      ctx,
      `skill_${sk.key}_bonus`,
      col1X + col1W - 32,
      ry,
      26,
      11.5,
      R.formatMod(sk.bonus),
      { fontSize: 7.5 }
    );
  });

  // Passive Perception at bottom of skills box
  const ppY = skillsTop - skillsH + 18;
  page.drawText("Percepção Passiva", {
    x: col1X + 6,
    y: ppY - 9,
    size: 7.5,
    font: ctx.fontBold,
    color: COLOR_TEXT,
  });
  addTextField(
    page,
    ctx,
    "passive_perception",
    col1X + col1W - 34,
    ppY,
    28,
    13,
    String(derived.skills.passivePerception),
    { fontSize: 8 }
  );

  // --- Column 2: Combat, Vitality, Attacks ---
  const combatH = 166;
  const curY2 = drawSectionBox(page, ctx, col2X, bodyTop, col2W, combatH, "Combate & Vitalidade");
  const statW = (col2W - 24) / 3;
  drawLabeledField(page, ctx, "combat_ac", "CA", String(derived.ac), col2X + 6, curY2, statW, 17, 10);
  drawLabeledField(
    page,
    ctx,
    "combat_init",
    "Iniciativa",
    R.formatMod(derived.initiative),
    col2X + 12 + statW,
    curY2,
    statW,
    17,
    10
  );
  drawLabeledField(
    page,
    ctx,
    "combat_speed",
    "Desloc.",
    I.tSpeedNum(derived.speed),
    col2X + 18 + statW * 2,
    curY2,
    statW,
    17,
    8.5
  );

  const hpRowY = curY2 - 32;
  drawLabeledField(
    page,
    ctx,
    "hp_max",
    "PV Máx",
    String(derived.maxHp),
    col2X + 6,
    hpRowY,
    statW,
    17,
    9.5
  );
  drawLabeledField(
    page,
    ctx,
    "hp_current",
    "PV Atuais",
    String(session.effectiveHp),
    col2X + 12 + statW,
    hpRowY,
    statW,
    17,
    9.5
  );
  drawLabeledField(
    page,
    ctx,
    "hp_temp",
    "PV Temp",
    String(session.tempHp || 0),
    col2X + 18 + statW * 2,
    hpRowY,
    statW,
    17,
    9.5
  );

  const hdRowY = hpRowY - 32;
  drawLabeledField(
    page,
    ctx,
    "hit_dice",
    "Dados de Vida",
    derived.hitDiceDisplay || `${char.level}d${derived.cls?.hd || 8}`,
    col2X + 6,
    hdRowY,
    col2W - 12,
    15,
    8.5
  );

  // Death Saves
  const dsY = hdRowY - 30;
  page.drawText("Testes contra a Morte:", {
    x: col2X + 6,
    y: dsY - 8,
    size: 7,
    font: ctx.fontBold,
    color: COLOR_MUTED,
  });
  page.drawText("Suc.", { x: col2X + 6, y: dsY - 21, size: 7, font: ctx.fontRegular, color: COLOR_TEXT });
  [1, 2, 3].forEach((idx) => {
    addCheckBox(
      page,
      ctx,
      `death_suc_${idx}`,
      col2X + 24 + (idx - 1) * 12,
      dsY - 14,
      9,
      session.deathSaves.successes >= idx
    );
  });
  page.drawText("Fal.", { x: col2X + 94, y: dsY - 21, size: 7, font: ctx.fontRegular, color: COLOR_TEXT });
  [1, 2, 3].forEach((idx) => {
    addCheckBox(
      page,
      ctx,
      `death_fail_${idx}`,
      col2X + 112 + (idx - 1) * 12,
      dsY - 14,
      9,
      session.deathSaves.failures >= idx
    );
  });

  // Attacks & Weapons
  const atkTop = bodyTop - combatH - 8;
  const atkH = atkTop - MARGIN;
  const curAtkY = drawSectionBox(page, ctx, col2X, atkTop, col2W, atkH, "Ataques & Armas");
  page.drawText("Arma", { x: col2X + 6, y: curAtkY - 7, size: 6.8, font: ctx.fontBold, color: COLOR_MUTED });
  page.drawText("Acerto", { x: col2X + 98, y: curAtkY - 7, size: 6.8, font: ctx.fontBold, color: COLOR_MUTED });
  page.drawText("Dano", { x: col2X + 132, y: curAtkY - 7, size: 6.8, font: ctx.fontBold, color: COLOR_MUTED });

  const weaponRows = Math.max(6, Math.min(10, derived.weapons.length + 2));
  for (let i = 0; i < weaponRows; i += 1) {
    const w = derived.weapons[i];
    const ry = curAtkY - 11 - i * 18;
    if (ry - 15 < atkTop - atkH + 85) break;
    addTextField(page, ctx, `weapon_${i}_name`, col2X + 6, ry, 88, 15, w ? I.tItem(w).name : "", {
      fontSize: 7.5,
    });
    addTextField(
      page,
      ctx,
      `weapon_${i}_hit`,
      col2X + 97,
      ry,
      31,
      15,
      w ? R.formatMod(w.attack.hitBonus) : "",
      { fontSize: 7.5 }
    );
    addTextField(
      page,
      ctx,
      `weapon_${i}_dmg`,
      col2X + 131,
      ry,
      col2W - 137,
      15,
      w ? w.attack.dmgStr : "",
      { fontSize: 7.2 }
    );
  }

  // Resistances / Darkvision notes at bottom of col2
  const extraCombatY = atkTop - atkH + 74;
  drawLabeledField(
    page,
    ctx,
    "senses_resistances",
    "Sentidos & Resistências",
    [
      derived.darkvision ? `Visão no Escuro: ${I.tSpeedNum(derived.darkvision)}` : "",
      derived.resistances.length
        ? `Resistências: ${derived.resistances.map((r) => I.tResistance(r)).join(", ")}`
        : "",
    ]
      .filter(Boolean)
      .join(" | "),
    col2X + 6,
    extraCombatY,
    col2W - 12,
    56,
    7.5
  );

  // --- Column 3: Equipment, Coins, Encumbrance, Attunement ---
  const coinsH = 88;
  const curY3 = drawSectionBox(page, ctx, col3X, bodyTop, col3W, coinsH, "Moedas & Carga");
  const coinKeys = ["pp", "gp", "ep", "sp", "cp"] as const;
  const coinW = (col3W - 24) / 5;
  coinKeys.forEach((ck, idx) => {
    drawLabeledField(
      page,
      ctx,
      `coin_${ck}`,
      ck.toUpperCase(),
      String(char.currency?.[ck] || 0),
      col3X + 6 + idx * (coinW + 3),
      curY3,
      coinW,
      15,
      8
    );
  });
  drawLabeledField(
    page,
    ctx,
    "encumbrance",
    "Carga",
    `${R.formatWeight(derived.encumbrance.totalWeightLb)} / ${R.formatWeight(derived.encumbrance.capacityLb)}${
      derived.encumbrance.isOverencumbered ? " (Sobrecarga)" : ""
    }`,
    col3X + 6,
    curY3 - 30,
    col3W - 12,
    14,
    7.5
  );
  page.drawText(
    toWinAnsiSafe(`Sintonização: ${derived.attunement.count} / ${derived.attunement.limit}`),
    {
      x: col3X + 6,
      y: curY3 - 61,
      size: 7.2,
      font: ctx.fontRegular,
      color: COLOR_MUTED,
    }
  );

  // Equipment list
  const eqTop = bodyTop - coinsH - 8;
  const eqH = eqTop - MARGIN;
  const curEqY = drawSectionBox(page, ctx, col3X, eqTop, col3W, eqH, "Equipamento");
  const eqText =
    char.equipment.length === 0
      ? ""
      : char.equipment
          .map(
            (e) =>
              `${e.qty > 1 ? `${e.qty}x ` : ""}${I.tItem(e).name}${e.equipped ? " (Eq)" : ""}${
                e.attunement && e.attuned ? " (Sint)" : ""
              }`
          )
          .join("\n");
  addTextField(page, ctx, "equipment_list", col3X + 6, curEqY, col3W - 12, eqH - 28, eqText, {
    multiline: true,
    fontSize: 7.8,
  });
}

/**
 * Generates an editable AcroForm A4 PDF character sheet from Character + DerivedCharacter.
 */
export async function buildCharacterPdfBytes(
  char: Character,
  derived: DerivedCharacter
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(toWinAnsiSafe(`${char.name || "Personagem"} - Ficha D&D 5e`));
  doc.setCreator("Forja de Fichas D&D 5e");

  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const form = doc.getForm();
  const ctx: PdfDrawCtx = { doc, form, fontRegular, fontBold };

  const page1 = doc.addPage([PAGE_W, PAGE_H]);
  drawPage1(page1, ctx, char, derived);

  form.updateFieldAppearances(fontRegular);
  return doc.save();
}
