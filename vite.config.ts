import { loadEnv, type Plugin } from "vite";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

type HomebrewAware = {
  homebrew?: boolean;
  source?: string;
  subclasses?: HomebrewAware[];
};

const DATA_CATALOG_FILES = new Set([
  "races.json",
  "classes.json",
  "backgrounds.json",
  "feats.json",
  "items.json",
  "spells.json",
  "materials.json",
]);

const KNOWN_HOMEBREW_SOURCES = new Set([
  "BH2022",
  "DMTuz",
  "KP",
  "MercerGunslinger",
  "Xyleff",
]);

function filterOfficialList<T extends HomebrewAware>(entries: T[]): T[] {
  return entries.filter((entry) => !entry.homebrew);
}

function filterOfficialClasses<T extends HomebrewAware>(classes: T[]): T[] {
  return classes
    .filter((cls) => !cls.homebrew)
    .map((cls) => ({
      ...cls,
      subclasses: Array.isArray(cls.subclasses)
        ? cls.subclasses.filter((sc) => !sc.homebrew)
        : [],
    }));
}

function officialOnlyCatalogPlugin(enabled: boolean): Plugin {
  return {
    name: "official-only-catalog",
    enforce: "pre",
    transform(code, id) {
      if (!enabled) return null;
      const cleanId = id.split("?")[0].replace(/\\/g, "/");
      const marker = "/data/json/";
      const idx = cleanId.lastIndexOf(marker);
      if (idx === -1) return null;

      const filename = cleanId.slice(idx + marker.length);
      if (filename === "meta.json") {
        const meta = JSON.parse(code) as { sources?: string[]; counts?: Record<string, number> };
        const sources = Array.isArray(meta.sources)
          ? meta.sources.filter((s) => !KNOWN_HOMEBREW_SOURCES.has(s))
          : [];
        return {
          code: JSON.stringify({ ...meta, sources }),
          map: null,
        };
      }

      if (!DATA_CATALOG_FILES.has(filename)) return null;

      const raw = JSON.parse(code) as HomebrewAware[];
      const filtered =
        filename === "classes.json" ? filterOfficialClasses(raw) : filterOfficialList(raw);
      return {
        code: JSON.stringify(filtered),
        map: null,
      };
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  const officialOnly = env.VITE_OFFICIAL_ONLY === "true";
  const base = env.VITE_BASE_PATH || (officialOnly ? "./" : "/forja-de-fichas-dnd5e/");

  return {
    base,
    plugins: [officialOnlyCatalogPlugin(officialOnly), react()],
    test: {
      environment: "node",
      include: ["tests/**/*.test.ts"],
    },
  };
});
