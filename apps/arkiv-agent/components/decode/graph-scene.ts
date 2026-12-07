// Three.js objects for the Arkiv-Decode map: glowing nodes, name labels, batched membership lines and a starfield.
// Batch the cores and halos while keeping the original per-node hit targets.
import * as THREE from "three";

let glow: THREE.Texture | null = null;
const sphere = new THREE.SphereGeometry(1, 20, 20);
const haloPlane = new THREE.PlaneGeometry(1, 1);

/** A soft white disc that fades out: tinted and added to the scene, it reads as light around a node. */
function glowTexture(): THREE.Texture {
  if (glow) return glow;
  const size = 128;
  const canvas = Object.assign(document.createElement("canvas"), { width: size, height: size });
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,0.9)");
  g.addColorStop(0.25, "rgba(255,255,255,0.35)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  glow = new THREE.CanvasTexture(canvas);
  return glow;
}

/** A name's height as a share of the view height (was 0.027, too large on the full map). */
const LABEL_HEIGHT = 0.022;

/** Text drawn to a canvas, so on-chain names never reach the DOM as HTML. */
function labelSprite(text: string, color: string): THREE.Sprite {
  const font = "500 40px Inter, system-ui, sans-serif";
  const probe = document.createElement("canvas").getContext("2d")!;
  probe.font = font;
  probe.textBaseline = "middle";
  const ink = probe.measureText(text);
  const width = Math.ceil(ink.width) + 16;
  const height = 56;
  const x = 8;
  const y = height / 2;
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  const ctx = canvas.getContext("2d")!;
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false, depthTest: false, opacity: 0.85, sizeAttenuation: false, fog: false }));
  // Without size attenuation the scale is a share of the view height: names stay one size near and far.
  sprite.scale.set((width / height) * LABEL_HEIGHT, LABEL_HEIGHT, 1);
  const left = (x - ink.actualBoundingBoxLeft) / width;
  const right = (x + ink.actualBoundingBoxRight) / width;
  const bottom = 1 - (y + ink.actualBoundingBoxDescent) / height;
  const top = 1 - (y - ink.actualBoundingBoxAscent) / height;
  if (left < right && bottom < top) {
    sprite.raycast = (raycaster, intersections) => {
      if (!sprite.visible) return;
      const count = intersections.length;
      THREE.Sprite.prototype.raycast.call(sprite, raycaster, intersections);
      const uv = intersections[count]?.uv;
      // Ignore the canvas padding. Three still orders the kept hit by its real depth among the balls.
      if (uv && (uv.x < left || uv.x > right || uv.y < bottom || uv.y > top)) intersections.length = count;
    };
  } else {
    sprite.raycast = noHit;
  }
  return sprite;
}

/** `isQuiet`: nothing was decoded about it, so it gets no halo and stays in the background. */
/** A project's ball stands for the project, not for records: a darker shade of its colour sets it apart from its datasets. */
const HUB_SHADE = 0.38;
const DIM_SHADE = 0.09;

/** The glow and ring are decorative and never catch the pointer. */
const noHit = () => {};
const RING_TILT = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2.4, 0, 0));
/** One ring for every hub, scaled to its radius: tube and size grow together. */
const torus = new THREE.TorusGeometry(1.9, 0.035, 8, 64);

/**
 * One material per colour and part, shared by every node that looks the same (T31 option 1). A few
 * dozen materials for thousands of nodes: three.js can sort by them, and nothing is left to dispose
 * when a node changes colour.
 */
const materials = new Map<string, THREE.Material>();
function shared<M extends THREE.Material>(key: string, make: () => M): M {
  let m = materials.get(key) as M | undefined;
  if (!m) { m = make(); materials.set(key, m); }
  return m;
}
const coreMaterial = (color: string, shade: number) => shared(`core:${color}:${shade}`, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(shade) }));
const ringMaterial = (color: string) => shared(`ring:${color}`, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: 0.5 }));

export type NodeLook = { radius: number; color: string; isHub: boolean; isDimmed: boolean; isQuiet: boolean; label: string | null };
/** A node's parts, kept on its group so a new look changes them in place (T31 option 2). */
type Parts = { core: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>; halo: { color: string; scale: number; isHub: boolean } | null; ring: THREE.Mesh | null; label: THREE.Sprite | null; labelText: string | null };
const partsOf = (group: THREE.Object3D) => group.userData.parts as Parts;

/** A bright core with a halo; hubs get a ring and, when asked, their name above them. */
export function nodeObject(look: NodeLook): THREE.Object3D {
  const group = new THREE.Group();
  const core = new THREE.Mesh(sphere, coreMaterial(look.color, 1));
  // Raycaster still intersects an invisible mesh, at the same depth as before.
  core.visible = false;
  group.add(core);
  group.userData.parts = { core, halo: null, ring: null, label: null, labelText: null } satisfies Parts;
  applyLook(group, look);
  return group;
}

