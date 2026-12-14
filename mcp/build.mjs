import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

const runtimeJsonStubsPlugin = {
  name: "stub-runtime-json",
  setup(build) {
    build.onLoad({ filter: /[\\/]data[\\/]json[\\/][^\\/]+\.json$/ }, (args) => {
      const normalized = args.path.replace(/\\/g, "/");
      if (!normalized.startsWith(repoRoot.replace(/\\/g, "/") + "/data/json/")) {
        return null;
      }
      const base = path.basename(normalized);
      if (base === "meta.json") {
        return {
          contents: JSON.stringify({
            sources: [],
            counts: {
              races: 0,
              classes: 0,
              subclasses: 0,
              backgrounds: 0,
              feats: 0,
              items: 0,
              spells: 0,
            },
          }),
          loader: "json",
        };
      }
      return {
        contents: "[]",
        loader: "json",
      };
    });

    build.onLoad({ filter: /[\\/]src[\\/]i18n[\\/]data[\\/](items|spells)\.json$/ }, (args) => {
      const normalized = args.path.replace(/\\/g, "/");
      if (!normalized.startsWith(repoRoot.replace(/\\/g, "/") + "/src/i18n/data/")) {
        return null;
      }
      return {
        contents: "{}",
        loader: "json",
      };
    });
  },
};

fs.mkdirSync(path.join(__dirname, "dist"), { recursive: true });

const sharedOptions = {
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node20",
  packages: "external",
  sourcemap: true,
  plugins: [runtimeJsonStubsPlugin],
  logLevel: "info",
};

await esbuild.build({
  ...sharedOptions,
  entryPoints: [path.join(__dirname, "src", "index.ts")],
  outfile: path.join(__dirname, "dist", "index.js"),
  banner: {
    js: "#!/usr/bin/env node",
  },
});

await esbuild.build({
  ...sharedOptions,
  entryPoints: [path.join(__dirname, "src", "server.ts")],
  outfile: path.join(__dirname, "dist", "server.js"),
});

fs.chmodSync(path.join(__dirname, "dist", "index.js"), 0o755);
