import * as THREE from 'three';
import type { AnimalAppearance, HumanAppearance, Sex } from '../types/genetics';
import { createAnimalCoatTexture } from './coatTextures';
import {
  buildSymmetricPair,
  createEllipticalLoft,
  createHorizontalLoft,
  createTaperedTube,
  evalBreathWave,
  getHumanProportions,
  type LoftSlice,
  type ZLoftSlice,
} from './geometryUtils';
import {
  createHumanSkinAlbedo,
  createRealisticAnimalEyeTexture,
  createRealisticIrisTexture,
  type StudioPbrTextureSet,
} from './studioTextures';

export interface AnimatedCharacterRig {
  root: THREE.Group;
  update: (elapsed: number, phaseOffset: number, excited: number) => void;
  dispose: () => void;
}

function disposeObject3D(root: THREE.Object3D, sharedTextures?: StudioPbrTextureSet): void {
  const sharedSet = new Set<THREE.Texture>(
    sharedTextures
      ? [
          sharedTextures.skinBump,
          sharedTextures.skinNormal,
          sharedTextures.skinRoughness,
          sharedTextures.furNormal,
          sharedTextures.furRoughness,
          sharedTextures.fabricNormal,
        ]
      : []
  );

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
          if (mat.map && !sharedSet.has(mat.map)) mat.map.dispose();
          if (mat.bumpMap && !sharedSet.has(mat.bumpMap)) mat.bumpMap.dispose();
          if (mat.normalMap && !sharedSet.has(mat.normalMap)) mat.normalMap.dispose();
          if (mat.roughnessMap && !sharedSet.has(mat.roughnessMap)) mat.roughnessMap.dispose();
        }
        mat.dispose();
      }
    }
  });
}

/**
 * Architectural Studio Measurement Pedestal matching Humanitor's clean calibration discs
 * (thin translucent disc + crisp concentric rings + 36 fine tick marks).
 */
export function buildStudioPedestal(sex: Sex, isOffspring: boolean, radius = 0.44): THREE.Group {
  const g = new THREE.Group();
  g.userData.skipAoPass = true;

  const accentHex = isOffspring ? '#1e6b52' : sex === 'male' ? '#2563eb' : '#db2777';

  const discGeo = new THREE.CircleGeometry(radius, 64);
  discGeo.rotateX(-Math.PI / 2);
  const disc = new THREE.Mesh(
    discGeo,
    new THREE.MeshBasicMaterial({ color: '#D2CCC0', transparent: true, opacity: 0.22 })
  );
  disc.position.y = 0.001;
  g.add(disc);

  const outerGeo = new THREE.RingGeometry(radius - 0.009, radius + 0.004, 72);
  outerGeo.rotateX(-Math.PI / 2);
  const outer = new THREE.Mesh(
    outerGeo,
    new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.62, side: THREE.DoubleSide })
  );
  outer.position.y = 0.003;
  g.add(outer);

  const innerGeo = new THREE.RingGeometry(radius * 0.68, radius * 0.695, 64);
  innerGeo.rotateX(-Math.PI / 2);
  const inner = new THREE.Mesh(
    innerGeo,
    new THREE.MeshBasicMaterial({ color: '#9C9488', transparent: true, opacity: 0.28, side: THREE.DoubleSide })
  );
  inner.position.y = 0.003;
  g.add(inner);

  const tickVerts: number[] = [];
  for (let i = 0; i < 36; i += 1) {
    const a = (i / 36) * Math.PI * 2;
    const major = i % 9 === 0;
    const r0 = major ? radius * 0.89 : radius * 0.93;
    const r1 = radius * 0.985;
    tickVerts.push(Math.cos(a) * r0, 0.0035, Math.sin(a) * r0);
    tickVerts.push(Math.cos(a) * r1, 0.0035, Math.sin(a) * r1);
  }
  const tickGeo = new THREE.BufferGeometry();
  tickGeo.setAttribute('position', new THREE.Float32BufferAttribute(tickVerts, 3));
  const ticks = new THREE.LineSegments(
    tickGeo,
    new THREE.LineBasicMaterial({ color: '#9C9488', transparent: true, opacity: 0.42 })
  );
  g.add(ticks);

  g.traverse((c) => {
    c.userData.skipAoPass = true;
  });
  return g;
}

/**
 * Realistic anatomical eyeball with fibrous radial iris map, glossy cornea clearcoat,
 * and dark pupil facing cleanly along +Z.
 */
export function createRealisticEyeball(irisHex: string, radius: number): THREE.Group {
  const eye = new THREE.Group();

  const sclera = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 20, 16),
    new THREE.MeshPhysicalMaterial({
      color: 0xe6dfd6,
      roughness: 0.16,
      clearcoat: 0.85,
      clearcoatRoughness: 0.08,
    })
  );
  eye.add(sclera);

  const irisTex = createRealisticIrisTexture(irisHex);
  const irisDisc = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.56, 24),
    new THREE.MeshPhysicalMaterial({
      map: irisTex,
      roughness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    })
  );
  irisDisc.position.z = radius * 0.86;
  eye.add(irisDisc);

  // Subtle curved transparent cornea dome catching studio softbox specular glints
  const cornea = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.58, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.45),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.04,
      transmission: 0.15,
      transparent: true,
      opacity: 0.24,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
    })
  );
  cornea.rotation.x = Math.PI / 2;
  cornea.position.z = radius * 0.56;
  eye.add(cornea);

  return eye;
}

/**
 * Anatomically realistic mammalian eye with dark orbital eyelid socket rim,
 * pigmented iris covering the visible aperture (no cartoonish white sclera ring),
 * and high-gloss wet corneal reflection.
 */
function createRealisticAnimalEye(irisHex: string, radius: number, felineSlit = false): THREE.Group {
  const eye = new THREE.Group();

  // Dark anatomical eyelid rim framing the orbit cleanly
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.94, radius * 0.22, 10, 22),
    new THREE.MeshStandardMaterial({ color: 0x161414, roughness: 0.52 })
  );
  rim.position.z = radius * 0.24;
  eye.add(rim);

  const eyeTex = createRealisticAnimalEyeTexture(irisHex, felineSlit);
  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.92, 20, 16),
    new THREE.MeshPhysicalMaterial({
      color: 0x141416,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    })
  );
  eye.add(globe);

  const iris = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.86, 24),
    new THREE.MeshPhysicalMaterial({
      map: eyeTex,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
    })
  );
  iris.position.z = radius * 0.78;
  eye.add(iris);

  return eye;
}

// =============================================================================
// 1. REALISTIC ANATOMICAL HUMAN 3D CHARACTER (HUMANITOR SCULPTING ENGINE)
// =============================================================================

