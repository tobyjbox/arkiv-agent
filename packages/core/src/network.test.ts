import { describe, expect, it } from "vitest";
import { DEFAULT_NETWORK, endpoint, isUnprobedClient, keyedUrl, NETWORK_IDS, NETWORKS, networkFromEnv, parseNetwork, redactKeys, viemChain } from "./network.ts";

describe("network registry", () => {
  it("knows both networks with their chain ids, page sizes and key styles", () => {
    expect(NETWORKS.tiramisu).toMatchObject({ chainId: 7_738_577, pageSize: 200, keyStyle: "header", hasPayloadFields: true, rpcUrl: "https://rpc.tiramisu.db-chain.testnet.arkiv.network" });
    expect(NETWORKS.rabdi).toMatchObject({ chainId: 7_794_095, pageSize: 100, keyStyle: "path", hasPayloadFields: false, rpcUrl: "https://rpc.rabdi.db-chain.testnet.arkiv.network" });
    expect(NETWORKS.rabdi.explorerUrl).toBe("https://rabdi.explorer.arkiv.network");
  });

  it("knows Sorbet as a Tiramisu-generation node (docs/sorbet-spike.md)", () => {
    expect(NETWORKS.sorbet).toMatchObject({
      chainId: 7_706_815, pageSize: 200, paging: "cursor", hasPayloadFields: true, keepsPastState: true, keyStyle: "header",
      rpcUrl: "https://rpc.sorbet.db-chain.testnet.arkiv.network", explorerUrl: "https://sorbet.explorer.arkiv.network", dataExplorerUrl: null,
      env: { rpcUrl: "ARKIV_SORBET_RPC_URL", key: "ARKIV_SORBET_ACCESS_KEY" },
    });
    expect(NETWORK_IDS).toEqual(["rabdi", "tiramisu", "sorbet"]);
  });

  it("describes each node by capability flags, so code never branches on a name", () => {
    const flags = (id: keyof typeof NETWORKS) => {
      const { sdk, history, attrFormat, genesisSeeded } = NETWORKS[id];
      return { sdk, history, attrFormat, genesisSeeded };
    };
    expect(flags("rabdi")).toEqual({ sdk: "1.0", history: "walk", attrFormat: "rabdi", genesisSeeded: false });
    expect(flags("tiramisu")).toEqual({ sdk: "0.8", history: "logs", attrFormat: "tiramisu", genesisSeeded: false });
    expect(flags("sorbet")).toEqual({ sdk: "0.8", history: "logs", attrFormat: "tiramisu", genesisSeeded: true });
    // Flags that must agree with the older per-network fields.
    for (const n of Object.values(NETWORKS)) {
      expect(n.paging === "cursor").toBe(n.sdk === "0.8");
      expect(n.hasPayloadFields).toBe(n.attrFormat === "tiramisu");
    }
  });

  it("flags a node build other than the one the flags were probed on", () => {
    expect(isUnprobedClient(NETWORKS.sorbet, "reth/v2.5.0-189c0df/x86_64-unknown-linux-gnu")).toBe(false);
    expect(isUnprobedClient(NETWORKS.sorbet, "reth/v2.7.0-a91d851/x86_64-unknown-linux-gnu")).toBe(true);
    expect(isUnprobedClient(NETWORKS.rabdi, "reth/v2.7.0-a91d851/x86_64-unknown-linux-gnu")).toBe(false);
  });

  it("defaults to Rabdi", () => {
    expect(DEFAULT_NETWORK).toBe("rabdi");
    expect(networkFromEnv({})).toBe("rabdi");
    expect(networkFromEnv({ ARKIV_NETWORK: " " })).toBe("rabdi");
    expect(networkFromEnv({ ARKIV_NETWORK: "Tiramisu" })).toBe("tiramisu");
    expect(networkFromEnv({ ARKIV_NETWORK: "sorbet" })).toBe("sorbet");
  });

  it("refuses a network that is not on the allowlist instead of defaulting", () => {
    expect(() => networkFromEnv({ ARKIV_NETWORK: "mainnet" })).toThrow(/must be one of rabdi, tiramisu, sorbet/);
    for (const bad of ["https://evil.example", "__proto__", "constructor", "", null, 7794095, ["rabdi"]]) expect(parseNetwork(bad)).toBeNull();
    expect(parseNetwork(" RABDI ")).toBe("rabdi");
  });
});

describe("endpoint", () => {
  const env = { ARKIV_RPC_URL: "https://tiramisu.local", ARKIV_API_KEY: "tk-1234", ARKIV_RABDI_ACCESS_KEY: "rk-5678" };

  it("reads each network's own settings and never the other's", () => {
    expect(endpoint("tiramisu", env)).toMatchObject({ url: "https://tiramisu.local", key: "tk-1234" });
    expect(endpoint("rabdi", env)).toMatchObject({ url: NETWORKS.rabdi.rpcUrl, key: "rk-5678" });
    expect(endpoint("rabdi", { ARKIV_API_KEY: "tk-1234" }).key).toBeUndefined();
    expect(endpoint("rabdi", { ARKIV_RABDI_RPC_URL: "https://rabdi.local", ARKIV_RABDI_ACCESS_KEY: " " })).toMatchObject({ url: "https://rabdi.local", key: undefined });
  });

  it("puts a path-style key as the last URL segment, encoded, and leaves header-style URLs alone", () => {
    expect(keyedUrl("https://rpc.example/", "a/b c", "path")).toBe("https://rpc.example/a%2Fb%20c");
    expect(keyedUrl("https://rpc.example/v1", "k", "path")).toBe("https://rpc.example/v1/k");
    expect(keyedUrl("https://rpc.example", undefined, "path")).toBe("https://rpc.example");
    expect(keyedUrl("https://rpc.example", "k", "header")).toBe("https://rpc.example");
  });

  it("builds a viem chain without any key in its URLs", () => {
    const chain = viemChain(NETWORKS.rabdi);
    expect(chain.id).toBe(7_794_095);
    expect(chain.rpcUrls.default.http).toEqual(["https://rpc.rabdi.db-chain.testnet.arkiv.network"]);
  });
});

describe("redactKeys", () => {
  it("removes every configured key, raw and URL-encoded", () => {
    const env = { ARKIV_API_KEY: "tk-1234", ARKIV_RABDI_ACCESS_KEY: "r/k 5678" };
    expect(redactKeys("GET https://rpc/r%2Fk%205678 failed; header tk-1234; raw r/k 5678", env)).toBe("GET https://rpc/<key> failed; header <key>; raw <key>");
    expect(redactKeys("nothing to hide", {})).toBe("nothing to hide");
  });
});
