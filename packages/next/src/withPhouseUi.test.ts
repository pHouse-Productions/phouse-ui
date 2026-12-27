import { describe, expect, it, vi } from "vitest";
import { withPhouseUi } from "./withPhouseUi";

const transpiled = [
  "phouse-ui",
  "react-native-web",
  "lucide-react-native",
  "react-native-safe-area-context",
  "react-native-svg",
];

class DefinePlugin {
  constructor(readonly definitions: Record<string, string>) {}
}
const browser = { isServer: false, webpack: { DefinePlugin } };
const server = { isServer: true, webpack: { DefinePlugin } };
const browserGlobal = new DefinePlugin({ global: "globalThis" });

describe("withPhouseUi", () => {
  it("sets up both bundlers from an empty config", () => {
    const config = withPhouseUi({});
    expect(config.transpilePackages).toEqual(transpiled);
    expect(config.turbopack.resolveAlias["react-native"]).toBe(
      "react-native-web",
    );
    expect(config.turbopack.resolveExtensions).toEqual([
      ".web.tsx",
      ".web.ts",
      ".web.jsx",
      ".web.js",
      ".tsx",
      ".ts",
      ".jsx",
      ".js",
      ".mjs",
      ".json",
    ]);
    const { resolve } = config.webpack({}, browser);
    expect(resolve.alias["react-native$"]).toBe("react-native-web");
    expect(resolve.extensions.at(-1)).toBe("...");
  });

  it("works without a config", () => {
    const config = withPhouseUi();
    expect(config.transpilePackages).toEqual(transpiled);
    expect(config.webpack({}, browser)).toEqual(
      withPhouseUi({}).webpack({}, browser),
    );
  });

  it("defines `global` for the browser only", () => {
    const { webpack } = withPhouseUi();
    expect(webpack({}, browser).plugins).toEqual([browserGlobal]);
    expect(webpack({ plugins: ["theirs"] }, server).plugins).toEqual([
      "theirs",
    ]);
  });

  it("resolves the web files on the server too", () => {
    const { webpack } = withPhouseUi();
    const onServer = webpack({}, server);
    const inBrowser = webpack({}, browser);
    expect(onServer.resolve).toEqual(inBrowser.resolve);
    expect(onServer.module).toEqual(inBrowser.module);
    expect(onServer.module.rules).toHaveLength(1);
  });

  it("keeps other settings and never lists a package twice", () => {
    const config = withPhouseUi({
      reactStrictMode: true,
      transpilePackages: ["my-package", "phouse-ui"],
    });
    expect(config.reactStrictMode).toBe(true);
    expect(config.transpilePackages).toEqual(["my-package", ...transpiled]);
  });

  it("does not change the config it gets, and can run twice", () => {
    const original = { transpilePackages: ["my-package"], turbopack: {} };
    const once = withPhouseUi(original);
    expect(original).toEqual({
      transpilePackages: ["my-package"],
      turbopack: {},
    });
    const twice = withPhouseUi(once);
    expect(twice.transpilePackages).toEqual(once.transpilePackages);
    expect(twice.turbopack).toEqual(once.turbopack);
    for (const context of [browser, server])
      expect(twice.webpack({}, context)).toEqual(once.webpack({}, context));
  });

  it("lets the app's own Turbopack aliases and endings win", () => {
    const { turbopack } = withPhouseUi({
      turbopack: {
        root: "/app",
        resolveAlias: { "react-native": "./my-native", other: "./other" },
        resolveExtensions: [".ts", ".js"],
      },
    });
    expect(turbopack).toMatchObject({
      root: "/app",
      resolveAlias: { "react-native": "./my-native", other: "./other" },
    });
    expect(turbopack.resolveExtensions.slice(-2)).toEqual([".ts", ".js"]);
  });

  it("runs the app's own webpack function, then adds to what it returns", () => {
    const own = vi.fn(
      (
        config: { resolve: { alias: object; extensions: string[] } },
        _context: { isServer: boolean },
      ) => ({
        ...config,
        devtool: "source-map",
        resolve: {
          ...config.resolve,
          alias: { ...config.resolve.alias, mine: "./mine" },
        },
        module: { rules: ["my-rule"] },
        plugins: ["my-plugin"],
      }),
    );
    const given = {
      resolve: { alias: { next: "next/dist" }, extensions: [".js"] },
    };
    const result = withPhouseUi({ webpack: own }).webpack(given, browser);
    expect(own).toHaveBeenCalledExactlyOnceWith(given, browser);
    expect(result).toMatchObject({
      devtool: "source-map",
      resolve: {
        alias: {
          next: "next/dist",
          mine: "./mine",
          "react-native$": "react-native-web",
        },
      },
    });
    expect(result.resolve.extensions.at(-1)).toBe(".js");
    expect(result.module.rules[0]).toBe("my-rule");
    expect(result.plugins).toEqual(["my-plugin", browserGlobal]);
    expect(given.resolve.alias).toEqual({ next: "next/dist" });
  });
});