export function buildHumanCharacter(
  appearance: HumanAppearance,
  textures: StudioPbrTextureSet,
  isChild = false
): AnimatedCharacterRig {
  const root = new THREE.Group();
  root.add(buildStudioPedestal(appearance.sex, isChild, isChild ? 0.39 : 0.46));

  const bodyRoot = new THREE.Group();
  root.add(bodyRoot);

  const props = getHumanProportions(appearance.sex, isChild);
  const isFemale = appearance.sex === 'female';

  // Biological stature scaling + Marfan slender habitus
  const heightScale = isChild
    ? Math.max(0.7, Math.min(0.84, (appearance.heightCm / 172) * 0.78))
    : Math.max(0.88, Math.min(1.14, appearance.heightCm / 172));
  const slimX = appearance.isMarfan ? 0.91 : 1.0;
  bodyRoot.scale.set(heightScale * slimX, heightScale * (appearance.isMarfan ? 1.05 : 1.0), heightScale * slimX);

  // Lifelike Human Dermis Material (PBR normal/roughness + warm subsurface sheen)
  const skinAlbedo = createHumanSkinAlbedo(appearance.skinHex, appearance.freckles);
  const baseSkinColor = new THREE.Color(appearance.skinHex);
  const sheenTint = baseSkinColor.clone().lerp(new THREE.Color('#ffd6c2'), 0.38);

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ffffff'),
    map: skinAlbedo,
    normalMap: textures.skinNormal,
    normalScale: new THREE.Vector2(0.22, 0.22),
    bumpMap: textures.skinBump,
    bumpScale: 0.001,
    roughnessMap: textures.skinRoughness,
    roughness: 0.62,
    metalness: 0.0,
    sheen: 0.26,
    sheenRoughness: 0.66,
    sheenColor: sheenTint,
    clearcoat: 0.04,
    clearcoatRoughness: 0.58,
  });

  const lipTint = baseSkinColor.clone().lerp(new THREE.Color('#a34e48'), 0.6);
  const lipMat = new THREE.MeshPhysicalMaterial({
    color: lipTint,
    roughness: 0.36,
    sheen: 0.28,
    sheenColor: new THREE.Color('#e8a296'),
    clearcoat: 0.22,
    clearcoatRoughness: 0.38,
  });

  const shadeColor = baseSkinColor.clone().multiplyScalar(0.68);
  const shadeMat = new THREE.MeshStandardMaterial({ color: shadeColor, roughness: 0.76 });

  const hairBase = new THREE.Color(appearance.hairHex);
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: hairBase,
    roughness: 0.54,
    metalness: 0.04,
    sheen: 0.58,
    sheenRoughness: 0.44,
    sheenColor: hairBase.clone().lerp(new THREE.Color('#ffffff'), 0.28),
  });

  const lashMat = new THREE.MeshStandardMaterial({ color: 0x241b17, roughness: 0.72 });

  // Tasteful minimalist editorial studio athletic formwear (fits seamlessly onto anatomical torso/hips)
  const topColor = isChild ? '#265c52' : isFemale ? '#6e3b52' : '#2b4263';
  const bottomColor = '#28303d';
  const topFabricMat = new THREE.MeshPhysicalMaterial({
    color: topColor,
    normalMap: textures.fabricNormal,
    normalScale: new THREE.Vector2(0.18, 0.18),
    roughness: 0.78,
    sheen: 0.35,
    sheenRoughness: 0.72,
  });
  const bottomFabricMat = new THREE.MeshPhysicalMaterial({
    color: bottomColor,
    normalMap: textures.fabricNormal,
    normalScale: new THREE.Vector2(0.18, 0.18),
    roughness: 0.82,
    sheen: 0.24,
  });

  // -------------------------------------------------------------------------
  // HEAD, NECK & REALISTIC FACIAL ANATOMY (adapted from Humanitor buildSkin)
  // -------------------------------------------------------------------------
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.46, -0.006);

  const headNeckGroup = new THREE.Group();
  headNeckGroup.position.set(0, -1.46, 0.006);
  headPivot.add(headNeckGroup);

  const jaw = props.jawScale;
  const nr = props.neckRadius;
  const hasCleft = appearance.cleftChin;
  const hasDimples = appearance.dimples;

  const headSlices: LoftSlice[] = [
    { y: 1.418, rx: props.shoulderHalfW * 0.56, rz: props.chestD * 0.68, oz: -0.008 },
    {
      y: 1.462,
      rx: nr * 1.18,
      rz: nr * 1.06,
      oz: -0.008,
      shape: (a) => {
        const s = Math.sin(a);
        const c = Math.cos(a);
        const scm = s > 0.12 ? Math.exp(-Math.pow((Math.abs(c) - 0.44) / 0.26, 2)) * 0.06 : 0;
        const notch = s > 0.85 ? -0.055 : 0;
        return { sx: 1, sz: 1 + scm + notch };
      },
    },
    {
      y: 1.522,
      rx: nr * 0.98,
      rz: nr * 0.99,
      oz: -0.004,
      shape: (a) => ({ sx: 1, sz: 1 + (!isFemale && !isChild && Math.sin(a) > 0.86 ? 0.06 : 0) }),
    },
    {
      y: 1.552,
      rx: 0.048 * jaw,
      rz: 0.066,
      oz: 0.012,
      shape: (a) => ({ sx: Math.sin(a) > 0 ? 0.88 : 1.0, sz: Math.sin(a) > 0.46 ? 1.1 : 0.93 }),
    },
    {
      y: 1.573,
      rx: 0.06 * jaw,
      rz: 0.081,
      oz: 0.012,
      shape: (a) => {
        const s = Math.sin(a);
        const c = Math.cos(a);
        const chin = s > 0.84 ? 0.08 : 0;
        const cleft = hasCleft && s > 0.88 ? -0.055 * Math.exp(-Math.pow(c / 0.1, 2)) : 0;
        const jawCorner = s > -0.35 && s < 0.2 ? (isFemale || isChild ? 0.02 : 0.065) * Math.abs(c) : 0;
        return { sx: 1 + jawCorner, sz: 1 + chin + cleft };
      },
    },
    {
      y: 1.601,
      rx: 0.069 * jaw,
      rz: 0.086,
      oz: 0.009,
      shape: (a) => {
        const s = Math.sin(a);
        const c = Math.cos(a);
        const muzzle = s > 0.52 ? 0.06 * s * s : 0;
        const cheekHollow = s > 0.08 && s < 0.62 ? -0.042 * Math.exp(-Math.pow((Math.abs(c) - 0.7) / 0.24, 2)) : 0;
        const dimpleIndent = hasDimples && s > 0.5 ? -0.045 * Math.exp(-Math.pow((Math.abs(c) - 0.45) / 0.09, 2)) : 0;
        return { sx: 1 + cheekHollow, sz: 1 + muzzle + dimpleIndent };
      },
    },
    {
      y: 1.629,
      rx: 0.076,
      rz: 0.091,
      oz: 0.005,
      shape: (a) => {
        const s = Math.sin(a);
        const c = Math.cos(a);
        const zygo = s > 0.14 && s < 0.78 ? 0.052 * Math.exp(-Math.pow((Math.abs(c) - 0.76) / 0.24, 2)) : 0;
        const noseBase = s > 0.88 ? 0.052 : 0;
        return { sx: 1 + zygo, sz: 1 + noseBase };
      },
    },
    {
      y: 1.648,
      rx: 0.077,
      rz: 0.092,
      oz: 0.001,
      shape: (a) => {
        const s = Math.sin(a);
        const c = Math.cos(a);
        const eyeSocket = s > 0.42 ? -0.175 * Math.exp(-Math.pow((Math.abs(c) - 0.36) / 0.16, 2)) : 0;
        const noseBridge = s > 0.93 ? 0.06 : 0;
        return { sx: 1, sz: 1 + eyeSocket + noseBridge };
      },
    },
    {
      y: 1.669,
      rx: 0.077,
      rz: 0.095,
      oz: 0.002,
      shape: (a) => {
        const s = Math.sin(a);
        const c = Math.cos(a);
        const brow = s > 0.6 ? (isFemale || isChild ? 0.022 : 0.052) * s * s : 0;
        const temple = s > 0.1 && s < 0.55 ? -0.02 * Math.abs(c) : 0;
        return { sx: 1 + temple, sz: 1 + brow };
      },
    },
    {
      y: 1.705,
      rx: 0.078,
      rz: 0.097,
      oz: -0.004,
      shape: (a) => ({ sx: 1, sz: Math.sin(a) < -0.2 ? 1.04 : 0.98 }),
    },
    { y: 1.743, rx: 0.066, rz: 0.084, oz: -0.008 },
    { y: 1.771, rx: 0.031, rz: 0.041, oz: -0.01 },
    { y: 1.781, rx: 0.002, rz: 0.002, oz: -0.01 },
  ];

  const headMesh = new THREE.Mesh(createEllipticalLoft(headSlices, 44, 3), skinMat);
  headMesh.castShadow = true;
  headNeckGroup.add(headMesh);

  // Sculpted Realistic Nose
  const noseBridgePts = [
    new THREE.Vector3(0, 1.658, 0.091),
    new THREE.Vector3(0, 1.644, 0.1),
    new THREE.Vector3(0, 1.629, 0.109),
    new THREE.Vector3(0, 1.622, 0.101),
  ];
  headNeckGroup.add(
    new THREE.Mesh(
      createTaperedTube(noseBridgePts, (t) => (isFemale ? 0.0058 : 0.0068) + Math.sin(t * Math.PI) * 0.0022, 14, 10, true),
      skinMat
    )
  );
  const noseTipGeo = new THREE.SphereGeometry(isFemale ? 0.0074 : 0.0084, 14, 10);
  noseTipGeo.scale(1.06, 0.86, 0.94);
  const noseTip = new THREE.Mesh(noseTipGeo, skinMat);
  noseTip.position.set(0, 1.6272, 0.108);
  headNeckGroup.add(noseTip);

  headNeckGroup.add(
    buildSymmetricPair((sign) => {
      const g = new THREE.Group();
      const alaGeo = new THREE.SphereGeometry(isFemale ? 0.0058 : 0.0068, 10, 8);
      alaGeo.scale(0.86, 0.8, 1.12);
      const ala = new THREE.Mesh(alaGeo, skinMat);
      ala.position.set(sign * (isFemale ? 0.0082 : 0.0094), 1.6242, 0.101);
      g.add(ala);
      const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.0021, 8, 6), shadeMat);
      nostril.scale.set(0.95, 0.36, 1.25);
      nostril.position.set(sign * 0.0052, 1.621, 0.1025);
      g.add(nostril);
      return g;
    })
  );

  // Sculpted Realistic Lips
  const lipW = isFemale ? 0.022 : 0.024;
  const upperLipPts = [
    new THREE.Vector3(-lipW, 1.5995, 0.095),
    new THREE.Vector3(-lipW * 0.44, 1.6034, 0.103),
    new THREE.Vector3(0, 1.6018, 0.1052),
    new THREE.Vector3(lipW * 0.44, 1.6034, 0.103),
    new THREE.Vector3(lipW, 1.5995, 0.095),
  ];
  headNeckGroup.add(
    new THREE.Mesh(createTaperedTube(upperLipPts, (t) => (isFemale ? 0.004 : 0.0036) * Math.sin(t * Math.PI) + 0.0012, 16, 8, true), lipMat)
  );
  const lowerLipPts = [
    new THREE.Vector3(-lipW * 0.88, 1.5982, 0.095),
    new THREE.Vector3(-lipW * 0.42, 1.594, 0.1032),
    new THREE.Vector3(0, 1.593, 0.1052),
    new THREE.Vector3(lipW * 0.42, 1.594, 0.1032),
    new THREE.Vector3(lipW * 0.88, 1.5982, 0.095),
  ];
  headNeckGroup.add(
    new THREE.Mesh(createTaperedTube(lowerLipPts, (t) => (isFemale ? 0.0046 : 0.0042) * Math.sin(t * Math.PI) + 0.0012, 16, 8, true), lipMat)
  );

  // Realistic Eyes + Fibrous Iris + Blinking Eyelids + Sculpted Brows
  const buildEyeSocket = (sign: -1 | 1) => {
    const eyeCenter = new THREE.Vector3(sign * 0.0265, 1.646, 0.0785);
    const eyeSurfaceGroup = new THREE.Group();

    const eyeball = createRealisticEyeball(appearance.eyeHex, 0.0114);
    eyeball.position.copy(eyeCenter);
    eyeSurfaceGroup.add(eyeball);

    const upperLidPivot = new THREE.Group();
    upperLidPivot.position.copy(eyeCenter);

    const upperLidGeo = new THREE.SphereGeometry(0.013, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.46);
    upperLidGeo.scale(1.14, 0.94, 1.04);
    const upperLidMesh = new THREE.Mesh(upperLidGeo, skinMat);
    upperLidMesh.rotation.x = -0.34;
    upperLidPivot.add(upperLidMesh);

    const lashPts = [
      new THREE.Vector3(-0.0108, 0.001, 0.0094),
      new THREE.Vector3(0, 0.0042, 0.0132),
      new THREE.Vector3(0.0108, 0.0012, 0.0094),
    ];
    upperLidPivot.add(new THREE.Mesh(createTaperedTube(lashPts, 0.00065, 10, 6, true), lashMat));
    eyeSurfaceGroup.add(upperLidPivot);

    const lowerLidPts = [
      new THREE.Vector3(eyeCenter.x - 0.0116, eyeCenter.y - 0.0022, eyeCenter.z + 0.008),
      new THREE.Vector3(eyeCenter.x, eyeCenter.y - 0.0062, eyeCenter.z + 0.0124),
      new THREE.Vector3(eyeCenter.x + 0.0116, eyeCenter.y - 0.002, eyeCenter.z + 0.008),
    ];
    eyeSurfaceGroup.add(
      new THREE.Mesh(createTaperedTube(lowerLidPts, (t) => 0.0021 + Math.sin(t * Math.PI) * 0.0009, 10, 8, true), skinMat)
    );

    const browY = isFemale ? 1.6648 : 1.6625;
    const browPts = [
      new THREE.Vector3(sign * 0.011, browY - 0.001, 0.0942),
      new THREE.Vector3(sign * 0.026, browY + (isFemale ? 0.0032 : 0.0016), 0.0928),
      new THREE.Vector3(sign * 0.042, browY + (isFemale ? 0.002 : 0.0005), 0.0842),
      new THREE.Vector3(sign * 0.051, browY - 0.0026, 0.0732),
    ];
    eyeSurfaceGroup.add(
      new THREE.Mesh(
        createTaperedTube(browPts, (t) => (isFemale ? 0.0019 : 0.0028) * (1 - t * 0.44) + Math.sin(t * Math.PI) * 0.0007, 12, 8, true),
        hairMat
      )
    );

    return { group: eyeSurfaceGroup, upperLidPivot };
  };

  const leftEye = buildEyeSocket(1);
  const rightEye = buildEyeSocket(-1);
  headNeckGroup.add(leftEye.group, rightEye.group);

  // Sculpted Ears
  headNeckGroup.add(
    buildSymmetricPair((sign) => {
      const earG = new THREE.Group();
      earG.position.set(sign * 0.077, 1.638, -0.006);
      earG.rotation.y = sign * 0.24;
      earG.rotation.z = sign * -0.1;
      const helixPts = [
        new THREE.Vector3(0, 0.008, 0.009),
        new THREE.Vector3(sign * 0.003, 0.021, 0.004),
        new THREE.Vector3(sign * 0.006, 0.019, -0.009),
        new THREE.Vector3(sign * 0.005, 0.002, -0.013),
        new THREE.Vector3(sign * 0.002, -0.014, -0.008),
        new THREE.Vector3(0, -0.02, 0.002),
      ];
      earG.add(new THREE.Mesh(createTaperedTube(helixPts, (t) => 0.0034 + Math.sin(t * Math.PI) * 0.0013, 14, 8, true), skinMat));
      const concha = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), skinMat);
      concha.scale.set(0.32, 1.36, 0.78);
      concha.position.set(sign * 0.001, 0.001, -0.003);
      earG.add(concha);
      return earG;
    })
  );

  // Sculpted Realistic Hair (Straight / Wavy / Curly)
  const hairGroup = new THREE.Group();
  const hairSlices: LoftSlice[] = [
    {
      y: 1.615,
      rx: 0.072,
      rz: 0.091,
      oz: -0.024,
      shape: (a) => ({ sx: Math.sin(a) < -0.05 ? 1.04 : 0.78, sz: Math.sin(a) < -0.1 ? 1.08 : 0.34 }),
    },
    {
      y: 1.696,
      rx: isFemale ? 0.085 : 0.083,
      rz: 0.102,
      oz: -0.011,
      shape: (a) => ({ sx: 1.03, sz: Math.sin(a) > 0.42 ? 0.9 : 1.06 }),
    },
    { y: 1.75, rx: isFemale ? 0.078 : 0.075, rz: 0.095, oz: -0.01 },
    { y: 1.78, rx: 0.04, rz: 0.052, oz: -0.011 },
    { y: 1.792, rx: 0.004, rz: 0.004, oz: -0.011 },
  ];
  const crownHair = new THREE.Mesh(createEllipticalLoft(hairSlices, 36, 3), hairMat);
  crownHair.castShadow = true;
  hairGroup.add(crownHair);

  if (appearance.hairTexture === 'curly') {
    const curlGeo = new THREE.SphereGeometry(0.024, 10, 8);
    const total = isFemale ? 34 : 22;
    for (let i = 0; i < total; i++) {
      const theta = (i / total) * Math.PI * 2;
      const tier = i % 3;
      const y = isFemale ? 1.59 + tier * 0.075 : 1.71 + tier * 0.032;
      const rad = isFemale ? 0.088 - tier * 0.008 : 0.076 - tier * 0.01;
      const z = Math.cos(theta) * rad - 0.012;
      if (z > 0.048 && y < 1.715) continue;
      const curl = new THREE.Mesh(curlGeo, hairMat);
      curl.position.set(Math.sin(theta) * rad, y, z);
      curl.scale.set(1.1, 0.95, 1.05);
      hairGroup.add(curl);
    }
  } else if (isFemale) {
    // Graceful sculpted shoulder-length waves or sleek straight locks
    const drapeSlices: LoftSlice[] = [
      { y: 1.46, rx: 0.082, rz: 0.056, oz: -0.074 },
      { y: 1.56, rx: 0.092, rz: 0.068, oz: -0.062 },
      { y: 1.65, rx: 0.089, rz: 0.076, oz: -0.044 },
      { y: 1.71, rx: 0.082, rz: 0.082, oz: -0.024 },
    ];
    const backLocks = new THREE.Mesh(createEllipticalLoft(drapeSlices, 28, 3), hairMat);
    backLocks.castShadow = true;
    hairGroup.add(backLocks);

    for (const sign of [-1, 1] as const) {
      const lockPts = [
        new THREE.Vector3(sign * 0.068, 1.70, 0.01),
        new THREE.Vector3(sign * 0.084, 1.61, appearance.hairTexture === 'wavy' ? 0.016 : 0.004),
        new THREE.Vector3(sign * 0.086, 1.52, appearance.hairTexture === 'wavy' ? -0.008 : 0.006),
        new THREE.Vector3(sign * 0.078, 1.45, 0.014),
      ];
      hairGroup.add(new THREE.Mesh(createTaperedTube(lockPts, (t) => 0.018 * (1 - t * 0.35), 14, 10, true), hairMat));
    }
  } else if (appearance.hairTexture === 'wavy') {
    const waveCrest = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), hairMat);
    waveCrest.scale.set(1.22, 0.56, 1.15);
    waveCrest.position.set(0.008, 1.77, 0.016);
    hairGroup.add(waveCrest);
  }
  headNeckGroup.add(hairGroup);
  bodyRoot.add(headPivot);

  // -------------------------------------------------------------------------
  // SEAMLESS ANATOMICAL TORSO + TAILORED STUDIO FORMWEAR
  // -------------------------------------------------------------------------
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 1.15, 0);
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, -1.15, 0);
  torsoPivot.add(torsoGroup);

  const torsoSlices: LoftSlice[] = [
    { y: 0.77, rx: props.hipW * 0.5, rz: props.hipD * 0.68, oz: -0.004 },
    {
      y: 0.84,
      rx: props.hipW * (isFemale ? 0.89 : 0.93),
      rz: props.hipD * 0.95,
      oz: -0.01,
      shape: (a) => {
        const s = Math.sin(a);
        const c = Math.cos(a);
        if (s < -0.2) {
          const glutePeak = Math.exp(-Math.pow((Math.abs(c) - 0.44) / 0.36, 2));
          const cleft = -0.065 * Math.exp(-Math.pow(c / 0.14, 2));
          return { sx: 1, sz: 1 + (isFemale ? 0.2 : 0.14) * glutePeak + cleft };
        }
        return { sx: 1, sz: 0.94 };
      },
    },
    { y: 0.92, rx: props.hipW * (isFemale ? 0.91 : 0.95), rz: props.hipD * 0.9, oz: -0.004 },
    { y: 1.032, rx: props.waistW, rz: props.waistD, oz: 0.002 },
    { y: 1.168, rx: props.chestW * 0.91, rz: props.chestD * 0.93, oz: 0.003 },
    {
      y: 1.292,
      rx: props.chestW * 1.03,
      rz: props.chestD * 1.02,
      oz: 0.002,
      shape: (a) => {
        const s = Math.sin(a);
        const c = Math.cos(a);
        if (s > 0.12) {
          const lat = Math.exp(-Math.pow((Math.abs(c) - 0.48) / 0.3, 2));
          const dip = -0.045 * Math.exp(-Math.pow(c / 0.13, 2));
          return { sx: 1, sz: 1 + (isFemale && !isChild ? 0.44 : 0.16) * lat * s + dip };
        }
        return { sx: 1, sz: 1 };
      },
    },
    { y: 1.376, rx: props.shoulderHalfW * 0.98, rz: props.chestD * 0.85, oz: -0.005 },
    { y: 1.422, rx: props.shoulderHalfW * 0.72, rz: props.chestD * 0.66, oz: -0.007 },
    { y: 1.464, rx: nr * 1.24, rz: nr * 1.08, oz: -0.008 },
    { y: 1.498, rx: nr * 0.99, rz: nr * 0.99, oz: -0.006 },
  ];
  const torsoMesh = new THREE.Mesh(createEllipticalLoft(torsoSlices, 48, 3), skinMat);
  torsoMesh.castShadow = true;
  torsoGroup.add(torsoMesh);

  // Fitted Studio Top (clean 9mm clearance over anatomical torso — zero Z-fighting)
  const topSlices: LoftSlice[] = [
    { y: 0.95, rx: props.hipW * 0.89 + 0.009, rz: props.hipD * 0.91 + 0.009, oz: -0.003 },
    { y: 1.032, rx: props.waistW + 0.01, rz: props.waistD + 0.01, oz: 0.002 },
    { y: 1.168, rx: props.chestW * 0.91 + 0.01, rz: props.chestD * 0.93 + 0.01, oz: 0.003 },
    {
      y: 1.292,
      rx: props.chestW * 1.03 + 0.01,
      rz: props.chestD * 1.02 + 0.01,
      oz: 0.002,
      shape: (a) => {
        const s = Math.sin(a);
        const c = Math.cos(a);
        if (s > 0.12) {
          const lat = Math.exp(-Math.pow((Math.abs(c) - 0.48) / 0.3, 2));
          return { sx: 1, sz: 1 + (isFemale && !isChild ? 0.42 : 0.15) * lat * s };
        }
        return { sx: 1, sz: 1 };
      },
    },
    { y: 1.38, rx: props.shoulderHalfW * 0.99 + 0.009, rz: props.chestD * 0.86 + 0.009, oz: -0.005 },
    { y: 1.425, rx: props.shoulderHalfW * 0.67 + 0.007, rz: props.chestD * 0.67 + 0.007, oz: -0.007 },
  ];
  const topMesh = new THREE.Mesh(createEllipticalLoft(topSlices, 40, 3), topFabricMat);
  topMesh.castShadow = true;
  torsoGroup.add(topMesh);

  // Fitted Studio Shorts/Pelvis layer (clean clearance)
  const shortsSlices: LoftSlice[] = [
    { y: 0.768, rx: props.hipW * 0.58 + 0.007, rz: props.hipD * 0.74 + 0.007, oz: -0.004 },
    { y: 0.84, rx: props.hipW * (isFemale ? 0.92 : 0.95) + 0.01, rz: props.hipD * 0.99 + 0.01, oz: -0.01 },
    { y: 0.955, rx: props.hipW * 0.9 + 0.008, rz: props.hipD * 0.91 + 0.008, oz: -0.003 },
  ];
  torsoGroup.add(new THREE.Mesh(createEllipticalLoft(shortsSlices, 36, 2), bottomFabricMat));

  bodyRoot.add(torsoPivot);

  // -------------------------------------------------------------------------
  // SEAMLESS ARMS, 5-FINGERED HANDS & SCULPTED LEGS/FEET
  // -------------------------------------------------------------------------
  const buildArm = (sign: -1 | 1): THREE.Group => {
    const sx = sign * props.shoulderHalfW;
    const ar = props.armRadius;
    const armPivot = new THREE.Group();
    armPivot.position.set(sx, 1.384, -0.006);
    const armGroup = new THREE.Group();
    armGroup.position.set(-sx, -1.384, 0.006);
    armPivot.add(armGroup);

    const armCurve = [
      new THREE.Vector3(sx - sign * 0.052, 1.368, -0.008),
      new THREE.Vector3(sx - sign * 0.006, 1.362, -0.008),
      new THREE.Vector3(sx + sign * 0.022, 1.32, -0.008),
      new THREE.Vector3(sx + sign * 0.042, 1.236, -0.008),
      new THREE.Vector3(sx + sign * 0.064, 1.112, -0.006),
      new THREE.Vector3(sx + sign * 0.088, 0.985, 0.006),
      new THREE.Vector3(sx + sign * 0.106, 0.855, 0.02),
      new THREE.Vector3(sx + sign * 0.112, 0.824, 0.025),
    ];
    const armMesh = new THREE.Mesh(
      createTaperedTube(
        armCurve,
        (t) => {
          if (t < 0.16) return ar * (1.2 + Math.sin((t / 0.16) * Math.PI * 0.5) * 0.12);
          if (t < 0.3) return ar * (1.32 - ((t - 0.16) / 0.14) * 0.22);
          if (t < 0.54) return ar * (1.1 - ((t - 0.3) / 0.24) * 0.18);
          if (t < 0.72) return ar * (0.92 + Math.sin(((t - 0.54) / 0.18) * Math.PI) * 0.05 - (t - 0.54) * 0.3);
          return ar * Math.max(0.54, 0.86 - (t - 0.72) * 1.0);
        },
        36,
        18,
        true
      ),
      skinMat
    );
    armMesh.castShadow = true;
    armGroup.add(armMesh);

    // Short fitted studio sleeve over upper arm (generous +9mm clearance to prevent Z-fighting)
    const sleeveMesh = new THREE.Mesh(
      createTaperedTube(armCurve.slice(0, 4), (t) => ar * (1.42 - t * 0.14) + 0.008, 18, 18, true),
      topFabricMat
    );
    sleeveMesh.castShadow = true;
    armGroup.add(sleeveMesh);

    // Anatomical Hand & Fingers
    const handRoot = new THREE.Group();
    handRoot.position.set(sx + sign * 0.112, 0.838, 0.024);
    handRoot.rotation.y = sign * -0.56;
    handRoot.rotation.z = sign * 0.14;
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.027, 14, 10), skinMat);
    palm.scale.set(1.16, 1.38, 0.46);
    palm.position.set(0, -0.022, 0);
    handRoot.add(palm);

    const fingerSpecs = [
      { x: 0.021, len: 0.062, r: 0.0056, splay: 0.16, curl: 0.1 },
      { x: 0.007, len: 0.07, r: 0.0059, splay: 0.04, curl: 0.13 },
      { x: -0.007, len: 0.064, r: 0.0055, splay: -0.06, curl: 0.16 },
      { x: -0.02, len: 0.05, r: 0.0048, splay: -0.17, curl: 0.19 },
    ];
    for (const f of fingerSpecs) {
      const fx = sign * f.x;
      const sxOut = sign * f.splay * f.len;
      handRoot.add(
        new THREE.Mesh(
          createTaperedTube(
            [
              new THREE.Vector3(fx, -0.048, 0.001),
              new THREE.Vector3(fx + sxOut * 0.55, -0.048 - f.len * 0.54, f.curl * 0.026),
              new THREE.Vector3(fx + sxOut, -0.048 - f.len, f.curl * 0.068),
            ],
            (t) => f.r * (1 - t * 0.28),
            8,
            6,
            true
          ),
          skinMat
        )
      );
    }
    handRoot.add(
      new THREE.Mesh(
        createTaperedTube(
          [
            new THREE.Vector3(sign * 0.018, -0.018, 0.006),
            new THREE.Vector3(sign * 0.036, -0.036, 0.014),
            new THREE.Vector3(sign * 0.046, -0.054, 0.02),
          ],
          (t) => 0.007 * (1 - t * 0.24),
          8,
          6,
          true
        ),
        skinMat
      )
    );
    armGroup.add(handRoot);
    return armPivot;
  };

  const rightArmPivot = buildArm(-1);
  const leftArmPivot = buildArm(1);
  bodyRoot.add(rightArmPivot, leftArmPivot);

  // Seamless Sculpted Legs & Arched Feet
  bodyRoot.add(
    buildSymmetricPair((sign) => {
      const legGroup = new THREE.Group();
      const tx = sign * props.thighSpacing;
      const tr = props.thighRadius;

      const legSlices: LoftSlice[] = [
        { y: 0.068, rx: tr * 0.44, rz: tr * 0.49, ox: tx * 0.95, oz: -0.005 },
        { y: 0.16, rx: tr * 0.52, rz: tr * 0.58, ox: tx * 0.96, oz: -0.01 },
        { y: 0.308, rx: tr * 0.74, rz: tr * 0.81, ox: tx * 0.97, oz: -0.015 },
        { y: 0.464, rx: tr * 0.66, rz: tr * 0.72, ox: tx * 0.98, oz: 0.004 },
        { y: 0.555, rx: tr * 0.85, rz: tr * 0.91, ox: tx * 1.01, oz: 0.006 },
        { y: 0.67, rx: tr * 1.02, rz: tr * 1.06, ox: tx * 1.02, oz: 0.003 },
        { y: 0.79, rx: tr * 1.14, rz: tr * 1.12, ox: tx * 0.95, oz: -0.002 },
        { y: 0.864, rx: tr * 1.1, rz: tr * 1.06, ox: tx * 0.82, oz: -0.006 },
        { y: 0.916, rx: tr * 0.86, rz: tr * 0.84, ox: tx * 0.58, oz: -0.008 },
      ];
      const legMesh = new THREE.Mesh(createEllipticalLoft(legSlices, 30, 3), skinMat);
      legMesh.castShadow = true;
      legGroup.add(legMesh);

      // Fitted studio thigh cuff blending seamlessly with shorts (+8mm clearance)
      const cuffSlices: LoftSlice[] = [
        { y: 0.64, rx: tr * 1.02 + 0.008, rz: tr * 1.06 + 0.008, ox: tx * 1.01, oz: 0.003 },
        { y: 0.79, rx: tr * 1.16 + 0.008, rz: tr * 1.14 + 0.008, ox: tx * 0.95, oz: -0.002 },
        { y: 0.87, rx: tr * 1.12 + 0.008, rz: tr * 1.08 + 0.008, ox: tx * 0.82, oz: -0.006 },
      ];
      legGroup.add(new THREE.Mesh(createEllipticalLoft(cuffSlices, 24, 2), bottomFabricMat));

      const footPivot = new THREE.Group();
      footPivot.position.set(tx * 0.95, 0, 0);
      footPivot.rotation.y = sign * 0.1;
      const footGeo = createTaperedTube(
        [
          new THREE.Vector3(0, 0.044, -0.036),
          new THREE.Vector3(0, 0.04, 0.016),
          new THREE.Vector3(0, 0.029, 0.082),
          new THREE.Vector3(sign * 0.004, 0.021, 0.118),
        ],
        (t) => (t < 0.25 ? 0.026 : t < 0.78 ? 0.029 + (t - 0.25) * 0.011 : 0.035 * (1 - (t - 0.78) * 1.1)),
        14,
        12,
        true
      );
      footGeo.scale(1.06, 0.68, 1.0);
      const foot = new THREE.Mesh(footGeo, skinMat);
      foot.position.y = 0.008;
      foot.castShadow = true;
      footPivot.add(foot);
      legGroup.add(footPivot);
      return legGroup;
    })
  );

  // Physiological breathing + periodic natural blinking + gentle head drift
  let nextBlink = 2.2 + (isChild ? 0.9 : isFemale ? 0.4 : 0);
  const update = (elapsed: number, phaseOffset: number, excited: number) => {
    const t = elapsed + phaseOffset;
    const breath = evalBreathWave(t * 0.24);
    torsoPivot.scale.set(1 + breath * 0.012, 1 + breath * 0.008, 1 + breath * 0.018);
    torsoPivot.position.y = 1.15 + breath * 0.004 + excited * Math.abs(Math.sin(t * 7)) * 0.025;
    headPivot.rotation.y = Math.sin(t * 0.52) * 0.08;
    headPivot.rotation.z = Math.sin(t * 0.36) * 0.025;
    leftArmPivot.rotation.z = breath * 0.022;
    rightArmPivot.rotation.z = -breath * 0.022;

    // Periodic natural blink (~0.24s)
    const blinkWindow = elapsed - nextBlink;
    let blinkAmt = 0;
    if (blinkWindow >= 0 && blinkWindow < 0.24) {
      blinkAmt = Math.sin((blinkWindow / 0.24) * Math.PI);
    } else if (blinkWindow >= 0.24) {
      nextBlink = elapsed + 3.4 + ((phaseOffset * 1.7) % 1.8);
    }
    const lidRot = blinkAmt * 0.72;
    leftEye.upperLidPivot.rotation.x = lidRot;
    rightEye.upperLidPivot.rotation.x = lidRot;
  };

  return { root, update, dispose: () => disposeObject3D(root, textures) };
}

