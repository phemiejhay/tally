import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import type { Plugin } from "vite";

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? listFiles(full) : [full];
  });
}

// After a production build, writes dist/sw.js: the template plus the list of
// every built file and a build id made from their contents.
export function serviceWorkerPlugin(): Plugin {
  let root = process.cwd();
  let outDir = join(root, "dist");

  return {
    name: "tally-service-worker",
    apply: "build",

    configResolved(config) {
      root = config.root;
      outDir = join(config.root, config.build.outDir);
    },

    closeBundle() {
      const files = listFiles(outDir)
        .map((file) => relative(outDir, file).split(sep).join("/"))
        .filter((file) => file !== "sw.js" && !file.endsWith(".map"))
        .sort();

      const hash = createHash("sha256");
      for (const file of files) {
        hash.update(file);
        hash.update(readFileSync(join(outDir, file)));
      }
      const buildId = hash.digest("hex").slice(0, 12);

      const template = readFileSync(
        join(root, "pwa", "sw-template.js"),
        "utf8",
      );
      const worker = template
        .replace("__BUILD_ID__", buildId)
        .replace("__PRECACHE__", JSON.stringify(files));

      writeFileSync(join(outDir, "sw.js"), worker);
      console.log(
        `Service worker written: ${files.length} files, build ${buildId}`,
      );
    },
  };
}
