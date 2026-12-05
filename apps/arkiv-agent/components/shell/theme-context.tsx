"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { createContext, type ReactNode, useCallback, useContext, useState } from "react";
import { setTheme, type Theme } from "../../lib/theme";

/** One entry per choice, in menu order (design/09 §3 Control). */
export const THEME_OPTIONS = [
  { id: "dark", label: "Dark", short: "Dark", Icon: Moon, isDefault: true },
  { id: "light", label: "Light", short: "Light", Icon: Sun, isDefault: false },
  { id: "system", label: "Match system", short: "System", Icon: Monitor, isDefault: false },
] as const satisfies readonly { id: Theme; label: string; short: string; Icon: typeof Moon; isDefault: boolean }[];

export const themeLabel = (t: Theme) => THEME_OPTIONS.find((o) => o.id === t)!.label;

/** What the polite live region says after a change (design/09 §3 Keyboard and screen readers). */
export const ANNOUNCE: Record<Theme, string> = { dark: "Dark theme on.", light: "Light theme on.", system: "Matching system theme." };

/** Command palette wording (design/09 §3 Control). */
export const THEME_COMMAND: Record<Theme, string> = { dark: "Switch to dark theme", light: "Switch to light theme", system: "Match system theme" };

type ThemeState = { theme: Theme; choose: (t: Theme) => void };
const ThemeContext = createContext<ThemeState | null>(null);

export function useTheme(): ThemeState {
  const state = useContext(ThemeContext);
  if (!state) throw new Error("useTheme outside ThemeProvider");
  return state;
}

/**
 * The viewer's theme, seeded from the cookie the server read (so hydration matches the first byte).
 * Choosing writes the cookie and `<html data-theme>` at once: CSS tokens repaint, no reload.
 */
export function ThemeProvider({ initial, children }: { initial: Theme; children: ReactNode }) {
  const [theme, setState] = useState<Theme>(initial);
  const [said, setSaid] = useState("");
  const choose = useCallback((t: Theme) => {
    setTheme(t);
    setState(t);
    // Clear first so choosing the same theme twice is still announced.
    setSaid("");
    setTimeout(() => setSaid(ANNOUNCE[t]), 50);
  }, []);
  return (
    <ThemeContext.Provider value={{ theme, choose }}>
      {children}
      <p aria-live="polite" className="sr-only" data-testid="theme-announcer">{said}</p>
    </ThemeContext.Provider>
  );
}

/** Icon for a theme, sized for the top bar and footer. */
export function ThemeIcon({ theme, size = 16 }: { theme: Theme; size?: number }) {
  const { Icon } = THEME_OPTIONS.find((o) => o.id === theme)!;
  return <Icon size={size} aria-hidden />;
}
