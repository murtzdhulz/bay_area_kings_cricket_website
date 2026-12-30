// A team's main colour as a background for cream text. Bright colours are darkened just enough to read on
// (orange stays orange), and very dark ones are lifted a little so they still show on the near-black page.
const MAX = 0.13; // cream text passes the 4.5:1 contrast rule up to here
const MIN = 0.035;
const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const luminance = (rgb: number[]) => 0.2126 * linear(rgb[0]) + 0.7152 * linear(rgb[1]) + 0.0722 * linear(rgb[2]);

export const teamGround = (hex: string) => {
  let rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  while (luminance(rgb) > MAX) rgb = rgb.map((v) => v * 0.98);
  while (luminance(rgb) < MIN) rgb = rgb.map((v) => v + (1 - v) * 0.01);
  return `rgb(${rgb.map((v) => Math.round(v * 255)).join(' ')})`;
};
