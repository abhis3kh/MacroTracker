export const THEMES = [
  { id: "sage", label: "Sage", swatch: "#0c7c6f" },
  { id: "dark", label: "Dark", swatch: "#5b9cf5" },
  { id: "light", label: "White", swatch: "#ffffff" },
  { id: "matrix", label: "Matrix", swatch: "#00ff41" },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];

export const THEME_STORAGE_KEY = "macrotrack-theme";
export const DEFAULT_THEME: ThemeId = "sage";

export function isThemeId(value: string | null | undefined): value is ThemeId {
  return THEMES.some((t) => t.id === value);
}