// =============================================================================
// 2. REALISTIC ANATOMICAL ANIMAL 3D CHARACTERS (CAT · DOG · RABBIT · HORSE)
// =============================================================================

function createAnimalFurMaterials(
  appearance: AnimalAppearance,
  textures: StudioPbrTextureSet
): { coatMat: THREE.MeshPhysicalMaterial; pointMat: THREE.MeshPhysicalMaterial } {
  const coatTex = createAnimalCoatTexture(appearance);
  const baseRough = appearance.coatLength === 'rex' ? 0.88 : appearance.coatLength === 'long' ? 0.76 : 0.64;
  const sheenTint = new THREE.Color(appearance.primaryHex).lerp(new THREE.Color('#ffffff'), 0.35);

  const coatMat = new THREE.MeshPhysicalMaterial({
    map: coatTex,
    normalMap: textures.furNormal,
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughnessMap: textures.furRoughness,
    roughness: Math.min(0.92, baseRough + 0.08),
    metalness: 0.0,
    sheen: appearance.coatLength === 'long' ? 0.32 : 0.22,
    sheenRoughness: 0.76,
    sheenColor: sheenTint,
  });

  const pointColor =
    appearance.pattern === 'colorpoint' || appearance.pattern === 'himalayan' || appearance.pattern === 'bay'
      ? appearance.secondaryHex
      : appearance.primaryHex;
  const pointMat = new THREE.MeshPhysicalMaterial({
    color: pointColor,
    normalMap: textures.furNormal,
    normalScale: new THREE.Vector2(0.22, 0.22),
    roughnessMap: textures.furRoughness,
    roughness: Math.min(0.92, baseRough + 0.08),
    metalness: 0.0,
    sheen: 0.22,
    sheenRoughness: 0.76,
    sheenColor: new THREE.Color(pointColor).lerp(new THREE.Color('#ffffff'), 0.22),
  });

  return { coatMat, pointMat };
}

