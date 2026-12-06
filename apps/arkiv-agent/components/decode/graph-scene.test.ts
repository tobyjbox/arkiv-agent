import * as THREE from "three";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { createLinkParticles, placeLink, syncLinkTube } from "./graph-link-visuals";
import { applyLook, createNodeBatches, createSegmentBatch, type NodeLook, nodeObject, type SegmentLink, tiltRings, writeSegments } from "./graph-scene";

// The scene draws glows and names on canvases; Node has none, so a bare stand-in that does nothing.
beforeAll(() => {
  const ctx = new Proxy({}, { get: (_t, k) => (k === "measureText" ? () => ({ width: 40, actualBoundingBoxLeft: -3, actualBoundingBoxRight: 39, actualBoundingBoxAscent: 12, actualBoundingBoxDescent: 9 }) : k === "createRadialGradient" ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
  vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
});

const hub = (over: Partial<NodeLook> = {}): NodeLook => ({ radius: 5, color: "#33ccaa", isHub: true, isDimmed: false, isQuiet: false, label: "big-project", ...over });
const parts = (o: THREE.Object3D) => o.userData.parts as { core: THREE.Mesh; halo: { scale: number } | null; ring: THREE.Mesh | null; label: THREE.Sprite | null };

describe("decode map nodes (T31)", () => {
  it("nodes that look the same share one material per part, and one ring geometry", () => {
    const [a, b] = [nodeObject(hub()), nodeObject(hub({ radius: 9, label: null }))];
    expect(parts(a).core.material).toBe(parts(b).core.material);
    expect(parts(a).halo!.scale).toBe(30);
    expect(parts(a).ring!.material).toBe(parts(b).ring!.material);
    expect(parts(a).ring!.geometry).toBe(parts(b).ring!.geometry);
    // Size comes from scale, not from a geometry per hub.
    expect(parts(b).ring!.scale.x).toBe(9);
    expect(parts(a).core.material).not.toBe(parts(nodeObject(hub({ color: "#ff8800" }))).core.material);
  });

  it("a new look changes the node in place: dimmed hides halo, ring and name, and selecting again brings them back", () => {
    const node = nodeObject(hub());
    const { core, label } = parts(node);
    const shown = (core.material as THREE.MeshBasicMaterial).color.clone();
    applyLook(node, hub({ isDimmed: true }));
    expect(parts(node).core).toBe(core);
    expect((core.material as THREE.MeshBasicMaterial).color.r).toBeLessThan(shown.r);
    expect(parts(node).halo).toBeNull();
    expect(parts(node).ring!.visible).toBe(false);
    expect(parts(node).label).toBe(label);
    expect(label!.visible).toBe(false);
    applyLook(node, hub());
    expect(parts(node).halo).not.toBeNull();
    expect(parts(node).ring!.visible).toBe(true);
    expect(parts(node).label).toBe(label);
    expect(label!.visible).toBe(true);
  });

  it("20 selects leave the same number of objects, and a dropped name's texture is disposed", () => {
    const node = nodeObject(hub());
    const children = node.children.length;
    const label = parts(node).label!;
    const dispose = vi.spyOn(label.material.map!, "dispose");
    for (let i = 0; i < 20; i++) applyLook(node, hub({ isDimmed: i % 2 === 0, color: i % 4 < 2 ? "#33ccaa" : "#aa66ff" }));
    expect(node.children.length).toBe(children);
    expect(dispose).not.toHaveBeenCalled();
    applyLook(node, hub({ label: null }));
    expect(dispose).toHaveBeenCalledOnce();
  });

  it("a quiet dataset is a bare ball until it has a reason to glow", () => {
    const node = nodeObject({ radius: 2, color: "#5b6884", isHub: false, isDimmed: false, isQuiet: true, label: null });
    expect(node.children).toHaveLength(1);
    applyLook(node, { radius: 2, color: "#33ccaa", isHub: false, isDimmed: false, isQuiet: false, label: null });
    expect(parts(node).halo).not.toBeNull();
    expect(parts(node).ring).toBeNull();
  });

  it("tiltRings turns every visible ring to the camera in one pass", () => {
    const [a, b] = [nodeObject(hub()), nodeObject(hub({ label: null }))];
    const camera = new THREE.PerspectiveCamera();
    camera.quaternion.setFromEuler(new THREE.Euler(0.3, 0.7, 0));
    tiltRings([a, undefined, b], camera);
    expect(parts(a).ring!.quaternion.equals(parts(b).ring!.quaternion)).toBe(true);
    expect(parts(a).ring!.quaternion.equals(new THREE.Quaternion())).toBe(false);
  });

  it("batches node positions, recolours them in place, and removes retired nodes", () => {
    const scene = new THREE.Scene();
    const a = nodeObject(hub());
    const b = nodeObject(hub({ isHub: false, label: null }));
    b.position.set(10, 20, 30);
    scene.add(a, b);
    scene.updateMatrixWorld(true);
    const batches = createNodeBatches(scene);
    batches.update([a, b]);
    const meshes = scene.children.filter((child): child is THREE.InstancedMesh => child instanceof THREE.InstancedMesh);
    const [cores, hubHalos, datasetHalos] = meshes;
    expect(meshes.map((mesh) => mesh.count)).toEqual([2, 1, 1]);
    expect(parts(b).core.visible).toBe(false);
    const transform = new THREE.Matrix4();
    cores!.getMatrixAt(1, transform);
    expect(new THREE.Vector3().setFromMatrixPosition(transform).toArray()).toEqual([10, 20, 30]);
    applyLook(b, hub({ isHub: false, isDimmed: true, color: "#ffffff", label: null }));
    const version = cores!.instanceMatrix.version;
    batches.update([a, b], false);
    expect(cores!.instanceMatrix.version).toBe(version);
    expect(datasetHalos!.count).toBe(0);
    batches.update([b]);
    expect([cores!.count, hubHalos!.count, datasetHalos!.count]).toEqual([1, 0, 0]);
    const color = new THREE.Color();
    cores!.getColorAt(0, color);
    expect(color.r).toBeCloseTo(0.09);
    batches.dispose();
    expect(scene.children).toEqual([a, b]);
  });
});

describe("Decode link focus", () => {
  it("retains a visible link's raycast and excludes the same link when hidden", () => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry());
    const ray = new THREE.Raycaster(new THREE.Vector3(0, 0, 5), new THREE.Vector3(0, 0, -1));
    const home = new THREE.Group();
    const hidden = new THREE.Group();
    placeLink(mesh, true, home, hidden);
    expect(ray.intersectObject(home, true).length).toBeGreaterThan(0);
    placeLink(mesh, false, home, hidden);
    expect(ray.intersectObject(home, true)).toEqual([]);
    expect(hidden.children).toEqual([mesh]);
    placeLink(mesh, true, home, hidden);
    expect(home.children).toEqual([mesh]);
    expect(ray.intersectObject(home, true).length).toBeGreaterThan(0);
  });

  it("reuses an unchanged tube and refreshes its geometry when a hidden end moved", () => {
    const lineTo = (x: number) => new THREE.LineCurve3(new THREE.Vector3(), new THREE.Vector3(x, 0, 0));
    const tube = new THREE.TubeGeometry(lineTo(2), 30, 0.25, 6);
    const retired = vi.spyOn(tube, "dispose");
    const mesh = new THREE.Mesh(tube);
    syncLinkTube(mesh, lineTo(2), 0.5);
    expect(mesh.geometry).toBe(tube);
    const moved = lineTo(3);
    syncLinkTube(mesh, moved, 0.5);
    expect(mesh.geometry.parameters.path).toBe(moved);
    expect(retired).toHaveBeenCalledOnce();
  });

  it("reuses one particle batch across selections and follows only visible tubes", () => {
    const scene = new THREE.Scene();
    const link = {};
    const curve = new THREE.LineCurve3(new THREE.Vector3(), new THREE.Vector3(10, 0, 0));
    const object = new THREE.Mesh(new THREE.TubeGeometry(curve));
    const particles = createLinkParticles(scene, 1, new WeakMap([[link, object]]));
    particles.set([{ link, count: 2, mostlyBroken: false }]);
    particles.update();
    const batch = scene.children[0] as THREE.InstancedMesh;
    expect(batch.count).toBe(2);
    object.visible = false;
    particles.update();
    expect(batch.count).toBe(0);
    object.visible = true;
    particles.set([{ link, count: 1, mostlyBroken: true }]);
    particles.update();
    expect(scene.children).toEqual([batch]);
    expect(batch.count).toBe(1);
    particles.dispose();
    expect(scene.children).toEqual([]);
  });
});

describe("decode map label hits (T40)", () => {
  function labelScene() {
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
    const scene = new THREE.Scene();
    const project = nodeObject(hub({ label: "≈ project" }));
    const label = parts(project).label!;
    scene.add(project);
    camera.position.z = 100;
    camera.updateMatrixWorld();

    function pick(u: number, v: number) {
      scene.updateMatrixWorld(true);
      const point = label.getWorldPosition(new THREE.Vector3());
      const depth = camera.position.z - point.z;
      point.x += (u - 0.5) * label.scale.x * depth;
      point.y += (v - 0.5) * label.scale.y * depth;
      const ndc = point.project(camera);
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), camera);
      return ray.intersectObjects(scene.children, true).map((hit) => hit.object);
    }
    return { scene, project, label, pick };
  }

  it("hits the inferred label's text and ignores horizontal and vertical canvas padding", () => {
    const { label, pick } = labelScene();
    expect(pick(0.5, 0.5)).toEqual([label]);
    expect(pick(0.17, 0.5)).toEqual([]);
    expect(pick(0.9, 0.5)).toEqual([]);
    expect(pick(0.5, 0.18)).toEqual([]);
    expect(pick(0.5, 0.82)).toEqual([]);
  });

  it("lets an overlapping nearer planet win and drops the label hit when dimmed", () => {
    const { scene, project, label, pick } = labelScene();
    const planet = nodeObject(hub({ radius: 2, isHub: false, isQuiet: true, label: null }));
    const distance = 20;
    planet.position.set(0, label.position.y * (1 - distance / 100), distance);
    scene.add(planet);
    expect(pick(0.5, 0.5)).toEqual([parts(planet).core, label]);
    scene.remove(planet);
    applyLook(project, hub({ isDimmed: true }));
    expect(pick(0.5, 0.5)).toEqual([]);
  });
});

