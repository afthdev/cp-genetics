import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { HumanAppearance, Sex } from '../types/genetics';
import { buildStudioPedestal, type AnimatedCharacterRig } from './characterBuilders';
import { createEllipticalLoft, createTaperedTube, evalBreathWave, type LoftSlice } from './geometryUtils';
import { createRealisticIrisTexture, type StudioPbrTextureSet } from './studioTextures';

/**
 * Required CC0 / CC BY 4.0 attribution for the real MakeHuman sculpted anatomical flesh meshes
 * extracted from Humanitor's open-anatomy-3d assets.
 */
export const HUMAN_MODEL_ATTRIBUTION_EN =
  '3D Human Flesh Models: MakeHuman (CC0) & BodyParts3D © DBCLS (CC BY 4.0) via open-anatomy-3d (CC BY 4.0).';

export const HUMAN_MODEL_ATTRIBUTION_ID =
  'Model 3D Tubuh Manusia: MakeHuman (CC0) & BodyParts3D © DBCLS (CC BY 4.0) melalui open-anatomy-3d (CC BY 4.0).';

interface CachedHumanAsset {
  skinGeo: THREE.BufferGeometry;
  scalpGeo: THREE.BufferGeometry | null;
  nativeHeight: number;
}

const assetCache = new Map<Sex, CachedHumanAsset>();
const inFlightLoads = new Map<Sex, Promise<CachedHumanAsset | null>>();

/**
 * Streams and caches the MakeHuman CC0 sculpted flesh + precision-fitted scalp GLB
 * (`/models/human-male.glb` or `/models/human-female.glb`). Standard binary glTF 2.0 (zero WASM).
 */
export function loadHumanFleshGeometry(sex: Sex): Promise<CachedHumanAsset | null> {
  const cached = assetCache.get(sex);
  if (cached) return Promise.resolve(cached);

  const pending = inFlightLoads.get(sex);
  if (pending) return pending;

  const loader = new GLTFLoader();
  const url = sex === 'male' ? '/models/human-male.glb' : '/models/human-female.glb';

  const promise = new Promise<CachedHumanAsset | null>((resolve) => {
    loader.load(
      url,
      (gltf) => {
        let skinGeo: THREE.BufferGeometry | null = null;
        let scalpGeo: THREE.BufferGeometry | null = null;
        gltf.scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
            const lname = obj.name.toLowerCase();
            if (lname.includes('scalp')) {
              scalpGeo = obj.geometry;
            } else if (!skinGeo) {
              skinGeo = obj.geometry;
            }
          }
        });
        if (!skinGeo) {
          resolve(null);
          return;
        }
        const geo = skinGeo as THREE.BufferGeometry;
        geo.computeBoundingBox();
        const bb = geo.boundingBox;
        const nativeHeight = bb ? Math.max(1.4, bb.max.y - bb.min.y) : sex === 'male' ? 1.72 : 1.62;
        const entry: CachedHumanAsset = { skinGeo: geo, scalpGeo, nativeHeight };
        assetCache.set(sex, entry);
        resolve(entry);
      },
      undefined,
      () => resolve(null)
    );
  });

  inFlightLoads.set(sex, promise);
  return promise;
}

export function getCachedHumanFleshGeometry(sex: Sex): CachedHumanAsset | null {
  return assetCache.get(sex) ?? null;
}

/**
 * Creates a curved front-facing spherical cap with planar +Z UVs so the 256px iris canvas maps
 * cleanly onto the eyeball exterior (radius * 1.035) with ZERO occlusion by the sclera sphere!
 */
export function createIrisCapGeometry(radius: number, phiEnd = 0.66): THREE.BufferGeometry {
  const capRadius = radius * 1.035;
  const geo = new THREE.SphereGeometry(capRadius, 28, 16, 0, Math.PI * 2, 0, phiEnd);
  geo.rotateX(Math.PI / 2); // Orient spherical pole along +Z

  const pos = geo.getAttribute('position');
  const maxXY = Math.sin(phiEnd) * capRadius;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uvs[i * 2] = 0.5 + x / (2 * maxXY);
    uvs[i * 2 + 1] = 0.5 + y / (2 * maxXY);
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

/**
 * Crystal-clear, vividly colored photorealistic human eyeball:
 * - Soft naturally shaded sclera sphere
 * - Curved unoccluded spherical iris cap (1.035 * radius) displaying vivid genetic eye color,
 *   dark limbal ring, deep black pupil, and natural studio softbox catchlight
 */
function createVividHumanEye(irisHex: string, radius: number): THREE.Group {
  const eye = new THREE.Group();

  const sclera = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 22, 18),
    new THREE.MeshPhysicalMaterial({
      color: 0xe6dfd6,
      roughness: 0.20,
      clearcoat: 0.80,
      clearcoatRoughness: 0.08,
    })
  );
  eye.add(sclera);

  const irisTex = createRealisticIrisTexture(irisHex);
  const irisCap = new THREE.Mesh(
    createIrisCapGeometry(radius, 0.68),
    new THREE.MeshPhysicalMaterial({
      map: irisTex,
      roughness: 0.12,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
    })
  );
  eye.add(irisCap);

  return eye;
}

