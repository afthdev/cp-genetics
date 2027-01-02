import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { AnimalAppearance, AnimalSpeciesId } from '../types/genetics';
import { buildStudioPedestal, type AnimatedCharacterRig } from './characterBuilders';
import { createAnimalCoatTexture } from './coatTextures';
import { evalBreathWave } from './geometryUtils';
import { createIrisCapGeometry } from './humanGlbLoader';
import { createRealisticAnimalEyeTexture, type StudioPbrTextureSet } from './studioTextures';

/**
 * Required open-license attribution for the sculpted high-poly 3D animal anatomy meshes.
 */
export const ANIMAL_MODEL_ATTRIBUTION_EN =
  '3D Animal Models: Cat, Dog & Horse anatomical meshes via Ketbome/vet-atlas (CC BY-SA 4.0); Rabbit laser scan via Stanford Computer Graphics Laboratory.';

export const ANIMAL_MODEL_ATTRIBUTION_ID =
  'Model 3D Hewan: Mesh anatomi Kucing, Anjing & Kuda melalui Ketbome/vet-atlas (CC BY-SA 4.0); Kelinci pindaian laser dari Stanford Computer Graphics Laboratory.';

interface CachedAnimalAsset {
  skinGeo: THREE.BufferGeometry;
  clawsOrHoovesGeo: THREE.BufferGeometry | null;
  eyeLeftGeo: THREE.BufferGeometry | null;
  eyeRightGeo: THREE.BufferGeometry | null;
  nativeHeight: number;
}

const animalCache = new Map<AnimalSpeciesId, CachedAnimalAsset>();
const inFlightLoads = new Map<AnimalSpeciesId, Promise<CachedAnimalAsset | null>>();

export function loadAnimalGlbAsset(species: AnimalSpeciesId): Promise<CachedAnimalAsset | null> {
  const cached = animalCache.get(species);
  if (cached) return Promise.resolve(cached);

  const pending = inFlightLoads.get(species);
  if (pending) return pending;

  const loader = new GLTFLoader();
  const url = `/models/animal-${species}.glb`;

  const promise = new Promise<CachedAnimalAsset | null>((resolve) => {
    loader.load(
      url,
      (gltf) => {
        let skinGeo: THREE.BufferGeometry | null = null;
        let clawsOrHoovesGeo: THREE.BufferGeometry | null = null;
        let eyeLeftGeo: THREE.BufferGeometry | null = null;
        let eyeRightGeo: THREE.BufferGeometry | null = null;

        gltf.scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
            const lname = obj.name.toLowerCase();
            if (lname.includes('eye_l')) eyeLeftGeo = obj.geometry;
            else if (lname.includes('eye_r')) eyeRightGeo = obj.geometry;
            else if (lname.includes('hoov') || lname.includes('claw')) clawsOrHoovesGeo = obj.geometry;
            else if (lname.includes('skin') || !skinGeo) skinGeo = obj.geometry;
          }
        });

        if (!skinGeo) {
          resolve(null);
          return;
        }

        const sGeo = skinGeo as THREE.BufferGeometry;
        sGeo.computeBoundingBox();
        const bb = sGeo.boundingBox;
        const nativeHeight = bb ? Math.max(0.3, bb.max.y - bb.min.y) : 0.8;
        const entry: CachedAnimalAsset = {
          skinGeo: sGeo,
          clawsOrHoovesGeo,
          eyeLeftGeo,
          eyeRightGeo,
          nativeHeight,
        };
        animalCache.set(species, entry);
        resolve(entry);
      },
      undefined,
      () => resolve(null)
    );
  });

  inFlightLoads.set(species, promise);
  return promise;
}

export function getCachedAnimalGlbAsset(species: AnimalSpeciesId): CachedAnimalAsset | null {
  return animalCache.get(species) ?? null;
}