/**
 * Anatomical Domestic Cat (Felis catus) sculpted with continuous lofted torso, arched feline neck,
 * delicate wedge cranium, whiskers, fibrous iris eyes, upright or folded Scottish Fold ears, and sinuous tail.
 */
function buildCat3D(
  appearance: AnimalAppearance,
  textures: StudioPbrTextureSet,
  isOffspring: boolean
): AnimatedCharacterRig {
  const root = new THREE.Group();
  root.add(buildStudioPedestal(appearance.sex, isOffspring, isOffspring ? 0.4 : 0.48));

  const animalRoot = new THREE.Group();
  animalRoot.scale.setScalar(isOffspring ? 0.74 : 0.96);
  root.add(animalRoot);

  const { coatMat, pointMat } = createAnimalFurMaterials(appearance, textures);
  const isPointed = appearance.pattern === 'colorpoint';
  const extremMat = isPointed ? pointMat : coatMat;
  const isLong = appearance.coatLength === 'long';
  const noseMat = new THREE.MeshPhysicalMaterial({ color: 0xb06c72, roughness: 0.44, clearcoat: 0.28 });
  const innerEarMat = new THREE.MeshStandardMaterial({ color: 0xc99a9e, roughness: 0.78 });
  const whiskerMat = new THREE.MeshBasicMaterial({ color: 0xd6d3cc, transparent: true, opacity: 0.36 });

  const bodyPivot = new THREE.Group();
  animalRoot.add(bodyPivot);

  // Seamless watertight feline body (closed rump -> haunches -> ribcage -> rounded chest)
  const torsoSlices: ZLoftSlice[] = [
    { z: -0.35, rx: 0.003, ry: 0.003, oy: 0.43 },
    { z: -0.27, rx: 0.125, ry: 0.155, oy: 0.45 },
    { z: -0.14, rx: 0.135, ry: 0.165, oy: 0.46 },
    { z: 0.0, rx: 0.118, ry: 0.148, oy: 0.47 },
    { z: 0.15, rx: 0.138, ry: 0.172, oy: 0.48 },
    { z: 0.28, rx: 0.128, ry: 0.158, oy: 0.5 },
    { z: 0.36, rx: 0.072, ry: 0.088, oy: 0.51 },
    { z: 0.39, rx: 0.003, ry: 0.003, oy: 0.51 },
  ];
  const torsoMesh = new THREE.Mesh(createHorizontalLoft(torsoSlices, 36, 3), coatMat);
  torsoMesh.castShadow = true;
  bodyPivot.add(torsoMesh);

  // Longhair chest mane ruff
  if (isLong) {
    const ruff = new THREE.Mesh(new THREE.SphereGeometry(0.148, 18, 14), coatMat);
    ruff.scale.set(1.06, 1.0, 0.85);
    ruff.position.set(0, 0.52, 0.3);
    bodyPivot.add(ruff);
  }

  // Arched feline neck rooted deeply inside chest for seamless silhouette
  const neckMesh = new THREE.Mesh(
    createTaperedTube(
      [
        new THREE.Vector3(0, 0.48, 0.2),
        new THREE.Vector3(0, 0.58, 0.28),
        new THREE.Vector3(0, 0.68, 0.32),
        new THREE.Vector3(0, 0.75, 0.34),
      ],
      (t) => 0.112 - t * 0.036,
      16,
      16,
      true
    ),
    coatMat
  );
  neckMesh.castShadow = true;
  bodyPivot.add(neckMesh);

  // Realistic 4 feline limbs (forelegs with elbow & paws; hind legs with flexed hock!)
  const pawW = appearance.polydactyl ? 1.38 : 1.0;
  bodyPivot.add(
    buildSymmetricPair((sign) => {
      const g = new THREE.Group();
      const fx = sign * 0.088;
      // Foreleg
      const fore = new THREE.Mesh(
        createTaperedTube(
          [
            new THREE.Vector3(fx, 0.48, 0.22),
            new THREE.Vector3(fx, 0.34, 0.2),
            new THREE.Vector3(fx * 0.96, 0.18, 0.22),
            new THREE.Vector3(fx * 0.95, 0.04, 0.24),
          ],
          (t) => (isLong ? 0.056 : 0.046) * (1 - t * 0.38),
          18,
          12,
          true
        ),
        extremMat
      );
      fore.castShadow = true;
      g.add(fore);

      const frontPaw = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), extremMat);
      frontPaw.scale.set(pawW, 0.58, 1.38);
      frontPaw.position.set(fx * 0.95, 0.024, 0.265);
      g.add(frontPaw);

      // Hind leg with realistic feline thigh & hock curve
      const hx = sign * 0.096;
      const hind = new THREE.Mesh(
        createTaperedTube(
          [
            new THREE.Vector3(hx, 0.46, -0.2),
            new THREE.Vector3(hx * 1.04, 0.32, -0.18),
            new THREE.Vector3(hx * 0.98, 0.17, -0.27),
            new THREE.Vector3(hx * 0.95, 0.04, -0.23),
          ],
          (t) => (t < 0.35 ? 0.072 - t * 0.04 : 0.052 - (t - 0.35) * 0.034),
          18,
          12,
          true
        ),
        extremMat
      );
      hind.castShadow = true;
      g.add(hind);

      const hindPaw = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), extremMat);
      hindPaw.scale.set(pawW, 0.58, 1.42);
      hindPaw.position.set(hx * 0.95, 0.024, -0.205);
      g.add(hindPaw);
      return g;
    })
  );

  // Anatomical Feline Head, Wedge Muzzle, Fibrous Eyes & Whiskers
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.74, 0.34);
  bodyPivot.add(headGroup);

  const headSlices: ZLoftSlice[] = [
    { z: -0.13, rx: 0.003, ry: 0.003, oy: 0.01 },
    { z: -0.10, rx: 0.08, ry: 0.075, oy: 0.01 },
    { z: -0.02, rx: 0.122, ry: 0.114, oy: 0.01 },
    { z: 0.05, rx: 0.116, ry: 0.104, oy: 0.0 },
    { z: 0.11, rx: 0.068, ry: 0.058, oy: -0.022 },
    { z: 0.155, rx: 0.044, ry: 0.038, oy: -0.028 },
    { z: 0.178, rx: 0.003, ry: 0.003, oy: -0.026 },
  ];
  const skull = new THREE.Mesh(createHorizontalLoft(headSlices, 30, 3), isPointed ? pointMat : coatMat);
  skull.castShadow = true;
  headGroup.add(skull);

  // Whisker pads & triangular nose leather
  for (const side of [-1, 1]) {
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), isPointed ? pointMat : coatMat);
    pad.position.set(side * 0.022, -0.034, 0.145);
    headGroup.add(pad);

    for (let w = -1; w <= 1; w++) {
      const wMesh = new THREE.Mesh(
        createTaperedTube(
          [
            new THREE.Vector3(side * 0.032, -0.032 + w * 0.008, 0.142),
            new THREE.Vector3(side * 0.115, -0.036 + w * 0.016, 0.125),
          ],
          0.0012,
          6,
          4,
          false
        ),
        whiskerMat
      );
      headGroup.add(wMesh);
    }
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.014, 3), noseMat);
  nose.rotation.x = Math.PI / 2;
  nose.rotation.z = Math.PI;
  nose.position.set(0, -0.018, 0.176);
  headGroup.add(nose);

  // Realistic Deep-Set Feline Eyes with Vertical Slit Pupil (supports heterochromia)
  const leftEye = createRealisticAnimalEye(appearance.eyeHex, 0.021, true);
  leftEye.position.set(-0.044, 0.02, 0.098);
  leftEye.rotation.y = -0.22;
  headGroup.add(leftEye);

  const rightEye = createRealisticAnimalEye(appearance.secondEyeHex ?? appearance.eyeHex, 0.021, true);
  rightEye.position.set(0.044, 0.02, 0.098);
  rightEye.rotation.y = 0.22;
  headGroup.add(rightEye);

  // Ears (Sculpted concave upright vs forward-folded Scottish Fold!)
  const leftEar = new THREE.Group();
  const rightEar = new THREE.Group();
  leftEar.position.set(-0.072, 0.092, -0.01);
  rightEar.position.set(0.072, 0.092, -0.01);
  headGroup.add(leftEar, rightEar);

  for (const [earG, sign] of [
    [leftEar, -1],
    [rightEar, 1],
  ] as const) {
    if (appearance.earStyle === 'folded') {
      const foldGeo = createEllipticalLoft(
        [
          { y: 0, rx: 0.04, rz: 0.028 },
          { y: 0.045, rx: 0.032, rz: 0.02, oz: 0.028 },
          { y: 0.025, rx: 0.016, rz: 0.012, oz: 0.068 },
        ],
        16,
        2
      );
      const fold = new THREE.Mesh(foldGeo, extremMat);
      fold.rotation.z = -sign * 0.42;
      earG.add(fold);
    } else {
      const earGeo = createEllipticalLoft(
        [
          { y: 0, rx: 0.042, rz: 0.026 },
          { y: 0.065, rx: 0.032, rz: 0.018 },
          { y: 0.118, rx: 0.008, rz: 0.006 },
        ],
        18,
        2
      );
      const earMesh = new THREE.Mesh(earGeo, extremMat);
      earMesh.rotation.z = -sign * 0.24;
      earMesh.castShadow = true;
      earG.add(earMesh);

      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.08, 10), innerEarMat);
      inner.position.set(sign * 0.008, 0.048, 0.014);
      inner.rotation.z = -sign * 0.24;
      earG.add(inner);
    }
  }

  // Sinuous S-curved feline tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.46, -0.32);
  bodyPivot.add(tailPivot);
  const tailMesh = new THREE.Mesh(
    createTaperedTube(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.02, 0.09, -0.15),
        new THREE.Vector3(0.05, 0.24, -0.24),
        new THREE.Vector3(0.03, 0.42, -0.2),
        new THREE.Vector3(0.01, 0.52, -0.14),
      ],
      (t) => (isLong ? 0.048 : 0.028) * (1 - t * 0.35),
      22,
      12,
      true
    ),
    extremMat
  );
  tailMesh.castShadow = true;
  tailPivot.add(tailMesh);

  const update = (elapsed: number, phaseOffset: number, excited: number) => {
    const t = elapsed + phaseOffset;
    const breath = evalBreathWave(t * 0.34);
    bodyPivot.scale.y = 1 + breath * 0.018;
    headGroup.rotation.y = Math.sin(t * 0.85) * 0.14;
    headGroup.rotation.z = Math.sin(t * 0.55) * 0.05;
    tailPivot.rotation.y = Math.sin(t * (2.1 + excited * 4)) * (0.26 + excited * 0.18);
    leftEar.rotation.z = Math.sin(t * 3.1) > 0.94 ? 0.12 : 0;
  };

  return { root, update, dispose: () => disposeObject3D(root, textures) };
}

