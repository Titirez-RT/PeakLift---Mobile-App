// the user picks two colors, everything else is calculated from them
import { generate } from "@ant-design/colors";

export const DEFAULT_COLORS = { accent: "#00e5ff", background: "#2563eb" };

export const PRESETS = ["#00e5ff", "#ff3df2", "#a970ff", "#ff9f1c", "#f5ff3d", "#ff4d6d", "#2dffb3", "#4d8dff"];

export const isHex = (text) => /^#[0-9a-f]{6}$/i.test(text ?? "");

export const validColors = (colors) =>
  Object.fromEntries(Object.entries(DEFAULT_COLORS).map(([key, fallback]) => [key, isHex(colors?.[key]) ? colors[key].toLowerCase() : fallback]));

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

export function toHsl(hex) {
  const [r, g, b] = rgb(hex);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  let h = 0;
  if (d) h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: Math.round(h * 60) % 360, s: Math.round((d ? d / (1 - Math.abs(2 * l - 1)) : 0) * 100), l: Math.round(l * 100) };
}

export function toHex({ h, s, l }) {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const channel = (n) => {
    const k = (n + h / 30) % 12;
    const value = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(value * 255).toString(16).padStart(2, "0");
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

function luminance(hex) {
  const [r, g, b] = rgb(hex).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

// same hue as the picked color, but always dark enough for light text
function surfaces(hex) {
  const { h, s } = toHsl(hex);
  const shade = (l) => toHex({ h, s: Math.min(s, 45) * 0.75, l });
  return { bg: shade(6), card: shade(10.5), raised: shade(15) };
}

// a dark main color is made lighter until it can be read on the cards
function readable(hex, on) {
  const color = toHsl(hex);
  let result = hex;
  while (contrast(result, on) < 4.5 && color.l < 100) {
    color.l += 1;
    result = toHex(color);
  }
  return result;
}

export const shades = (colors) => generate(colors.accent, { theme: "dark", backgroundColor: surfaces(colors.background).bg });

export function themeOf(colors) {
  const { accent, background } = validColors(colors);
  const { bg, card, raised } = surfaces(background);
  const main = readable(accent, card);
  const { h } = toHsl(card);
  return {
    "--color-bg": bg,
    "--color-card": card,
    "--color-raised": raised,
    "--color-accent": main,
    "--color-accent-ink": contrast(main, "#0b0e14") > contrast(main, "#ffffff") ? "#0b0e14" : "#ffffff",
    "--body-skin": toHex({ h, s: 10, l: 20 }),
    "--body-muscle": toHex({ h, s: 10, l: 27 }),
    "--body-line": toHex({ h, s: 10, l: 48 }),
  };
}

export function applyColors(colors) {
  const theme = themeOf(colors);
  Object.entries(theme).forEach(([name, value]) => document.documentElement.style.setProperty(name, value));
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme["--color-bg"]);
}
