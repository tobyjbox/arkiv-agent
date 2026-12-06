import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { buildRevision, nextBuildVersion } from "../../scripts/build-version";

const config: NextConfig = {
  transpilePackages: ["@arkiv-agent/core", "@arkiv-agent/db", "@arkiv-agent/catalogue", "@arkiv-agent/ask", "@arkiv-agent/projects", "@arkiv-agent/pulse", "@arkiv-agent/cost", "@arkiv-agent/decode"],
  // Native SQLite driver: load it from node_modules at runtime instead of bundling it.
  // No next/image use, so turn the image optimizer (/_next/image) off entirely (T02, GHSA-7qx7).
  images: { unoptimized: true },
  serverExternalPackages: ["better-sqlite3", "@prisma/adapter-better-sqlite3"],
  // Pulse was renamed Insights and Cost Financials; old links keep working.
  redirects: async () => [
    { source: "/pulse", destination: "/insights", permanent: true },
    { source: "/cost", destination: "/financials", permanent: true },
  ],
};

type BuildStamp = ReturnType<typeof buildRevision> & { version: string };

export default function nextConfig(phase: string): NextConfig {
  if (phase !== PHASE_PRODUCTION_BUILD) return config;
  // Next loads the config again in compiler workers. They inherit the parent's build stamp.
  const inherited = process.env.ARKIV_AGENT_BUILD_STAMP;
  const stamp: BuildStamp = inherited ? JSON.parse(inherited) : { ...buildRevision(__dirname), version: nextBuildVersion() };
  process.env.ARKIV_AGENT_BUILD_STAMP = JSON.stringify(stamp);
  return {
    ...config,
    env: {
      ARKIV_AGENT_BUILD_VERSION: stamp.version,
      ARKIV_AGENT_BUILD_COMMIT: stamp.commit,
      ARKIV_AGENT_BUILD_MODIFIED: stamp.modified ? "1" : "0",
    },
  };
}