/**
 * Photorealistic curved mammalian eye orb with unoccluded front spherical-cap iris
 * (vertical feline slit for cats, round mammalian pupil for dogs/rabbits/horses).
 */
function buildColoredAnimalEyeOrb(irisHex: string, radius: number, felineSlit: boolean): THREE.Group {
  const g = new THREE.Group();
  const tex = createRealisticAnimalEyeTexture(irisHex, felineSlit);

  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 18, 14),
    new THREE.MeshPhysicalMaterial({
      color: 0x161414,
      roughness: 0.16,
      clearcoat: 0.9,
      clearcoatRoughness: 0.05,
    })
  );
  g.add(globe);

  // Curved spherical cap sitting outside the globe so the vivid iris & pupil are 100% unoccluded
  const irisCap = new THREE.Mesh(
    createIrisCapGeometry(radius, 0.92),
    new THREE.MeshPhysicalMaterial({
      map: tex,
      roughness: 0.10,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
    })
  );
  g.add(irisCap);

  return g;
}

/**
 * Builds a museum-grade photorealistic 3D animal figure matching the sculpting fidelity
 * and studio presentation of the Humanitor MakeHuman humans — applying biological coat genetics,
 * directional fur normal/roughness PBR, and vividly colorized realistic eyes (with heterochromia!).
 */
