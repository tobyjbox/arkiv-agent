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
    // Followups T01: T15's blind sample (now a tuning set) read relief camps as telemetry
    "relief", "pledge", "urgency", "shelter", "flood", "disaster"],
  marketplace: ["commodity", "lot", "sold", "merchant", "purchase", "listing", "rental", "booking", "catalog", "reserve", "floor",
    // S3b (T09): words seen in former-Unclear projects
    "topup", "recharge", "iccid", "ticket", "tenant", "refund", "venue", "seat",
    // T14: words from T12's judged sample (now a tuning set)
    "posting", "career", "hiring",
    // Followups T01: a rental-deposit app fell to Unclear once its `sha` field stopped deciding
    "landlord"],
  social: ["video", "liked", "follow", "subscriber", "flair", "upvote", "repost",
    // S3b (T09): words seen in former-Unclear projects
    "caption", "headline", "bio", "callee", "voicemail", "answered",
    // S3b option c (T09): words from tuning-pool projects only (blind45 held out)
    "community", "publication", "messaging", "mail",
    // T14: words from T12's judged sample (now a tuning set)
    "email", "sender", "conversation", "mls",
    // Followups T01: T15's blind sample
    "clip"],
  identity: ["nullifier", "revoked", "revocation", "grant", "processor", "withdrawn", "consent", "trust", "steward", "verified",
    // S3b (T09): words seen in former-Unclear projects
    "avatar", "nickname", "ens", "issued",
    // S3b option c (T09): words from tuning-pool projects only (blind45 held out)
    "face", "human", "morphing", "similarity", "kem", "decryption",
    // T14: words from T12's judged sample (now a tuning set)
    "rotated", "rotation"],
  registry: ["revision", "checksum", "anchor", "filed", "jurisdiction", "license", "licence", "provenance",
    // S3b (T09): words seen in former-Unclear projects
    "finding", "severity", "advisory", "vulnerability", "exploit", "scam", "phishing", "sanctioned", "ofac", "inspector", "rebar", "masonry", "formwork",
    // S3b option c (T09): words from tuning-pool projects only (blind45 held out)
    "selector", "calldata", "warranty", "incident", "taxonomy",
    // T14: words from T12's judged sample (now a tuning set)
    "weakness", "reentrancy", "charity", "nonprofit", "ein", "citation", "cited", "reviewer", "corroborated", "disputed",
    // Classification-identity T01: security reports and disclosure cases read as identity on `revoked` or `withdrawn`
    "malicious", "researcher", "disclosed", "disclosure"],
  logistics: ["vessel", "ship", "port", "berth", "arrival", "departure", "cargo", "consignment", "container", "custody", "hop", "distributor", "carrier",
    // Followups T01: T15's blind sample read grain dispatch to shops as marketplace
    "dispatch", "dispatched", "driver", "warehouse", "delivery", "delivered"],
  health: ["blood", "donor", "donated", "donation", "expiry", "manufacturer", "symptom", "prescription",
    // S3b option c (T09): words from tuning-pool projects only (blind45 held out)
    "arsenic", "fluoride", "contaminant", "phc", "chc", "vial", "arv"],
  finance: ["bps", "maker", "taker", "leverage", "profit", "pnl", "coupon", "maturity", "redemption", "redeem", "dvp", "borrow", "collateral", "yield", "apy",
    "quotecheck", "orderbook", "stoploss", "takeprofit", "usd", "usdc", "usdt", "notional", "premium", "insurer", "policy", "beneficiary", "claimant", "coverage", "searcher", "mev", "victim", "hedge", "portfolio", "fee", "lp",
    // S3b (T09): words seen in former-Unclear projects
    "aave", "gmx", "lido", "morpho", "uniswap", "pancakeswap", "hyperliquid", "defi", "dex", "deposit", "vault",
    // S3b option c (T09): words from tuning-pool projects only (blind45 held out)
    "wei", "receipt", "trader", "degen", "agreement", "statement",
    // T14: words from T12's judged sample (now a tuning set)
    "payer", "payee", "spender", "allowance"],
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
    // Followups T01: T15's blind sample left worker episodes with verdicts Unclear
    "capability", "episode", "verdict"],
  telemetry: ["geohash", "humidity", "pressure", "athlete", "heartbeat", "uptime",
    // S3b (T09): words seen in former-Unclear projects
    "tremor", "dashboard", "widget", "metric",
    // S3b option c (T09): words from tuning-pool projects only (blind45 held out)
    "observation", "observed", "probe", "weather",
    // T14: words from T12's judged sample (now a tuning set)
    "monitoring", "monitor", "scanner", "scan", "detected", "detection", "alert", "hostname",
    // Classification-identity T01: service canaries read as identity on `witness` and `issuer`
    "canary"],
  files: ["release", "manifest", "merkle", "upload", "uploaded", "storage", "byte", "checkpoint", "sha",
    // S3b (T09): words seen in former-Unclear projects
    "swarm", "folder", "pack", "backup", "repo", "repository", "git", "branch", "forked", "deploy", "deployment", "html", "ipfs", "attachment", "abi", "solidity", "compiler"],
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
  // T14: T12's judged sample (now a tuning set) left these Unclear or misread them.
  { id: "payments", archetype: "finance", subcategory: "payments", need: 2,
    families: [["payer", "payee", "spender"], ["amount", "usd", "usdc", "usdt", "wei", "allowance"]],
    summary: "Records who pays whom and how much: payments." },
  { id: "security-findings", archetype: "registry", subcategory: "security-findings", need: 3,
    families: [["finding", "vulnerability", "weakness", "advisory"], ["severity", "critical"], ["reentrancy", "exploit", "manipulation", "replay", "overflow"]],
    summary: "Records security findings with their severity and kind of weakness: a findings registry." },
  { id: "agent-tools", archetype: "agents", need: 3,
    families: [["agent", "agentic"], ["mcp", "tool", "plugin"], ["recall", "memory", "skill"]],
    summary: "Records agents with their tools and memory: AI agents." },
  { id: "savings-circle", archetype: "finance", subcategory: "savings-circle", need: 3,
    families: [["circle", "rosca", "chama", "susu"], ["member", "roster"], ["pay", "contribution", "payout", "due"], ["round", "cycle"]],
    summary: "Records members paying into a circle round by round: a savings circle." },
  // Arena or battle naming says game; teams' submissions to tracks, judged, say a judged competition (T12: three misread as game).
  { id: "judged-competition", archetype: "agents", subcategory: "judging", need: 4,
    families: [["hackathon", "submission", "submitted", "dossier"], ["team"], ["track", "bounty"], ["judge", "judging", "scorecard", "juror", "panel"]],
    summary: "Records teams' submissions to competition tracks and how judges scored them: a judged competition." },
  // Followups T01: T15's blind sample read sites watched for changes as finance on the watched sites' names.
  { id: "site-monitoring", archetype: "telemetry", subcategory: "monitoring", need: 3,
    families: [["observed", "observation", "monitor", "monitoring", "probe", "scanner", "scan", "watch", "watcher"], ["status", "change", "uptime", "downtime", "alert", "diff", "detected"], ["site", "domain", "script", "hostname", "url", "endpoint", "dapp"]],
    summary: "Watches sites or apps and records what changed on them: monitoring." },
  // Followups T01: licensed or sponsored creator clips with prices (T15: one Unclear, one read as identity).
  { id: "creator-content", archetype: "marketplace", subcategory: "creator-content", need: 3,
    families: [["clip", "video", "footage"], ["license", "licence", "licensed", "sponsor", "campaign"], ["price", "budget", "payout", "paid", "fee"], ["creator", "artist"]],
    summary: "Sells or sponsors creators' clips under licences and prices: a creator marketplace." },
  // Followups T01: a team's spend receipts and digests (T15: read as files on their `sha` and `swarm` fields).
  { id: "expense-receipts", archetype: "finance", subcategory: "expenses", need: 3,
    families: [["receipt", "invoice", "expense"], ["spend", "spent", "cost", "cent"], ["digest", "period", "signer", "team"]],
    summary: "Records a team's spending as receipts and period digests: expenses." },
  // Classification-identity T01: grants of access that can be refused or withdrawn are consent, whatever the documents are.
  { id: "access-consent", archetype: "identity", subcategory: "consent", need: 3,
    families: [["grant", "granted", "consent"], ["refusal", "refused", "denied", "declined", "withdrawn", "revoked"], ["asker", "requester", "grantee", "access"]],
    summary: "Records who was granted or refused access, and when that was withdrawn: consent." },
  // S5 (T11): Sorbet's verified-contracts project read as files on S3b's compiler words; together they mean a registry.
  { id: "contract-verification", archetype: "registry", need: 3,
    families: [["verified", "verification", "verifiedat", "sourcify"], ["compiler", "compilerversion", "solc", "solidity", "vyper"], ["abihash", "bytecode", "creationcodehash", "runtimecodehash"], ["compilation", "compilationref", "sourcefile"]],
    summary: "Records verified contract sources with their compiler settings and code hashes: a contract verification registry." },
];