/**
 * Builds sculpted anatomical eyebrows + thin upper-eyelid lash lines calibrated directly
 * to the MakeHuman supraorbital ridges and eyelid openings of both Male and Female meshes.
 */
function buildFacialHairAndLashes(
  sex: Sex,
  hairHex: string,
  hairMat: THREE.MeshPhysicalMaterial
): THREE.Group {
  const group = new THREE.Group();
  const isMale = sex === 'male';

  const browColor = new THREE.Color(hairHex).multiplyScalar(0.72);
  const browMat = hairMat.clone();
  browMat.color.copy(browColor);
  browMat.roughness = 0.72;

  const lashColor = new THREE.Color(hairHex).lerp(new THREE.Color('#141010'), 0.76);
  const lashMat = new THREE.MeshStandardMaterial({ color: lashColor, roughness: 0.68 });

  const browY = isMale ? 1.615 : 1.534;
  const browZ = isMale ? 0.0792 : 0.0812;
  const eyeY = isMale ? 1.596 : 1.515;
  const eyeZ = isMale ? 0.0664 : 0.0718;

  for (const sign of [-1, 1] as const) {
    const browPts = [
      new THREE.Vector3(sign * 0.012, browY - 0.001, browZ + 0.0015),
      new THREE.Vector3(sign * 0.028, browY + (isMale ? 0.0020 : 0.0034), browZ),
      new THREE.Vector3(sign * 0.044, browY + (isMale ? 0.0008 : 0.0022), browZ - 0.0075),
      new THREE.Vector3(sign * 0.055, browY - 0.0032, browZ - 0.018),
    ];
    const browGeo = createTaperedTube(
      browPts,
      (t) => (isMale ? 0.0032 : 0.0022) * (1 - t * 0.48) + Math.sin(t * Math.PI) * 0.0008,
      14,
      8,
      true
    );
    group.add(new THREE.Mesh(browGeo, browMat));

    const lashPts = [
      new THREE.Vector3(sign * 0.0185, eyeY + 0.0005, eyeZ - 0.001),
      new THREE.Vector3(sign * 0.0310, eyeY + 0.0052, eyeZ + 0.0024),
      new THREE.Vector3(sign * 0.0435, eyeY + 0.0012, eyeZ - 0.0035),
    ];
    const lashGeo = createTaperedTube(
      lashPts,
      (t) => (isMale ? 0.00105 : 0.0013) * (0.65 + Math.sin(t * Math.PI) * 0.45),
      12,
      6,
      true
    );
    group.add(new THREE.Mesh(lashGeo, lashMat));
  }

  return group;
}

/**
 * Builds sleek, natural, sculpted hair conforming cleanly to the MakeHuman skull
 * (zero boxy pompadours or rigid hanging tubes — soft feathered ends & natural strand flow).
 */