/**
 * Anatomical Domestic Dog (Canis lupus familiaris) with sculpted deep brisket, athletic tucked waist,
 * contoured skull & elongated snout, realistic angled limbs, upright/floppy ears, and plumed wagging tail.
 */
function buildDog3D(
  appearance: AnimalAppearance,
  textures: StudioPbrTextureSet,
  isOffspring: boolean
): AnimatedCharacterRig {
  const root = new THREE.Group();
  root.add(buildStudioPedestal(appearance.sex, isOffspring, isOffspring ? 0.42 : 0.5));

  const dogRoot = new THREE.Group();
  dogRoot.scale.setScalar(isOffspring ? 0.74 : 0.98);
  root.add(dogRoot);

  const { coatMat } = createAnimalFurMaterials(appearance, textures);
  const isLong = appearance.coatLength === 'long';
  const noseMat = new THREE.MeshPhysicalMaterial({
    color: appearance.primaryHex === '#663B24' ? 0x4b2a19 : 0x16161a,
    roughness: 0.24,
    clearcoat: 0.45,
  });

  const bodyPivot = new THREE.Group();
  dogRoot.add(bodyPivot);

  // Sculpted watertight canine body (closed rump -> loin -> deep brisket -> rounded chest)
  const torsoSlices: ZLoftSlice[] = [
    { z: -0.43, rx: 0.003, ry: 0.003, oy: 0.58 },
    { z: -0.34, rx: 0.145, ry: 0.165, oy: 0.58 },
    { z: -0.18, rx: 0.132, ry: 0.15, oy: 0.59 },
    { z: -0.02, rx: 0.128, ry: 0.152, oy: 0.585 },
    { z: 0.16, rx: 0.162, ry: 0.2, oy: 0.57 },
    { z: 0.34, rx: 0.154, ry: 0.188, oy: 0.59 },
    { z: 0.43, rx: 0.088, ry: 0.11, oy: 0.61 },
    { z: 0.46, rx: 0.003, ry: 0.003, oy: 0.61 },
  ];
  const torsoMesh = new THREE.Mesh(createHorizontalLoft(torsoSlices, 38, 3), coatMat);
  torsoMesh.castShadow = true;
  bodyPivot.add(torsoMesh);

  if (isLong) {
    const chestRuff = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 14), coatMat);
    chestRuff.scale.set(0.95, 1.08, 0.85);
    chestRuff.position.set(0, 0.61, 0.36);
    bodyPivot.add(chestRuff);
  }

  // Muscular sloped canine neck rooted cleanly inside chest
  const neck = new THREE.Mesh(
    createTaperedTube(
      [
        new THREE.Vector3(0, 0.58, 0.24),
        new THREE.Vector3(0, 0.72, 0.36),
        new THREE.Vector3(0, 0.84, 0.43),
        new THREE.Vector3(0, 0.91, 0.46),
      ],
      (t) => 0.138 - t * 0.045,
      16,
      16,
      true
    ),
    coatMat
  );
  neck.castShadow = true;
  bodyPivot.add(neck);

  // Realistic 4 canine limbs with sculpted elbows & hocks
  bodyPivot.add(
    buildSymmetricPair((sign) => {
      const g = new THREE.Group();
      const fx = sign * 0.108;
      const fore = new THREE.Mesh(
        createTaperedTube(
          [
            new THREE.Vector3(fx, 0.58, 0.26),
            new THREE.Vector3(fx, 0.41, 0.24),
            new THREE.Vector3(fx * 0.96, 0.22, 0.255),
            new THREE.Vector3(fx * 0.96, 0.045, 0.275),
          ],
          (t) => (isLong ? 0.062 : 0.052) * (1 - t * 0.42),
          18,
          12,
          true
        ),
        coatMat
      );
      fore.castShadow = true;
      g.add(fore);

      const frontPaw = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), coatMat);
      frontPaw.scale.set(1.0, 0.58, 1.38);
      frontPaw.position.set(fx * 0.96, 0.028, 0.305);
      g.add(frontPaw);

      const hx = sign * 0.112;
      const hind = new THREE.Mesh(
        createTaperedTube(
          [
            new THREE.Vector3(hx, 0.58, -0.26),
            new THREE.Vector3(hx * 1.04, 0.4, -0.23),
            new THREE.Vector3(hx * 0.98, 0.22, -0.34),
            new THREE.Vector3(hx * 0.96, 0.045, -0.3),
          ],
          (t) => (t < 0.38 ? 0.084 - t * 0.05 : 0.056 - (t - 0.38) * 0.036),
          18,
          12,
          true
        ),
        coatMat
      );
      hind.castShadow = true;
      g.add(hind);

      const hindPaw = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), coatMat);
      hindPaw.scale.set(1.0, 0.58, 1.4);
      hindPaw.position.set(hx * 0.96, 0.028, -0.27);
      g.add(hindPaw);
      return g;
    })
  );

  // Contoured Canine Cranium & Elongated Anatomical Snout
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.9, 0.46);
  bodyPivot.add(headGroup);

  const headSlices: ZLoftSlice[] = [
    { z: -0.15, rx: 0.003, ry: 0.003, oy: 0.015 },
    { z: -0.12, rx: 0.082, ry: 0.082, oy: 0.015 },
    { z: -0.04, rx: 0.124, ry: 0.12, oy: 0.018 },
    { z: 0.06, rx: 0.106, ry: 0.098, oy: 0.0 },
    { z: 0.14, rx: 0.066, ry: 0.064, oy: -0.026 },
    { z: 0.24, rx: 0.048, ry: 0.048, oy: -0.034 },
    { z: 0.29, rx: 0.003, ry: 0.003, oy: -0.028 },
  ];
  const skull = new THREE.Mesh(createHorizontalLoft(headSlices, 32, 3), coatMat);
  skull.castShadow = true;
  headGroup.add(skull);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 12), noseMat);
  nose.scale.set(1.18, 0.85, 0.95);
  nose.position.set(0, -0.018, 0.285);
  headGroup.add(nose);

  // Realistic Deep-Set Canine Eyes (supports Merle heterochromia)
  const leftEye = createRealisticAnimalEye(appearance.eyeHex, 0.019, false);
  leftEye.position.set(-0.052, 0.026, 0.094);
  leftEye.rotation.y = -0.28;
  headGroup.add(leftEye);

  const rightEye = createRealisticAnimalEye(appearance.secondEyeHex ?? appearance.eyeHex, 0.019, false);
  rightEye.position.set(0.052, 0.026, 0.094);
  rightEye.rotation.y = 0.28;
  headGroup.add(rightEye);

  // Upright Prick vs Soft Drop Ears
  const leftEar = new THREE.Group();
  const rightEar = new THREE.Group();
  leftEar.position.set(-0.088, 0.095, -0.025);
  rightEar.position.set(0.088, 0.095, -0.025);
  headGroup.add(leftEar, rightEar);

  for (const [earG, sign] of [
    [leftEar, -1],
    [rightEar, 1],
  ] as const) {
    if (appearance.earStyle === 'floppy') {
      const earMesh = new THREE.Mesh(
        createEllipticalLoft(
          [
            { y: -0.15, rx: 0.036, rz: 0.014, ox: sign * 0.032 },
            { y: -0.06, rx: 0.048, rz: 0.018, ox: sign * 0.028 },
            { y: 0.02, rx: 0.042, rz: 0.02, ox: 0 },
          ],
          16,
          2
        ),
        coatMat
      );
      earMesh.rotation.z = sign * 0.14;
      earMesh.castShadow = true;
      earG.add(earMesh);
    } else {
      const earMesh = new THREE.Mesh(
        createEllipticalLoft(
          [
            { y: 0, rx: 0.046, rz: 0.028 },
            { y: 0.08, rx: 0.036, rz: 0.02 },
            { y: 0.165, rx: 0.008, rz: 0.006 },
          ],
          16,
          2
        ),
        coatMat
      );
      earMesh.rotation.z = -sign * 0.16;
      earMesh.castShadow = true;
      earG.add(earMesh);
    }
  }

  // Cheerful Wagging Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.61, -0.4);
  bodyPivot.add(tailPivot);
  const tailMesh = new THREE.Mesh(
    createTaperedTube(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0.1, -0.14),
        new THREE.Vector3(0, 0.24, -0.22),
        new THREE.Vector3(0, 0.34, -0.18),
      ],
      (t) => (isLong ? 0.056 : 0.032) * (1 - t * 0.45),
      18,
      12,
      true
    ),
    coatMat
  );
  tailMesh.castShadow = true;
  tailPivot.add(tailMesh);

  const update = (elapsed: number, phaseOffset: number, excited: number) => {
    const t = elapsed + phaseOffset;
    const breath = evalBreathWave(t * 0.36);
    bodyPivot.scale.y = 1 + breath * 0.016;
    headGroup.rotation.y = Math.sin(t * 0.85) * 0.14;
    headGroup.rotation.z = Math.sin(t * 0.6) * 0.06;
    tailPivot.rotation.z = Math.sin(t * (4.8 + excited * 7)) * (0.35 + excited * 0.2);
  };

  return { root, update, dispose: () => disposeObject3D(root, textures) };
}

