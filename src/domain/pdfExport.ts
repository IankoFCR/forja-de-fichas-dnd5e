import {
  PDFDocument,
  PDFFont,
  PDFPage,
  PageSizes,
  StandardFonts,
  TextAlignment,
  rgb,
  type PDFForm,
  type RGB,
} from "pdf-lib";
import * as I from "../i18n";
import type { Character, DerivedCharacter, ThemeMode } from "../types/dnd";
import * as R from "./rules";
import { resolveSession } from "./session";
import { DEFAULT_THEME, getThemeDefinition, isValidTheme } from "./themes";
import { formatClassesLabel } from "./wizardHelpers";

const PAGE_W = PageSizes.A4[0]; // 595.28
const PAGE_H = PageSizes.A4[1]; // 841.89
const MARGIN = 20;
const CONTENT_W = PAGE_W - MARGIN * 2; // 555.28

export interface PdfThemePalette {
  pageBg: RGB;
  cardBg: RGB;
  surfaceBg: RGB;
  inputBg: RGB;
  borderSubtle: RGB;
  borderStrong: RGB;
  textPrimary: RGB;
  textSecondary: RGB;
  textMuted: RGB;
  accent: RGB;
  accentSoft: RGB;
  crimson: RGB;
  emerald: RGB;
}

function hex(code: string): RGB {
  const clean = code.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return rgb(r, g, b);
}

/**
 * Palettes mirrored directly from the CSS custom properties in src/styles/styles.css.
 */
export const PDF_THEME_PALETTES: Record<ThemeMode, PdfThemePalette> = {
  dark: {
    pageBg: hex("#0b0c10"),
    cardBg: hex("#161921"),
    surfaceBg: hex("#111319"),
    inputBg: hex("#0d0f14"),
    borderSubtle: hex("#262a36"),
    borderStrong: hex("#3b4152"),
    textPrimary: hex("#f2f3f5"),
    textSecondary: hex("#a2a9b8"),
    textMuted: hex("#7b8496"),
    accent: hex("#d6ab5c"),
    accentSoft: hex("#26221c"),
    crimson: hex("#df5555"),
    emerald: hex("#3eb489"),
  },
  light: {
    pageBg: hex("#f4f1ea"),
    cardBg: hex("#ffffff"),
    surfaceBg: hex("#fbf9f5"),
    inputBg: hex("#f7f4ee"),
    borderSubtle: hex("#dedad0"),
    borderStrong: hex("#b9b4a8"),
    textPrimary: hex("#17191f"),
    textSecondary: hex("#4a5160"),
    textMuted: hex("#5c6473"),
    accent: hex("#8c6010"),
    accentSoft: hex("#f5efe2"),
    crimson: hex("#c53030"),
    emerald: hex("#1f7a5a"),
  },
  "catppuccin-latte": {
    pageBg: hex("#eff1f5"),
    cardBg: hex("#f9fafc"),
    surfaceBg: hex("#e6e9ef"),
    inputBg: hex("#eff1f5"),
    borderSubtle: hex("#ccd0da"),
    borderStrong: hex("#aeb4c6"),
    textPrimary: hex("#4c4f69"),
    textSecondary: hex("#5c5f77"),
    textMuted: hex("#6c6f85"),
    accent: hex("#8839ef"),
    accentSoft: hex("#ebe4f7"),
    crimson: hex("#d20f39"),
    emerald: hex("#2c7a1d"),
  },
  "catppuccin-frappe": {
    pageBg: hex("#303446"),
    cardBg: hex("#363a4f"),
    surfaceBg: hex("#292c3c"),
    inputBg: hex("#232634"),
    borderSubtle: hex("#454a63"),
    borderStrong: hex("#5c6382"),
    textPrimary: hex("#c6d0f5"),
    textSecondary: hex("#b5bfe2"),
    textMuted: hex("#949bb9"),
    accent: hex("#ca9ee6"),
    accentSoft: hex("#3e3852"),
    crimson: hex("#e78284"),
    emerald: hex("#a6d189"),
  },
  "catppuccin-macchiato": {
    pageBg: hex("#24273a"),
    cardBg: hex("#2c3046"),
    surfaceBg: hex("#1e2030"),
    inputBg: hex("#181926"),
    borderSubtle: hex("#3b405c"),
    borderStrong: hex("#52587a"),
    textPrimary: hex("#cad3f5"),
    textSecondary: hex("#b8c0e0"),
    textMuted: hex("#939ab7"),
    accent: hex("#c6a0f6"),
    accentSoft: hex("#35304d"),
    crimson: hex("#ee99a0"),
    emerald: hex("#a6da95"),
  },
  "catppuccin-mocha": {
    pageBg: hex("#1e1e2e"),
    cardBg: hex("#252637"),
    surfaceBg: hex("#181825"),
    inputBg: hex("#11111b"),
    borderSubtle: hex("#34364d"),
    borderStrong: hex("#4a4d69"),
    textPrimary: hex("#cdd6f4"),
    textSecondary: hex("#bac2de"),
    textMuted: hex("#9399b2"),
    accent: hex("#cba6f7"),
    accentSoft: hex("#2f2945"),
    crimson: hex("#f38ba8"),
    emerald: hex("#a6e3a1"),
  },
};

export function getPdfThemePalette(theme?: ThemeMode): PdfThemePalette {
  const key = theme && isValidTheme(theme) ? theme : DEFAULT_THEME;
  return PDF_THEME_PALETTES[key];
}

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
  fontSerifBold: PDFFont;
  palette: PdfThemePalette;
  themeLabel: string;
}

