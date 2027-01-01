import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { HumanAppearance, Sex } from '../types/genetics';
import { buildStudioPedestal, createRealisticEyeball, type AnimatedCharacterRig } from './characterBuilders';
import { evalBreathWave } from './geometryUtils';
import type { StudioPbrTextureSet } from './studioTextures';

/**
 * Required CC0 / CC BY 4.0 attribution for the real MakeHuman sculpted anatomical flesh meshes
 * extracted from Humanitor's open-anatomy-3d assets.
 */
export const HUMAN_MODEL_ATTRIBUTION_EN =
  '3D Human Flesh Models: MakeHuman (CC0) & BodyParts3D © DBCLS (CC BY 4.0) via open-anatomy-3d (CC BY 4.0).';

export const HUMAN_MODEL_ATTRIBUTION_ID =
  'Model 3D Tubuh Manusia: MakeHuman (CC0) & BodyParts3D © DBCLS (CC BY 4.0) melalui open-anatomy-3d (CC BY 4.0).';

interface CachedHumanGeometry {
  geometry: THREE.BufferGeometry;
  nativeHeight: number;
}

const geometryCache = new Map<Sex, CachedHumanGeometry>();
const inFlightLoads = new Map<Sex, Promise<CachedHumanGeometry | null>>();

/**
 * Streams and caches the compact MakeHuman CC0 sculpted flesh GLB (`/models/human-male.glb`
 * or `/models/human-female.glb`). Uses pure standard glTF 2.0 binary (no WASM required).
 */
export function loadHumanFleshGeometry(sex: Sex): Promise<CachedHumanGeometry | null> {
  const cached = geometryCache.get(sex);
  if (cached) return Promise.resolve(cached);

  const pending = inFlightLoads.get(sex);
  if (pending) return pending;

  const loader = new GLTFLoader();
  const url = sex === 'male' ? '/models/human-male.glb' : '/models/human-female.glb';

  const promise = new Promise<CachedHumanGeometry | null>((resolve) => {
    loader.load(
      url,
      (gltf) => {
        let found: THREE.BufferGeometry | null = null;
        gltf.scene.traverse((obj) => {
          if (!found && obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
            found = obj.geometry;
          }
        });
        if (!found) {
          resolve(null);
          return;
        }
        const geo = found as THREE.BufferGeometry;
        geo.computeBoundingBox();
        const bb = geo.boundingBox;
        const nativeHeight = bb ? Math.max(1.4, bb.max.y - bb.min.y) : sex === 'male' ? 1.72 : 1.62;
        const entry: CachedHumanGeometry = { geometry: geo, nativeHeight };
        geometryCache.set(sex, entry);
        resolve(entry);
      },
      undefined,
      () => resolve(null)
    );
  });

  inFlightLoads.set(sex, promise);
  return promise;
}

export function getCachedHumanFleshGeometry(sex: Sex): CachedHumanGeometry | null {
  return geometryCache.get(sex) ?? null;
}

/**
 * Builds a lifelike anatomical human figure using the exact Humanitor MakeHuman CC0 flesh mesh
 * and physically-based dermal MeshPhysicalMaterial (micro-pore normal map, natural oil roughness,
 * warm subsurface sheen), calibrated to the parent or child's genetic skin melanin, eye iris hue,
 * adult/youth height, and Marfan stature — zero cartoonish primitives or plastic overlays.
 */
