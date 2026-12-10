"use client";

import { isReadableLabel } from "@arkiv-agent/catalogue/infer-name";
import type { GraphLink, GraphNode } from "@arkiv-agent/decode";
import { type RefObject, useEffect, useRef, useState } from "react";
import { namedHubs } from "../../lib/hub-labels";
import { mapProjectKey } from "../../lib/map-search";
import { createLinkParticles, placeLink, syncLinkTube } from "./graph-link-visuals";
import { IntroHud, type IntroStep } from "./intro-hud";
import { createRecencyDepthForce } from "./recency-depth";
import type { CloudRecord } from "./records-cloud";
import { ARCHETYPE_COLOR, BROKEN_COLOR, escapeHtml, flagColor, LINK_KINDS, MEMBER_COLOR, PARTICLES_ALL_MAX, PARTICLES_MAX } from "./palette";
import { NetAnchor, useNetHref, useNetwork } from "../shell/network-context";

export type ColorBy = "purpose" | "privacy";
type Node = GraphNode & { x?: number; y?: number; z?: number };
type Link = Omit<GraphLink, "source" | "target"> & {
  source: string | Node; target: string | Node;
  // three-forcegraph sets the current curve before linkPositionUpdate, even if we skip the tube.
  __curve?: import("three").Curve<import("three").Vector3>;
};
/** What the page can ask of the map: fly to a node and select it, as a click would (map search, T16). */
export type MapApi = { focus: (id: string) => void };
/** `seeded`: on a genesis-seeded network with its summary, whether record links were traced on seeded data, and from a sample (design/11). */
type Props = { nodes: GraphNode[]; links: GraphLink[]; indexedBlock: number; colorBy: ColorBy; selected: string | null; onSelect: (node: GraphNode | null) => void; api?: RefObject<MapApi | null>; onApiReady?: () => void; seeded?: { traced: boolean; sampledRefs: boolean } | undefined };

const LINK_COLOR = Object.fromEntries(LINK_KINDS.map((k) => [k.kind, k.color])) as Record<string, string>;
const endId = (end: string | Node) => (typeof end === "string" ? end : end.id);
/** With a project selected, only the lines that touch it show. */
const isLinkShown = (link: Link, selected: string | null) => {
  if (!selected) return true;
  return endId(link.source) === selected ||
    (typeof link.source !== "string" && link.source.project === selected) ||
    (typeof link.target !== "string" && link.target.project === selected);
};
const LINK_OPACITY = 0.42;
const linkWidth = (link: Link) => link.kind === "member" ? 0 : Math.min(1.8, 0.35 + Math.log10(1 + link.count) * 0.4);
/** A node's name where only text can go (design/10 row 17): an inferred project as `≈ Lookout (inferred)`. */
const plain = (n: Node, isShort = false) => (n.inferred ? `≈ ${n.label}${isShort ? "" : " (inferred)"}` : n.label);
/**
 * How many hubs carry their name in the scene: the largest among those shown (A47), so a colour-key
 * filter to small projects still names them. 30 keeps the full map's names readable, about the set the
 * old 700-record cut-off named; the selected hub is always named as well.
 */
const LABEL_MAX = 30;
export const hubRadius = (live: number) => 3 + Math.log2(1 + live) * 0.85;
export const datasetRadius = (live: number) => 1.1 + Math.log2(1 + live) * 0.32;
/** Time between the start-up steps: long enough to watch each part arrive. */
const STEP_MS = 1150;
const UNDECODED = "#5b6884";
/** Cards shown for a clicked dataset, and how long they stay before dissolving. */
const CLOUD_RECORDS = 10;
const CLOUD_HOLD_S = 12;
/** `isSeeded`: a seeded dataset, whose cards are its sample records read live from the node (design/11). */
type Cloud = { id: string; label: string; shown: number; live: number; isSeeded: boolean; status: "loading" | "shown" | "empty" | "failed" };

