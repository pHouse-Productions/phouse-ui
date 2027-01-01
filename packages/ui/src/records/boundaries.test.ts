import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
const recordsDir = fileURLToPath(new URL("./", import.meta.url));
const coreDir = fileURLToPath(new URL("./core/", import.meta.url));
const uiSrcDir = fileURLToPath(new URL("../", import.meta.url));

const toPosix = (p: string) => p.split(sep).join("/");

const listSourceFiles = (dir: string): string[] => {
  const result: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      result.push(...listSourceFiles(full));
    } else if (
      /\.(ts|tsx)$/.test(entry.name) &&
      !/\.test\.(ts|tsx)$/.test(entry.name)
    ) {
      result.push(full);
    }
  }
  return result.sort();
};

const getImportedSpecifiers = (filePath: string): string[] => {
  const source = readFileSync(filePath, "utf8");
  const info = ts.preProcessFile(source, true, true);
  return info.importedFiles.map(({ fileName }) => fileName);
};

const isInsideDir = (dir: string, target: string): boolean => {
  const rel = relative(resolve(dir), resolve(target));
  return rel !== "" && !rel.startsWith("..") && !isAbsolute(rel);
};

const localExtensions = [
  "",
  ".ts",
  ".tsx",
  ".web.ts",
  ".web.tsx",
  ".native.ts",
  ".native.tsx",
  "/index.ts",
  "/index.tsx",
  "/index.web.ts",
  "/index.web.tsx",
  "/index.native.ts",
  "/index.native.tsx",
];

/** Resolves all matching local files (including `.web` and `.native` platform variants). */
const resolveLocalTargets = (fromFile: string, spec: string): string[] => {
  const base = resolve(dirname(fromFile), spec);
  const matches = new Set<string>();
  for (const ext of localExtensions) {
    const candidate = `${base}${ext}`;
    if (existsSync(candidate) && !candidate.endsWith(sep)) {
      // Only include regular files, never directories matching `""`.
      try {
        if (readFileSync(candidate, "utf8") !== undefined) {
          matches.add(resolve(candidate));
        }
      } catch {
        // Directory; skip.
      }
    }
  }
  return [...matches].sort();
};

const walkTransitiveGraph = (entryFiles: readonly string[]) => {
  const visited = new Set<string>();
  const externalImports: Array<{ from: string; spec: string }> = [];
  const unresolvedLocal: Array<{ from: string; spec: string }> = [];
  const queue = entryFiles.map((file) => resolve(file));

  while (queue.length > 0) {
    const current = queue.pop()!;
    if (visited.has(current)) continue;
    visited.add(current);

    for (const spec of getImportedSpecifiers(current)) {
      if (spec.startsWith(".")) {
        const targets = resolveLocalTargets(current, spec);
        if (targets.length === 0) {
          unresolvedLocal.push({
            from: toPosix(relative(root, current)),
            spec,
          });
        } else {
          for (const target of targets) {
            if (!visited.has(target)) queue.push(target);
          }
        }
      } else {
        externalImports.push({
          from: toPosix(relative(root, current)),
          spec,
        });
      }
    }
  }

  return { visited: [...visited].sort(), externalImports, unresolvedLocal };
};

