import * as THREE from "three";
import { BROKEN_PARTICLE_COLOR, GUIDE_COLOR } from "./palette";

/** Keep the library's link mesh, but take it out of both scene traversal and picking when hidden. */
export function placeLink(object: THREE.Object3D, shown: boolean, home: THREE.Object3D, hidden: THREE.Group): void {
  const parent = shown ? home : hidden;
  if (object.parent !== parent) parent.add(object);
  object.visible = shown;
}

/** A hidden link skips tube construction during layout. Catch it up only when it comes back. */
export function syncLinkTube(object: THREE.Object3D, curve: THREE.Curve<THREE.Vector3> | undefined, width: number): void {
  if (!curve || !(object instanceof THREE.Mesh)) return;
  const old = object.geometry instanceof THREE.TubeGeometry ? object.geometry.parameters.path : null;
  // A link can only change shape here by moving its ends. Curvature and rotation are fixed.
  if (old && (old === curve || (old.getPoint(0).equals(curve.getPoint(0)) && old.getPoint(1).equals(curve.getPoint(1))))) return;
  // Match the force graph's default curve resolution, rounded width and radial resolution.
  object.geometry.dispose();
  object.geometry = new THREE.TubeGeometry(curve, 30, Math.ceil(width * 10) / 20, 6, false);
}

type Flow<Link> = { link: Link; count: number; mostlyBroken: boolean };

/** A single reusable particle mesh. Use the graph's existing tube curves so the light follows the
 * same route as the visible link. Hidden or removed links never send particles into the batch. */
export function createLinkParticles<Link extends object>(scene: THREE.Scene, opacity: number, objects: WeakMap<Link, THREE.Object3D>) {
  const geometry = new THREE.SphereGeometry(0.75, 4, 4);
  const material = new THREE.MeshLambertMaterial({ transparent: true, opacity });
  const healthy = new THREE.Color(GUIDE_COLOR.particle);
  const broken = new THREE.Color(BROKEN_PARTICLE_COLOR);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  let batch: THREE.InstancedMesh | undefined;
  let flows: readonly Flow<Link>[] = [];
  let startedAt = 0;

  return {
    set(next: readonly Flow<Link>[]) {
      flows = next;
      startedAt = performance.now();
      if (flows.length === 0) {
        if (batch) batch.count = 0;
        return;
      }
      const count = flows.reduce((total, flow) => total + flow.count, 0);
      if (!batch || batch.instanceMatrix.count < count) {
        if (batch) { scene.remove(batch); batch.dispose(); }
        batch = new THREE.InstancedMesh(geometry, material, count);
        batch.count = 0;
        batch.frustumCulled = false;
        batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        batch.raycast = () => {};
        scene.add(batch);
      }
    },
    update() {
      if (!batch || flows.length === 0) return;
      // 0.005 of the path per 60 Hz frame, matching the original particle speed.
      const phase = (performance.now() - startedAt) * 0.0003;
      let i = 0;
      for (const { link, count, mostlyBroken } of flows) {
        const object = objects.get(link);
        if (!(object instanceof THREE.Mesh) || !object.visible || !(object.geometry instanceof THREE.TubeGeometry)) continue;
        const curve = object.geometry.parameters.path;
        for (let n = 0; n < count; n++) {
          curve.getPoint((phase + n / count) % 1, position);
          batch.setMatrixAt(i, matrix.setPosition(position));
          batch.setColorAt(i++, mostlyBroken ? broken : healthy);
        }
      }
      batch.count = i;
      batch.instanceMatrix.needsUpdate = true;
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
    },
    dispose() {
      if (batch) { scene.remove(batch); batch.dispose(); }
      geometry.dispose();
      material.dispose();
    },
  };
}
