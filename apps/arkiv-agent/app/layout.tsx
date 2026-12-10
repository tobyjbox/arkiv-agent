import { databasePath, indexStatus, readCursor, readDb, readFeed } from "@arkiv-agent/db";
import type { Metadata } from "next";
import localFont from "next/font/local";
import { cookies, headers } from "next/headers";
import type { ReactNode } from "react";
import { LiveProvider } from "../components/live/live-provider";
import { IndexNotBuilt } from "../components/shell/index-not-built";
import { NetworkAnnouncer, type NetworkInfo, NetworkProvider } from "../components/shell/network-context";
import { ThemeProvider } from "../components/shell/theme-context";
import { ThemeFooter } from "../components/shell/theme-footer";
import { TopBar } from "../components/shell/top-bar";
import { UnknownNetwork } from "../components/shell/unknown-network";
import { AboutInfo } from "../components/ui/about-info";
import { hasIndex, prismaFor, requestNetwork } from "../lib/db";
import { historyStatus, historyView } from "../lib/history-status";
import { pickerStatus } from "../lib/picker-status";
import { titled } from "../lib/metadata";
import { DEFAULT_NETWORK, NETWORK_IDS, NETWORKS, type NetworkId, PATH_HEADER } from "../lib/network";
import { blockExplorer, dataExplorerActivity } from "../lib/network-links";
import { seedSummary, seedView } from "../lib/seed-summary";
import { isSummary, networkList, summaryPickerStatus } from "../lib/summary-copy";
import { parseTheme, THEME_COOKIE } from "../lib/theme";
import "./globals.css";

// Self-hosted from npm (no build-time fetch from Google): variable Inter and JetBrains Mono, Latin.
const inter = localFont({ src: "../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2", variable: "--font-inter", weight: "100 900", display: "swap" });
const mono = localFont({ src: "../node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2", variable: "--font-jetbrains", weight: "100 800", display: "swap" });

const buildVersion = process.env.ARKIV_AGENT_BUILD_VERSION ?? "dev";
const buildCommit = process.env.ARKIV_AGENT_BUILD_COMMIT;
const buildModified = process.env.ARKIV_AGENT_BUILD_MODIFIED === "1";

export async function generateMetadata(): Promise<Metadata> {
  return { ...(await titled(null)), description: "Projects and datasets on Arkiv, live." };
}
export const dynamic = "force-dynamic";

/** The picker's status line for a network, from that network's own index (design/08 §1, menu). */
function statusLine(id: NetworkId): string {
  const history = historyStatus(id);
  const line = pickerStatus(history, history.state === "not-built" ? null : readCursor(readDb(id)));
  return isSummary(id) ? summaryPickerStatus(line, seedView(id, seedSummary(id), null)) : line;
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const choice = await requestNetwork();
  const id = choice.kind === "known" ? choice.id : DEFAULT_NETWORK;
  const networks: NetworkInfo[] = NETWORK_IDS.map((n) => ({ id: n, name: NETWORKS[n].name, isDefault: n === DEFAULT_NETWORK, isSummary: isSummary(n), status: statusLine(n) }));
  const path = (await headers()).get(PATH_HEADER) ?? "/catalogue";
  // Without an index, say how to build one, in the content area: reading it would create an empty
  // file (T21 M2), and the top bar stays so the user can switch to a network that is built.
  const content = choice.kind === "unknown"
    ? <Shell><UnknownNetwork raw={choice.raw} path={path} /></Shell>
    : hasIndex(id) ? <Live network={id}>{children}</Live>
    : <Shell><IndexNotBuilt network={id} isIncomplete={indexStatus(databasePath(id)) === "incomplete"} /></Shell>;
  const dataExplorer = dataExplorerActivity(id);
  const name = NETWORKS[id].name;
  // Theme from the cookie, server-rendered so the first paint is right (design/09).
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);
  return (
    <html lang="en" data-theme={theme} className={`${inter.variable} ${mono.variable}`}>
      <body className="min-h-dvh">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-sm focus:bg-overlay focus:px-3 focus:py-2">
          Skip to content
        </a>
        <ThemeProvider initial={theme}>
          <NetworkProvider id={id} networks={networks} history={historyView(id)} seed={seedView(id)}>
            {content}
            <NetworkAnnouncer />
          </NetworkProvider>
          <footer className="mx-auto max-w-[1280px] px-4 py-10 caption text-text-tertiary sm:px-6">
            ArkivAgent reads Arkiv&apos;s public testnets, {networkList()}. Now showing {name}. Read-only. Not affiliated with Golem.{" "}
            {dataExplorer && (
              <>
                <a href={dataExplorer} target="_blank" rel="noreferrer" aria-label={`Data explorer (${name})`} className="underline-offset-2 hover:underline">Data explorer</a>
                {" · "}
              </>
            )}
            <a href={blockExplorer(id)} target="_blank" rel="noreferrer" aria-label={`Block explorer (${name})`} className="underline-offset-2 hover:underline">Block explorer</a>{" "}
            <AboutInfo placement="above" />
            {" · "}
            <a href="https://github.com/tobyjbox/arkiv-agent" className="underline-offset-2 hover:underline">Source</a>
            {" · "}
            {buildCommit ? (
              <a href={`https://github.com/tobyjbox/arkiv-agent/commit/${buildCommit}`} aria-label={`Build ${buildVersion}, commit ${buildCommit.slice(0, 7)} on GitHub`} className="underline-offset-2 hover:underline">{buildVersion}</a>
            ) : <span>{buildVersion}</span>}
            {buildModified && " (local changes)"}
            <span className="mt-2 block">
              © 2026 Digital 7 Ltd ·{" "}
              <a href="https://github.com/tobyjbox/arkiv-agent/blob/main/LICENSE" className="underline-offset-2 hover:underline">MIT License</a>
            </span>
            <ThemeFooter />
          </footer>
        </ThemeProvider>
      </body>
    </html>
  );
}

/** Top bar without the live feed: for a network with no index, or an unknown network. */
function Shell({ children }: { children: ReactNode }) {
  return (
    <>
      <TopBar isLive={false} />
      {children}
    </>
  );
}

/** The app shell, started from the index's change feed. */
async function Live({ network, children }: { network: NetworkId; children: ReactNode }) {
  const { changes: _, reset: __, ...initial } = await readFeed(prismaFor(network), null);
  return (
    <LiveProvider initial={initial}>
      <TopBar isLive />
      <main id="main" className="hero-glow">{children}</main>
    </LiveProvider>
  );
}
