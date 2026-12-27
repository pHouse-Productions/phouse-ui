import type { NextConfig } from "next";
import { describe, expect, it } from "vitest";
import { withPhouseUi } from "./withPhouseUi";

// `pnpm typecheck` does most of the work here: these lines must compile against the
// types of Next.js itself, both what goes in and what comes out.
describe("withPhouseUi and the types of Next.js", () => {
  it("takes a config typed NextConfig and gives one back", () => {
    const nextConfig: NextConfig = {
      cacheComponents: true,
      turbopack: { root: "/app" },
    };
    const config = withPhouseUi(nextConfig);
    const result: NextConfig = config;
    expect(result).toMatchObject({
      cacheComponents: true,
      turbopack: {
        root: "/app",
        resolveAlias: { "react-native": "react-native-web" },
      },
    });
    const twice: NextConfig = withPhouseUi(config);
    expect(twice.turbopack).toEqual(result.turbopack);
  });

  it("takes settings it does not read itself", () => {
    const rootOnly = withPhouseUi({ turbopack: { root: "/app" } });
    const root: string = rootOnly.turbopack.root;
    expect(root).toBe("/app");
    const results: NextConfig[] = [
      rootOnly,
      withPhouseUi(),
      withPhouseUi({ cacheComponents: true }),
      withPhouseUi({ turbopack: { resolveAlias: { canvas: false } } }),
      withPhouseUi({ webpack: null }),
    ];
    expect(results[3]?.turbopack?.resolveAlias).toHaveProperty("canvas", false);
  });

  it("takes a webpack function typed by NextConfig", () => {
    const nextConfig: NextConfig = {
      webpack: (config, { isServer }) => ({
        ...config,
        devtool: isServer ? false : "source-map",
      }),
    };
    const config = withPhouseUi(nextConfig);
    const result: NextConfig = config;
    expect(result.webpack).toBeTypeOf("function");
    class DefinePlugin {}
    expect(
      config.webpack({}, { isServer: false, webpack: { DefinePlugin } }),
    ).toMatchObject({
      devtool: "source-map",
      resolve: { alias: { "react-native$": "react-native-web" } },
    });
  });

  it("still finds a mistake in the settings it reads", () => {
    const wrong = { turbopack: { resolveExtensions: ".ts" } };
    type Accepts<Config> = Config extends Parameters<typeof withPhouseUi>[0]
      ? true
      : false;
    const isAccepted: Accepts<typeof wrong> = false;
    expect(isAccepted).toBe(false);
  });
});
