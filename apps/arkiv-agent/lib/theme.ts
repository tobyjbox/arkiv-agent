/* Theme preference (design/09 "Default and persistence"): a first-party cookie the server reads, so
   <html data-theme> is right in the first byte and nothing flashes. `system` is resolved in CSS. */

export const THEMES = ["dark", "light", "system"] as const;
export type Theme = (typeof THEMES)[number];

export const THEME_COOKIE = "theme";
const ONE_YEAR_S = 60 * 60 * 24 * 365;

/** No cookie, or anything unknown, is dark: the default whatever the OS says. */
export const parseTheme = (value: string | undefined | null): Theme =>
  THEMES.includes(value as Theme) ? (value as Theme) : "dark";

/** The Set-Cookie / document.cookie string for a choice. Never part of a URL (09 "Shared links"). */
export const themeCookie = (theme: Theme): string =>
  `${THEME_COOKIE}=${theme}; Path=/; Max-Age=${ONE_YEAR_S}; SameSite=Lax`;

/** Client: store the choice and apply it now, without a reload. T12's control calls this. */
export function setTheme(theme: Theme): void {
  document.cookie = themeCookie(theme);
  document.documentElement.dataset.theme = theme;
}

/** Client: the stored choice, as the server would read it. */
export const currentTheme = (): Theme => parseTheme(document.documentElement.dataset.theme);