/** The 3D map: projects are glowing hubs, their datasets orbit them, and light runs along the links between records. */
export function Graph3D({ nodes, links, indexedBlock, colorBy, selected, onSelect, api, onApiReady, seeded }: Props) {
  const net = useNetHref();
  const { name: networkName } = useNetwork();
  const box = useRef<HTMLDivElement>(null);
  // biome-ignore lint/suspicious/noExplicitAny: 3d-force-graph's instance type is a chained builder
  const graph = useRef<any>(null);
  const [isReady, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The dataset whose records are in the air, for the caption under them.
  const [cloud, setCloud] = useState<Cloud | null>(null);
  const cloudRef = useRef<{ id: string; dismiss: () => void } | null>(null);
  const cloudNode = useRef<Node | null>(null);
  // How many start-up steps are done; equal to the step count once the map is whole.
  const [stage, setStage] = useState(0);
  // What the map shows in full: which nodes and links (shape), and the nodes' facts (detail).
  const drawn = useRef({ shape: "", detail: "" });
  const visible = useRef({ byId: new Map<string, Node>(), hubNames: new Map<string, string>(), datasetCounts: new Map<string, number>(), named: new Set<string>() });
  const recencyDepth = useRef<ReturnType<typeof createRecencyDepthForce> | null>(null);
  const state = useRef({ colorBy, selected, onSelect, isDecoded: false, refLinks: 0, restyle: (_isStyleOnly?: boolean) => {}, updateFocus: () => {}, hasIntroRun: false, frame: (_force?: boolean) => {}, flyTo: (_hub: Node) => {}, hadSelection: false, focus: null as string | null, showRecords: (_node: Node) => {} });
  Object.assign(state.current, { colorBy, selected, onSelect });
  const intro: IntroStep[] = [
    { label: "Placing projects", count: nodes.filter((n) => n.kind === "project").length, unit: "projects" },
    { label: "Attaching datasets", count: nodes.filter((n) => n.kind === "dataset").length, unit: "datasets" },
    // On seeded data, links are either estimated from a sample or not traced at all: never "0 links" (design/11).
    seeded && !seeded.traced
      ? { label: "Record links", count: 0, unit: "links", text: "not traced on seeded data" }
      : { label: "Tracing record links", count: links.reduce((n, l) => n + (l.kind === "ref" ? l.count : 0), 0), unit: "links", ...(seeded?.sampledRefs && { note: "from a sample" }) },
    { label: "Matching shapes and wallets", count: links.filter((l) => l.kind === "shape" || l.kind === "builder").length, unit: "matches" },
    { label: "Reading purposes", count: nodes.filter((n) => n.kind === "project" && n.archetype !== "unclear").length, unit: "decoded" },
  ];

  useEffect(() => {
    let isGone = false;
    let observer: ResizeObserver | null = null;
    let disposeBatches: (() => void) | undefined;
    let removeClickGuard: (() => void) | undefined;
    const el = box.current;
    if (!el) return;
    void Promise.all([import("3d-force-graph"), import("three"), import("three/examples/jsm/postprocessing/UnrealBloomPass.js"), import("three/examples/jsm/postprocessing/RenderPass.js"), import("three/examples/jsm/postprocessing/ShaderPass.js"), import("three/examples/jsm/shaders/CopyShader.js"), import("./graph-scene")])
      .then(([{ default: ForceGraph3D }, THREE, { UnrealBloomPass }, { RenderPass }, { ShaderPass }, { CopyShader }, scene]) => {
        if (isGone) return;
        // Record cards are drawn after the glow: blurred at half size, it shimmered on their small text.
        const cardScene = new THREE.Scene();
        const isStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const linkObjects = new WeakMap<Link, import("three").Object3D>();
        const linkParents = new WeakMap<Link, import("three").Object3D>();
        const hiddenLinks = new THREE.Group();
        let settledGraph: object | undefined;
        let restoreCooldown: number | undefined;
        const g = new ForceGraph3D(el, { controlType: "orbit" })
          .backgroundColor("#000000")
          .showNavInfo(false)
          .nodeThreeObject((n: object) => scene.nodeObject(lookOf(n as Node)))
          .nodeLabel((n: object) => {
            const node = n as Node;
            // The centre ball is the project as a whole, not a dataset of its own: say so, with what it adds up.
            const datasets = visible.current.datasetCounts.get(node.id) ?? 0;
            // Seeded nodes never expire and were never written: their depth is "oldest", and the label says why (design/11).
            const records = node.seeded ? "records" : "live records";
            const what = node.kind === "project" ? `the whole project · ${datasets} dataset${datasets === 1 ? "" : "s"} · ${node.live.toLocaleString("en")} ${records} in all` : `dataset · ${node.live.toLocaleString("en")} ${records}${node.seeded ? " · seeded at genesis" : ""}`;
            const project = node.kind === "project" ? ` data-project-id="${escapeHtml(node.id)}"` : "";
            const key = node.kind === "project" ? (mapProjectKey(node.id) ?? node.id) : null;
            const raw = key && !isReadableLabel(key) ? `<div style="color:#8590a6;overflow-wrap:anywhere">Key ${escapeHtml(key)}</div>` : "";
            return `<div${project} style="font:12px/16px var(--font-sans);background:#1b2232;border:1px solid #2a3447;border-radius:6px;padding:4px 8px;color:#e8ecf4">${escapeHtml(plain(node))}<span style="color:#8590a6"> · ${what}</span>${raw}</div>`;
          })
          .linkColor((l: object) => { const link = l as Link; return link.kind === "member" ? MEMBER_COLOR : link.kind === "ref" && link.broken * 2 > link.count ? BROKEN_COLOR : (LINK_COLOR[link.kind] ?? MEMBER_COLOR); })
          .linkOpacity(LINK_OPACITY)
          .linkWidth((l: object) => linkWidth(l as Link))
          .linkCurvature((l: object) => ((l as Link).kind === "member" ? 0 : 0.22))
          // Project-to-dataset lines are drawn together in one batch (below), not as a line object each.
          .linkVisibility((l: object) => (l as Link).kind !== "member")
          .linkPositionUpdate((object, _positions, l) => {
            const link = l as Link;
            if (linkObjects.get(link) !== object && object.parent) {
              linkObjects.set(link, object);
              linkParents.set(link, object.parent);
              placeLink(object, isLinkShown(link, state.current.selected), object.parent, hiddenLinks);
            }
            // Keep the latest curve but skip the expensive tube geometry while it is hidden.
            return !object.visible;
          })
          .warmupTicks(80)
          .cooldownTime(9000)
          .onNodeDrag(() => { settledGraph = undefined; })
          .onNodeClick((n: object) => {
            const node = n as Node;
            // A dataset: stay on it and show its records; the selection effect then leaves the camera alone.
            state.current.focus = node.kind === "dataset" ? node.id : null;
            if (node.kind === "dataset") state.current.showRecords(node); else cloudRef.current?.dismiss();
            state.current.onSelect(node);
          })
          // A line between nodes: hovering says what it stands for, and a click travels along it to the far end.
          .linkHoverPrecision(8)
          .linkLabel((l: object) => {
            const link = l as Link;
            if (link.kind === "member" || typeof link.source === "string" || typeof link.target === "string") return "";
            const name = (n: Node) => (n.kind === "project" ? plain(n) : `${visible.current.hubNames.get(n.project) ?? n.project} / ${n.label}`);
            const from = escapeHtml(name(link.source));
            const to = escapeHtml(name(link.target));
            const n = link.count.toLocaleString("en");
            const [title, detail] = link.kind === "ref"
              ? [`${from} → ${to}`, `${n} link${link.count === 1 ? "" : "s"}: records in the first hold the key of a record in the second${link.broken ? `, <span style="color:${BROKEN_COLOR}">${link.broken.toLocaleString("en")} broken</span>` : ""}${link.source.project !== link.target.project ? " · crosses projects" : ""}`]
              : link.kind === "shape" ? [`${from} ↔ ${to}`, `Same record shape: both store records with the same ${n} attribute${link.count === 1 ? "" : "s"}`]
              : [`${from} ↔ ${to}`, `Shared wallet: ${n} wallet${link.count === 1 ? "" : "s"} write for both`];
            const other = farEnd(link);
            return `<div style="font:12px/17px var(--font-sans);background:#1b2232;border:1px solid #2a3447;border-radius:6px;padding:6px 9px;color:#e8ecf4;max-width:340px">${title}<div style="color:#a3aec2">${detail}</div><div style="color:#8590a6">Click to go to ${escapeHtml(plain(other, true))}</div></div>`;
          })
          .onLinkClick((l: object) => {
            const link = l as Link;
            if (link.kind === "member" || typeof link.source === "string" || typeof link.target === "string") return;
            const node = farEnd(link);
            state.current.focus = node.kind === "dataset" ? node.id : null;
            if (node.kind === "dataset") state.current.showRecords(node); else cloudRef.current?.dismiss();
            state.current.onSelect(node);
          })
          .onBackgroundClick(() => { cloudRef.current?.dismiss(); state.current.focus = null; state.current.onSelect(null); });

        // DragControls resets the layout countdown on pointer-up even after a still click. The
        // graph's click callback runs a frame later, so guard the release before DragControls sees it.
        let press: PointerEvent | undefined;
        const rememberPress = (event: PointerEvent) => {
          if (event.isPrimary && event.button === 0) press = event;
        };
        const protectSettledLayout = (event: PointerEvent) => {
          if (press?.pointerId !== event.pointerId) return;
          const { clientX, clientY } = press;
          press = undefined;
          if (settledGraph !== g.graphData() || restoreCooldown !== undefined ||
              Math.hypot(event.clientX - clientX, event.clientY - clientY) > 1) return;
          restoreCooldown = g.cooldownTicks();
          g.cooldownTicks(0);
          requestAnimationFrame(() => {
            if (!isGone && restoreCooldown !== undefined) g.cooldownTicks(restoreCooldown);
            restoreCooldown = undefined;
          });
        };
        el.addEventListener("pointerdown", rememberPress, true);
        el.addEventListener("pointerup", protectSettledLayout, true);
        removeClickGuard = () => {
          el.removeEventListener("pointerdown", rememberPress, true);
          el.removeEventListener("pointerup", protectSettledLayout, true);
        };

        // Every node's look comes from its facts and the map's state; `restyle` applies it in place.
        const lookOf = (node: Node) => {
          const s = state.current;
          const isHub = node.kind === "project";
          return {
            radius: isHub ? hubRadius(node.live) : datasetRadius(node.live), isHub,
            color: !s.isDecoded ? UNDECODED : s.colorBy === "privacy" ? flagColor(node.flags) : ARCHETYPE_COLOR[node.archetype],
            isDimmed: s.selected !== null && node.project !== s.selected,
            isQuiet: !s.isDecoded ? !isHub : s.colorBy === "purpose" ? node.archetype === "unclear" : node.flags === 0,
            // An inferred name is drawn `≈ Lookout`: the ≈ leads, so the 22-character cut trims the name, never the glyph.
            label: isHub && (visible.current.named.has(node.id) || node.id === s.selected) ? plain(node, true) : null,
          };
        };
        let positionsDirty = true;
        let styleDirty = true;
        // Selection, colour mode and new facts change nodes in place, never rebuilding them (T31 option 2).
        state.current.restyle = (isStyleOnly = false) => {
          let named = 0;
          for (const n of g.graphData().nodes as (Node & { __threeObj?: object })[]) {
            const look = lookOf(n);
            if (look.label) named++;
            // A node just added gets its first look when its object is made.
            if (n.__threeObj) scene.applyLook(n.__threeObj as never, look);
          }
          // How many hubs carry a name, for tests (A47).
          el.dataset.hubLabels = String(named);
          styleDirty = true;
          positionsDirty ||= !isStyleOnly;
        };

        // Where a click on a line leads: its target, or its source when you are already at the target.
        const farEnd = (link: Link): Node => {
          const [from, to] = [link.source as Node, link.target as Node];
          const here = state.current.focus ?? state.current.selected;
          return here === to.id || (here === to.project && here !== from.project) ? from : to;
        };
        state.current.showRecords = (node: Node) => {
          cloudRef.current?.dismiss();
          const token = { id: node.id, dismiss: () => {} };
          cloudRef.current = token;
          const isSeeded = node.seeded === true;
          const base = { id: node.id, label: node.label, shown: 0, live: node.live, isSeeded };
          cloudNode.current = node;
          setCloud({ ...base, status: "loading" });
          (g.controls() as { autoRotate: boolean }).autoRotate = false;
          const reach = Math.max(1, Math.hypot(node.x ?? 0, node.y ?? 0, node.z ?? 0));
          const ratio = 1 + 215 / reach;
          g.cameraPosition({ x: (node.x ?? 0) * ratio, y: (node.y ?? 0) * ratio, z: (node.z ?? 0) * ratio }, { x: node.x ?? 0, y: node.y ?? 0, z: node.z ?? 0 }, 1000);
          void Promise.all([fetch(net(isSeeded ? `/api/decode/records/${encodeURIComponent(node.id)}` : `/api/datasets/${encodeURIComponent(node.id)}`)).then((r) => (r.ok ? r.json() : Promise.reject(new Error("not found")))), import("./records-cloud")])
            .then(([body, { createRecordCloud }]) => {
              if (cloudRef.current !== token) return;
              const records = ((body as { records?: CloudRecord[] }).records ?? []).slice(0, CLOUD_RECORDS);
              if (!records.length) { setCloud({ ...base, status: "empty" }); return; }
              setCloud({ ...base, shown: records.length, status: "shown" });
              token.dismiss = createRecordCloud({
                scene: cardScene, anchor: node, records, color: ARCHETYPE_COLOR[node.archetype], holdSeconds: CLOUD_HOLD_S, isStill,
                onGone: () => { if (cloudRef.current === token) { cloudRef.current = null; setCloud(null); } },
              }).dismiss;
            })
            .catch(() => { if (cloudRef.current === token) setCloud({ ...base, status: "failed" }); });
        };

        // Datasets sit close to their hub; links between projects pull only gently, so clusters stay apart.
        g.d3Force("link")?.distance((l: Link) => (l.kind === "member" ? 26 : 110)).strength((l: Link) => (l.kind === "member" ? 0.9 : 0.04));
        // Repulsion fades with distance, so unlinked projects settle as a cloud instead of flying apart.
        g.d3Force("charge")?.strength(-70).distanceMax(380);
        const writeDepth = createRecencyDepthForce();
        g.d3Force("writeDepth", writeDepth);
        recencyDepth.current = writeDepth;

        const world = g.scene() as import("three").Scene;
        const batches = scene.createNodeBatches(world);
        // Every project-to-dataset line in one draw (T13): on Rabdi that is over a thousand fewer draws a frame.
        const memberLines = scene.createSegmentBatch(world, MEMBER_COLOR, LINK_OPACITY);
        const particles = createLinkParticles(world, LINK_OPACITY * 3, linkObjects);
        let memberLinks: Link[] = [];
        let otherLinks: Link[] = [];
        let linksSeen: unknown = null;
        let selectedSeen: string | null | undefined;
        state.current.updateFocus = () => {
          if (g.graphData().links !== linksSeen) return;
          const selected = state.current.selected;
          if (selectedSeen === selected) return;
          selectedSeen = selected;
          for (const link of otherLinks) {
            const object = linkObjects.get(link);
            const home = linkParents.get(link);
            if (!object || !home) continue;
            const shown = isLinkShown(link, selected);
            if (shown && !object.visible) syncLinkTube(object, link.__curve, linkWidth(link));
            placeLink(object, shown, home, hiddenLinks);
          }
          const showLight = !isStill && (selected !== null || state.current.refLinks < PARTICLES_ALL_MAX);
          particles.set(showLight ? otherLinks.filter((link) => link.kind === "ref" && isLinkShown(link, selected)).map((link) => ({
            link, count: Math.min(PARTICLES_MAX, 1 + Math.round(Math.log10(1 + link.count))), mostlyBroken: link.broken * 2 > link.count,
          })) : []);
        };
        // How many are drawn, on the map element, so a browser test can see lines hide (written only on change).
        let membersDrawn = -1;
        disposeBatches = () => { batches.dispose(); memberLines.dispose(); particles.dispose(); hiddenLinks.clear(); };
        world.add(scene.starfield());
        g.onEngineTick(() => { settledGraph = undefined; positionsDirty = true; });
        let groups: (import("three").Object3D | undefined)[] = [];
        world.onBeforeRender = (_r, _s, camera) => {
          const links = g.graphData().links as Link[];
          if (links !== linksSeen) {
            const next = new Set(links);
            for (const link of otherLinks) {
              const object = linkObjects.get(link);
              if (object?.parent === hiddenLinks && !next.has(link)) hiddenLinks.remove(object);
            }
            linksSeen = links;
            memberLinks = links.filter((l) => l.kind === "member");
            otherLinks = links.filter((l) => l.kind !== "member");
            selectedSeen = undefined;
            state.current.updateFocus();
            positionsDirty = true;
          }
          if (positionsDirty || styleDirty) {
            if (positionsDirty) groups = (g.graphData().nodes as { __threeObj?: import("three").Object3D }[]).map((n) => n.__threeObj);
            batches.update(groups, positionsDirty);
            const drawnNow = memberLines.update(memberLinks, (l) => isLinkShown(l as Link, state.current.selected));
            if (drawnNow !== membersDrawn) { membersDrawn = drawnNow; el.dataset.memberLines = String(drawnNow); }
            positionsDirty = styleDirty = false;
          }
          particles.update();
          scene.tiltRings(groups, camera);
        };
        g.scene().fog = new THREE.FogExp2(0x000000, 0.00028);
        const bloom = new UnrealBloomPass(new THREE.Vector2(el.clientWidth, el.clientHeight), 0.55, 0.3, 0.34);
        // The glow is soft anyway: blur it at half the size the pass would pick, a quarter of the pixels (T31 option 3).
        const setBloomSize = bloom.setSize.bind(bloom);
        bloom.setSize = (w: number, h: number) => setBloomSize(Math.max(1, Math.round(w / 2)), Math.max(1, Math.round(h / 2)));
        g.postProcessingComposer().addPass(bloom);
        const cardPass = new RenderPass(cardScene, g.camera());
        cardPass.clear = false;
        g.postProcessingComposer().addPass(cardPass);
        g.postProcessingComposer().addPass(new ShaderPass(CopyShader));

        const controls = g.controls() as { autoRotate: boolean; autoRotateSpeed: number; addEventListener: (type: string, f: () => void) => void };
        controls.autoRotate = !isStill;
        controls.autoRotateSpeed = 0.45;
        controls.addEventListener("start", () => { controls.autoRotate = false; });

        // Frame the whole map once it has taken shape, and again when it settles, unless the reader has taken over.
        let isTouched = false;
        controls.addEventListener("start", () => { isTouched = true; });
        // Far enough back that the whole cloud fits the shorter side of the view.
        const frame = (force = false) => {
          if (!force && (isTouched || state.current.selected)) return;
          const reach = Math.max(200, ...(g.graphData().nodes as Node[]).map((n) => Math.hypot(n.x ?? 0, n.y ?? 0, n.z ?? 0)));
          const halfFov = (Math.min(1, el.clientWidth / el.clientHeight) * 50 * Math.PI) / 360;
          const distance = (reach * 0.66) / Math.sin(halfFov);
          g.cameraPosition({ x: 0, y: distance * 0.18, z: distance }, { x: 0, y: 0, z: 0 }, 1600);
        };
        g.cameraPosition({ x: 0, y: 260, z: 1500 });
        state.current.frame = frame;
        g.onEngineStop(() => { settledGraph = g.graphData(); positionsDirty = true; frame(); });
        // Close in on a project's hub, from the side the camera is already on.
        state.current.flyTo = (hub: Node) => {
          (g.controls() as { autoRotate: boolean }).autoRotate = false;
          const ratio = 1 + 240 / Math.max(1, Math.hypot(hub.x ?? 0, hub.y ?? 0, hub.z ?? 0));
          g.cameraPosition({ x: (hub.x ?? 0) * ratio, y: (hub.y ?? 0) * ratio, z: (hub.z ?? 0) * ratio }, { x: hub.x ?? 0, y: hub.y ?? 0, z: hub.z ?? 0 }, 1100);
        };
        // A node chosen in the map search may have only just been put back on the map (it was hidden by
        // the key, or an unlabelled wallet): wait for it to be placed, a few seconds at most.
        let pending = 0;
        if (api) api.current = {
          focus: (id: string) => {
            const token = ++pending;
            const tryFocus = (tries: number) => {
              if (token !== pending || isGone) return;
              const n = visible.current.byId.get(id);
              if (!n || n.x === undefined) { if (tries < 60) setTimeout(() => tryFocus(tries + 1), 100); return; }
              state.current.focus = n.kind === "dataset" ? n.id : null;
              if (n.kind === "dataset") state.current.showRecords(n); else { cloudRef.current?.dismiss(); state.current.flyTo(n); }
              state.current.onSelect(n);
            };
            tryFocus(0);
          },
        };

        const resize = () => { g.width(el.clientWidth).height(el.clientHeight); bloom.resolution.set(el.clientWidth / 2, el.clientHeight / 2); };
        resize();
        observer = new ResizeObserver(resize);
        observer.observe(el);
        graph.current = g;
        // Dev only: where a node is on screen, so a test can hover it.
        if (process.env.NODE_ENV !== "production") (window as unknown as { __decodeScreen?: (id: string) => unknown }).__decodeScreen = (id) => { const n = (g.graphData().nodes as Node[]).find((x) => x.id === id); const box = el.getBoundingClientRect(); const at = n ? g.graph2ScreenCoords(n.x ?? 0, n.y ?? 0, n.z ?? 0) : null; return at ? { x: Math.round(at.x + box.left), y: Math.round(at.y + box.top) } : null; };
        if (process.env.NODE_ENV !== "production") (window as unknown as { __decodeShowRecords?: (id: string) => void }).__decodeShowRecords = (id) => { const n = (g.graphData().nodes as Node[]).find((x) => x.id === id); if (n) { state.current.focus = n.id; state.current.showRecords(n); state.current.onSelect(n); } };
        setReady(true);
        onApiReady?.();
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "The 3D view could not load"));
    return () => {
      isGone = true;
      cloudRef.current?.dismiss();
      observer?.disconnect();
      removeClickGuard?.();
      if (api) api.current = null;
      disposeBatches?.();
      graph.current?._destructor?.();
      graph.current = null;
      recencyDepth.current = null;
    };
  }, []);

  // New data. Nodes already on the map keep their object, and so their place. The first time, the map
  // is built in steps the reader can watch: hubs, datasets, record links, pattern links, then colour.
  useEffect(() => {
    const g = graph.current;
    if (!isReady || !g) return;
    const s = state.current;
    // The page re-reads the decode every 30 s. Mostly nothing moved: leave the map alone, so it doesn't jolt.
    const shape = JSON.stringify([nodes.map((n) => n.id), links]);
    const detail = JSON.stringify(nodes);
    // New targets take effect during layout. An ordinary update keeps the existing cooldown.
    recencyDepth.current?.setTargets(nodes, indexedBlock);
    if (drawn.current.shape === shape && drawn.current.detail === detail) return;
    const placed = visible.current.byId;
    // A node already on the map keeps its object, and so its place, and takes the new facts.
    const all = nodes.map((n) => { const old = placed.get(n.id); return old ? Object.assign(old, n) : { ...n }; });
    const allLinks: Link[] = links.map((l) => ({ ...l }));
    s.refLinks = links.filter((l) => l.kind === "ref").length;
    const indexNodes = (shown: Node[]) => {
      const byId = new Map<string, Node>();
      const hubNames = new Map<string, string>();
      const datasetCounts = new Map<string, number>();
      for (const node of shown) {
        byId.set(node.id, node);
        if (node.kind === "project") hubNames.set(node.id, plain(node, true));
        else datasetCounts.set(node.project, (datasetCounts.get(node.project) ?? 0) + 1);
      }
      // The named hubs follow what is shown; restyle, or a new node's first look, applies them.
      visible.current = { byId, hubNames, datasetCounts, named: namedHubs(shown, LABEL_MAX) };
    };
    const setGraph = (shown: Node[], shownLinks: Link[]) => {
      indexNodes(shown);
      g.graphData({ nodes: shown, links: shownLinks });
    };
    const of = (...kinds: string[]) => allLinks.filter((l) => kinds.includes(l.kind));
    const whole = () => { drawn.current = { shape, detail }; };
    const steps = [
      () => setGraph(all.filter((n) => n.kind === "project"), []),
      () => { setGraph(all, of("member")); s.frame(); },
      () => setGraph(all, of("member", "ref")),
      () => { setGraph(all, allLinks); whole(); },
      () => { s.isDecoded = true; s.restyle(); s.frame(); },
    ];
    if (s.hasIntroRun || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      s.isDecoded = true;
      s.hasIntroRun = true;
      // Same nodes and links, new facts on the nodes: redraw the nodes in place, without restarting the layout.
      if (drawn.current.shape !== shape) setGraph(all, allLinks);
      else indexNodes(all);
      s.restyle();
      whole();
      setStage(steps.length);
      return;
    }
    let done = 0;
    const timers = steps.map((step, i) => setTimeout(() => { step(); done = i + 1; setStage(i + 1); if (done === steps.length) s.hasIntroRun = true; }, 300 + i * STEP_MS));
    // Interrupted (the data changed, or the page was left): the next run draws the whole map at once.
    return () => { timers.forEach(clearTimeout); if (done > 0) s.hasIntroRun = true; };
  }, [isReady, nodes, links, indexedBlock]);

  // Selection and colour mode: restyle the nodes in place, and fly to the selected project's hub.
  useEffect(() => {
    const g = graph.current;
    if (!isReady || !g) return;
    state.current.restyle(true);
    state.current.updateFocus();
    // Back from a project: pull out to the whole map again.
    if (!selected) {
      cloudRef.current?.dismiss();
      state.current.focus = null;
      if (state.current.hadSelection) state.current.frame(true);
      state.current.hadSelection = false;
      return;
    }
    state.current.hadSelection = true;
    // A dataset was clicked: the camera is already on its way there.
    if (state.current.focus) return;
    const hub = visible.current.byId.get(selected);
    if (hub?.x === undefined) return;
    state.current.flyTo(hub);
  }, [isReady, selected, colorBy]);

  if (error) return <div className="flex h-full items-center justify-center p-6 text-center text-text-secondary">The 3D view needs WebGL, which this browser didn&apos;t provide ({error}). The lists below hold the same findings.</div>;
  return (
    <div className="relative h-full w-full">
      <div ref={box} className="h-full w-full" role="img" aria-label="3D map of projects, their datasets and the links between them. The same findings are listed below." />
      <IntroHud steps={intro} stage={stage} />
      {cloud && (
        <p aria-live="polite" className="fade-in pointer-events-auto absolute left-1/2 top-24 flex max-w-[calc(100%-24px)] -translate-x-1/2 items-center gap-2 rounded-full border border-border-default bg-canvas/85 px-3.5 py-1.5 caption text-text-secondary backdrop-blur">
          <span className="mono-sm max-w-[24ch] truncate text-text-primary">{cloud.label}</span>
          {cloud.isSeeded
            ? cloud.status === "loading" ? `Reading sample records from ${networkName}…` : cloud.status === "empty" ? "no sample records stored" : cloud.status === "failed" ? `Couldn't read records from ${networkName}` : `${cloud.shown} sample record${cloud.shown === 1 ? "" : "s"}`
            : cloud.status === "loading" ? "reading records…" : cloud.status === "empty" ? "no decoded records to show" : cloud.status === "failed" ? "its records could not be read" : `${cloud.shown} newest of ${cloud.live.toLocaleString("en")} live records`}
          {cloud.isSeeded && cloud.status === "failed" && cloudNode.current && (
            <button type="button" onClick={() => cloudNode.current && state.current.showRecords(cloudNode.current)} className="text-accent hover:underline">Retry</button>
          )}
          <NetAnchor href={`/catalogue/${cloud.id}`} className="text-accent hover:underline">Open dataset</NetAnchor>
        </p>
      )}
    </div>
  );
}