/**
 * Gives a node built by `nodeObject` a new look without rebuilding it: colours swap to shared
 * materials and parts show or hide. Dimming retains the same label and its hit geometry for reuse.
 */
export function applyLook(group: THREE.Object3D, look: NodeLook): void {
  const parts = partsOf(group);
  if (!parts) return;
  parts.core.material = coreMaterial(look.color, look.isDimmed ? DIM_SHADE : look.isHub ? HUB_SHADE : 1);
  parts.core.scale.setScalar(look.radius);
  const isLit = !look.isDimmed && !(look.isQuiet && !look.label);
  parts.halo = isLit ? { color: look.color, scale: look.radius * (look.isHub ? 6 : 4), isHub: look.isHub } : null;
  if (isLit && look.isHub && !parts.ring) {
    // Always the same tilt towards the viewer: `tiltRings` turns every ring once a frame.
    parts.ring = new THREE.Mesh(torus, ringMaterial(look.color));
    parts.ring.raycast = noHit;
    group.add(parts.ring);
  }
  if (parts.ring) {
    parts.ring.visible = isLit && look.isHub;
    parts.ring.material = ringMaterial(look.color);
    parts.ring.scale.setScalar(look.radius);
  }
  const text = look.label ? (look.label.length > 22 ? `${look.label.slice(0, 21)}…` : look.label) : null;
  if (text !== parts.labelText) {
    if (parts.label) {
      group.remove(parts.label);
      parts.label.material.map?.dispose();
      parts.label.material.dispose();
      parts.label = null;
    }
    parts.labelText = text;
  }
  if (isLit && text && !parts.label) {
    parts.label = labelSprite(text, "#9aa6bc");
    group.add(parts.label);
  }
  if (parts.label) {
    parts.label.visible = isLit;
    parts.label.position.set(0, look.radius * 2 + 6, 0);
  }
}