/**
 * Draws the themed page canvas and outer .printable-sheet frame with a 3pt accent top bar.
 */
function drawSheetFrame(page: PDFPage, ctx: PdfDrawCtx, pageNum: number, totalPages: number) {
  const { palette } = ctx;
  // Full page root background
  page.drawRectangle({
    x: 0,
    y: 0,
    width: PAGE_W,
    height: PAGE_H,
    color: palette.pageBg,
  });

  // Outer .printable-sheet card
  const cardX = MARGIN - 6;
  const cardY = MARGIN - 4;
  const cardW = CONTENT_W + 12;
  const cardH = PAGE_H - MARGIN * 2 + 8;
  page.drawRectangle({
    x: cardX,
    y: cardY,
    width: cardW,
    height: cardH,
    color: palette.cardBg,
    borderColor: palette.borderStrong,
    borderWidth: 0.9,
  });

  // 3pt top accent bar (mirrors .printable-sheet border-top: 3px solid var(--accent-gold))
  page.drawRectangle({
    x: cardX,
    y: cardY + cardH - 3,
    width: cardW,
    height: 3,
    color: palette.accent,
  });

  // Subtle footer
  page.drawText(
    toWinAnsiSafe(`Forja de Fichas D&D 5e  *  Tema: ${ctx.themeLabel}  *  Página ${pageNum} de ${totalPages}`),
    {
      x: MARGIN,
      y: 7,
      size: 6.5,
      font: ctx.fontRegular,
      color: palette.textMuted,
    }
  );
}

/**
 * Mirrors .sheet-box + .sheet-box-title from FinalSheet.
 */
export function drawSectionBox(
  page: PDFPage,
  ctx: PdfDrawCtx,
  x: number,
  topY: number,
  w: number,
  h: number,
  title: string
): number {
  const { palette } = ctx;
  const bottomY = topY - h;
  page.drawRectangle({
    x,
    y: bottomY,
    width: w,
    height: h,
    color: palette.surfaceBg,
    borderColor: palette.borderSubtle,
    borderWidth: 0.8,
  });

  // Title text in accent color + bottom divider line (mirrors .sheet-box-title)
  page.drawText(toWinAnsiSafe(title.toUpperCase()), {
    x: x + 8,
    y: topY - 12.5,
    size: 7.4,
    font: ctx.fontBold,
    color: palette.accent,
  });
  page.drawLine({
    start: { x: x + 8, y: topY - 17 },
    end: { x: x + w - 8, y: topY - 17 },
    thickness: 0.6,
    color: palette.borderSubtle,
  });
  return topY - 22;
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
    align?: TextAlignment;
    border?: boolean;
    textColor?: RGB;
    bgColor?: RGB;
    borderColor?: RGB;
  } = {}
) {
  const { palette } = ctx;
  const field = ctx.form.createTextField(name);
  const safeVal = toWinAnsiSafe(value);
  if (opts.multiline) {
    field.enableMultiline();
  }
  if (opts.align !== undefined) {
    field.setAlignment(opts.align);
  }
  field.setText(safeVal);
  field.addToPage(page, {
    x,
    y: topY - h,
    width: w,
    height: h,
    textColor: opts.textColor ?? palette.textPrimary,
    backgroundColor: opts.bgColor ?? palette.inputBg,
    borderColor: opts.border === false ? undefined : opts.borderColor ?? palette.borderSubtle,
    borderWidth: opts.border === false ? 0 : 0.5,
  });
  field.setFontSize(opts.fontSize ?? 8.5);
}

export function addCheckBox(
  page: PDFPage,
  ctx: PdfDrawCtx,
  name: string,
  x: number,
  topY: number,
  size: number,
  checked: boolean,
  accentColor?: RGB
) {
  const { palette } = ctx;
  const cb = ctx.form.createCheckBox(name);
  if (checked) cb.check();
  cb.addToPage(page, {
    x,
    y: topY - size,
    width: size,
    height: size,
    borderColor: checked ? accentColor ?? palette.accent : palette.borderStrong,
    borderWidth: 0.75,
    backgroundColor: palette.inputBg,
    textColor: accentColor ?? palette.accent,
  });
}