export function buildHumanGlbCharacter(
  appearance: HumanAppearance,
  cached: CachedHumanGeometry,
  textures: StudioPbrTextureSet,
  isChild = false
): AnimatedCharacterRig {
  const root = new THREE.Group();
  root.add(buildStudioPedestal(appearance.sex, isChild, isChild ? 0.39 : 0.46));

  const bodyRoot = new THREE.Group();
  root.add(bodyRoot);

  // Accurate biological height scaling normalized against MakeHuman native stature
  const targetMeters = isChild
    ? Math.max(1.16, Math.min(1.36, (appearance.heightCm / 172) * 1.28))
    : Math.max(1.46, Math.min(2.04, appearance.heightCm / 100));
  const baseScale = targetMeters / cached.nativeHeight;
  const marfanSlim = appearance.isMarfan ? 0.92 : 1.0;
  const marfanTall = appearance.isMarfan ? 1.04 : 1.0;
  bodyRoot.scale.set(baseScale * marfanSlim, baseScale * marfanTall, baseScale * marfanSlim);

  // Exact Humanitor Dermal Flesh Shader calibrated to the genetic skin melanin tone
  // Gently anchor very light fair tones with warm rose-dermal depth so studio lights sculpt contours cleanly
  const skinColor = new THREE.Color(appearance.skinHex);
  const hsl = { h: 0, s: 0, l: 0 };
  skinColor.getHSL(hsl);
  if (hsl.l > 0.74 && !appearance.isAlbino) {
    skinColor.lerp(new THREE.Color('#DCAE92'), 0.22);
  }
  const dermalSheen = skinColor.clone().lerp(new THREE.Color('#E39F86'), 0.42);

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: skinColor,
    map: textures.humanFleshAlbedo,
    normalMap: textures.humanFleshNormal,
    normalScale: new THREE.Vector2(0.18, 0.18),
    roughnessMap: textures.humanFleshRoughness,
    roughness: 0.70,
    metalness: 0.0,
    clearcoat: 0.02,
    clearcoatRoughness: 0.74,
    sheen: 0.22,
    sheenRoughness: 0.76,
    sheenColor: dermalSheen,
    side: THREE.FrontSide,
  });

  // Reuse cached MakeHuman geometry (do NOT dispose shared geometry on rig teardown!)
  const fleshMesh = new THREE.Mesh(cached.geometry, skinMat);
  fleshMesh.castShadow = true;
  fleshMesh.receiveShadow = true;
  bodyRoot.add(fleshMesh);

  // Male MakeHuman mesh has anatomically open eyelid slits centered at (±0.0325, 1.5960, rim z 0.058..0.067).
  // Seat glossy realistic fibrous-iris eyeballs recessed cleanly BEHIND the lids (z=0.0518, r=0.0118 -> cornea at 0.0636).
  // Female MakeHuman mesh has seamless closed sculpted eyelids (0 open boundary vertices).
  if (appearance.sex === 'male') {
    const eyeGroup = new THREE.Group();
    const leftEye = createRealisticEyeball(appearance.eyeHex, 0.0118);
    leftEye.position.set(0.0322, 1.5962, 0.0518);
    const rightEye = createRealisticEyeball(appearance.eyeHex, 0.0118);
    rightEye.position.set(-0.0322, 1.5962, 0.0518);
    eyeGroup.add(leftEye, rightEye);
    bodyRoot.add(eyeGroup);
  }

  const baseScaleVec = bodyRoot.scale.clone();

  // Calm, lifelike physiological breathing & subtle natural poise (matching Humanitor's living stillness)
  const update = (elapsed: number, phaseOffset: number, excited: number) => {
    const t = elapsed + phaseOffset;
    const breath = evalBreathWave(t * 0.233);
    const chestExpand = 1 + breath * 0.0085;
    const tallLift = 1 + breath * 0.0032;
    bodyRoot.scale.set(
      baseScaleVec.x * chestExpand,
      baseScaleVec.y * tallLift,
      baseScaleVec.z * (1 + breath * 0.011)
    );
    bodyRoot.rotation.y = Math.sin(t * 0.42) * 0.032;
    bodyRoot.position.y = excited * Math.abs(Math.sin(t * 6.5)) * 0.022;
  };

  const dispose = () => {
    // Keep cached MakeHuman BufferGeometry alive; dispose only per-instance materials, eyes & pedestal
    const sharedTextures = new Set<THREE.Texture>([
      textures.humanFleshAlbedo,
      textures.humanFleshNormal,
      textures.humanFleshRoughness,
    ]);
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
        if (obj !== fleshMesh && obj.geometry) {
          obj.geometry.dispose();
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
          if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
            if (mat.map && !sharedTextures.has(mat.map)) mat.map.dispose();
          }
          mat.dispose();
        }
      }
    });
  };

  return { root, update, dispose };
}