function billboardMaterial(opacity: number) {
  const material = new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
  // Same screen-facing plane and perspective scaling as a Sprite. Camera motion needs no CPU updates.
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <project_vertex>", `
      vec4 mvPosition = modelViewMatrix * instanceMatrix[3];
      mvPosition.xy += transformed.xy * vec2(instanceMatrix[0].x, instanceMatrix[1].y);
      gl_Position = projectionMatrix * mvPosition;
    `);
  };
  return material;
}

/** Render the opaque cores and additive halos in at most three draws per pass. The labels and rings
 * keep their independent placement and the force graph keeps its own node and label raycasts. */
export function createNodeBatches(scene: THREE.Scene) {
  const coreMaterial = new THREE.MeshBasicMaterial();
  const hubMaterial = billboardMaterial(0.26);
  const datasetMaterial = billboardMaterial(0.28);
  let cores: THREE.InstancedMesh | undefined;
  let hubHalos: THREE.InstancedMesh | undefined;
  let datasetHalos: THREE.InstancedMesh | undefined;
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const color = new THREE.Color();

  function reserve(mesh: THREE.InstancedMesh | undefined, geometry: THREE.BufferGeometry, material: THREE.Material, count: number) {
    if (mesh && mesh.instanceMatrix.count >= count) return mesh;
    if (mesh) { scene.remove(mesh); mesh.dispose(); }
    const next = new THREE.InstancedMesh(geometry, material, count);
    // This batch spans the whole map and moves during the simulation.
    next.frustumCulled = false;
    next.raycast = noHit;
    next.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(next);
    return next;
  }

  return {
    update(groups: readonly (THREE.Object3D | undefined)[], positionsChanged = true) {
      // The layout retains the same core instance slots on a style-only update. Halos are still
      // packed because the visible set changes with selection.
      const updateCorePositions = positionsChanged || !cores;
      cores = reserve(cores, sphere, coreMaterial, groups.length);
      hubHalos = reserve(hubHalos, haloPlane, hubMaterial, groups.length);
      datasetHalos = reserve(datasetHalos, haloPlane, datasetMaterial, groups.length);
      cores.count = hubHalos.count = datasetHalos.count = 0;
      for (const group of groups) {
        const parts = group && partsOf(group);
        if (!parts) continue;
        const i = cores.count++;
        if (updateCorePositions) cores.setMatrixAt(i, parts.core.matrixWorld);
        cores.setColorAt(i, parts.core.material.color);
        const halo = parts.halo;
        if (!halo) continue;
        const batch = halo.isHub ? hubHalos : datasetHalos;
        const j = batch.count++;
        position.setFromMatrixPosition(parts.core.matrixWorld);
        matrix.makeScale(halo.scale, halo.scale, 1).setPosition(position);
        batch.setMatrixAt(j, matrix);
        batch.setColorAt(j, color.set(halo.color));
      }
      for (const batch of [cores, hubHalos, datasetHalos]) {
        if (batch !== cores || updateCorePositions) batch.instanceMatrix.needsUpdate = true;
        if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
      }
    },
    dispose() {
      for (const mesh of [cores, hubHalos, datasetHalos]) {
        if (mesh) { scene.remove(mesh); mesh.dispose(); }
      }
      for (const material of [coreMaterial, hubMaterial, datasetMaterial]) material.dispose();
    },
  };
}

type Placed = { x?: number | undefined; y?: number | undefined; z?: number | undefined };
/** A link as the force graph holds it: ends are ids until the layout swaps in the node objects. */
export type SegmentLink = { source: string | Placed; target: string | Placed };

/** Writes the two ends of each shown link into `out`, six floats a line, and returns how many lines
 * it wrote. Links whose ends the layout hasn't placed yet are skipped, as the force graph skips them. */
export function writeSegments(links: readonly SegmentLink[], isShown: (link: SegmentLink) => boolean, out: Float32Array): number {
  let n = 0;
  for (const link of links) {
    const { source: a, target: b } = link;
    if (typeof a === "string" || typeof b === "string" || a.x === undefined || b.x === undefined || !isShown(link)) continue;
    const i = n++ * 6;
    out[i] = a.x; out[i + 1] = a.y ?? 0; out[i + 2] = a.z ?? 0;
    out[i + 3] = b.x; out[i + 4] = b.y ?? 0; out[i + 5] = b.z ?? 0;
  }
  return n;
}

/** All the project-to-dataset lines in one draw (T13), in place of one three.js line each. The look
 * matches the force graph's own thin lines: a basic line material, the same colour and opacity, no depth
 * write, fog on, and drawn after the nodes. These lines take no hover or click, so they never hit. */
export function createSegmentBatch(scene: THREE.Scene, color: string, opacity: number) {
  const material = new THREE.LineBasicMaterial({ color: new THREE.Color(color), transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
  const geometry = new THREE.BufferGeometry();
  const lines = new THREE.LineSegments(geometry, material);
  // It spans the whole map and moves with the layout.
  lines.frustumCulled = false;
  lines.renderOrder = 10;
  lines.raycast = noHit;
  scene.add(lines);
  let positions = new Float32Array(0);
  let attribute: THREE.BufferAttribute | undefined;
  return {
    lines,
    /** Redraw from the links' current node positions; returns how many lines are drawn. */
    update(links: readonly SegmentLink[], isShown: (link: SegmentLink) => boolean): number {
      if (!attribute || positions.length < links.length * 6) {
        positions = new Float32Array(Math.max(6, links.length * 6));
        attribute = new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage);
        geometry.setAttribute("position", attribute);
      }
      const count = writeSegments(links, isShown, positions);
      geometry.setDrawRange(0, count * 2);
      attribute.needsUpdate = true;
      return count;
    },
    dispose() {
      scene.remove(lines);
      geometry.dispose();
      material.dispose();
    },
  };
}

/**
 * Turns every hub ring towards the camera, once a frame for all of them (T31 option 3): fixed in
 * space a ring reads as an ellipse from one side and as a full circle around the project from another.
 */
const tilt = new THREE.Quaternion();
export function tiltRings(groups: Iterable<THREE.Object3D | undefined>, camera: THREE.Camera): void {
  tilt.copy(camera.quaternion).multiply(RING_TILT);
  for (const group of groups) {
    const ring = group && partsOf(group)?.ring;
    if (ring?.visible) ring.quaternion.copy(tilt);
  }
}

/** Distant points in two tints, far outside the graph, for depth as the view turns. */
export function starfield(count = 2600): THREE.Points {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const tints = [new THREE.Color("#9fb4ff"), new THREE.Color("#7ff5e3"), new THREE.Color("#ffffff")];
  // A fixed sequence, so the sky is the same on every visit.
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < count; i++) {
    const r = 2600 + random() * 3800;
    const theta = random() * Math.PI * 2;
    const phi = Math.acos(2 * random() - 1);
    positions.set([r * Math.sin(phi) * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta), r * Math.cos(phi)], i * 3);
    const c = tints[Math.floor(random() * tints.length)]!.clone().multiplyScalar(0.35 + random() * 0.65);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return new THREE.Points(geometry, new THREE.PointsMaterial({ size: 5, vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, fog: false }));
}
