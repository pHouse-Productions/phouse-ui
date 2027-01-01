// Builds the installable package in lib/ from packages/. With --check, builds to a
// temporary folder instead and fails when lib/ does not match it.
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = fileURLToPath(new URL("..", import.meta.url));
const isCheck = process.argv.includes("--check");

/** Runs in Node, so it must not be marked as a client module. */
const nodeLibrary = "next";
/** Plain functions that Server Components may call too. They import nothing. */
const serverSafeFiles = [
  "ui/utils/dateOnly.js",
  "ui/components/markdownModel.js",
];
/** Server-safe subtrees whose modules may only import other modules inside the same subtree. */
const serverSafeSubtrees = ["ui/records/core/", "ui/entities/core/"];
const serverSafeEntries = [
  ...serverSafeFiles,
  "ui/records/core/index.js",
  "ui/entities/core/index.js",
];
const libraries = ["ui", "app-kit", nodeLibrary];
const workspacePackages = new Map(
  libraries.map((name) => [`@phouse/${name}`, `${name}/index.js`]),
);
/** What an app has to install. Any other import would not resolve there. */
const manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
const peers = Object.keys(manifest.peerDependencies);

const toPosix = (path) => path.split(sep).join("/");
const fail = (message) => {
  console.error(message);
  process.exit(1);
};

/** Reads tsconfig.lib.json and returns the emitted files by path inside lib/. */
const compile = () => {
  const configPath = join(root, "tsconfig.lib.json");
  const { config, error } = ts.readConfigFile(configPath, ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(config ?? {}, ts.sys, root);
  const program = ts.createProgram(parsed.fileNames, {
    ...parsed.options,
    outDir: join(root, "lib"),
  });
  const files = new Map();
  const { diagnostics } = program.emit(undefined, (path, text) => {
    // packages/ui/src/index.ts comes out as lib/ui/src/index.js.
    const [library, , ...rest] = toPosix(
      relative(join(root, "lib"), path),
    ).split("/");
    files.set([library, ...rest].join("/"), text);
  });
  const problems = [
    ...(error ? [error] : []),
    ...parsed.errors,
    ...ts.getPreEmitDiagnostics(program),
    ...diagnostics,
  ];
  if (problems.length > 0)
    fail(
      ts.formatDiagnostics(ts.sortAndDeduplicateDiagnostics(problems), {
        getCanonicalFileName: (name) => name,
        getCurrentDirectory: () => root,
        getNewLine: () => "\n",
      }),
    );
  return files;
};

const rewriteImport = (specifier, file, files) => {
  const internal = workspacePackages.get(specifier);
  if (internal) {
    const path = toPosix(relative(dirname(file), internal));
    return path.startsWith(".") ? path : `./${path}`;
  }
  if (specifier.startsWith(".")) {
    const target = toPosix(join(dirname(file), specifier));
    // TypeScript shortens some type imports to a folder, such as "..".
    if (files.has(`${target}/index.js`)) return `${specifier}/index.js`;
    if (!files.has(`${target}.js`))
      fail(`lib/${file} imports "${specifier}", which was not built.`);
    // Bundlers pick between these two only when the ending is missing.
    const hasWebVersion = files.has(`${target}.web.js`);
    return hasWebVersion && !file.endsWith(".d.ts")
      ? specifier
      : `${specifier}.js`;
  }
  if (
    !peers.some(
      (name) => specifier === name || specifier.startsWith(`${name}/`),
    )
  )
    fail(`lib/${file} imports "${specifier}", which is not a peer dependency.`);
  return specifier;
};

const finish = (file, text, files) => {
  let result = text;
  const imports = ts.preProcessFile(text, true, true).importedFiles;
  // From the end, so that earlier positions stay right.
  for (const { fileName, pos } of imports.toReversed()) {
    const start = result.indexOf(fileName, pos);
    result =
      result.slice(0, start) +
      rewriteImport(fileName, file, files) +
      result.slice(start + fileName.length);
  }
  if (/@phouse\/|workspace:/.test(result.replace(/^\s*(\/?\*|\/\/).*$/gm, "")))
    fail(`lib/${file} still names a workspace package.`);
  const isServerSafe = serverSafeFiles.includes(file);
  const subtree = serverSafeSubtrees.find((prefix) => file.startsWith(prefix));
  if (isServerSafe && imports.length > 0)
    fail(`lib/${file} must work on a server, so it cannot import anything.`);
  if (subtree) {
    for (const { fileName } of imports) {
      if (!fileName.startsWith("."))
        fail(
          `lib/${file} is server-safe and cannot import external module "${fileName}".`,
        );
      const target = toPosix(join(dirname(file), fileName));
      if (!target.startsWith(subtree))
        fail(`lib/${file} cannot import "${fileName}" outside ${subtree}.`);
    }
  }
  const isClientModule =
    file.endsWith(".js") &&
    !file.startsWith(`${nodeLibrary}/`) &&
    !isServerSafe &&
    !subtree;
  return isClientModule ? `"use client";\n${result}` : result;
};

const build = async (target) => {
  const files = compile();
  // Finish every file first, so a failure leaves the old lib/ alone.
  const finished = [...files]
    .filter(([file]) => !file.endsWith(".web.d.ts"))
    .map(([file, text]) => [join(target, file), finish(file, text, files)]);
  await rm(target, { recursive: true, force: true });
  for (const [path, text] of finished) {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, text);
  }
};

/** Loads each server entry the way an app does, through the package's `exports`. */
const checkServerEntries = async () => {
  for (const file of [`${nodeLibrary}/index.js`, ...serverSafeEntries]) {
    const [entry] =
      Object.entries(manifest.exports).find(
        ([, target]) => target.default === `./lib/${file}`,
      ) ?? fail(`package.json does not export lib/${file}.`);
    if (/^["']use client/.test(await readFile(join(root, "lib", file), "utf8")))
      fail(`lib/${file} is marked "use client", so servers cannot call it.`);
    await import(entry.replace(".", manifest.name));
  }
};

const readTree = async (folder) => {
  const entries = await readdir(folder, {
    recursive: true,
    withFileTypes: true,
  }).catch(() => []);
  const files = entries
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));
  return new Map(
    await Promise.all(
      files.map(async (path) => [
        toPosix(relative(folder, path)),
        await readFile(path, "utf8"),
      ]),
    ),
  );
};

const lib = join(root, "lib");
if (!isCheck) {
  await build(lib);
  console.log(`Built ${(await readTree(lib)).size} files in lib/.`);
} else {
  const fresh = await mkdtemp(join(tmpdir(), "phouse-ui-lib-"));
  try {
    await build(fresh);
    const [expected, actual] = await Promise.all([
      readTree(fresh),
      readTree(lib),
    ]);
    const stale = [...new Set([...expected.keys(), ...actual.keys()])]
      .filter((file) => expected.get(file) !== actual.get(file))
      .sort();
    if (stale.length > 0) {
      console.error(
        `lib/ is out of date. Run "pnpm build:lib" and commit it.\n${stale
          .map((file) => `  lib/${file}`)
          .join("\n")}`,
      );
      process.exitCode = 1;
    } else {
      await checkServerEntries();
      console.log(`lib/ matches the source (${expected.size} files).`);
    }
  } finally {
    await rm(fresh, { recursive: true, force: true });
  }
}
