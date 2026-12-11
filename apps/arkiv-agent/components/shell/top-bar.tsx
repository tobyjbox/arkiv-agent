"use client";

import { Diamond } from "lucide-react";
import { usePathname } from "next/navigation";
import { SyncIndicator } from "../live/sync-indicator";
import { CommandPalette } from "./command-palette";
import { NetLink, useNetwork } from "./network-context";
import { NetworkPicker } from "./network-picker";
import { ThemeMenu } from "./theme-menu";

/** Built pages only: unbuilt ones stay hidden, not disabled (design/03-catalogue.md, app shell). */
const NAV = [{ href: "/catalogue", label: "Catalogue" }, { href: "/insights", label: "Insights" }, { href: "/financials", label: "Financials" }, { href: "/ask", label: "Ask Arkiv" }, { href: "/decode", label: "Arkiv-Decode" }];

/** `isLive`: the chosen network's index is readable, so the sync indicator and dataset search run. */
export function TopBar({ isLive }: { isLive: boolean }) {
  const path = usePathname();
  const { name } = useNetwork();
  return (
    <header className="sticky top-0 z-30 border-b border-border-subtle bg-canvas/90 backdrop-blur">
      {/* Below md the nav gets its own row, so its links never wrap and the sync state keeps its words. */}
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-4 gap-y-0 xl:gap-x-6 px-4 sm:px-6 md:h-14 md:flex-nowrap">
        <div className="flex items-center gap-3">
          <NetLink href="/catalogue" aria-label="ArkivAgent" className="flex h-12 items-center gap-2 font-semibold text-text-primary md:h-auto">
            <Diamond size={18} className="text-accent" aria-hidden /> <span className="max-[359px]:hidden">ArkivAgent</span>
          </NetLink>
          <NetworkPicker />
        </div>
        <nav aria-label="Main" className="order-last flex w-full items-center gap-5 overflow-x-auto md:order-none md:w-auto md:gap-3 md:overflow-visible xl:gap-4">
          {NAV.map((item) => {
            const isCurrent = path.startsWith(item.href);
            return (
              <NetLink
                key={item.href}
                href={item.href}
                aria-current={isCurrent ? "page" : undefined}
                className={`relative shrink-0 whitespace-nowrap py-2.5 font-medium md:py-4 ${isCurrent ? "text-text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-accent light:after:bg-accent-fill-hover" : "text-text-secondary hover:text-text-primary"}`}
              >
                {item.label}
              </NetLink>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-3 xl:gap-4">
          <CommandPalette isLive={isLive} />
          <ThemeMenu />
          {isLive ? <SyncIndicator /> : <span className="flex items-center gap-2 caption text-text-secondary"><span className="h-2 w-2 rounded-full bg-text-disabled" aria-hidden />{name} index not built</span>}
        </div>
      </div>
    </header>
  );
}
