// The contextual classifier's vocabulary and combined-signal rules (classification-enhance S3, ASSESSMENT
// §4.2-4.3, the brief's eight combinations plus MEV analysis). Terms are stage-2 tokens (terms.ts): singular,
// lowercase, compounds and abbreviations normalised. Tuned on the S1 tuning fixtures only.
import type { ArchetypeId } from "./types.ts";
import { ARCHETYPES } from "./purpose.ts";

type Classified = Exclude<ArchetypeId, "unclear">;

/** Words the baseline lacks but the stage-2 evidence carries (fields, values, payload keys), per archetype. */
const EXTRA: Partial<Record<Classified, string[]>> = {
  civic: ["election", "journalist", "newsroom", "corruption",
    // S3b option c (T09): words from tuning-pool projects only (blind45 held out)
    "fact", "stance",
    // S3b round 2 (T09): words from tuning data only (fresh40, blind45, tuning pool; blind3 held out)
    "juror", "ruling", "attendance", "attendee", "admission", "whistle"],
  marketplace: ["commodity", "lot", "sold", "merchant", "purchase", "listing", "rental", "booking", "catalog", "reserve", "floor",
    // S3b (T09): words seen in former-Unclear projects
    "topup", "recharge", "iccid", "ticket", "tenant", "refund", "venue", "seat"],
  social: ["video", "liked", "follow", "subscriber", "flair", "upvote", "repost",
    // S3b (T09): words seen in former-Unclear projects
    "caption", "headline", "bio", "callee", "voicemail", "answered",
    // S3b option c (T09): words from tuning-pool projects only (blind45 held out)
    "community", "publication", "messaging", "mail",
    // S3b round 2 (T09): words from tuning data only (fresh40, blind45, tuning pool; blind3 held out)
    "voice", "mls", "conversation"],
  identity: ["nullifier", "revoked", "revocation", "grant", "processor", "withdrawn", "consent", "trust", "steward", "verified",
    // S3b (T09): words seen in former-Unclear projects
    "avatar", "nickname", "ens", "issued",
    // S3b option c (T09): words from tuning-pool projects only (blind45 held out)
    "face", "human", "morphing", "similarity", "kem", "decryption"],
  registry: ["revision", "checksum", "anchor", "filed", "jurisdiction", "license", "licence", "provenance",
    // S3b (T09): words seen in former-Unclear projects
    "finding", "severity", "advisory", "vulnerability", "exploit", "scam", "phishing", "sanctioned", "ofac", "inspector", "rebar", "masonry", "formwork",
    // S3b option c (T09): words from tuning-pool projects only (blind45 held out)
    "selector", "calldata", "warranty", "incident", "taxonomy"],
  logistics: ["vessel", "ship", "port", "berth", "arrival", "departure", "cargo", "consignment", "container", "custody", "hop", "distributor", "carrier"],
  health: ["blood", "donor", "donated", "donation", "expiry", "manufacturer", "symptom", "prescription",
    // S3b option c (T09): words from tuning-pool projects only (blind45 held out)
    "arsenic", "fluoride", "contaminant", "phc", "chc", "vial", "arv"],
  finance: ["bps", "maker", "taker", "leverage", "profit", "pnl", "coupon", "maturity", "redemption", "redeem", "dvp", "borrow", "collateral", "yield", "apy",
    "quotecheck", "orderbook", "stoploss", "takeprofit", "usd", "usdc", "usdt", "notional", "premium", "insurer", "policy", "beneficiary", "claimant", "coverage", "searcher", "mev", "victim", "hedge", "portfolio", "fee", "lp",
    // S3b (T09): words seen in former-Unclear projects
    "aave", "gmx", "lido", "morpho", "uniswap", "pancakeswap", "hyperliquid", "defi", "dex", "deposit", "vault",
    // S3b option c (T09): words from tuning-pool projects only (blind45 held out)
    "wei", "receipt", "trader", "degen", "agreement", "statement"],
  betting: ["stake", "bet", "wager", "multiplier", "odds", "payout", "outcome", "win", "winner", "jackpot", "prediction", "predict", "tie",
    // S3b option c (T09): words from tuning-pool projects only (blind45 held out)
    "resolution", "resolve"],
  game: ["character", "rarity", "legendary", "creature", "loot", "spawn", "arena",
    // S3b (T09): words seen in former-Unclear projects
    "tournament", "lap", "racer", "race", "kart", "anypercent", "speedrun",
    // S3b option c (T09): words from tuning-pool projects only (blind45 held out)
    "atk", "spd", "hp", "species"],
  agents: ["inference", "llm", "completion", "embedding", "judge", "agentic",
    // S3b (T09): words seen in former-Unclear projects
    "gpt", "openai", "anthropic",
    // S3b option c (T09): words from tuning-pool projects only (blind45 held out)
    "mcp", "diary", "ai",
    // S3b round 2 (T09): words from tuning data only (fresh40, blind45, tuning pool; blind3 held out)
    "episode", "difficulty", "framework"],
  telemetry: ["geohash", "humidity", "pressure", "athlete", "heartbeat", "uptime",
    // S3b (T09): words seen in former-Unclear projects
    "tremor", "dashboard", "widget", "metric",
    // S3b option c (T09): words from tuning-pool projects only (blind45 held out)
    "observation", "observed", "probe", "weather",
    // S3b round 2 (T09): words from tuning data only (fresh40, blind45, tuning pool; blind3 held out)
    "canary"],
  files: ["release", "manifest", "merkle", "upload", "uploaded", "storage", "byte", "checkpoint", "sha",
    // S3b (T09): words seen in former-Unclear projects
    "swarm", "folder", "pack", "backup", "repo", "repository", "git", "branch", "forked", "deploy", "deployment", "html", "ipfs", "attachment", "abi", "solidity", "compiler",
    // S3b round 2 (T09): words from tuning data only (fresh40, blind45, tuning pool; blind3 held out)
    "patch", "cob"],
};