function buildRealisticHairRig(
  appearance: HumanAppearance,
  scalpGeo: THREE.BufferGeometry | null,
  textures: StudioPbrTextureSet,
  nativeHeight: number,
  isChild: boolean
): { hairGroup: THREE.Group; hairMat: THREE.MeshPhysicalMaterial; sharedScalpMesh: THREE.Mesh | null } {
  const hairGroup = new THREE.Group();
  const isMale = appearance.sex === 'male';
  const maxY = nativeHeight;

  const hairBase = new THREE.Color(appearance.hairHex);
  const sheenTint = hairBase.clone().lerp(new THREE.Color('#fff2e4'), 0.28);

  const hairMat = new THREE.MeshPhysicalMaterial({
    color: hairBase,
    map: textures.hairAlbedo,
    normalMap: textures.hairNormal,
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughnessMap: textures.hairRoughness,
    roughness: 0.66,
    metalness: 0.0,
    sheen: 0.42,
    sheenRoughness: 0.56,
    sheenColor: sheenTint,
    clearcoat: 0.03,
    clearcoatRoughness: 0.60,
    side: THREE.DoubleSide,
  });

  // 1. Exact skull-conformed MakeHuman anatomical scalp base (zero gaps, seamless natural hairline)
  let sharedScalpMesh: THREE.Mesh | null = null;
  if (scalpGeo) {
    sharedScalpMesh = new THREE.Mesh(scalpGeo, hairMat);
    sharedScalpMesh.castShadow = true;
    sharedScalpMesh.receiveShadow = true;
    hairGroup.add(sharedScalpMesh);
  }

  const texture = appearance.hairTexture;

  if (isMale) {
    const topY = maxY;
    if (texture === 'curly') {
      // Natural tapered close-cropped curly crown hugging the hairline
      const curlGeo = new THREE.IcosahedronGeometry(0.017, 2);
      const count = 44;
      for (let i = 0; i < count; i++) {
        const ring = i < 18 ? 0 : i < 34 ? 1 : 2;
        const frac = ring === 0 ? i / 18 : ring === 1 ? (i - 18) / 16 : (i - 34) / 10;
        const theta = frac * Math.PI * 2 + ring * 0.42;
        const rx = ring === 0 ? 0.072 : ring === 1 ? 0.056 : 0.030;
        const rz = ring === 0 ? 0.094 : ring === 1 ? 0.074 : 0.042;
        const y = ring === 0 ? topY - 0.054 : ring === 1 ? topY - 0.024 : topY + 0.002;
        const z = Math.cos(theta) * rz - 0.020;
        if (ring === 0 && z > 0.064) continue;
        const curl = new THREE.Mesh(curlGeo, hairMat);
        curl.position.set(
          Math.sin(theta) * rx + Math.sin(i * 17.3) * 0.004,
          y + Math.cos(i * 11.7) * 0.004,
          z
        );
        curl.scale.set(1.1, 0.82 + (i % 3) * 0.06, 1.05);
        curl.castShadow = true;
        hairGroup.add(curl);
      }
    } else {
      // Low-profile, sleek modern male haircut closely following the cranium contour
      const waveAmp = texture === 'wavy' ? 0.008 : 0.003;
      const numLocks = 11;
      for (let i = 0; i < numLocks; i++) {
        const u = i / (numLocks - 1);
        const xBase = -0.058 + u * 0.116;
        const crownArch = Math.sin(u * Math.PI) * (texture === 'wavy' ? 0.009 : 0.005);
        const sidePartShift = isChild ? 0.008 : 0.014;
        const pts = [
          new THREE.Vector3(xBase * 0.85, topY - 0.046 + crownArch * 0.3, -0.096),
          new THREE.Vector3(xBase * 0.92, topY - 0.003 + crownArch, -0.032),
          new THREE.Vector3((xBase + sidePartShift) * 0.92, topY - 0.008 + crownArch * 0.8, 0.026),
          new THREE.Vector3(
            (xBase + sidePartShift) * 0.86 + Math.sin(i * 1.5) * waveAmp,
            topY - 0.055 + Math.abs(u - 0.5) * 0.006,
            0.072 - Math.abs(u - 0.5) * 0.026
          ),
        ];
        const lockMesh = new THREE.Mesh(
          createTaperedTube(
            pts,
            (t) => (0.0095 + Math.sin(t * Math.PI) * 0.004) * (1 - Math.pow(t, 2.2) * 0.78),
            16,
            8,
            true
          ),
          hairMat
        );
        lockMesh.castShadow = true;
        hairGroup.add(lockMesh);
      }

      // Slim tapered sideburns hugging temples cleanly above ears
      for (const sign of [-1, 1] as const) {
        const sidePts = [
          new THREE.Vector3(sign * 0.068, topY - 0.044, -0.018),
          new THREE.Vector3(sign * 0.074, topY - 0.078, -0.006),
          new THREE.Vector3(sign * 0.071, topY - 0.114, 0.012),
        ];
        hairGroup.add(
          new THREE.Mesh(createTaperedTube(sidePts, (t) => 0.0075 * (1 - t * 0.72), 10, 8, true), hairMat)
        );
      }
    }
  } else {
    // Female natural layered hair: smooth sculpted back curtain tapering softly + feathered cheek/shoulder locks
    const topY = maxY;
    const drapeBottom = isChild ? topY - 0.25 : topY - 0.31;
    const waveMul = texture === 'curly' ? 1.35 : texture === 'wavy' ? 0.9 : 0.15;

    // Smoothly tapered rear hair sheet curving naturally down behind the neck & upper back
    const backSlices: LoftSlice[] = [
      { y: drapeBottom, rx: 0.048, rz: 0.014, oz: -0.092 },
      { y: drapeBottom + 0.055, rx: texture === 'curly' ? 0.104 : 0.090, rz: 0.036, oz: -0.084 },
      { y: topY - 0.155, rx: texture === 'curly' ? 0.102 : 0.092, rz: 0.054, oz: -0.064 },
      { y: topY - 0.085, rx: 0.082, rz: 0.068, oz: -0.040 },
      { y: topY - 0.028, rx: 0.066, rz: 0.064, oz: -0.018 },
    ];
    const backCurtain = new THREE.Mesh(createEllipticalLoft(backSlices, 30, 3), hairMat);
    backCurtain.castShadow = true;
    backCurtain.receiveShadow = true;
    hairGroup.add(backCurtain);

    // Feathered, naturally curved side & temple locks tapering to delicate pointed tips!
    for (const sign of [-1, 1] as const) {
      const layeredStrands: { pts: THREE.Vector3[]; baseR: number }[] = [
        // Soft parted fringe sweeping gently past temple & cheekbone (chin-length taper)
        {
          baseR: 0.013,
          pts: [
            new THREE.Vector3(sign * 0.008, topY + 0.007, 0.024),
            new THREE.Vector3(sign * 0.054, topY - 0.028, 0.056),
            new THREE.Vector3(sign * 0.078, topY - 0.096, 0.032 + 0.006 * waveMul),
            new THREE.Vector3(sign * 0.080, topY - 0.175, 0.002 - 0.006 * waveMul),
            new THREE.Vector3(sign * 0.084, topY - 0.235, -0.018),
          ],
        },
        // Mid-layered shoulder lock curving gently backward over collarbone/trapezius
        {
          baseR: 0.016,
          pts: [
            new THREE.Vector3(sign * 0.018, topY + 0.008, -0.006),
            new THREE.Vector3(sign * 0.068, topY - 0.036, 0.014),
            new THREE.Vector3(sign * 0.084, topY - 0.122, -0.016 + 0.009 * waveMul),
            new THREE.Vector3(sign * 0.094, topY - 0.210, -0.042 - 0.008 * waveMul),
            new THREE.Vector3(sign * 0.088, drapeBottom + 0.025, -0.062),
          ],
        },
        // Rear full-length cascading lock blending seamlessly into the back curtain
        {
          baseR: 0.017,
          pts: [
            new THREE.Vector3(sign * 0.026, topY + 0.004, -0.036),
            new THREE.Vector3(sign * 0.072, topY - 0.058, -0.038),
            new THREE.Vector3(sign * 0.088, topY - 0.150, -0.062 - 0.008 * waveMul),
            new THREE.Vector3(sign * 0.084, drapeBottom + 0.015, -0.080),
          ],
        },
      ];

      for (const strand of layeredStrands) {
        const lockMesh = new THREE.Mesh(
          createTaperedTube(
            strand.pts,
            (t) => strand.baseR * (0.72 + Math.sin(t * Math.PI * 0.85) * 0.35) * Math.max(0.12, 1 - Math.pow(t, 1.85)),
            22,
            10,
            true
          ),
          hairMat
        );
        lockMesh.castShadow = true;
        hairGroup.add(lockMesh);
      }
    }

    if (texture === 'curly') {
      const ringGeo = new THREE.IcosahedronGeometry(0.022, 2);
      for (let i = 0; i < 24; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        const row = Math.floor(i / 2);
        const y = topY - 0.05 - (row / 11) * 0.24;
        const spread = 0.076 + Math.sin((row / 11) * Math.PI) * 0.028;
        const z = -0.042 - (row % 3) * 0.024 + (row < 2 ? 0.035 : 0);
        const c = new THREE.Mesh(ringGeo, hairMat);
        c.position.set(side * (spread + Math.sin(i * 4.3) * 0.006), y, z);
        c.scale.set(1.0, 0.88, 1.0);
        c.castShadow = true;
        hairGroup.add(c);
      }
    }
  }

  return { hairGroup, hairMat, sharedScalpMesh };
}