describe("phouse-ui/records boundary invariants", () => {
  it("keeps records/core pure TypeScript with zero escapes outside records/core and zero external imports", () => {
    const coreFiles = listSourceFiles(coreDir);
    expect(coreFiles.length).toBeGreaterThan(0);

    for (const file of coreFiles) {
      const specs = getImportedSpecifiers(file);
      for (const spec of specs) {
        expect(
          spec.startsWith("."),
          `${toPosix(relative(root, file))} must not import external module "${spec}"`,
        ).toBe(true);
        const targets = resolveLocalTargets(file, spec);
        expect(
          targets.length,
          `${toPosix(relative(root, file))} has unresolved local import "${spec}"`,
        ).toBeGreaterThan(0);
        for (const target of targets) {
          expect(
            isInsideDir(coreDir, target),
            `${toPosix(relative(root, file))} imports "${spec}" which resolves outside records/core (${toPosix(relative(root, target))})`,
          ).toBe(true);
        }
      }
      const source = readFileSync(file, "utf8");
      expect(source).not.toMatch(/\bfetch\s*\(/);
      expect(source).not.toMatch(/\bXMLHttpRequest\b/);
    }
  });

  it("walks the full transitive graph of records and forbids expo, native modules, HTTP clients, and app imports", () => {
    const allRecordFiles = listSourceFiles(recordsDir);
    expect(allRecordFiles.length).toBeGreaterThan(0);

    const { visited, externalImports, unresolvedLocal } =
      walkTransitiveGraph(allRecordFiles);
    expect(unresolvedLocal).toEqual([]);

    const forbidden = [
      /^expo$/,
      /^expo-router/,
      /^expo-/,
      /^@expo\//,
      /^@react-native-/,
      /^react-native-gesture-handler/,
      /^react-native-reanimated/,
      /^react-native-maps/,
      /^axios$/,
      /^ky$/,
      /^got$/,
      /^superagent$/,
      /^@fieldledger\//,
      /^@asc\//,
    ];

    for (const { from, spec } of externalImports) {
      for (const pattern of forbidden) {
        expect(pattern.test(spec), `${from} must not import "${spec}"`).toBe(
          false,
        );
      }
    }

    for (const file of visited) {
      const source = readFileSync(file, "utf8");
      expect(source, `${toPosix(relative(root, file))} uses fetch`).not.toMatch(
        /\bfetch\s*\(/,
      );
      expect(
        source,
        `${toPosix(relative(root, file))} uses XMLHttpRequest`,
      ).not.toMatch(/\bXMLHttpRequest\b/);
    }
  });

  it("walks the full transitive graph of root phouse-ui and ensures it never imports records", () => {
    const { visited, unresolvedLocal } = walkTransitiveGraph([
      join(uiSrcDir, "index.ts"),
    ]);
    expect(unresolvedLocal).toEqual([]);
    expect(visited.length).toBeGreaterThan(20);

    for (const file of visited) {
      expect(
        isInsideDir(recordsDir, file),
        `Root entry transitively reached ${toPosix(relative(uiSrcDir, file))}`,
      ).toBe(false);
      for (const spec of getImportedSpecifiers(file)) {
        expect(
          spec.includes("/records") || spec === "./records",
          `${toPosix(relative(uiSrcDir, file))} imports "${spec}"`,
        ).toBe(false);
      }
    }

    for (const compiled of ["lib/ui/index.js", "lib/ui/index.d.ts"]) {
      const full = join(root, compiled);
      if (existsSync(full)) {
        const text = readFileSync(full, "utf8");
        expect(text).not.toMatch(/\.\/records\b/);
      }
    }
  });

  it("loads phouse-ui/records/core in plain Node without loading React or React Native", () => {
    const builtCore = join(root, "lib/ui/records/core/index.js");
    if (!existsSync(builtCore)) return;
    const script = `
      import { registerHooks } from "node:module";
      registerHooks({ resolve: (name, context, next) => {
        if (!name.startsWith(".") && name !== "phouse-ui/records/core") {
          throw new Error("Loaded external module: " + name);
        }
        return next(name, context);
      } });
      const core = await import("phouse-ui/records/core");
      const slug = core.relationshipSlug("payStatements");
      const payload = core.buildCreatePayload({
        defaults: { clinicId: "default", status: "draft" },
        mapped: { clinicId: "edited", status: undefined, notes: "ok" },
        fixed: { clinicId: "locked" },
      });
      process.stdout.write(JSON.stringify({ slug, clinicId: payload.clinicId, status: payload.status }));
    `;
    const output = execFileSync(
      process.execPath,
      ["--input-type=module", "-e", script],
      {
        cwd: root,
        encoding: "utf8",
      },
    );
    expect(JSON.parse(output)).toEqual({
      slug: "pay-statements",
      clinicId: "locked",
      status: "draft",
    });
  });
});