export function buildAnimalGlbCharacter(
  appearance: AnimalAppearance,
  cached: CachedAnimalAsset,
  textures: StudioPbrTextureSet,
  isOffspring = false
): AnimatedCharacterRig {
  const root = new THREE.Group();
  const pedRadius =
    appearance.species === 'horse'
      ? isOffspring
        ? 0.48
        : 0.58
      : appearance.species === 'dog'
        ? isOffspring
          ? 0.42
          : 0.50
        : isOffspring
          ? 0.38
          : 0.46;
  root.add(buildStudioPedestal(appearance.sex, isOffspring, pedRadius));

  const bodyRoot = new THREE.Group();
  root.add(bodyRoot);

  const youthScale = isOffspring ? 0.74 : 1.0;
  const speciesDwarf = appearance.species === 'rabbit' ? appearance.bodyScale : 1.0;
  bodyRoot.scale.setScalar(youthScale * speciesDwarf);

  const coatTex = createAnimalCoatTexture(appearance);
  const baseRough = appearance.coatLength === 'rex' ? 0.88 : appearance.coatLength === 'long' ? 0.78 : 0.68;
  const sheenTint = new THREE.Color(appearance.primaryHex).lerp(new THREE.Color('#ffffff'), 0.28);

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ffffff'),
    map: coatTex,
    normalMap: textures.furNormal,
    normalScale: new THREE.Vector2(0.26, 0.26),
    roughnessMap: textures.furRoughness,
    roughness: baseRough,
    metalness: 0.0,
    sheen: appearance.coatLength === 'long' ? 0.34 : 0.22,
    sheenRoughness: 0.76,
    sheenColor: sheenTint,
    clearcoat: 0.02,
    clearcoatRoughness: 0.72,
  });

  const sharedGeos = new Set<THREE.BufferGeometry>([cached.skinGeo]);
  const skinMesh = new THREE.Mesh(cached.skinGeo, skinMat);
  skinMesh.castShadow = true;
  skinMesh.receiveShadow = true;
  bodyRoot.add(skinMesh);

  if (cached.clawsOrHoovesGeo) {
    sharedGeos.add(cached.clawsOrHoovesGeo);
    const keratinColor =
      appearance.pattern === 'lethal-white' || appearance.pattern === 'albino'
        ? 0xd6c4b6
        : appearance.species === 'horse'
          ? 0x262426
          : 0x3b3532;
    const hoofMat = new THREE.MeshPhysicalMaterial({
      color: keratinColor,
      roughness: 0.36,
      metalness: 0.02,
      clearcoat: 0.38,
      clearcoatRoughness: 0.28,
    });
    const detailMesh = new THREE.Mesh(cached.clawsOrHoovesGeo, hoofMat);
    detailMesh.castShadow = true;
    detailMesh.receiveShadow = true;
    bodyRoot.add(detailMesh);
  }

  // Dark natural orbital backing for raw vet-atlas eye meshes (no artificial neon glow!)
  const leftHex = appearance.eyeHex;
  const rightHex = appearance.secondEyeHex ?? appearance.eyeHex;
  const darkOrbitalMat = new THREE.MeshStandardMaterial({ color: 0x181615, roughness: 0.32 });

  if (cached.eyeLeftGeo) {
    sharedGeos.add(cached.eyeLeftGeo);
    bodyRoot.add(new THREE.Mesh(cached.eyeLeftGeo, darkOrbitalMat));
  }
  if (cached.eyeRightGeo) {
    sharedGeos.add(cached.eyeRightGeo);
    bodyRoot.add(new THREE.Mesh(cached.eyeRightGeo, darkOrbitalMat));
  }

  // Precision-seated, vividly colored curved animal eyes with species-accurate pupils & heterochromia!
  if (appearance.species === 'cat') {
    const eL = buildColoredAnimalEyeOrb(leftHex, 0.0155, true);
    eL.position.set(0.039, 0.446, 0.538);
    eL.rotation.y = 0.22;
    const eR = buildColoredAnimalEyeOrb(rightHex, 0.0155, true);
    eR.position.set(-0.039, 0.446, 0.538);
    eR.rotation.y = -0.22;
    bodyRoot.add(eL, eR);
  } else if (appearance.species === 'dog') {
    const eL = buildColoredAnimalEyeOrb(leftHex, 0.0152, false);
    eL.position.set(0.039, 0.710, 0.388);
    eL.rotation.y = 0.28;
    const eR = buildColoredAnimalEyeOrb(rightHex, 0.0152, false);
    eR.position.set(-0.039, 0.710, 0.388);
    eR.rotation.y = -0.28;
    bodyRoot.add(eL, eR);
  } else if (appearance.species === 'horse') {
    const eL = buildColoredAnimalEyeOrb(leftHex, 0.0195, false);
    eL.position.set(0.071, 1.160, 0.633);
    eL.rotation.y = 0.82;
    const eR = buildColoredAnimalEyeOrb(rightHex, 0.0195, false);
    eR.position.set(-0.057, 1.162, 0.634);
    eR.rotation.y = -0.82;
    bodyRoot.add(eL, eR);
  } else if (appearance.species === 'rabbit') {
    // Precision-calibrated lateral eye orbs seated directly on Stanford Bunny's orbital ridges
    const eL = buildColoredAnimalEyeOrb(leftHex, 0.019, false);
    eL.position.set(0.172, 0.394, 0.240);
    eL.rotation.y = 0.82;
    const eR = buildColoredAnimalEyeOrb(rightHex, 0.019, false);
    eR.position.set(-0.004, 0.394, 0.214);
    eR.rotation.y = -0.62;
    bodyRoot.add(eL, eR);
  }

  const baseScaleVec = bodyRoot.scale.clone();

  const update = (elapsed: number, phaseOffset: number, excited: number) => {
    const t = elapsed + phaseOffset;
    const breath = evalBreathWave(t * 0.32);
    bodyRoot.scale.set(
      baseScaleVec.x * (1 + breath * 0.010),
      baseScaleVec.y * (1 + breath * 0.008),
      baseScaleVec.z * (1 + breath * 0.006)
    );
    bodyRoot.rotation.y = Math.sin(t * 0.48) * 0.045;
    bodyRoot.position.y = excited * Math.abs(Math.sin(t * 6.5)) * 0.028;
  };

  const dispose = () => {
    const sharedTextures = new Set<THREE.Texture>([textures.furNormal, textures.furRoughness]);
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
        if (obj.geometry && !sharedGeos.has(obj.geometry)) {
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