/**
 * Anatomical Domestic Rabbit (Oryctolagus cuniculus) with sculpted arched back, rounded haunches,
 * cupped upright or draped Lop ears, twitching Y-nose, fibrous ruby/brown eyes, and True Dwarf scaling.
 */
function buildRabbit3D(
  appearance: AnimalAppearance,
  textures: StudioPbrTextureSet,
  isOffspring: boolean
): AnimatedCharacterRig {
  const root = new THREE.Group();
  root.add(buildStudioPedestal(appearance.sex, isOffspring, isOffspring ? 0.38 : 0.46));

  const rabRoot = new THREE.Group();
  rabRoot.scale.setScalar((isOffspring ? 0.78 : 0.98) * appearance.bodyScale);
  root.add(rabRoot);

  const { coatMat, pointMat } = createAnimalFurMaterials(appearance, textures);
  const isHimi = appearance.pattern === 'himalayan';
  const extremMat = isHimi ? pointMat : coatMat;
  const pinkMat = new THREE.MeshPhysicalMaterial({ color: 0xe8a4ad, roughness: 0.42, clearcoat: 0.2 });

  const bodyPivot = new THREE.Group();
  rabRoot.add(bodyPivot);

  // Watertight arched lagomorph torso loft
  const torsoSlices: ZLoftSlice[] = [
    { z: -0.35, rx: 0.003, ry: 0.003, oy: 0.19 },
    { z: -0.25, rx: 0.185, ry: 0.21, oy: 0.24 },
    { z: -0.08, rx: 0.205, ry: 0.235, oy: 0.265 },
    { z: 0.1, rx: 0.175, ry: 0.195, oy: 0.275 },
    { z: 0.24, rx: 0.135, ry: 0.155, oy: 0.3 },
    { z: 0.32, rx: 0.072, ry: 0.082, oy: 0.32 },
    { z: 0.34, rx: 0.003, ry: 0.003, oy: 0.32 },
  ];
  const bodyMesh = new THREE.Mesh(createHorizontalLoft(torsoSlices, 36, 3), coatMat);
  bodyMesh.castShadow = true;
  bodyPivot.add(bodyMesh);

  // Flexed hind feet & dainty front paws
  bodyPivot.add(
    buildSymmetricPair((sign) => {
      const g = new THREE.Group();
      const hind = new THREE.Mesh(
        createTaperedTube(
          [
            new THREE.Vector3(sign * 0.16, 0.06, -0.2),
            new THREE.Vector3(sign * 0.155, 0.042, -0.05),
            new THREE.Vector3(sign * 0.145, 0.036, 0.08),
          ],
          (t) => 0.046 * (1 - t * 0.28),
          12,
          10,
          true
        ),
        extremMat
      );
      g.add(hind);

      const front = new THREE.Mesh(
        createTaperedTube(
          [
            new THREE.Vector3(sign * 0.085, 0.22, 0.21),
            new THREE.Vector3(sign * 0.085, 0.05, 0.25),
            new THREE.Vector3(sign * 0.085, 0.03, 0.31),
          ],
          (t) => 0.038 * (1 - t * 0.3),
          12,
          10,
          true
        ),
        extremMat
      );
      g.add(front);
      return g;
    })
  );

  // Fluffy Cottontail
  const tail = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 16, 14),
    isHimi ? pointMat : new THREE.MeshPhysicalMaterial({ color: 0xf7f5f0, roughness: 0.92, sheen: 0.6 })
  );
  tail.position.set(0, 0.17, -0.35);
  bodyPivot.add(tail);

  // Sculpted Bunny Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.44, 0.25);
  bodyPivot.add(headGroup);

  const headSlices: ZLoftSlice[] = [
    { z: -0.12, rx: 0.003, ry: 0.003, oy: 0.01 },
    { z: -0.09, rx: 0.082, ry: 0.078, oy: 0.01 },
    { z: -0.02, rx: 0.135, ry: 0.13, oy: 0.01 },
    { z: 0.08, rx: 0.118, ry: 0.108, oy: -0.01 },
    { z: 0.155, rx: 0.068, ry: 0.062, oy: -0.025 },
    { z: 0.2, rx: 0.003, ry: 0.003, oy: -0.022 },
  ];
  const headMesh = new THREE.Mesh(createHorizontalLoft(headSlices, 30, 3), coatMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  if (isHimi) {
    const mask = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), pointMat);
    mask.scale.set(1.06, 0.85, 0.88);
    mask.position.set(0, -0.022, 0.165);
    headGroup.add(mask);
  }

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.019, 10, 8), pinkMat);
  nose.scale.set(1.15, 0.85, 0.85);
  nose.position.set(0, -0.015, 0.198);
  headGroup.add(nose);

  // Lateral Realistic Lagomorph Eyes
  for (const side of [-1, 1]) {
    const eye = createRealisticAnimalEye(appearance.eyeHex, 0.020, false);
    eye.position.set(side * 0.078, 0.024, 0.086);
    eye.rotation.y = side * 0.64;
    headGroup.add(eye);
  }

  // Cupped Upright vs Draped Lop Ears
  const leftEar = new THREE.Group();
  const rightEar = new THREE.Group();
  leftEar.position.set(-0.062, 0.11, -0.02);
  rightEar.position.set(0.062, 0.11, -0.02);
  headGroup.add(leftEar, rightEar);

  const earHeight = appearance.bodyScale < 0.9 ? 0.22 : 0.34;
  for (const [earG, sign] of [
    [leftEar, -1],
    [rightEar, 1],
  ] as const) {
    if (appearance.earStyle === 'lop') {
      const lopMesh = new THREE.Mesh(
        createEllipticalLoft(
          [
            { y: -0.26, rx: 0.044, rz: 0.015, ox: sign * 0.072 },
            { y: -0.14, rx: 0.052, rz: 0.018, ox: sign * 0.066 },
            { y: -0.02, rx: 0.042, rz: 0.02, ox: sign * 0.032 },
            { y: 0.03, rx: 0.028, rz: 0.018, ox: 0 },
          ],
          16,
          2
        ),
        extremMat
      );
      lopMesh.castShadow = true;
      earG.add(lopMesh);
    } else {
      const earMesh = new THREE.Mesh(
        createEllipticalLoft(
          [
            { y: 0, rx: 0.034, rz: 0.02 },
            { y: earHeight * 0.55, rx: 0.044, rz: 0.016 },
            { y: earHeight, rx: 0.016, rz: 0.008 },
          ],
          18,
          2
        ),
        extremMat
      );
      earMesh.rotation.z = -sign * 0.18;
      earMesh.rotation.x = -0.18;
      earMesh.castShadow = true;
      earG.add(earMesh);
    }
  }

  const update = (elapsed: number, phaseOffset: number, excited: number) => {
    const t = elapsed + phaseOffset;
    const breath = evalBreathWave(t * 0.48);
    bodyPivot.scale.y = 1 + breath * 0.02;
    nose.position.y = -0.015 + Math.sin(t * 14) * 0.005;
    headGroup.rotation.y = Math.sin(t * 0.85) * 0.13;
    if (appearance.earStyle !== 'lop') {
      leftEar.rotation.x = Math.sin(t * 2.1) * 0.06;
      rightEar.rotation.x = Math.sin(t * 2.1 + 0.5) * 0.06;
    }
    bodyPivot.position.y = excited * Math.abs(Math.sin(t * 7)) * 0.05;
  };

  return { root, update, dispose: () => disposeObject3D(root, textures) };
}