/** Stage-2 vocabulary: term → archetypes it votes for. Baseline words included, so nothing the baseline saw is lost. */
export const CONTEXT_VOCABULARY: ReadonlyMap<string, readonly Classified[]> = (() => {
  const out = new Map<string, Classified[]>();
  const add = (id: Classified, w: string) => {
    const list = out.get(w) ?? out.set(w, []).get(w)!;
    if (!list.includes(id)) list.push(id);
  };
  for (const [id, a] of Object.entries(ARCHETYPES) as [Classified, { words: string[] }][]) for (const w of a.words) add(id, w);
  for (const [id, words] of Object.entries(EXTRA) as [Classified, string[]][]) for (const w of words) add(id, w);
  for (const list of out.values()) list.sort();
  return out;
})();

export type Rule = {
  id: string;
  archetype: Classified;
  subcategory?: string;
  /** Each family is a set of interchangeable terms; the rule fires when `need` families are present. */
  families: readonly (readonly string[])[];
  need: number;
  summary: string;
};

/** "venue" alone never fires market data, so a venue-booking app can't become Finance (§4.3). */
export const RULES: readonly Rule[] = [
  { id: "market-data", archetype: "finance", subcategory: "market-data", need: 3,
    families: [["quote", "quotecheck", "rfq", "orderbook"], ["execution", "fill", "venue", "exchange"], ["bps", "edge", "gap", "spread", "slippage"], ["liquidity", "pool", "usd", "usdc", "notional", "depth"]],
    summary: "Compares quotes, executions and price gaps across trading venues: financial market data." },
  { id: "commodity-auction", archetype: "marketplace", need: 3,
    families: [["commodity", "lot", "auction"], ["seller", "buyer", "bid"], ["clearing", "floor", "sold", "reserve"]],
    summary: "Records lots of goods with sellers, bids and clearing prices: an auction marketplace." },
  { id: "insurance", archetype: "finance", subcategory: "insurance", need: 3,
    families: [["policy", "insurer", "coverage", "insured"], ["premium"], ["beneficiary", "claimant", "nominee"], ["payout", "claim", "settlement"]],
    summary: "Holds policies, premiums, beneficiaries and payouts: insurance." },
  { id: "betting", archetype: "betting", subcategory: "price-predictions", need: 3,
    families: [["stake", "bet", "wager"], ["multiplier", "odds"], ["win", "loss", "outcome", "winner", "tie"], ["payout", "prize", "jackpot"]],
    summary: "Records stakes, multipliers, outcomes and payouts: betting or predictions." },
  { id: "securities", archetype: "finance", subcategory: "securities", need: 3,
    families: [["invoice", "receivable", "security", "bond"], ["coupon", "face"], ["maturity", "due", "tenor"], ["redemption", "redeem", "discount", "dvp"]],
    summary: "Tracks face values, coupons, maturities and redemption: securities or invoice finance." },
  { id: "trading-signals", archetype: "finance", subcategory: "trading-signals", need: 3,
    families: [["caller", "signal", "tip"], ["trade", "side", "direction", "entry", "exit"], ["stoploss", "takeprofit", "stop", "target"]],
    summary: "Records callers' trade calls with entries, exits, stop-losses and take-profits: trading signals." },
  { id: "agents", archetype: "agents", need: 3,
    families: [["agent"], ["inference", "llm", "completion"], ["model"], ["prompt", "tool"]],
    summary: "Records agents running models on prompts: AI agents." },
  { id: "shipping", archetype: "logistics", need: 3,
    families: [["vessel", "ship", "carrier"], ["shipment", "cargo", "consignment", "container"], ["arrival", "departure", "eta"], ["port", "berth", "terminal"]],
    summary: "Tracks vessels, shipments, arrivals and ports: logistics." },
  { id: "mev-analysis", archetype: "finance", subcategory: "mev-analysis", need: 3,
    families: [["searcher", "mev", "sandwich", "frontrun", "backrun"], ["victim"], ["extracted", "extraction", "injected"], ["slippage"], ["bonded", "slashed", "simulation"]],
    summary: "Measures value searchers extract from victims through slippage: MEV analysis." },
];
