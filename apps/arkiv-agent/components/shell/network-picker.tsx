"use client";

import { Check, ChevronDown } from "lucide-react";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { switchNetwork, useNetwork } from "./network-context";

const HUB = "https://hub.arkiv.network/";

/** The network chip and menu beside the wordmark (design/08 §1). */
export function NetworkPicker() {
  const { id, name, networks } = useNetwork();
  const [isOpen, setOpen] = useState(false);
  const chip = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const wrap = useRef<HTMLDivElement>(null);

  const focusItem = (i: number) => items.current[(i + networks.length) % networks.length]?.focus();
  const close = (refocus = true) => { setOpen(false); if (refocus) chip.current?.focus(); };
  const open = () => setOpen(true);

  useEffect(() => {
    if (!isOpen) return;
    focusItem(networks.findIndex((n) => n.id === id));
    const outside = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) close(false); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const choose = (to: (typeof networks)[number]) => {
    if (to.id === id) return close();
    setOpen(false);
    switchNetwork(to.id, to.name);
  };

  const onChipKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); open(); }
  };
  const onMenuKey = (e: KeyboardEvent) => {
    const at = items.current.findIndex((el) => el === document.activeElement);
    if (e.key === "ArrowDown") { e.preventDefault(); focusItem(at + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); focusItem(at - 1); }
    else if (e.key === "Home") { e.preventDefault(); focusItem(0); }
    else if (e.key === "End") { e.preventDefault(); focusItem(networks.length - 1); }
    else if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "Tab") close();
  };

  return (
    <div ref={wrap} className="relative">
      <button
        ref={chip}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`Network: ${name} testnet. Change network`}
        onClick={() => (isOpen ? close() : open())}
        onKeyDown={onChipKey}
        data-testid="network-chip"
        className="relative flex h-8 items-center gap-1.5 rounded-md border border-border-subtle bg-raised px-2.5 text-text-primary before:absolute before:-inset-x-[5px] before:-inset-y-[7px] before:content-['']"
      >
        <span className="font-medium">{name}</span>
        <span className="hidden text-text-secondary sm:inline">testnet</span>
        <ChevronDown size={14} className="text-text-secondary" aria-hidden />
      </button>
      {isOpen && (
        <div
          role="menu"
          aria-label="Network"
          onKeyDown={onMenuKey}
          className="absolute left-0 top-full z-40 mt-2 w-[min(320px,calc(100vw-32px))] rounded-lg border border-border-default bg-overlay p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.45)] light:shadow-soft"
        >
          <p className="px-2.5 pb-1 pt-1.5 caption text-text-tertiary" aria-hidden>Network</p>
          {networks.map((n, i) => (
            <button
              key={n.id}
              ref={(el) => { items.current[i] = el; }}
              type="button"
              role="menuitemradio"
              aria-checked={n.id === id}
              tabIndex={-1}
              onClick={() => choose(n)}
              className="flex min-h-11 w-full items-start gap-2 rounded-md px-2.5 py-2 text-left hover:bg-raised focus:bg-raised focus:outline-none"
            >
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="font-medium text-text-primary">{n.name}</span>
                  <span className="caption text-text-tertiary">testnet{n.isDefault ? " · default" : ""}</span>
                </span>
                <span className="block caption text-text-secondary">{n.status}</span>
              </span>
              {n.id === id && <Check size={16} className="mt-0.5 text-accent" aria-hidden />}
            </button>
          ))}
          <div className="my-1 border-t border-border-subtle" />
          <a href={HUB} target="_blank" rel="noreferrer" tabIndex={-1} className="flex min-h-11 items-center rounded-md px-2.5 text-text-secondary hover:bg-raised hover:text-text-primary">
            About the networks ↗
          </a>
        </div>
      )}
    </div>
  );
}
