export const isHexColor = (value: string): boolean =>
  /^#[0-9a-f]{6}$/i.test(value);

export const parseHex = (hex: string): readonly [number, number, number] => {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!match) throw new Error(`Expected a #RRGGBB color, received "${hex}".`);
  const [, red = "", green = "", blue = ""] = match;
  return [parseInt(red, 16), parseInt(green, 16), parseInt(blue, 16)];
};

const relativeLuminance = (hex: string): number => {
  const [red, green, blue] = parseHex(hex).map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

/** WCAG 2 contrast ratio between two #RRGGBB colors. */
export const contrastRatio = (first: string, second: string): number => {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};

/** Blends `target` into `color`. An amount of 0 keeps `color`; 1 gives `target`. */
export const mixColors = (
  color: string,
  target: string,
  amount: number,
): string => {
  const to = parseHex(target);
  const channels = parseHex(color).map((channel, index) =>
    Math.round(channel + ((to[index] ?? channel) - channel) * amount)
      .toString(16)
      .padStart(2, "0"),
  );
  return `#${channels.join("")}`.toUpperCase();
};
