/** Hue rotation of hex colors, the way the CV of Eden Cadagiani varies its balls around one color. */

type Hsl = { h: number; l: number; s: number };

function hexToHsl(hex: string): Hsl {
  const value = Number.parseInt(hex.replace('#', '').slice(0, 6), 16);
  const [r, g, b] = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((channel) => channel / 255) as [
    number,
    number,
    number,
  ];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, l, s: 0 };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, l, s };
}

function hslToHex({ h, l, s }: Hsl): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] =
    h < 60
      ? [c, x, 0]
      : h < 120
        ? [x, c, 0]
        : h < 180
          ? [0, c, x]
          : h < 240
            ? [0, x, c]
            : h < 300
              ? [x, 0, c]
              : [c, 0, x];
  const toHex = (channel: number) =>
    Math.round((channel + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/** The color, its hue turned by some degrees. */
export function rotateHue(hex: string, degrees: number): string {
  const hsl = hexToHsl(hex);
  return hslToHex({ ...hsl, h: (((hsl.h + degrees) % 360) + 360) % 360 });
}

/** The color of the ball at an index: the base color, its hue swung by up to `variation` degrees (cos of the index). */
export const getHueColor = (base: string, variation: number, index: number): string =>
  rotateHue(base, Math.cos(index) * variation);

/** A palette for the per-ball colors: hues spread around the wheel. */
export const getPaletteColor = (index: number): string => rotateHue('#e86a5f', index * 47);

/** Whether a hex color is dark: the text over it is then light. */
export const isDark = (hex: string): boolean => hexToHsl(hex).l < 0.5;