/**
 * Builds a photorealistic human figure using the MakeHuman CC0 sculpted flesh mesh,
 * natural lip/cheek/orbital vertex shading, vivid unoccluded colored eyes in BOTH Male & Female sockets,
 * anatomically fitted eyebrows & lashes, and sleek dynamic hair matching Hair Color + Texture!
 */
export function buildHumanGlbCharacter(
  appearance: HumanAppearance,
  cached: CachedHumanAsset,
  textures: StudioPbrTextureSet,
  isChild = false
): AnimatedCharacterRig {
  const root = new THREE.Group();
  root.add(buildStudioPedestal(appearance.sex, isChild, isChild ? 0.39 : 0.46));

  const bodyRoot = new THREE.Group();
  root.add(bodyRoot);

  const targetMeters = isChild
    ? Math.max(1.16, Math.min(1.36, (appearance.heightCm / 172) * 1.28))
    : Math.max(1.46, Math.min(2.04, appearance.heightCm / 100));
  const baseScale = targetMeters / cached.nativeHeight;
  const marfanSlim = appearance.isMarfan ? 0.92 : 1.0;
  const marfanTall = appearance.isMarfan ? 1.04 : 1.0;
  bodyRoot.scale.set(baseScale * marfanSlim, baseScale * marfanTall, baseScale * marfanSlim);

  // Lifelike Humanitor Dermal Flesh Shader (warm realistic fair skin — never ghost-white!)
  const skinColor = new THREE.Color(appearance.skinHex);
  const hsl = { h: 0, s: 0, l: 0 };
  skinColor.getHSL(hsl);
  if (hsl.l > 0.68 && !appearance.isAlbino) {
    skinColor.lerp(new THREE.Color('#CE977A'), 0.34);
  }
  const dermalSheen = skinColor.clone().lerp(new THREE.Color('#DE987E'), 0.38);

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: skinColor,
    vertexColors: Boolean(cached.skinGeo.getAttribute('color')),
    map: textures.humanFleshAlbedo,
    normalMap: textures.humanFleshNormal,
    normalScale: new THREE.Vector2(0.18, 0.18),
    roughnessMap: textures.humanFleshRoughness,
    roughness: 0.72,
    metalness: 0.0,
    clearcoat: 0.02,
    clearcoatRoughness: 0.76,
    sheen: 0.18,
    sheenRoughness: 0.78,
    sheenColor: dermalSheen,
    side: THREE.FrontSide,
  });

  const fleshMesh = new THREE.Mesh(cached.skinGeo, skinMat);
  fleshMesh.castShadow = true;
  fleshMesh.receiveShadow = true;
  bodyRoot.add(fleshMesh);

  // Vividly Colorized Unoccluded Eyes in BOTH Male and Female open MakeHuman orbital sockets!
  const isMale = appearance.sex === 'male';
  const eyeX = isMale ? 0.0322 : 0.0308;
  const eyeY = isMale ? 1.5960 : 1.5150;
  const eyeZ = isMale ? 0.0536 : 0.0596;
  const eyeRadius = 0.0118;

  const eyeGroup = new THREE.Group();
  const leftEye = createVividHumanEye(appearance.eyeHex, eyeRadius);
  leftEye.position.set(eyeX, eyeY, eyeZ);
  const rightEye = createVividHumanEye(appearance.eyeHex, eyeRadius);
  rightEye.position.set(-eyeX, eyeY, eyeZ);
  eyeGroup.add(leftEye, rightEye);
  bodyRoot.add(eyeGroup);

  // Sculpted Realistic Hair + Anatomically Fitted Eyebrows & Eyelashes
  const { hairGroup, hairMat, sharedScalpMesh } = buildRealisticHairRig(
    appearance,
    cached.scalpGeo,
    textures,
    cached.nativeHeight,
    isChild
  );
  bodyRoot.add(hairGroup);
  bodyRoot.add(buildFacialHairAndLashes(appearance.sex, appearance.hairHex, hairMat));

  const baseScaleVec = bodyRoot.scale.clone();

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
    const sharedTextures = new Set<THREE.Texture>([
      textures.humanFleshAlbedo,
      textures.humanFleshNormal,
      textures.humanFleshRoughness,
      textures.hairAlbedo,
      textures.hairNormal,
      textures.hairRoughness,
    ]);
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
        if (obj !== fleshMesh && obj !== sharedScalpMesh && obj.geometry) {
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
