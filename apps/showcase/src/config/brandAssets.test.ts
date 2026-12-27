import { readFileSync } from "node:fs";
import { themePresetNames } from "@phouse/ui/tokens/theme";
import { themePresets } from "@phouse/ui/tokens/presets";
import { describe, expect, it } from "vitest";
import appJson from "../../app.json";
import { themeStorageKey } from "../lib/themeStorageKey";
import { app } from "./app";

const read = (path: string) =>
  readFileSync(new URL(`../../${path}`, import.meta.url));

const readPng = (path: string) => {
  const file = read(path);
  expect(file.subarray(1, 4).toString("ascii")).toBe("PNG");
  return {
    width: file.readUInt32BE(16),
    height: file.readUInt32BE(20),
    colorType: file[25],
    hasTransparencyChunk: file.includes("tRNS"),
  };
};

// PNG color type 2 is RGB. Types 4 and 6 carry an alpha channel.
const opaqueSquare = (size: number) => ({
  width: size,
  height: size,
  colorType: 2,
  hasTransparencyChunk: false,
});

describe("app icons", () => {
  it.each([
    ["assets/icon.png", 1024],
    ["assets/adaptive-icon.png", 1024],
    ["public/apple-touch-icon.png", 180],
    ["public/favicon.png", 48],
  ])("%s is an opaque %i px RGB square", (path, size) => {
    expect(readPng(path)).toEqual(opaqueSquare(size));
  });
});

describe("app identity", () => {
  const html = read("public/index.html").toString("utf8");

  it("uses one product name everywhere", () => {
    expect(appJson.expo.name).toBe(app.name);
    expect(appJson.expo.android.adaptiveIcon.backgroundColor).toBe(
      app.brandColor,
    );
    expect(html).toContain(`<title>${app.name}</title>`);
    expect(html).toContain(
      `name="apple-mobile-web-app-title" content="${app.name}"`,
    );
    expect(html).toContain(app.description);
  });

  it("paints each preset's real canvas before the app loads", () => {
    expect(html).toContain(`localStorage.getItem("${themeStorageKey}")`);
    for (const name of themePresetNames)
      expect(html).toContain(`${name}: "${themePresets[name].colors.canvas}"`);
  });
});