describe("decode map membership lines in one batch (T13)", () => {
  const at = (x: number, y?: number, z?: number) => ({ x, y, z });
  const all = () => true;

  it("writes both ends of each placed link, six floats a line, and skips ends the layout hasn't placed", () => {
    const links: SegmentLink[] = [
      { source: at(1, 2, 3), target: at(4, 5, 6) },
      { source: "p1", target: at(0, 0, 0) },
      { source: at(7), target: { x: undefined } },
      { source: at(-1, -2), target: at(9, 8, 7) },
    ];
    const out = new Float32Array(links.length * 6);
    expect(writeSegments(links, all, out)).toBe(2);
    expect([...out.slice(0, 12)]).toEqual([1, 2, 3, 4, 5, 6, -1, -2, 0, 9, 8, 7]);
  });

  it("leaves out the links the rule hides", () => {
    const shown = { source: at(1, 1, 1), target: at(2, 2, 2) };
    const hidden = { source: at(3, 3, 3), target: at(4, 4, 4) };
    const out = new Float32Array(12);
    expect(writeSegments([hidden, shown], (l) => l === shown, out)).toBe(1);
    expect([...out.slice(0, 6)]).toEqual([1, 1, 1, 2, 2, 2]);
  });

  it("is one LineSegments in the force graph's line look, drawing only the shown lines and following moves", () => {
    const scene = new THREE.Scene();
    const batch = createSegmentBatch(scene, "#3a4a6b", 0.42);
    const material = batch.lines.material as THREE.LineBasicMaterial;
    expect(scene.children).toContain(batch.lines);
    expect(batch.lines).toBeInstanceOf(THREE.LineSegments);
    expect(material.color.equals(new THREE.Color("#3a4a6b"))).toBe(true);
    expect([material.opacity, material.transparent, material.depthWrite, material.fog]).toEqual([0.42, true, false, true]);
    expect(batch.lines.renderOrder).toBe(10);

    const a = at(0, 0, 0);
    const links: SegmentLink[] = [{ source: a, target: at(1, 1, 1) }, { source: at(2, 2, 2), target: at(3, 3, 3) }];
    expect(batch.update(links, all)).toBe(2);
    expect(batch.lines.geometry.drawRange.count).toBe(4);
    // The layout moves a node: the next update draws it where it now is.
    a.x = 10;
    batch.update(links, all);
    expect(batch.lines.geometry.getAttribute("position").getX(0)).toBe(10);
    // A selection hides one line; more links than before grow the buffer.
    expect(batch.update(links, (l) => l === links[1])).toBe(1);
    expect(batch.lines.geometry.drawRange.count).toBe(2);
    const more = [...links, { source: at(5, 5, 5), target: at(6, 6, 6) }];
    expect(batch.update(more, all)).toBe(3);
    expect(batch.lines.geometry.getAttribute("position").count).toBeGreaterThanOrEqual(6);

    batch.dispose();
    expect(scene.children).not.toContain(batch.lines);
  });
});
