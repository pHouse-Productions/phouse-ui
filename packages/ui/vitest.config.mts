import { defineConfig } from "vitest/config";

/** Tests run the web build, the way Metro resolves it for a browser. */
export default defineConfig({
  resolve: {
    mainFields: ["module", "main"],
    extensions: [
      ".web.tsx",
      ".web.ts",
      ".web.js",
      ".mjs",
      ".js",
      ".ts",
      ".tsx",
      ".json",
    ],
    alias: [
      { find: /^react-native$/, replacement: "react-native-web" },
      {
        find: "@react-native/assets-registry/registry",
        replacement: "react-native-web/dist/modules/AssetRegistry",
      },
    ],
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    // Their native entry points import React Native, so the alias must reach them.
    server: {
      deps: { inline: [/lucide-react-native/, /react-native/] },
    },
  },
});
