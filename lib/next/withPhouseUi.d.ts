type WebpackConfig = {
    resolve?: {
        alias?: Readonly<Record<string, unknown>>;
        extensions?: readonly string[];
    };
    module?: {
        rules?: readonly unknown[];
    };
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
export declare const withPhouseUi: <Config extends PhouseUiNextConfig = Record<never, never>>(nextConfig?: Config) => Config & {
    transpilePackages: string[];
    turbopack: {
        resolveAlias: {
            "react-native": string;
            "@react-native/assets-registry/registry": string;
        };
        resolveExtensions: string[];
    };
    webpack: (config: WebpackConfig, context: WebpackContext) => WebpackConfig & {
        resolve: {
            alias: {
                "react-native$": string;
                "@react-native/assets-registry/registry$": string;
            };
            extensions: string[];
        };
        module: {
            rules: readonly unknown[];
        };
        plugins: readonly unknown[];
    };
};
export {};