/**
 * Anatomical Domestic Horse (Equus caballus) sculpted with muscular chest, withers, croup,
 * arched neck crest, elongated contoured equine skull, slender anatomical legs with hooves,
 * and multi-strand flowing mane & tail.
 */
function buildHorse3D(
  appearance: AnimalAppearance,
  textures: StudioPbrTextureSet,
  isOffspring: boolean
): AnimatedCharacterRig {
  const root = new THREE.Group();
  root.add(buildStudioPedestal(appearance.sex, isOffspring, isOffspring ? 0.46 : 0.56));

  const horseRoot = new THREE.Group();
  horseRoot.scale.setScalar(isOffspring ? 0.72 : 0.94);
  root.add(horseRoot);

  const { coatMat, pointMat } = createAnimalFurMaterials(appearance, textures);
  const maneMat = new THREE.MeshPhysicalMaterial({
    color: appearance.secondaryHex,
    roughness: 0.68,
    sheen: 0.55,
    sheenRoughness: 0.48,
    sheenColor: new THREE.Color(appearance.secondaryHex).lerp(new THREE.Color('#ffffff'), 0.3),
  });
  const hoofMat = new THREE.MeshPhysicalMaterial({
    color: appearance.pattern === 'lethal-white' ? 0xd9c6b8 : 0x222226,
    roughness: 0.34,
    clearcoat: 0.35,
  });

  const bodyPivot = new THREE.Group();
  horseRoot.add(bodyPivot);

  // Watertight muscular equine barrel loft (closed rump -> croup -> saddle -> withers -> deep chest)
  const barrelSlices: ZLoftSlice[] = [
    { z: -0.57, rx: 0.003, ry: 0.003, oy: 0.94 },
    { z: -0.46, rx: 0.195, ry: 0.225, oy: 0.95 },
    { z: -0.26, rx: 0.205, ry: 0.23, oy: 0.94 },
    { z: -0.02, rx: 0.195, ry: 0.225, oy: 0.92 },
    { z: 0.22, rx: 0.215, ry: 0.255, oy: 0.94 },
    { z: 0.44, rx: 0.195, ry: 0.23, oy: 0.95 },
    { z: 0.54, rx: 0.11, ry: 0.135, oy: 0.96 },
    { z: 0.58, rx: 0.003, ry: 0.003, oy: 0.96 },
  ];
  const barrel = new THREE.Mesh(createHorizontalLoft(barrelSlices, 40, 3), coatMat);
  barrel.castShadow = true;
  bodyPivot.add(barrel);

  // 4 Slender Anatomical Equine Legs (with authentic Bay/Buckskin black lower points!)
  const lowerLegMat = appearance.pattern === 'bay' ? pointMat : coatMat;
  bodyPivot.add(
    buildSymmetricPair((sign) => {
      const g = new THREE.Group();
      const fx = sign * 0.125;
      // Upper foreleg (shoulder to knee)
      const foreUpper = new THREE.Mesh(
        createTaperedTube(
          [
            new THREE.Vector3(fx, 0.9, 0.34),
            new THREE.Vector3(fx * 0.98, 0.68, 0.33),
            new THREE.Vector3(fx * 0.95, 0.46, 0.34),
          ],
          (t) => 0.088 - t * 0.044,
          14,
          12,
          true
        ),
        coatMat
      );
      foreUpper.castShadow = true;
      g.add(foreUpper);

      // Lower foreleg (cannon bone + fetlock + pastern)
      const foreLower = new THREE.Mesh(
        createTaperedTube(
          [
            new THREE.Vector3(fx * 0.95, 0.48, 0.34),
            new THREE.Vector3(fx * 0.95, 0.24, 0.335),
            new THREE.Vector3(fx * 0.95, 0.13, 0.345),
            new THREE.Vector3(fx * 0.95, 0.055, 0.37),
          ],
          (t) => (t > 0.62 && t < 0.8 ? 0.04 : 0.033),
          14,
          12,
          true
        ),
        lowerLegMat
      );
      foreLower.castShadow = true;
      g.add(foreLower);

      const frontHoof = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, 0.062, 14), hoofMat);
      frontHoof.position.set(fx * 0.95, 0.031, 0.38);
      g.add(frontHoof);

      // Hind leg (muscular gaskin -> hock -> cannon -> hoof)
      const hx = sign * 0.132;
      const hindUpper = new THREE.Mesh(
        createTaperedTube(
          [
            new THREE.Vector3(hx, 0.92, -0.34),
            new THREE.Vector3(hx * 1.02, 0.68, -0.31),
            new THREE.Vector3(hx * 0.96, 0.44, -0.43),
          ],
          (t) => 0.115 - t * 0.068,
          14,
          12,
          true
        ),
        coatMat
      );
      hindUpper.castShadow = true;
      g.add(hindUpper);

      const hindLower = new THREE.Mesh(
        createTaperedTube(
          [
            new THREE.Vector3(hx * 0.96, 0.46, -0.43),
            new THREE.Vector3(hx * 0.95, 0.23, -0.42),
            new THREE.Vector3(hx * 0.95, 0.13, -0.405),
            new THREE.Vector3(hx * 0.95, 0.055, -0.38),
          ],
          (t) => (t > 0.62 && t < 0.8 ? 0.041 : 0.034),
          14,
          12,
          true
        ),
        lowerLegMat
      );
      hindLower.castShadow = true;
      g.add(hindLower);

      const hindHoof = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, 0.062, 14), hoofMat);
      hindHoof.position.set(hx * 0.95, 0.031, -0.37);
      g.add(hindHoof);
      return g;
    })
  );

  // Arched Muscular Neck + Sculpted Equine Head
  const neckHead = new THREE.Group();
  neckHead.position.set(0, 1.02, 0.38);
  bodyPivot.add(neckHead);

  const neckPts = [
    new THREE.Vector3(0, -0.14, -0.14),
    new THREE.Vector3(0, 0.08, 0.05),
    new THREE.Vector3(0, 0.34, 0.21),
    new THREE.Vector3(0, 0.56, 0.3),
  ];
  const neckMesh = new THREE.Mesh(
    createTaperedTube(neckPts, (t) => 0.185 - t * 0.085, 20, 16, true),
    coatMat
  );
  neckMesh.castShadow = true;
  neckHead.add(neckMesh);

  // Multi-strand flowing equine mane crest
  for (let m = 0; m < 7; m++) {
    const t = m / 6;
    const y0 = 0.06 + t * 0.52;
    const z0 = -0.06 + t * 0.28;
    const strand = new THREE.Mesh(
      createTaperedTube(
        [
          new THREE.Vector3(0, y0, z0),
          new THREE.Vector3(0.055, y0 - 0.04, z0 - 0.05),
          new THREE.Vector3(0.085, y0 - 0.14, z0 - 0.07),
        ],
        (u) => 0.034 * (1 - u * 0.65),
        10,
        8,
        true
      ),
      maneMat
    );
    neckHead.add(strand);
  }

  // Sculpted Elongated Equine Skull & Muzzle
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.56, 0.31);
  headPivot.rotation.x = 0.58;
  neckHead.add(headPivot);

  const eqHeadSlices: ZLoftSlice[] = [
    { z: -0.11, rx: 0.003, ry: 0.003, oy: 0.01 },
    { z: -0.08, rx: 0.065, ry: 0.068, oy: 0.01 },
    { z: 0.0, rx: 0.095, ry: 0.118, oy: 0.0 },
    { z: 0.11, rx: 0.074, ry: 0.092, oy: -0.01 },
    { z: 0.24, rx: 0.056, ry: 0.062, oy: -0.016 },
    { z: 0.34, rx: 0.052, ry: 0.054, oy: -0.018 },
    { z: 0.39, rx: 0.003, ry: 0.003, oy: -0.018 },
  ];
  const eqHead = new THREE.Mesh(createHorizontalLoft(eqHeadSlices, 28, 3), coatMat);
  eqHead.castShadow = true;
  headPivot.add(eqHead);

  // Realistic Lateral Equine Eyes & Sculpted Ears
  for (const side of [-1, 1]) {
    const eye = createRealisticAnimalEye(appearance.eyeHex, 0.018, false);
    eye.position.set(side * 0.075, 0.044, 0.064);
    eye.rotation.y = side * 0.86;
    headPivot.add(eye);

    const ear = new THREE.Mesh(
      createEllipticalLoft(
        [
          { y: 0, rx: 0.024, rz: 0.018 },
          { y: 0.065, rx: 0.022, rz: 0.014 },
          { y: 0.125, rx: 0.005, rz: 0.004 },
        ],
        12,
        2
      ),
      lowerLegMat
    );
    ear.position.set(side * 0.052, 0.095, -0.03);
    ear.rotation.x = -0.5;
    ear.rotation.z = -signClamp(side) * 0.14;
    headPivot.add(ear);
  }

  // Flowing multi-strand equine tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.96, -0.54);
  bodyPivot.add(tailPivot);
  for (const dx of [-0.022, 0, 0.022]) {
    const strand = new THREE.Mesh(
      createTaperedTube(
        [
          new THREE.Vector3(dx * 0.4, 0, 0),
          new THREE.Vector3(dx, -0.18, -0.13),
          new THREE.Vector3(dx * 1.4, -0.48, -0.16),
          new THREE.Vector3(dx * 1.1, -0.76, -0.1),
        ],
        (t) => 0.042 * (1 - t * 0.45),
        16,
        10,
        true
      ),
      maneMat
    );
    strand.castShadow = true;
    tailPivot.add(strand);
  }

  const update = (elapsed: number, phaseOffset: number, excited: number) => {
    const t = elapsed + phaseOffset;
    const breath = evalBreathWave(t * 0.25);
    bodyPivot.scale.y = 1 + breath * 0.012;
    neckHead.rotation.x = Math.sin(t * 1.1) * 0.045 - excited * 0.06;
    neckHead.rotation.y = Math.sin(t * 0.6) * 0.08;
    tailPivot.rotation.z = Math.sin(t * (2.0 + excited * 4)) * (0.15 + excited * 0.12);
  };

  return { root, update, dispose: () => disposeObject3D(root, textures) };
}

function signClamp(v: number): number {
  return v < 0 ? -1 : 1;
}

export function buildAnimalCharacter(
  appearance: AnimalAppearance,
  textures: StudioPbrTextureSet,
  isOffspring = false
): AnimatedCharacterRig {
  if (appearance.species === 'cat') return buildCat3D(appearance, textures, isOffspring);
  if (appearance.species === 'dog') return buildDog3D(appearance, textures, isOffspring);
  if (appearance.species === 'rabbit') return buildRabbit3D(appearance, textures, isOffspring);
  return buildHorse3D(appearance, textures, isOffspring);
}
