import fs from "node:fs";
import path from "node:path";
import {
  exportSingleCharacter,
  normalizeCharacter,
  validateImportPayload,
} from "../../src/domain/state";
import type { Character } from "../../src/types/dnd";
import { findRepoRoot } from "./loader";

export interface StoredCharacterRecord {
  id: string;
  fileName: string;
  filePath: string;
  character: Character;
}

export function resolveSheetsDir(customDir?: string): string {
  const raw = customDir || process.env.SHEETS_DIR || path.join(findRepoRoot(), "fichas");
  return path.resolve(raw);
}

export function ensureSheetsDir(sheetsDir: string): void {
  fs.mkdirSync(sheetsDir, { recursive: true });
}

export function sanitizeIdForFilename(id: string): string {
  const cleaned = String(id || "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "_");
  return cleaned || "character";
}

export function slugifyFilename(name: string): string {
  const slug = String(name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "personagem";
}

function tryReadCharacterFile(filePath: string): StoredCharacterRecord | null {
  try {
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    const validated = validateImportPayload(parsed);
    if (!validated.ok || validated.kind !== "single" || validated.characters.length === 0) {
      return null;
    }
    const normalized = normalizeCharacter(validated.characters[0]);
    return {
      id: normalized.id,
      fileName: path.basename(filePath),
      filePath,
      character: normalized,
    };
  } catch {
    return null;
  }
}

export function scanCharacterFiles(sheetsDir: string): StoredCharacterRecord[] {
  if (!fs.existsSync(sheetsDir)) return [];
  const entries = fs.readdirSync(sheetsDir, { withFileTypes: true });
  const records: StoredCharacterRecord[] = [];
  const seenIds = new Set<string>();

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.toLowerCase().endsWith(".json")) continue;
    const filePath = path.join(sheetsDir, entry.name);
    const rec = tryReadCharacterFile(filePath);
    if (!rec) continue;
    if (seenIds.has(rec.id)) continue;
    seenIds.add(rec.id);
    records.push(rec);
  }

  records.sort((a, b) => (b.character.updatedAt || 0) - (a.character.updatedAt || 0));
  return records;
}

export function findCharacterRecord(
  sheetsDir: string,
  id: string
): StoredCharacterRecord | null {
  const targetId = String(id || "").trim();
  if (!targetId) return null;

  const directPath = path.join(sheetsDir, `${sanitizeIdForFilename(targetId)}.json`);
  if (fs.existsSync(directPath)) {
    const direct = tryReadCharacterFile(directPath);
    if (direct && direct.id === targetId) return direct;
  }

  const all = scanCharacterFiles(sheetsDir);
  return all.find((r) => r.id === targetId) || null;
}

export function saveCharacterRecord(
  sheetsDir: string,
  char: Character,
  existingFilePath?: string
): StoredCharacterRecord {
  ensureSheetsDir(sheetsDir);
  const filePath =
    existingFilePath ||
    path.join(sheetsDir, `${sanitizeIdForFilename(char.id)}.json`);
  const payload = exportSingleCharacter(char);
  fs.writeFileSync(filePath, JSON.stringify(payload, null, 2) + "\n", "utf8");
  return {
    id: char.id,
    fileName: path.basename(filePath),
    filePath,
    character: char,
  };
}

export function deleteCharacterRecord(
  sheetsDir: string,
  id: string
): { deleted: true; id: string; filePath: string } {
  const existing = findCharacterRecord(sheetsDir, id);
  if (!existing) {
    throw new Error(`Ficha não encontrada para o id "${id}".`);
  }
  fs.unlinkSync(existing.filePath);
  return {
    deleted: true,
    id: existing.id,
    filePath: existing.filePath,
  };
}

export function saveMarkdownFile(
  sheetsDir: string,
  charName: string,
  markdown: string,
  outputPath?: string
): string {
  ensureSheetsDir(sheetsDir);
  let targetPath: string;
  if (outputPath && outputPath.trim()) {
    const trimmed = outputPath.trim();
    targetPath = path.isAbsolute(trimmed)
      ? trimmed
      : path.resolve(sheetsDir, trimmed);
  } else {
    targetPath = path.join(sheetsDir, `${slugifyFilename(charName)}.md`);
  }
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, markdown, "utf8");
  return targetPath;
}
