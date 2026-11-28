/**
 * Search stores a space colour as an index into a fixed palette.
 * The order below mirrors the palette in Search 1.0.x.
 */
export const SPACE_PALETTE = [
  "blue",
  "sky",
  "cyan",
  "teal",
  "green",
  "sage",
  "mint",
  "orange",
  "yellow",
  "peach",
  "amber",
  "red",
  "pink",
  "coral",
  "rose",
  "plum",
  "purple",
  "violet",
  "lavender",
  "indigo",
] as const;

const SPACE_COLOURS: Record<string, string> = {
  blue: "#4C8DFF",
  sky: "#4CA9F5",
  cyan: "#2FC5D8",
  teal: "#22BFA0",
  green: "#3FC46A",
  sage: "#8BBC77",
  mint: "#57CFA9",
  orange: "#FF9A45",
  yellow: "#F2C744",
  peach: "#FFB08F",
  amber: "#F0A93C",
  red: "#F2555A",
  pink: "#FF76AE",
  coral: "#FF8672",
  rose: "#E86B95",
  plum: "#B96ACB",
  purple: "#9B6BE8",
  violet: "#7B6BEE",
  lavender: "#A79BFF",
  indigo: "#5C6BE0",
};

const FALLBACK = "#8E8E93";

/**
 * Turns a `colour` index from spaces.json into a hex colour.
 * Falls back to the profile's position when the index is missing.
 */
export function spaceColour(index: number | undefined, fallbackIndex = 0): string {
  const name = SPACE_PALETTE[index ?? fallbackIndex % SPACE_PALETTE.length];
  return name ? (SPACE_COLOURS[name] ?? FALLBACK) : FALLBACK;
}