function drawMetaCell(
  page: PDFPage,
  ctx: PdfDrawCtx,
  name: string,
  label: string,
  value: string,
  x: number,
  topY: number,
  w: number,
  fieldH = 14,
  fontSize = 8.5
) {
  const { palette } = ctx;
  page.drawText(toWinAnsiSafe(label.toUpperCase()), {
    x,
    y: topY - 6.5,
    size: 6,
    font: ctx.fontBold,
    color: palette.textMuted,
  });
  addTextField(page, ctx, name, x, topY - 8.5, w, fieldH, value, {
    fontSize,
    border: false,
    bgColor: palette.cardBg,
  });
  page.drawLine({
    start: { x, y: topY - 8.5 - fieldH - 1 },
    end: { x: x + w, y: topY - 8.5 - fieldH - 1 },
    thickness: 0.6,
    color: palette.borderSubtle,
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
  fontSize = 8.5,
  multiline = false,
  align?: TextAlignment
) {
  const { palette } = ctx;
  page.drawText(toWinAnsiSafe(label.toUpperCase()), {
    x,
    y: topY - 6.5,
    size: 6.2,
    font: ctx.fontBold,
    color: palette.textMuted,
  });
  addTextField(page, ctx, name, x, topY - 9, w, fieldH, value, {
    fontSize,
    multiline,
    align,
  });
}

function drawPage1(
  page: PDFPage,
  ctx: PdfDrawCtx,
  char: Character,
  derived: DerivedCharacter
) {
  const { palette } = ctx;
  const session = resolveSession(char.session, derived.maxHp);
  const classLabel = formatClassesLabel(derived, char.level, "Sem Classe");
  const raceDisplay = derived.race ? I.tRaceName(derived.race) : "-";
  const bgDisplay = derived.bg ? I.tBgName(derived.bg) : "-";

  // --- Header Banner (mirrors .sheet-banner) ---
  const bannerTop = PAGE_H - MARGIN - 10;
  const bannerH = 66;

  // Left: Character Name (editable) + subtitle
  page.drawText("NOME DO PERSONAGEM", {
    x: MARGIN + 4,
    y: bannerTop - 6,
    size: 6,
    font: ctx.fontBold,
    color: palette.accent,
  });
  addTextField(
    page,
    ctx,
    "char_name",
    MARGIN + 4,
    bannerTop - 9,
    182,
    24,
    char.name || "Sem Nome",
    {
      fontSize: 14,
      border: false,
      bgColor: palette.cardBg,
      textColor: palette.textPrimary,
    }
  );
  page.drawText(
    toWinAnsiSafe(`Nível ${char.level} ${derived.race ? raceDisplay : "Sem Raça"}  *  ${classLabel}`),
    {
      x: MARGIN + 4,
      y: bannerTop - 44,
      size: 7.8,
      font: ctx.fontRegular,
      color: palette.textSecondary,
    }
  );

  // Right: 3x2 Meta Grid (mirrors .sheet-meta-grid)
  const metaX = MARGIN + 196;
  const metaW = CONTENT_W - 200;
  const metaColW = (metaW - 16) / 3;
  drawMetaCell(page, ctx, "class_level", "Classe & Nível", `${classLabel} (${char.level})`, metaX, bannerTop - 2, metaColW);
  drawMetaCell(page, ctx, "background", "Antecedente", bgDisplay, metaX + metaColW + 8, bannerTop - 2, metaColW);
  drawMetaCell(page, ctx, "race", "Raça", raceDisplay, metaX + (metaColW + 8) * 2, bannerTop - 2, metaColW);

  drawMetaCell(page, ctx, "alignment", "Alinhamento", I.tAlignment(char.alignment), metaX, bannerTop - 32, metaColW);
  drawMetaCell(page, ctx, "player_name", "Jogador", char.playerName || "-", metaX + metaColW + 8, bannerTop - 32, metaColW);
  drawMetaCell(page, ctx, "prof_bonus", "Bônus de Proficiência", R.formatMod(derived.profBonus), metaX + (metaColW + 8) * 2, bannerTop - 32, metaColW);

  // 2pt gold divider under banner (mirrors .sheet-banner border-bottom: 2px solid var(--accent-gold))
  const bannerBottom = bannerTop - bannerH;
  page.drawLine({
    start: { x: MARGIN + 2, y: bannerBottom },
    end: { x: MARGIN + CONTENT_W - 2, y: bannerBottom },
    thickness: 1.8,
    color: palette.accent,
  });

  // --- 3-Column Sheet Grid (mirrors .sheet-columns) ---
  const bodyTop = bannerBottom - 10;
  const gap = 9;
  const col1W = 172;
  const col2W = 196;
  const col3W = CONTENT_W - col1W - col2W - gap * 2;
  const col1X = MARGIN + 2;
  const col2X = col1X + col1W + gap;
  const col3X = col2X + col2W + gap;

  // === COLUMN 1: Abilities (2x3 cards), Saves, Skills ===
  const abGap = 6;
  const abBoxW = (col1W - abGap) / 2;
  const abBoxH = 46;
  R.ABILITY_KEYS.forEach((k, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const bx = col1X + col * (abBoxW + abGap);
    const by = bodyTop - row * (abBoxH + abGap);
    const ab = derived.abilities[k];

    // .sheet-ab-box
    page.drawRectangle({
      x: bx,
      y: by - abBoxH,
      width: abBoxW,
      height: abBoxH,
      color: palette.surfaceBg,
      borderColor: palette.borderStrong,
      borderWidth: 0.85,
    });
    // Ability short/pt label centered
    const lblText = toWinAnsiSafe(R.ABILITY_LABELS[k].pt.toUpperCase());
    const lblW = ctx.fontBold.widthOfTextAtSize(lblText, 6.2);
    page.drawText(lblText, {
      x: bx + (abBoxW - lblW) / 2,
      y: by - 9.5,
      size: 6.2,
      font: ctx.fontBold,
      color: palette.textSecondary,
    });
    // Modifier centered in accent color
    addTextField(page, ctx, `ab_${k}_mod`, bx + 10, by - 12, abBoxW - 20, 17, R.formatMod(ab.mod), {
      fontSize: 13,
      align: TextAlignment.Center,
      border: false,
      bgColor: palette.surfaceBg,
      textColor: palette.accent,
    });
    // Score pill centered at bottom
    addTextField(page, ctx, `ab_${k}_score`, bx + 22, by - 31, abBoxW - 44, 12, String(ab.total), {
      fontSize: 8,
      align: TextAlignment.Center,
      bgColor: palette.inputBg,
      borderColor: palette.borderSubtle,
    });
  });

  const abilitiesTotalH = abBoxH * 3 + abGap * 2;

  // Saving Throws (.sheet-box)
  const savesTop = bodyTop - abilitiesTotalH - 8;
  const savesH = 104;
  let curY1 = drawSectionBox(page, ctx, col1X, savesTop, col1W, savesH, "Salvaguardas");
  R.ABILITY_KEYS.forEach((k, idx) => {
    const ry = curY1 - idx * 13;
    const sv = derived.saves[k];
    addCheckBox(page, ctx, `save_${k}_prof`, col1X + 8, ry - 1, 8.5, sv.proficient);
    page.drawText(toWinAnsiSafe(`${R.ABILITY_LABELS[k].pt} (${R.ABILITY_LABELS[k].short})`), {
      x: col1X + 21,
      y: ry - 8,
      size: 7.4,
      font: ctx.fontRegular,
      color: palette.textPrimary,
    });
    addTextField(
      page,
      ctx,
      `save_${k}_bonus`,
      col1X + col1W - 34,
      ry,
      26,
      11,
      R.formatMod(sv.bonus),
      { fontSize: 7.8, align: TextAlignment.Center, border: false, bgColor: palette.surfaceBg }
    );
    if (idx < R.ABILITY_KEYS.length - 1) {
      page.drawLine({
        start: { x: col1X + 8, y: ry - 12 },
        end: { x: col1X + col1W - 8, y: ry - 12 },
        thickness: 0.4,
        dashArray: [2, 2],
        color: palette.borderSubtle,
      });
    }
  });

  // Skills (.sheet-box)
  const skillsTop = savesTop - savesH - 8;
  const skillsH = skillsTop - (MARGIN + 4);
  curY1 = drawSectionBox(page, ctx, col1X, skillsTop, col1W, skillsH, "Perícias");
  const skillStep = Math.min(13.5, (skillsH - 42) / Math.max(1, derived.skills.list.length));
  derived.skills.list.forEach((sk, idx) => {
    const ry = curY1 - idx * skillStep;
    addCheckBox(
      page,
      ctx,
      `skill_${sk.key}_prof`,
      col1X + 8,
      ry - 1,
      8,
      sk.proficient || sk.expertise,
      sk.expertise ? palette.emerald : palette.accent
    );
    const label = `${sk.pt} (${R.ABILITY_LABELS[sk.ability].short})${sk.expertise ? " *" : ""}`;
    page.drawText(toWinAnsiSafe(label), {
      x: col1X + 20,
      y: ry - 7.8,
      size: 6.9,
      font: ctx.fontRegular,
      color: palette.textPrimary,
    });
    addTextField(
      page,
      ctx,
      `skill_${sk.key}_bonus`,
      col1X + col1W - 32,
      ry,
      24,
      10.8,
      R.formatMod(sk.bonus),
      { fontSize: 7.4, align: TextAlignment.Center, border: false, bgColor: palette.surfaceBg }
    );
    if (idx < derived.skills.list.length - 1) {
      page.drawLine({
        start: { x: col1X + 8, y: ry - skillStep + 1.5 },
        end: { x: col1X + col1W - 8, y: ry - skillStep + 1.5 },
        thickness: 0.35,
        dashArray: [2, 2],
        color: palette.borderSubtle,
      });
    }
  });

  // Passive Perception at bottom of Skills box
  const ppY = skillsTop - skillsH + 19;
  page.drawLine({
    start: { x: col1X + 8, y: ppY + 3 },
    end: { x: col1X + col1W - 8, y: ppY + 3 },
    thickness: 0.6,
    color: palette.borderSubtle,
  });
  page.drawText("Percepção Passiva", {
    x: col1X + 8,
    y: ppY - 9,
    size: 7.4,
    font: ctx.fontBold,
    color: palette.textPrimary,
  });
  addTextField(
    page,
    ctx,
    "passive_perception",
    col1X + col1W - 36,
    ppY,
    28,
    13,
    String(derived.skills.passivePerception),
    { fontSize: 8.2, align: TextAlignment.Center }
  );

  // === COLUMN 2: 4 Combat Pills, Vitality Box, Attacks, Senses ===
  // 4 Combat Pills (mirrors .combat-stats-row + .combat-pill with 2pt accent top border)
  const pillGap = 5;
  const pillW = (col2W - pillGap * 3) / 4;
  const pillH = 42;
  const pills: Array<[string, string, string]> = [
    ["combat_ac", "CA", String(derived.ac)],
    ["combat_init", "Iniciativa", R.formatMod(derived.initiative)],
    ["combat_speed", "Desloc.", I.tSpeedNum(derived.speed)],
    ["hp_max", "PV Máx", String(derived.maxHp)],
  ];
  pills.forEach(([fieldName, lbl, val], idx) => {
    const px = col2X + idx * (pillW + pillGap);
    page.drawRectangle({
      x: px,
      y: bodyTop - pillH,
      width: pillW,
      height: pillH,
      color: palette.surfaceBg,
      borderColor: palette.borderStrong,
      borderWidth: 0.85,
    });
    // 2pt top accent bar
    page.drawRectangle({
      x: px,
      y: bodyTop - 2,
      width: pillW,
      height: 2,
      color: palette.accent,
    });
    addTextField(page, ctx, fieldName, px + 3, bodyTop - 6, pillW - 6, 20, val, {
      fontSize: fieldName === "combat_speed" ? 9 : 12.5,
      align: TextAlignment.Center,
      border: false,
      bgColor: palette.surfaceBg,
      textColor: palette.textPrimary,
    });
    const lblUp = toWinAnsiSafe(lbl.toUpperCase());
    const lw = ctx.fontBold.widthOfTextAtSize(lblUp, 5.8);
    page.drawText(lblUp, {
      x: px + (pillW - lw) / 2,
      y: bodyTop - pillH + 5,
      size: 5.8,
      font: ctx.fontBold,
      color: palette.textMuted,
    });
  });

  // Vitality & Resources Box
  const vitTop = bodyTop - pillH - 8;
  const vitH = 122;
  const curVitY = drawSectionBox(page, ctx, col2X, vitTop, col2W, vitH, "Vitalidade & Dados de Vida");
  const halfW = (col2W - 22) / 2;
  drawLabeledField(
    page,
    ctx,
    "hp_current",
    "PV Atuais",
    String(session.effectiveHp),
    col2X + 8,
    curVitY,
    halfW,
    18,
    10.5,
    false,
    TextAlignment.Center
  );
  drawLabeledField(
    page,
    ctx,
    "hp_temp",
    "PV Temporários",
    String(session.tempHp || 0),
    col2X + 14 + halfW,
    curVitY,
    halfW,
    18,
    10.5,
    false,
    TextAlignment.Center
  );
  drawLabeledField(
    page,
    ctx,
    "hit_dice",
    "Dados de Vida",
    derived.hitDiceDisplay || `${char.level}d${derived.cls?.hd || 8}`,
    col2X + 8,
    curVitY - 32,
    col2W - 16,
    15,
    8.5
  );

  // Death Saves row
  const dsY = curVitY - 62;
  page.drawText("TESTES CONTRA A MORTE", {
    x: col2X + 8,
    y: dsY - 7,
    size: 6.2,
    font: ctx.fontBold,
    color: palette.textMuted,
  });
  page.drawText("Sucessos", {
    x: col2X + 8,
    y: dsY - 21,
    size: 7,
    font: ctx.fontRegular,
    color: palette.textSecondary,
  });
  [1, 2, 3].forEach((idx) => {
    addCheckBox(
      page,
      ctx,
      `death_suc_${idx}`,
      col2X + 46 + (idx - 1) * 12,
      dsY - 14,
      9,
      session.deathSaves.successes >= idx,
      palette.emerald
    );
  });
  page.drawText("Falhas", {
    x: col2X + 106,
    y: dsY - 21,
    size: 7,
    font: ctx.fontRegular,
    color: palette.textSecondary,
  });
  [1, 2, 3].forEach((idx) => {
    addCheckBox(
      page,
      ctx,
      `death_fail_${idx}`,
      col2X + 135 + (idx - 1) * 12,
      dsY - 14,
      9,
      session.deathSaves.failures >= idx,
      palette.crimson
    );
  });

  // Attacks & Weapons Box
  const atkTop = vitTop - vitH - 8;
  const sensesH = 82;
  const atkH = atkTop - (MARGIN + 4) - sensesH - 8;
  const curAtkY = drawSectionBox(page, ctx, col2X, atkTop, col2W, atkH, "Ataques & Armas");
  page.drawText("ARMA", { x: col2X + 8, y: curAtkY - 6, size: 6.2, font: ctx.fontBold, color: palette.textMuted });
  page.drawText("ACERTO", { x: col2X + 100, y: curAtkY - 6, size: 6.2, font: ctx.fontBold, color: palette.textMuted });
  page.drawText("DANO", { x: col2X + 135, y: curAtkY - 6, size: 6.2, font: ctx.fontBold, color: palette.textMuted });

  const maxWeaponRows = Math.max(1, Math.floor((atkH - 36) / 18));
  const weaponRows = Math.min(maxWeaponRows, Math.max(6, derived.weapons.length + 2));
  for (let i = 0; i < weaponRows; i += 1) {
    const w = derived.weapons[i];
    const ry = curAtkY - 11 - i * 18;
    addTextField(page, ctx, `weapon_${i}_name`, col2X + 8, ry, 89, 15, w ? I.tItem(w).name : "", {
      fontSize: 7.6,
    });
    addTextField(
      page,
      ctx,
      `weapon_${i}_hit`,
      col2X + 100,
      ry,
      32,
      15,
      w ? R.formatMod(w.attack.hitBonus) : "",
      { fontSize: 7.8, align: TextAlignment.Center, textColor: palette.accent }
    );
    addTextField(
      page,
      ctx,
      `weapon_${i}_dmg`,
      col2X + 135,
      ry,
      col2W - 143,
      15,
      w ? w.attack.dmgStr : "",
      { fontSize: 7.3 }
    );
  }

  // Senses & Resistances Box
  const sensesTop = atkTop - atkH - 8;
  const curSensesY = drawSectionBox(page, ctx, col2X, sensesTop, col2W, sensesH, "Sentidos & Resistências");
  const sensesVal = [
    derived.darkvision ? `Visão no Escuro: ${I.tSpeedNum(derived.darkvision)}` : "",
    derived.resistances.length
      ? `Resistências: ${derived.resistances.map((r) => I.tResistance(r)).join(", ")}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");
  addTextField(page, ctx, "senses_resistances", col2X + 8, curSensesY, col2W - 16, sensesH - 28, sensesVal, {
    multiline: true,
    fontSize: 7.6,
  });

  // === COLUMN 3: Coins & Encumbrance, Equipment ===
  const coinsH = 96;
  const curY3 = drawSectionBox(page, ctx, col3X, bodyTop, col3W, coinsH, "Moedas & Carga");
  const coinKeys = ["pp", "gp", "ep", "sp", "cp"] as const;
  const coinGap = 3;
  const coinW = (col3W - 16 - coinGap * 4) / 5;
  coinKeys.forEach((ck, idx) => {
    drawLabeledField(
      page,
      ctx,
      `coin_${ck}`,
      ck.toUpperCase(),
      String(char.currency?.[ck] || 0),
      col3X + 8 + idx * (coinW + coinGap),
      curY3,
      coinW,
      15,
      8,
      false,
      TextAlignment.Center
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
    col3X + 8,
    curY3 - 31,
    col3W - 16,
    14,
    7.5
  );
  page.drawText(
    toWinAnsiSafe(`Sintonização: ${derived.attunement.count} / ${derived.attunement.limit}`),
    {
      x: col3X + 8,
      y: curY3 - 64,
      size: 7.2,
      font: ctx.fontRegular,
      color: palette.textSecondary,
    }
  );

  // Equipment Box
  const eqTop = bodyTop - coinsH - 8;
  const eqH = eqTop - (MARGIN + 4);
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
  addTextField(page, ctx, "equipment_list", col3X + 8, curEqY, col3W - 16, eqH - 28, eqText, {
    multiline: true,
    fontSize: 7.8,
  });
}

function drawPage2(
  page: PDFPage,
  ctx: PdfDrawCtx,
  char: Character,
  derived: DerivedCharacter
) {
  const { palette } = ctx;
  const topY = PAGE_H - MARGIN - 12;
  page.drawText(
    toWinAnsiSafe(`${char.name || "Sem Nome"}`),
    {
      x: MARGIN + 4,
      y: topY - 12,
      size: 14,
      font: ctx.fontSerifBold,
      color: palette.textPrimary,
    }
  );
  page.drawText("Habilidades, Proficiências & Notas", {
    x: MARGIN + 4,
    y: topY - 24,
    size: 8,
    font: ctx.fontBold,
    color: palette.accent,
  });
  page.drawLine({
    start: { x: MARGIN + 2, y: topY - 30 },
    end: { x: MARGIN + CONTENT_W - 2, y: topY - 30 },
    thickness: 1.5,
    color: palette.accent,
  });

  const bodyTop = topY - 40;
  const colGap = 10;
  const leftW = 242;
  const rightW = CONTENT_W - leftW - colGap - 4;
  const leftX = MARGIN + 2;
  const rightX = leftX + leftW + colGap;

  // Left Column: Proficiencies & Languages + Personality & Notes
  const profH = 168;
  const curProfY = drawSectionBox(page, ctx, leftX, bodyTop, leftW, profH, "Proficiências & Idiomas");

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

  const masteriesTxt = derived.weaponMastery?.weapons?.length
    ? derived.weaponMastery.weapons.map((w) => `${I.tItem(w).name} (${w.mastery})`).join(", ")
    : "";

  drawLabeledField(page, ctx, "prof_armor", "Armaduras", I.tProfList(derived.armorProficiencies).join(", ") || "-", leftX + 8, curProfY, leftW - 16, 17, 7.8);
  drawLabeledField(page, ctx, "prof_weapons", "Armas", I.tProfList(derived.weaponProficiencies).join(", ") || "-", leftX + 8, curProfY - 30, leftW - 16, 17, 7.8);
  drawLabeledField(page, ctx, "prof_tools", "Ferramentas", uniqueTools.join(", ") || "-", leftX + 8, curProfY - 60, leftW - 16, 17, 7.8);
  drawLabeledField(page, ctx, "prof_languages", "Idiomas", uniqueLangs.join(", "), leftX + 8, curProfY - 90, leftW - 16, 17, 7.8);
  drawLabeledField(page, ctx, "prof_masteries", "Maestrias de Armas", masteriesTxt || "-", leftX + 8, curProfY - 120, leftW - 16, 17, 7.5);

  // Personality & Notes
  const notesTop = bodyTop - profH - 8;
  const notesH = notesTop - (MARGIN + 4);
  const curNotesY = drawSectionBox(page, ctx, leftX, notesTop, leftW, notesH, "Personalidade & Notas");
  const noteFields: Array<[string, string, string, number]> = [
    ["notes_personality", "Traços de Personalidade", char.notes.personality || "", 60],
    ["notes_ideals", "Ideais", char.notes.ideals || "", 52],
    ["notes_bonds", "Vínculos", char.notes.bonds || "", 52],
    ["notes_flaws", "Defeitos", char.notes.flaws || "", 52],
    ["notes_appearance", "Aparência", char.notes.appearance || "", 60],
    ["notes_backstory", "História & Anotações", char.notes.backstory || "", Math.max(76, notesH - 365)],
  ];
  let ny = curNotesY;
  for (const [fName, fLbl, fVal, fH] of noteFields) {
    drawLabeledField(page, ctx, fName, fLbl, fVal, leftX + 8, ny, leftW - 16, fH, 7.8, true);
    ny -= fH + 13;
  }

  // Right Column: Traits, Features & Feats
  const featH = bodyTop - (MARGIN + 4);
  const curFeatY = drawSectionBox(
    page,
    ctx,
    rightX,
    bodyTop,
    rightW,
    featH,
    "Traços Raciais, Habilidades & Talentos"
  );

  const blocks: string[] = [];
  derived.race?.traits
    ?.filter((t) => !["Age", "Alignment", "Size", "Language"].includes(t.name))
    .forEach((t) => {
      const trOut = I.tRaceTrait(t);
      blocks.push(`[Raça] ${trOut.name}: ${trOut.text}`);
    });
  derived.features.forEach((f) => {
    const fOut = I.tClassFeature(f);
    blocks.push(`[Nv.${f.level}] ${fOut.name}${fOut.text ? `: ${fOut.text}` : ""}`);
  });
  derived.feats.forEach((f) => {
    const featOut = I.tFeat(f.feat);
    const prefix = f.source === "race" ? "Talento (Raça)" : `Talento (Nv.${f.level})`;
    blocks.push(`[${prefix}] ${featOut.name}: ${featOut.description}`);
  });
  if (derived.bg?.feature) {
    const bgFeat = I.tBgFeature(derived.bg.feature);
    if (bgFeat?.name) {
      blocks.push(`[Antecedente] ${bgFeat.name}: ${bgFeat.text}`);
    }
  }

  addTextField(
    page,
    ctx,
    "features_and_traits",
    rightX + 8,
    curFeatY,
    rightW - 16,
    featH - 28,
    blocks.join("\n\n"),
    { multiline: true, fontSize: 7.5 }
  );
}

function drawPage3(
  page: PDFPage,
  ctx: PdfDrawCtx,
  char: Character,
  derived: DerivedCharacter
) {
  const { palette } = ctx;
  const session = resolveSession(char.session, derived.maxHp);
  const sc = derived.spellcasting;
  const allSpells = R.getData().spells;
  const selectedSpells = allSpells.filter((sp) => (char.spells || []).includes(sp.id));
  const raceCantrip = derived.raceCantrip;
  const displayedSpells =
    raceCantrip && !selectedSpells.some((sp) => sp.id === raceCantrip.id)
      ? [...selectedSpells, raceCantrip]
      : selectedSpells;

  const topY = PAGE_H - MARGIN - 12;
  page.drawText(toWinAnsiSafe(`${char.name || "Sem Nome"}`), {
    x: MARGIN + 4,
    y: topY - 12,
    size: 14,
    font: ctx.fontSerifBold,
    color: palette.textPrimary,
  });
  page.drawText("Conjuração & Magias", {
    x: MARGIN + 4,
    y: topY - 24,
    size: 8,
    font: ctx.fontBold,
    color: palette.accent,
  });
  page.drawLine({
    start: { x: MARGIN + 2, y: topY - 30 },
    end: { x: MARGIN + CONTENT_W - 2, y: topY - 30 },
    thickness: 1.5,
    color: palette.accent,
  });

  const bodyTop = topY - 40;
  const boxX = MARGIN + 2;
  const boxW = CONTENT_W - 4;

  // Spellcasting stats pills (3 columns)
  const statH = 52;
  const pillGap = 8;
  const thirdW = (boxW - pillGap * 2) / 3;
  const abilityStr =
    (sc.casters || []).length > 1
      ? (sc.casters || [])
          .map((c) => `${c.className}: ${R.ABILITY_LABELS[c.ability]?.short || c.ability.toUpperCase()}`)
          .join(" / ")
      : sc.ability
        ? R.ABILITY_LABELS[sc.ability]?.pt || sc.ability.toUpperCase()
        : "-";
  const dcStr =
    (sc.casters || []).length > 1
      ? (sc.casters || []).map((c) => `${c.className}: ${c.saveDC}`).join(" / ")
      : sc.saveDC !== null
        ? String(sc.saveDC)
        : "-";
  const atkStr =
    (sc.casters || []).length > 1
      ? (sc.casters || []).map((c) => `${c.className}: ${R.formatMod(c.attackBonus)}`).join(" / ")
      : sc.attackBonus !== null
        ? R.formatMod(sc.attackBonus)
        : "-";

  const castPills: Array<[string, string, string]> = [
    ["spell_ability", "Atributo de Conjuração", abilityStr],
    ["spell_save_dc", "CD de Salvaguarda", dcStr],
    ["spell_attack_bonus", "Bônus de Ataque", atkStr],
  ];
  castPills.forEach(([fName, lbl, val], idx) => {
    const px = boxX + idx * (thirdW + pillGap);
    page.drawRectangle({
      x: px,
      y: bodyTop - statH,
      width: thirdW,
      height: statH,
      color: palette.surfaceBg,
      borderColor: palette.borderStrong,
      borderWidth: 0.85,
    });
    page.drawRectangle({
      x: px,
      y: bodyTop - 2,
      width: thirdW,
      height: 2,
      color: palette.accent,
    });
    addTextField(page, ctx, fName, px + 8, bodyTop - 9, thirdW - 16, 22, val, {
      fontSize: val.length > 14 ? 8 : 11,
      align: TextAlignment.Center,
      border: false,
      bgColor: palette.surfaceBg,
      textColor: palette.accent,
    });
    const lblUp = toWinAnsiSafe(lbl.toUpperCase());
    const lw = ctx.fontBold.widthOfTextAtSize(lblUp, 6.2);
    page.drawText(lblUp, {
      x: px + (thirdW - lw) / 2,
      y: bodyTop - statH + 7,
      size: 6.2,
      font: ctx.fontBold,
      color: palette.textMuted,
    });
  });

  // Spell Slots section
  const slotsTop = bodyTop - statH - 8;
  const slotsH = 96;
  const curSlotsY = drawSectionBox(page, ctx, boxX, slotsTop, boxW, slotsH, "Espaços de Magia");
  const slotColW = (boxW - 28) / 5;
  for (let lvl = 1; lvl <= 9; lvl += 1) {
    const col = (lvl - 1) % 5;
    const row = Math.floor((lvl - 1) / 5);
    const sx = boxX + 8 + col * (slotColW + 3);
    const sy = curSlotsY - row * 34;
    const total = sc.slots[lvl - 1] || 0;
    const spent = Math.min(total, session.spellSlotsSpent[String(lvl)] || 0);
    page.drawText(`${lvl}º CÍRCULO`, {
      x: sx,
      y: sy - 6.5,
      size: 6.2,
      font: ctx.fontBold,
      color: palette.textMuted,
    });
    addTextField(
      page,
      ctx,
      `spell_slot_${lvl}_total`,
      sx,
      sy - 9.5,
      34,
      15,
      total > 0 ? String(total) : "",
      { fontSize: 8.5, align: TextAlignment.Center }
    );
    const cbCount = Math.min(4, Math.max(total, 0));
    for (let c = 0; c < cbCount; c += 1) {
      addCheckBox(
        page,
        ctx,
        `spell_slot_${lvl}_used_${c + 1}`,
        sx + 38 + c * 11,
        sy - 12.5,
        8.5,
        spent >= c + 1
      );
    }
  }
  if (sc.pact) {
    const px = boxX + 8 + 4 * (slotColW + 3);
    const py = curSlotsY - 34;
    page.drawText(`PACT (NV.${sc.pact.slotLevel})`, {
      x: px,
      y: py - 6.5,
      size: 6.2,
      font: ctx.fontBold,
      color: palette.accent,
    });
    addTextField(page, ctx, "pact_slots_total", px, py - 9.5, 34, 15, String(sc.pact.slots), {
      fontSize: 8.5,
      align: TextAlignment.Center,
    });
    for (let c = 0; c < Math.min(4, sc.pact.slots); c += 1) {
      addCheckBox(
        page,
        ctx,
        `pact_slot_used_${c + 1}`,
        px + 38 + c * 11,
        py - 12.5,
        8.5,
        session.pactSlotsSpent >= c + 1
      );
    }
  }

  // Spells list & descriptions
  const listTop = slotsTop - slotsH - 8;
  const listH = listTop - (MARGIN + 4);
  const curListY = drawSectionBox(page, ctx, boxX, listTop, boxW, listH, "Magias Conhecidas / Preparadas");

  const spellLines = displayedSpells
    .slice()
    .sort((a, b) => a.level - b.level || I.tSpell(a).name.localeCompare(I.tSpell(b).name))
    .map((s) => {
      const spOut = I.tSpell(s);
      const lvlLbl = s.level === 0 ? "Truque" : `${s.level}º Círculo`;
      const tags = [spOut.school, s.concentration ? "C" : "", s.ritual ? "R" : ""]
        .filter(Boolean)
        .join(" * ");
      return `${spOut.name} (${lvlLbl} - ${tags})\n${spOut.time} | ${spOut.range} | ${spOut.duration}\n${spOut.description}`;
    });

  addTextField(
    page,
    ctx,
    "spells_list",
    boxX + 8,
    curListY,
    boxW - 16,
    listH - 28,
    spellLines.join("\n\n"),
    { multiline: true, fontSize: 7.5 }
  );
}

/**
 * Generates a themed editable AcroForm A4 PDF character sheet matching the on-screen FinalSheet layout.
 */
export async function buildCharacterPdfBytes(
  char: Character,
  derived: DerivedCharacter,
  theme: ThemeMode = DEFAULT_THEME
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(toWinAnsiSafe(`${char.name || "Personagem"} - Ficha D&D 5e`));
  doc.setCreator("Forja de Fichas D&D 5e");

  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontSerifBold = await doc.embedFont(StandardFonts.TimesRomanBold);
  const form = doc.getForm();
  const resolvedTheme = isValidTheme(theme) ? theme : DEFAULT_THEME;
  const palette = getPdfThemePalette(resolvedTheme);
  const themeLabel = getThemeDefinition(resolvedTheme).label;
  const ctx: PdfDrawCtx = { doc, form, fontRegular, fontBold, fontSerifBold, palette, themeLabel };

  const hasSpells =
    derived.spellcasting.enabled ||
    (char.spells && char.spells.length > 0) ||
    Boolean(derived.raceCantrip);
  const totalPages = hasSpells ? 3 : 2;

  const page1 = doc.addPage([PAGE_W, PAGE_H]);
  drawSheetFrame(page1, ctx, 1, totalPages);
  drawPage1(page1, ctx, char, derived);

  const page2 = doc.addPage([PAGE_W, PAGE_H]);
  drawSheetFrame(page2, ctx, 2, totalPages);
  drawPage2(page2, ctx, char, derived);

  if (hasSpells) {
    const page3 = doc.addPage([PAGE_W, PAGE_H]);
    drawSheetFrame(page3, ctx, 3, totalPages);
    drawPage3(page3, ctx, char, derived);
  }

  form.updateFieldAppearances(fontRegular);
  return doc.save();
}
