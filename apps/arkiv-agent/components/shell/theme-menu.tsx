"use client";

import { Check } from "lucide-react";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { THEME_OPTIONS, ThemeIcon, themeLabel, useTheme } from "./theme-context";

/**
 * Top-bar theme button and menu (design/09 §3): between ⌘K and the sync indicator, 400 px and wider.
 * Same overlay and keyboard model as the network picker. Below 400 px the footer and ⌘K set the theme.
 */
export function ThemeMenu() {
  const { theme, choose } = useTheme();
  const [isOpen, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const wrap = useRef<HTMLDivElement>(null);
  const n = THEME_OPTIONS.length;

  const focusItem = (i: number) => items.current[(i + n) % n]?.focus();
  const close = (refocus = true) => { setOpen(false); if (refocus) button.current?.focus(); };

  useEffect(() => {
    if (!isOpen) return;
    focusItem(THEME_OPTIONS.findIndex((o) => o.id === theme));
    const outside = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) close(false); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const onButtonKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); }
  };
  const onMenuKey = (e: KeyboardEvent) => {
    const at = items.current.findIndex((el) => el === document.activeElement);
    if (e.key === "ArrowDown") { e.preventDefault(); focusItem(at + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); focusItem(at - 1); }
    else if (e.key === "Home") { e.preventDefault(); focusItem(0); }
    else if (e.key === "End") { e.preventDefault(); focusItem(n - 1); }
    else if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "Tab") close();
  };

  return (
    <div ref={wrap} className="group relative max-[399px]:hidden">
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`Theme: ${themeLabel(theme)}. Change theme`}
        onClick={() => (isOpen ? close() : setOpen(true))}
        onKeyDown={onButtonKey}
        data-testid="theme-button"
        className="relative flex size-8 items-center justify-center rounded-md text-text-secondary hover:bg-raised hover:text-text-primary before:absolute before:-inset-1.5 before:content-['']"
      >
        <ThemeIcon theme={theme} />
      </button>
      {!isOpen && (
        <span className="pointer-events-none absolute right-0 top-full z-40 mt-2 hidden whitespace-nowrap rounded-sm border border-border-default bg-overlay px-2 py-1 caption text-text-primary group-hover:block group-has-[:focus-visible]:block" aria-hidden>
          Theme
        </span>
      )}
      {isOpen && (
        <div
          role="menu"
          aria-label="Theme"
          onKeyDown={onMenuKey}
          className="absolute right-0 top-full z-40 mt-2 w-[min(240px,calc(100vw-32px))] rounded-lg border border-border-default bg-overlay p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.45)] light:shadow-soft"
        >
          <p className="px-2.5 pb-1 pt-1.5 caption text-text-tertiary" aria-hidden>Theme</p>
          {THEME_OPTIONS.map((o, i) => (
            <button
              key={o.id}
              ref={(el) => { items.current[i] = el; }}
              type="button"
              role="menuitemradio"
              aria-checked={o.id === theme}
              tabIndex={-1}
              onClick={() => { choose(o.id); close(); }}
              className="flex min-h-11 w-full items-center gap-2 rounded-md px-2.5 text-left hover:bg-raised focus:bg-raised focus:outline-none"
            >
              <span className="text-text-secondary"><ThemeIcon theme={o.id} /></span>
              <span className="flex-1 font-medium text-text-primary">{o.label}</span>
              {o.isDefault && <span className="caption text-text-tertiary">default</span>}
              <Check size={16} className={o.id === theme ? "text-accent" : "invisible"} aria-hidden />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
