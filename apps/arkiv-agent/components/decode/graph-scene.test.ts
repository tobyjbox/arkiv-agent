import * as THREE from "three";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { applyLook, createNodeBatches, type NodeLook, nodeObject, tiltRings } from "./graph-scene";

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
    const { core } = parts(node);
    const shown = (core.material as THREE.MeshBasicMaterial).color.clone();
    applyLook(node, hub({ isDimmed: true }));
    expect(parts(node).core).toBe(core);
    expect((core.material as THREE.MeshBasicMaterial).color.r).toBeLessThan(shown.r);
    expect(parts(node).halo).toBeNull();
    expect(parts(node).ring!.visible).toBe(false);
    expect(parts(node).label).toBeNull();
    applyLook(node, hub());
    expect(parts(node).halo).not.toBeNull();
    expect(parts(node).ring!.visible).toBe(true);
    expect(parts(node).label).not.toBeNull();
  });

  it("20 selects leave the same number of objects, and a dropped name's texture is disposed", () => {
    const node = nodeObject(hub());
    const children = node.children.length;
    const label = parts(node).label!;
    const dispose = vi.spyOn(label.material.map!, "dispose");
    for (let i = 0; i < 20; i++) applyLook(node, hub({ isDimmed: i % 2 === 0, color: i % 4 < 2 ? "#33ccaa" : "#aa66ff" }));
    expect(node.children.length).toBe(children);
    expect(dispose).toHaveBeenCalled();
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
    batches.update([b]);
    expect([cores!.count, hubHalos!.count, datasetHalos!.count]).toEqual([1, 0, 0]);
    const color = new THREE.Color();
    cores!.getColorAt(0, color);
    expect(color.r).toBeCloseTo(0.09);
    batches.dispose();
    expect(scene.children).toEqual([a, b]);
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
