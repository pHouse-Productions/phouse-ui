import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
const entitiesDir = fileURLToPath(new URL("./", import.meta.url));
const coreDir = fileURLToPath(new URL("./core/", import.meta.url));
const uiSrcDir = fileURLToPath(new URL("../", import.meta.url));

const rootManifest = JSON.parse(
  readFileSync(join(root, "package.json"), "utf8"),
) as { peerDependencies?: Record<string, string> };
const allowedPeers = Object.keys(rootManifest.peerDependencies ?? {});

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

const resolveLocalTargets = (fromFile: string, spec: string): string[] => {
  const base = resolve(dirname(fromFile), spec);
  const matches = new Set<string>();
  for (const ext of localExtensions) {
    const candidate = `${base}${ext}`;
    if (existsSync(candidate) && !candidate.endsWith(sep)) {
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

/** Checks that an external import belongs strictly to the declared peer allow-list. */
const isAllowedExternalSpecifier = (
  spec: string,
  peers: readonly string[] = allowedPeers,
): boolean =>
  peers.some((name) => spec === name || spec.startsWith(`${name}/`));

/**
 * AST-based network/fetch detector using TypeScript's parser: catches direct
 * calls (`fetch(...)`), bare aliases (`const f = fetch`, `(0, fetch)`),
 * global/member/bracketed aliases (`globalThis.fetch`, `window['fetch']`,
 * `const { fetch: f } = globalThis`), `XMLHttpRequest`, and `sendBeacon`,
 * with zero false positives on comments or unrelated names like `refetch`.
 */
const findForbiddenNetworkMatch = (
  source: string,
  fileName = "probe.tsx",
): string | undefined => {
  const sf = ts.createSourceFile(
    fileName,
    source,
    ts.ScriptTarget.Latest,
    true,
    fileName.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  let found: string | undefined;

  const visit = (node: ts.Node) => {
    if (found) return;
    if (ts.isIdentifier(node)) {
      if (node.text === "XMLHttpRequest") {
        found = "XMLHttpRequest";
        return;
      }
      if (node.text === "sendBeacon") {
        found = "sendBeacon";
        return;
      }
      if (node.text === "fetch") {
        const parent = node.parent;
        // Ignore type-only positions (e.g. `type Foo = { fetch?: ... }`).
        const isTypeProperty =
          ts.isPropertySignature(parent) && parent.name === node;
        // Ignore object literal property key definitions (`{ fetch: ... }`), except
        // destructuring from globals (`const { fetch } = globalThis`).
        const isObjectLiteralKey =
          ts.isPropertyAssignment(parent) && parent.name === node;
        if (!isTypeProperty && !isObjectLiteralKey) {
          found = "fetch";
          return;
        }
      }
    }
    if (
      ts.isElementAccessExpression(node) &&
      ts.isStringLiteralLike(node.argumentExpression) &&
      node.argumentExpression.text === "fetch"
    ) {
      found = '["fetch"]';
      return;
    }
    ts.forEachChild(node, visit);
  };

  visit(sf);
  return found;
};

describe("phouse-ui/entities boundary invariants", () => {
  it("keeps entities/core pure TypeScript with zero React, React Native, or external imports", () => {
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
            `${toPosix(relative(root, file))} imports "${spec}" which resolves outside entities/core (${toPosix(relative(root, target))})`,
          ).toBe(true);
        }
      }
      const source = readFileSync(file, "utf8");
      expect(source).not.toMatch(/\breact\b|\breact-native\b/i);
      expect(findForbiddenNetworkMatch(source)).toBeUndefined();
    }
  });

  it("enforces a strict peer-dependency allow-list and bans direct/aliased fetch and app names across the full transitive graph", () => {
    const allEntityFiles = listSourceFiles(entitiesDir);
    expect(allEntityFiles.length).toBeGreaterThan(0);

    const { visited, externalImports, unresolvedLocal } =
      walkTransitiveGraph(allEntityFiles);
    expect(unresolvedLocal).toEqual([]);

    for (const { from, spec } of externalImports) {
      expect(
        isAllowedExternalSpecifier(spec),
        `${from} imports "${spec}" which is not in declared peerDependencies (${allowedPeers.join(", ")})`,
      ).toBe(true);
    }

    const forbiddenAppNames =
      /@tracker\/|@fieldledger\/|@asc\/|@kaadi\/|@roughtrack\//;
    for (const file of allEntityFiles) {
      const source = readFileSync(file, "utf8");
      expect(
        source,
        `${toPosix(relative(root, file))} mentions an app-specific package`,
      ).not.toMatch(forbiddenAppNames);
    }

    for (const file of visited) {
      const source = readFileSync(file, "utf8");
      const match = findForbiddenNetworkMatch(source, file);
      expect(
        match,
        `${toPosix(relative(root, file))} matched forbidden network usage "${String(match)}"`,
      ).toBeUndefined();
    }
  });

  it("rejects native packages, HTTP client subpaths, workspace packages, and aliased fetch", () => {
    expect(isAllowedExternalSpecifier("react-native-webview")).toBe(false);
    expect(isAllowedExternalSpecifier("axios/dist/axios")).toBe(false);
    expect(isAllowedExternalSpecifier("@phouse/app-kit")).toBe(false);
    expect(isAllowedExternalSpecifier("expo-file-system")).toBe(false);
    expect(isAllowedExternalSpecifier("@tracker/contracts")).toBe(false);
    expect(isAllowedExternalSpecifier("react")).toBe(true);
    expect(isAllowedExternalSpecifier("lucide-react-native/icons/plus")).toBe(
      true,
    );

    expect(
      findForbiddenNetworkMatch("const fn = globalThis.fetch; fn('/api');"),
    ).toBeDefined();
    expect(
      findForbiddenNetworkMatch("const fn = window['fetch'];"),
    ).toBeDefined();
    expect(
      findForbiddenNetworkMatch("const { fetch: f } = globalThis;"),
    ).toBeDefined();
    expect(findForbiddenNetworkMatch("self.fetch('/x')")).toBeDefined();
    expect(findForbiddenNetworkMatch("fetch('/x')")).toBeDefined();
    expect(
      findForbiddenNetworkMatch("const f = fetch; f('/x');"),
    ).toBeDefined();
    expect(findForbiddenNetworkMatch("(0, fetch)('/x')")).toBeDefined();
    // Safe names and comments must not trigger false positives.
    expect(
      findForbiddenNetworkMatch(
        "// fetch is forbidden\nconst refetch = () => {};",
      ),
    ).toBeUndefined();
  });

  it("walks the full transitive graph of root phouse-ui and ensures it never imports entities", () => {
    const { visited, unresolvedLocal } = walkTransitiveGraph([
      join(uiSrcDir, "index.ts"),
    ]);
    expect(unresolvedLocal).toEqual([]);
    expect(visited.length).toBeGreaterThan(20);

    for (const file of visited) {
      expect(
        isInsideDir(entitiesDir, file),
        `Root entry transitively reached ${toPosix(relative(uiSrcDir, file))}`,
      ).toBe(false);
      for (const spec of getImportedSpecifiers(file)) {
        expect(
          spec.includes("/entities") || spec === "./entities",
          `${toPosix(relative(uiSrcDir, file))} imports "${spec}"`,
        ).toBe(false);
      }
    }

    for (const compiled of ["lib/ui/index.js", "lib/ui/index.d.ts"]) {
      const full = join(root, compiled);
      if (existsSync(full)) {
        const text = readFileSync(full, "utf8");
        expect(text).not.toMatch(/\.\/entities\b/);
      }
    }
  });

  it("loads phouse-ui/entities/core in plain Node without loading React or React Native", () => {
    const builtCore = join(root, "lib/ui/entities/core/index.js");
    if (!existsSync(builtCore)) return;
    const script = `
      import { registerHooks } from "node:module";
      registerHooks({ resolve: (name, context, next) => {
        if (!name.startsWith(".") && name !== "phouse-ui/entities/core") {
          throw new Error("Loaded external module: " + name);
        }
        return next(name, context);
      } });
      const core = await import("phouse-ui/entities/core");
      const formatted = core.formatEntityValue(125050, { as: "money", currency: "CAD" });
      const rel = core.parseRelationshipCountColumn("projects.count");
      process.stdout.write(JSON.stringify({ formatted, rel }));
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
      formatted: "$1,250.50 CAD",
      rel: "projects",
    });
  });
});
