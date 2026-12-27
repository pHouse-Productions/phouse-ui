type WebpackConfig = {
  resolve?: {
    alias?: Readonly<Record<string, unknown>>;
    extensions?: readonly string[];
  };
  module?: { rules?: readonly unknown[] };
  plugins?: readonly unknown[];
};

/** The part of what Next.js passes to a `webpack` function that this file uses. */
type WebpackContext = {
  /** True for the Node.js and Edge builds, false for the browser. */
  isServer: boolean;
  webpack: {
    DefinePlugin: new (definitions: Record<string, string>) => unknown;
  };
};

/** Where Turbopack finds a module. False leaves it out. */
type AliasTarget = string | false | string[];

/**
 * The parts of a Next.js config this helper reads and adds to. Your own `NextConfig`
 * fits it. Naming only these parts keeps this file free of a `next` import. `object`
 * lets in a config that sets none of them, such as only `turbopack.root`.
 */
export type PhouseUiNextConfig = object & {
  transpilePackages?: string[];
  turbopack?: object & {
    resolveAlias?: Record<string, AliasTarget | Record<string, AliasTarget>>;
    resolveExtensions?: string[];
  };
  webpack?: ((config: never, context: never) => unknown) | null;
};

/** These ship untranspiled or web-specific files that Next.js must bundle itself. */
const packagesToTranspile = [
  "phouse-ui",
  "react-native-web",
  "lucide-react-native",
  "react-native-safe-area-context",
  "react-native-svg",
];

const reactNative = "react-native";
const reactNativeWeb = "react-native-web";
/** `react-native-svg` asks for this one. The original is Flow, which Next.js cannot read. */
const assetRegistry = "@react-native/assets-registry/registry";
const assetRegistryWeb = "react-native-web/dist/modules/AssetRegistry";

/** React Native packages keep their browser version in a `.web` file. */
const webExtensions = [".web.tsx", ".web.ts", ".web.jsx", ".web.js"];
/** What Turbopack uses when nothing is set. Setting any replaces them all. */
const turbopackExtensions = [".tsx", ".ts", ".jsx", ".js", ".mjs", ".json"];

const union = <Item>(...lists: (readonly Item[])[]): Item[] => [
  ...new Set(lists.flat()),
];

/** `phouse-ui` leaves out one file ending, so that `.web` can win. */
const looseImports = {
  test: /[\\/]phouse-ui[\\/]lib[\\/].*\.js$/,
  resolve: { fullySpecified: false },
};

const addToWebpack = <Config extends WebpackConfig>(
  config: Config,
  { isServer, webpack }: WebpackContext,
) => {
  const rules = config.module?.rules ?? [];
  const plugins = config.plugins ?? [];
  // Another `withPhouseUi` around the same config was here first.
  const isAdded = rules.includes(looseImports);
  return {
    ...config,
    resolve: {
      ...config.resolve,
      alias: {
        // The `$` matches the bare name only, never `react-native-svg`.
        [`${reactNative}$`]: reactNativeWeb,
        [`${assetRegistry}$`]: assetRegistryWeb,
        ...config.resolve?.alias,
      },
      extensions: union(webExtensions, config.resolve?.extensions ?? ["..."]),
    },
    module: {
      ...config.module,
      rules: isAdded ? rules : [...rules, looseImports],
    },
    // React Native Web animates through `global`, which only Turbopack gives a browser.
    // Servers have their own. Next.js has a rule for that name, so webpack's
    // `node.global` does nothing.
    plugins:
      isServer || isAdded
        ? plugins
        : [...plugins, new webpack.DefinePlugin({ global: "globalThis" })],
  };
};

/**
 * Lets a Next.js app use `phouse-ui`. It points `react-native` at `react-native-web`
 * for Turbopack and webpack, and keeps everything your config already sets. Your own
 * aliases win.
 *
 * ```ts
 * import { withPhouseUi } from "phouse-ui/next";
 *
 * export default withPhouseUi({ reactStrictMode: true });
 * ```
 */
export const withPhouseUi = <
  Config extends PhouseUiNextConfig = Record<never, never>,
>(
  nextConfig: Config = {} as Config,
) => {
  const { transpilePackages, turbopack, webpack } = nextConfig;
  // Next.js calls this with its own config and context, which only it can type.
  const ownWebpack = webpack as
    | ((config: WebpackConfig, context: WebpackContext) => WebpackConfig)
    | null
    | undefined;
  return {
    ...nextConfig,
    transpilePackages: union(transpilePackages ?? [], packagesToTranspile),
    turbopack: {
      ...turbopack,
      resolveAlias: {
        [reactNative]: reactNativeWeb,
        [assetRegistry]: assetRegistryWeb,
        ...turbopack?.resolveAlias,
      },
      resolveExtensions: union(
        webExtensions,
        turbopack?.resolveExtensions ?? turbopackExtensions,
      ),
    },
    webpack: (config: WebpackConfig, context: WebpackContext) =>
      addToWebpack(ownWebpack ? ownWebpack(config, context) : config, context),
  };
};
