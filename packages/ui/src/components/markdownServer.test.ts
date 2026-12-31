import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const root = fileURLToPath(new URL("../../../../", import.meta.url));

it("gives a server markdownToPlainText without loading React", () => {
  const source = readFileSync(
    new URL("./markdownModel.ts", import.meta.url),
    "utf8",
  );
  expect(source).not.toMatch(/^import|\bimport\(|\brequire\(/m);
  // Plain Node, through the package's own exports. Any import but this one fails.
  const script = `
    import { registerHooks } from "node:module";
    registerHooks({ resolve: (name, context, next) => {
      if (!/^phouse-ui\\/markdown$/.test(name)) throw new Error("Loaded " + name);
      return next(name, context);
    } });
    const { markdownToPlainText } = await import("phouse-ui/markdown");
    process.stdout.write(markdownToPlainText("# **Hi** [you](https://a.co)"));`;
  expect(
    execFileSync(process.execPath, ["--input-type=module", "-e", script], {
      cwd: root,
      encoding: "utf8",
    }),
  ).toBe("Hi you");
});
