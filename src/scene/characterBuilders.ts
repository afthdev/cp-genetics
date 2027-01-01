import * as THREE from 'three';
import type { AnimalAppearance, HumanAppearance, Sex } from '../types/genetics';
import { createAnimalCoatTexture, createHumanFaceTexture } from './coatTextures';

export interface AnimatedCharacterRig {
  root: THREE.Group;
  update: (elapsed: number, phaseOffset: number, excited: number) => void;
  dispose: () => void;
}

function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
          mat.map?.dispose();
          mat.roughnessMap?.dispose();
          mat.normalMap?.dispose();
        }
        mat.dispose();
      }
    }
  });
}

function buildPedestal(sex: Sex, accentHex?: number, radius = 0.62): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0xe6e8ec,
    roughness: 0.45,
    metalness: 0.12,
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.08, 0.12, 40), baseMat);
  base.position.y = 0.06;
  base.receiveShadow = true;
  g.add(base);

  const ringColor = accentHex ?? (sex === 'male' ? 0x3b82f6 : 0xec4899);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.96, 0.022, 12, 48),
    new THREE.MeshStandardMaterial({
      color: ringColor,
      emissive: ringColor,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.2,
    })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.125;
  g.add(ring);

  return g;
}

function createEyeAssembly(irisHex: string, scale = 1): THREE.Group {
  const eye = new THREE.Group();
  const sclera = new THREE.Mesh(
    new THREE.SphereGeometry(0.038 * scale, 18, 16),
    new THREE.MeshPhysicalMaterial({ color: 0xfbfbfa, roughness: 0.14, clearcoat: 0.85 })
  );
  eye.add(sclera);

  // Position iris & pupil cleanly proud of sclera's front curvature (+0.038)
  const iris = new THREE.Mesh(
    new THREE.SphereGeometry(0.029 * scale, 16, 14),
    new THREE.MeshPhysicalMaterial({ color: irisHex, roughness: 0.2, clearcoat: 0.75 })
  );
  iris.position.z = 0.028 * scale;
  iris.scale.set(1, 1, 0.48);
  eye.add(iris);

  const pupil = new THREE.Mesh(
    new THREE.SphereGeometry(0.016 * scale, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.12 })
  );
  pupil.position.z = 0.036 * scale;
  pupil.scale.set(1, 1, 0.42);
  eye.add(pupil);

  // Specular catchlight dot
  const glint = new THREE.Mesh(
    new THREE.SphereGeometry(0.006 * scale, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  glint.position.set(0.01 * scale, 0.01 * scale, 0.043 * scale);
  eye.add(glint);

  return eye;
}

// =============================================================================
// HUMAN 3D SCULPTED CHARACTER
// =============================================================================

export function buildHumanCharacter(appearance: HumanAppearance, isChild = false): AnimatedCharacterRig {
  const root = new THREE.Group();
  const pedestalAccent = isChild ? 0x14b8a6 : undefined;
  root.add(buildPedestal(appearance.sex, pedestalAccent, isChild ? 0.56 : 0.64));

  const bodyRoot = new THREE.Group();
  bodyRoot.position.y = 0.12;
  root.add(bodyRoot);

  // Real biological height scaling + Marfan slender habitus
  const heightRatio = Math.max(0.84, Math.min(1.18, appearance.heightCm / 172));
  const childFactor = isChild ? 0.8 : 1.0;
  const slimFactor = appearance.isMarfan ? 0.91 : 1.0;
  bodyRoot.scale.set(
    childFactor * slimFactor * (0.94 + (heightRatio - 1) * 0.35),
    childFactor * heightRatio * (appearance.isMarfan ? 1.07 : 1.0),
    childFactor * slimFactor
  );

  const isMale = appearance.sex === 'male';
  const skinMat = new THREE.MeshStandardMaterial({
    color: appearance.skinHex,
    roughness: 0.62,
    metalness: 0.02,
  });
  const faceTex = createHumanFaceTexture(appearance.skinHex, appearance.freckles, appearance.dimples);
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.58,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: appearance.hairHex,
    roughness: 0.68,
    metalness: 0.04,
  });
  const outfitColor = isChild ? 0x0f766e : isMale ? 0x2563eb : 0xdb2777;
  const outfitMat = new THREE.MeshStandardMaterial({
    color: outfitColor,
    roughness: 0.55,
    metalness: 0.05,
  });
  const trouserMat = new THREE.MeshStandardMaterial({
    color: isChild ? 0x334155 : isMale ? 0x1e293b : 0x312e47,
    roughness: 0.65,
    metalness: 0.04,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.4,
    metalness: 0.05,
  });

  // Legs
  const hipSpacing = isMale ? 0.115 : 0.105;
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.56, 8, 16), trouserMat);
    leg.position.set(side * hipSpacing, 0.38, 0);
    leg.castShadow = true;
    bodyRoot.add(leg);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.21), shoeMat);
    shoe.position.set(side * hipSpacing, 0.04, 0.04);
    shoe.castShadow = true;
    bodyRoot.add(shoe);
  }

  // Torso group (animated gently with breathing)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.72;
  bodyRoot.add(torsoGroup);

  const shoulderW = isMale ? 0.23 : 0.185;
  const waistW = isMale ? 0.18 : 0.145;
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(shoulderW, waistW, 0.52, 24), outfitMat);
  chest.position.y = 0.28;
  chest.scale.set(1, 1, 0.66);
  chest.castShadow = true;
  torsoGroup.add(chest);

  // Rounded shoulders cap
  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(shoulderW * 0.98, 20, 16), outfitMat);
  shoulderCap.position.y = 0.51;
  shoulderCap.scale.set(1.04, 0.36, 0.64);
  torsoGroup.add(shoulderCap);

  // Pelvis / Tunic hem
  const pelvis = new THREE.Mesh(
    new THREE.CylinderGeometry(waistW * 1.02, isMale ? 0.19 : 0.22, isMale ? 0.16 : 0.22, 24),
    isMale ? trouserMat : outfitMat
  );
  pelvis.position.y = 0.0;
  pelvis.scale.set(1, 1, 0.68);
  torsoGroup.add(pelvis);

  // Collar trim
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.095, 0.018, 10, 24),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.56;
  torsoGroup.add(collar);

  // Arms
  const leftArm = new THREE.Group();
  leftArm.position.set(-(shoulderW + 0.055), 0.48, 0);
  const rightArm = new THREE.Group();
  rightArm.position.set(shoulderW + 0.055, 0.48, 0);

  for (const [armGroup, sign] of [
    [leftArm, -1],
    [rightArm, 1],
  ] as const) {
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.22, 8, 14), outfitMat);
    sleeve.position.set(sign * 0.01, -0.14, 0);
    sleeve.rotation.z = sign * 0.12;
    sleeve.castShadow = true;
    armGroup.add(sleeve);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.24, 8, 14), skinMat);
    forearm.position.set(sign * 0.035, -0.37, 0.02);
    forearm.rotation.z = sign * 0.05;
    forearm.castShadow = true;
    armGroup.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 12), skinMat);
    hand.position.set(sign * 0.04, -0.51, 0.03);
    armGroup.add(hand);

    torsoGroup.add(armGroup);
  }

  // Neck + Head group
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.075, 0.14, 16), skinMat);
  neck.position.y = 0.62;
  torsoGroup.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.y = 0.84;
  torsoGroup.add(headGroup);

  // Cranium with custom face texture oriented forward (+Z)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.205, 32, 28), faceMat);
  head.scale.set(0.95, 1.07, 0.96);
  head.rotation.y = -Math.PI / 2; // Align center of texture (+U=0.5) to +Z face front
  head.castShadow = true;
  headGroup.add(head);

  // Ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), skinMat);
    ear.position.set(side * 0.195, -0.01, -0.01);
    ear.scale.set(0.45, 1.0, 0.72);
    headGroup.add(ear);
  }

  // Sculpted Nose
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.062, 12), skinMat);
  nose.position.set(0, -0.02, 0.195);
  nose.rotation.x = Math.PI * 0.42;
  headGroup.add(nose);

  // Optional Cleft Chin detail
  if (appearance.cleftChin) {
    const cleft = new THREE.Mesh(
      new THREE.SphereGeometry(0.012, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x000000, transparent: true, opacity: 0.16 })
    );
    cleft.position.set(0, -0.155, 0.148);
    cleft.scale.set(0.55, 1.3, 0.4);
    headGroup.add(cleft);
  }

  // Eyes (dynamic iris color!)
  for (const side of [-1, 1]) {
    const eye = createEyeAssembly(appearance.eyeHex, 0.95);
    eye.position.set(side * 0.072, 0.024, 0.172);
    headGroup.add(eye);

    // Eyebrows
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.045, 6, 8), hairMat);
    brow.rotation.z = Math.PI / 2 - side * 0.08;
    brow.position.set(side * 0.072, 0.074, 0.184);
    headGroup.add(brow);
  }

  // Friendly subtle smile curve
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.045, -0.078, 0.176),
    new THREE.Vector3(0, -0.092, 0.188),
    new THREE.Vector3(0.045, -0.078, 0.176),
  ]);
  const smile = new THREE.Mesh(
    new THREE.TubeGeometry(smileCurve, 12, 0.0085, 8, false),
    new THREE.MeshStandardMaterial({ color: 0x9b4d49, roughness: 0.45 })
  );
  headGroup.add(smile);

  // Dynamic Procedural Hair (Straight / Wavy / Curly + Male / Female silhouette)
  const hairGroup = new THREE.Group();
  headGroup.add(hairGroup);

  // Base cranial cap
  const crownCap = new THREE.Mesh(new THREE.SphereGeometry(0.214, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  crownCap.scale.set(0.98, 1.08, 1.0);
  crownCap.position.set(0, 0.018, -0.01);
  crownCap.castShadow = true;
  hairGroup.add(crownCap);

  if (appearance.hairTexture === 'curly') {
    // Sculpted curl clusters crowning the head
    const curlGeo = new THREE.SphereGeometry(0.068, 12, 12);
    const curlCount = isMale ? 18 : 28;
    for (let i = 0; i < curlCount; i++) {
      const theta = (i / curlCount) * Math.PI * 2;
      const layer = i % 3;
      const y = isMale ? 0.13 + layer * 0.045 : -0.05 + layer * 0.11;
      const r = isMale ? 0.16 - layer * 0.02 : 0.215 - layer * 0.025;
      // Leave face front open
      const z = Math.cos(theta) * r;
      if (z > 0.12 && y < 0.13) continue;
      const puff = new THREE.Mesh(curlGeo, hairMat);
      puff.position.set(Math.sin(theta) * r, y, z - 0.02);
      puff.castShadow = true;
      hairGroup.add(puff);
    }
  } else if (appearance.hairTexture === 'wavy') {
    // Flowing layered waves
    if (!isMale) {
      for (const side of [-1, 1]) {
        const wave = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.26, 8, 14), hairMat);
        wave.position.set(side * 0.17, -0.09, -0.05);
        wave.rotation.z = side * 0.18;
        wave.castShadow = true;
        hairGroup.add(wave);
      }
      const backWave = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 16), hairMat);
      backWave.position.set(0, -0.06, -0.11);
      backWave.scale.set(1.08, 1.35, 0.72);
      hairGroup.add(backWave);
    } else {
      const quiff = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 14), hairMat);
      quiff.position.set(0.02, 0.185, 0.06);
      quiff.scale.set(1.35, 0.65, 1.15);
      hairGroup.add(quiff);
    }
  } else {
    // Sleek straight hair
    if (!isMale) {
      for (const side of [-1, 1]) {
        const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.055, 0.34, 14), hairMat);
        strand.position.set(side * 0.168, -0.1, -0.03);
        strand.rotation.z = side * 0.08;
        strand.castShadow = true;
        hairGroup.add(strand);
      }
      const backPanel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.195, 0.35, 18), hairMat);
      backPanel.position.set(0, -0.09, -0.095);
      backPanel.scale.set(1, 1, 0.56);
      hairGroup.add(backPanel);
    } else {
      const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.065, 0.18), hairMat);
      fringe.position.set(0, 0.175, 0.055);
      fringe.rotation.x = 0.18;
      hairGroup.add(fringe);
    }
  }

  const update = (elapsed: number, phaseOffset: number, excited: number) => {
    const t = elapsed + phaseOffset;
    // Gentle breathing
    torsoGroup.position.y = 0.72 + Math.sin(t * 2.1) * 0.012 + excited * Math.abs(Math.sin(t * 8)) * 0.04;
    headGroup.rotation.y = Math.sin(t * 0.85) * 0.12;
    headGroup.rotation.z = Math.sin(t * 0.6) * 0.035;
    leftArm.rotation.x = Math.sin(t * 1.4) * 0.06 - excited * 0.25;
    rightArm.rotation.x = -Math.sin(t * 1.4) * 0.06 - excited * 0.25;
  };

  return { root, update, dispose: () => disposeObject3D(root) };
}

// =============================================================================
// ANIMAL 3D SCULPTED CHARACTERS (CAT · DOG · RABBIT · HORSE)
// =============================================================================

function createCoatMaterial(appearance: AnimalAppearance): { coatMat: THREE.MeshStandardMaterial; pointMat: THREE.MeshStandardMaterial } {
  const coatTex = createAnimalCoatTexture(appearance);
  const roughness = appearance.coatLength === 'rex' ? 0.92 : appearance.coatLength === 'long' ? 0.82 : 0.68;
  const coatMat = new THREE.MeshStandardMaterial({
    map: coatTex,
    roughness,
    metalness: 0.03,
  });

  const pointColor =
    appearance.pattern === 'colorpoint' || appearance.pattern === 'himalayan' || appearance.pattern === 'bay'
      ? appearance.secondaryHex
      : appearance.primaryHex;
  const pointMat = new THREE.MeshStandardMaterial({
    color: pointColor,
    roughness,
    metalness: 0.03,
  });
  return { coatMat, pointMat };
}

function buildCat3D(appearance: AnimalAppearance, isOffspring: boolean): AnimatedCharacterRig {
  const root = new THREE.Group();
  root.add(buildPedestal(appearance.sex, isOffspring ? 0x14b8a6 : undefined, isOffspring ? 0.56 : 0.64));

  const catGroup = new THREE.Group();
  catGroup.position.y = 0.12;
  const scale = isOffspring ? 0.78 : 1.0;
  catGroup.scale.setScalar(scale);
  root.add(catGroup);

  const { coatMat, pointMat } = createCoatMaterial(appearance);
  const isPointed = appearance.pattern === 'colorpoint';
  const extremMat = isPointed ? pointMat : coatMat;
  const isLong = appearance.coatLength === 'long';
  const noseMat = new THREE.MeshStandardMaterial({ color: 0xe6959c, roughness: 0.35 });
  const innerEarMat = new THREE.MeshStandardMaterial({ color: 0xf2b5bb, roughness: 0.6 });

  const bodyPivot = new THREE.Group();
  catGroup.add(bodyPivot);

  // Graceful seated feline body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 20), coatMat);
  body.scale.set(0.86, 1.15, 1.15);
  body.position.set(0, 0.42, -0.04);
  body.castShadow = true;
  bodyPivot.add(body);

  // Fluffy chest ruff for Longhair (ll)
  if (isLong) {
    const ruff = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 16), coatMat);
    ruff.scale.set(1.06, 0.88, 0.82);
    ruff.position.set(0, 0.66, 0.14);
    bodyPivot.add(ruff);
  }

  // Front legs & paws (extra-wide mitten paws if Polydactyl Pd!)
  const pawWidth = appearance.polydactyl ? 1.42 : 1.0;
  for (const side of [-1, 1]) {
    const frontLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.34, 8, 14), extremMat);
    frontLeg.position.set(side * 0.14, 0.25, 0.2);
    frontLeg.castShadow = true;
    bodyPivot.add(frontLeg);

    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 12), extremMat);
    paw.scale.set(pawWidth, 0.55, 1.25);
    paw.position.set(side * 0.14, 0.045, 0.26);
    bodyPivot.add(paw);

    // Seated haunch
    const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 14), coatMat);
    haunch.scale.set(0.75, 1.05, 1.1);
    haunch.position.set(side * 0.19, 0.22, -0.1);
    bodyPivot.add(haunch);
  }

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.86, 0.17);
  bodyPivot.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.235, 24, 20), isPointed ? pointMat : coatMat);
  cranium.scale.set(1.06, 0.94, 0.96);
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Cute feline muzzle puffs + pink triangle nose
  for (const side of [-1, 1]) {
    const muzzlePuff = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 12), isPointed ? pointMat : coatMat);
    muzzlePuff.position.set(side * 0.048, -0.055, 0.195);
    headGroup.add(muzzlePuff);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.026, 3), noseMat);
  nose.rotation.x = Math.PI / 2;
  nose.rotation.z = Math.PI;
  nose.position.set(0, -0.025, 0.242);
  headGroup.add(nose);

  // Eyes (supports Odd-Eyed Heterochromia!)
  const leftEye = createEyeAssembly(appearance.eyeHex, 1.12);
  leftEye.position.set(-0.088, 0.028, 0.195);
  headGroup.add(leftEye);

  const rightEye = createEyeAssembly(appearance.secondEyeHex ?? appearance.eyeHex, 1.12);
  rightEye.position.set(0.088, 0.028, 0.195);
  headGroup.add(rightEye);

  // Ears: Upright pointed vs Scottish Fold forward-folded cartilage!
  const leftEar = new THREE.Group();
  const rightEar = new THREE.Group();
  leftEar.position.set(-0.145, 0.17, 0.01);
  rightEar.position.set(0.145, 0.17, 0.01);
  headGroup.add(leftEar, rightEar);

  for (const [earG, sign] of [
    [leftEar, -1],
    [rightEar, 1],
  ] as const) {
    if (appearance.earStyle === 'folded') {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.13, 12), extremMat);
      cap.rotation.x = Math.PI * 0.65;
      cap.rotation.z = -sign * 0.55;
      cap.position.set(sign * 0.01, -0.01, 0.05);
      earG.add(cap);
    } else {
      const outer = new THREE.Mesh(new THREE.ConeGeometry(0.082, 0.19, 12), extremMat);
      outer.position.y = 0.06;
      outer.rotation.z = -sign * 0.22;
      outer.castShadow = true;
      earG.add(outer);

      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.13, 10), innerEarMat);
      inner.position.set(sign * 0.008, 0.055, 0.032);
      inner.rotation.z = -sign * 0.22;
      earG.add(inner);
    }
  }

  // Graceful curved tail (plumed if longhair)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.22, -0.34);
  bodyPivot.add(tailPivot);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.04, 0.18, -0.22),
    new THREE.Vector3(0.12, 0.45, -0.28),
    new THREE.Vector3(0.08, 0.68, -0.18),
  ]);
  const tailMesh = new THREE.Mesh(
    new THREE.TubeGeometry(tailCurve, 20, isLong ? 0.072 : 0.042, 10, false),
    extremMat
  );
  tailMesh.castShadow = true;
  tailPivot.add(tailMesh);

  const update = (elapsed: number, phaseOffset: number, excited: number) => {
    const t = elapsed + phaseOffset;
    bodyPivot.scale.y = 1 + Math.sin(t * 2.4) * 0.018;
    headGroup.rotation.y = Math.sin(t * 0.95) * 0.16;
    headGroup.rotation.z = Math.sin(t * 0.7) * 0.06;
    tailPivot.rotation.y = Math.sin(t * (2.2 + excited * 4.5)) * (0.28 + excited * 0.18);
    leftEar.rotation.z = Math.sin(t * 3.1) > 0.92 ? 0.14 : 0;
    rightEar.rotation.z = Math.sin(t * 2.7 + 1.5) > 0.92 ? -0.14 : 0;
  };

  return { root, update, dispose: () => disposeObject3D(root) };
}

function buildDog3D(appearance: AnimalAppearance, isOffspring: boolean): AnimatedCharacterRig {
  const root = new THREE.Group();
  root.add(buildPedestal(appearance.sex, isOffspring ? 0x14b8a6 : undefined, isOffspring ? 0.56 : 0.66));

  const dogGroup = new THREE.Group();
  dogGroup.position.y = 0.12;
  dogGroup.scale.setScalar(isOffspring ? 0.76 : 1.0);
  root.add(dogGroup);

  const { coatMat } = createCoatMaterial(appearance);
  const isLong = appearance.coatLength === 'long';
  const noseMat = new THREE.MeshStandardMaterial({
    color: appearance.primaryHex === '#663B24' ? 0x4b2a19 : 0x18181b,
    roughness: 0.25,
  });

  const bodyPivot = new THREE.Group();
  dogGroup.add(bodyPivot);

  // Standing athletic canine torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.54, 10, 20), coatMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.54, 0);
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Feathered chest ruff for long-coated breeds
  if (isLong) {
    const chestMane = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 16), coatMat);
    chestMane.scale.set(0.95, 1.05, 0.85);
    chestMane.position.set(0, 0.58, 0.28);
    bodyPivot.add(chestMane);
  }

  // Four sturdy legs
  const legCoords: [number, number][] = [
    [-0.14, 0.28],
    [0.14, 0.28],
    [-0.14, -0.28],
    [0.14, -0.28],
  ];
  for (const [lx, lz] of legCoords) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.38, 8, 12), coatMat);
    leg.position.set(lx, 0.25, lz);
    leg.castShadow = true;
    bodyPivot.add(leg);

    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), coatMat);
    paw.scale.set(1.0, 0.55, 1.25);
    paw.position.set(lx, 0.04, lz + 0.04);
    bodyPivot.add(paw);
  }

  // Neck + Sculpted Canine Head & Snout
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.24, 16), coatMat);
  neck.position.set(0, 0.72, 0.29);
  neck.rotation.x = 0.35;
  bodyPivot.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.89, 0.39);
  bodyPivot.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.21, 22, 18), coatMat);
  cranium.scale.set(0.96, 0.94, 1.05);
  cranium.castShadow = true;
  headGroup.add(cranium);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.12, 0.24), coatMat);
  snout.position.set(0, -0.045, 0.2);
  snout.castShadow = true;
  headGroup.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), noseMat);
  nose.scale.set(1.2, 0.85, 0.9);
  nose.position.set(0, -0.015, 0.32);
  headGroup.add(nose);

  // Expressive Eyes (supports Merle heterochromia!)
  const leftEye = createEyeAssembly(appearance.eyeHex, 1.02);
  leftEye.position.set(-0.085, 0.04, 0.175);
  headGroup.add(leftEye);

  const rightEye = createEyeAssembly(appearance.secondEyeHex ?? appearance.eyeHex, 1.02);
  rightEye.position.set(0.085, 0.04, 0.175);
  headGroup.add(rightEye);

  // Upright vs Floppy Ears
  const leftEar = new THREE.Group();
  const rightEar = new THREE.Group();
  leftEar.position.set(-0.15, 0.13, -0.02);
  rightEar.position.set(0.15, 0.13, -0.02);
  headGroup.add(leftEar, rightEar);

  for (const [earG, sign] of [
    [leftEar, -1],
    [rightEar, 1],
  ] as const) {
    if (appearance.earStyle === 'floppy') {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.19, 8, 12), coatMat);
      ear.scale.set(0.55, 1, 1.1);
      ear.position.set(sign * 0.045, -0.1, 0.01);
      ear.rotation.z = sign * 0.28;
      ear.castShadow = true;
      earG.add(ear);
    } else {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 12), coatMat);
      ear.position.set(0, 0.1, 0);
      ear.rotation.z = -sign * 0.18;
      ear.castShadow = true;
      earG.add(ear);
    }
  }

  // Cheerful wagging tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.62, -0.44);
  bodyPivot.add(tailPivot);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.16, -0.18),
    new THREE.Vector3(0, 0.34, -0.22),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, isLong ? 0.068 : 0.038, 10, false), coatMat);
  tail.castShadow = true;
  tailPivot.add(tail);

  const update = (elapsed: number, phaseOffset: number, excited: number) => {
    const t = elapsed + phaseOffset;
    bodyPivot.position.y = Math.sin(t * 2.5) * 0.012 + excited * Math.abs(Math.sin(t * 9)) * 0.04;
    headGroup.rotation.y = Math.sin(t * 0.9) * 0.15;
    headGroup.rotation.z = Math.sin(t * 0.65) * 0.08;
    tailPivot.rotation.z = Math.sin(t * (5.2 + excited * 7)) * (0.38 + excited * 0.22);
  };

  return { root, update, dispose: () => disposeObject3D(root) };
}

function buildRabbit3D(appearance: AnimalAppearance, isOffspring: boolean): AnimatedCharacterRig {
  const root = new THREE.Group();
  root.add(buildPedestal(appearance.sex, isOffspring ? 0x14b8a6 : undefined, isOffspring ? 0.54 : 0.62));

  const rabbitGroup = new THREE.Group();
  rabbitGroup.position.y = 0.12;
  const scale = (isOffspring ? 0.8 : 1.0) * appearance.bodyScale;
  rabbitGroup.scale.setScalar(scale);
  root.add(rabbitGroup);

  const { coatMat, pointMat } = createCoatMaterial(appearance);
  const isHimi = appearance.pattern === 'himalayan';
  const extremMat = isHimi ? pointMat : coatMat;
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf4adb6, roughness: 0.5 });

  const bodyPivot = new THREE.Group();
  rabbitGroup.add(bodyPivot);

  // Round cozy lagomorph body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 20), coatMat);
  body.scale.set(0.95, 0.92, 1.2);
  body.position.set(0, 0.34, -0.04);
  body.castShadow = true;
  bodyPivot.add(body);

  // Feet
  for (const side of [-1, 1]) {
    const hindFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.18, 8, 12), extremMat);
    hindFoot.rotation.x = Math.PI / 2;
    hindFoot.position.set(side * 0.2, 0.07, 0.04);
    bodyPivot.add(hindFoot);

    const frontPaw = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), extremMat);
    frontPaw.scale.set(0.85, 0.7, 1.2);
    frontPaw.position.set(side * 0.12, 0.07, 0.28);
    bodyPivot.add(frontPaw);
  }

  // Fluffy cotton tail
  const tail = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 16, 16),
    isHimi ? pointMat : new THREE.MeshStandardMaterial({ color: 0xf8f7f4, roughness: 0.9 })
  );
  tail.position.set(0, 0.24, -0.44);
  bodyPivot.add(tail);

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.62, 0.24);
  bodyPivot.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 20), coatMat);
  head.scale.set(1.0, 0.94, 1.06);
  head.castShadow = true;
  headGroup.add(head);

  // Himalayan nose mask
  if (isHimi) {
    const mask = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 14), pointMat);
    mask.scale.set(1.05, 0.8, 0.8);
    mask.position.set(0, -0.04, 0.21);
    headGroup.add(mask);
  }

  // Twitching nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), pinkMat);
  nose.position.set(0, -0.02, 0.255);
  headGroup.add(nose);

  // Eyes (ruby for Albino/Himalayan)
  for (const side of [-1, 1]) {
    const eye = createEyeAssembly(appearance.eyeHex, 1.06);
    eye.position.set(side * 0.115, 0.045, 0.178);
    headGroup.add(eye);
  }

  // Tall Upright vs Lop Ears (shorter on True Dwarf!)
  const leftEar = new THREE.Group();
  const rightEar = new THREE.Group();
  leftEar.position.set(-0.09, 0.2, -0.04);
  rightEar.position.set(0.09, 0.2, -0.04);
  headGroup.add(leftEar, rightEar);

  const earLen = appearance.bodyScale < 0.9 ? 0.28 : 0.42;
  for (const [earG, sign] of [
    [leftEar, -1],
    [rightEar, 1],
  ] as const) {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, earLen, 8, 12), extremMat);
    ear.scale.set(0.85, 1, 0.45);
    ear.castShadow = true;
    if (appearance.earStyle === 'lop') {
      ear.position.set(sign * 0.13, -0.18, 0.02);
      ear.rotation.z = sign * 0.35;
    } else {
      ear.position.set(sign * 0.03, earLen * 0.52, -0.02);
      ear.rotation.z = -sign * 0.18;
      ear.rotation.x = -0.15;
    }
    earG.add(ear);
  }

  const update = (elapsed: number, phaseOffset: number, excited: number) => {
    const t = elapsed + phaseOffset;
    bodyPivot.scale.y = 1 + Math.sin(t * 3.0) * 0.022;
    nose.position.y = -0.02 + Math.sin(t * 14) * 0.008;
    headGroup.rotation.y = Math.sin(t * 0.9) * 0.14;
    if (appearance.earStyle !== 'lop') {
      leftEar.rotation.x = Math.sin(t * 2.2) * 0.07;
      rightEar.rotation.x = Math.sin(t * 2.2 + 0.6) * 0.07;
    }
    bodyPivot.position.y = excited * Math.abs(Math.sin(t * 8)) * 0.08;
  };

  return { root, update, dispose: () => disposeObject3D(root) };
}

function buildHorse3D(appearance: AnimalAppearance, isOffspring: boolean): AnimatedCharacterRig {
  const root = new THREE.Group();
  root.add(buildPedestal(appearance.sex, isOffspring ? 0x14b8a6 : undefined, isOffspring ? 0.62 : 0.72));

  const horseGroup = new THREE.Group();
  horseGroup.position.y = 0.12;
  horseGroup.scale.setScalar(isOffspring ? 0.72 : 0.92);
  root.add(horseGroup);

  const { coatMat, pointMat } = createCoatMaterial(appearance);
  const maneMat = new THREE.MeshStandardMaterial({
    color: appearance.secondaryHex,
    roughness: 0.78,
    metalness: 0.04,
  });
  const hoofMat = new THREE.MeshStandardMaterial({
    color: appearance.pattern === 'lethal-white' ? 0xe5d3c6 : 0x26262a,
    roughness: 0.35,
  });

  const bodyPivot = new THREE.Group();
  horseGroup.add(bodyPivot);

  // Muscular equine barrel
  const barrel = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.74, 12, 24), coatMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.88, 0);
  barrel.castShadow = true;
  bodyPivot.add(barrel);

  // Four legs (dark lower legs for Bay / Buckskin!)
  const legMat = appearance.pattern === 'bay' ? pointMat : coatMat;
  const legs: [number, number][] = [
    [-0.16, 0.36],
    [0.16, 0.36],
    [-0.16, -0.36],
    [0.16, -0.36],
  ];
  for (const [lx, lz] of legs) {
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.36, 8, 12), coatMat);
    upper.position.set(lx, 0.56, lz);
    upper.castShadow = true;
    bodyPivot.add(upper);

    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.36, 8, 12), legMat);
    lower.position.set(lx, 0.25, lz);
    lower.castShadow = true;
    bodyPivot.add(lower);

    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.08, 12), hoofMat);
    hoof.position.set(lx, 0.04, lz + 0.015);
    bodyPivot.add(hoof);
  }

  // Arched Neck + Head Group
  const neckHead = new THREE.Group();
  neckHead.position.set(0, 1.0, 0.38);
  bodyPivot.add(neckHead);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.195, 0.56, 18), coatMat);
  neck.position.set(0, 0.24, 0.14);
  neck.rotation.x = 0.5;
  neck.castShadow = true;
  neckHead.add(neck);

  // Sculpted flowing mane crest
  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.54, 0.14), maneMat);
  mane.position.set(0, 0.28, 0.02);
  mane.rotation.x = 0.5;
  neckHead.add(mane);

  // Head + long equine muzzle
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.165, 18, 16), coatMat);
  cranium.position.set(0, 0.52, 0.27);
  cranium.castShadow = true;
  neckHead.add(cranium);

  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.135, 0.34, 16), coatMat);
  muzzle.position.set(0, 0.42, 0.44);
  muzzle.rotation.x = Math.PI * 0.64;
  muzzle.castShadow = true;
  neckHead.add(muzzle);

  // Eyes (blue on Cremello / Perlino / Frame Overo / OLWS!)
  for (const side of [-1, 1]) {
    const eye = createEyeAssembly(appearance.eyeHex, 0.85);
    eye.position.set(side * 0.125, 0.54, 0.33);
    eye.rotation.y = side * 0.65;
    neckHead.add(eye);

    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.14, 10), legMat);
    ear.position.set(side * 0.085, 0.69, 0.23);
    ear.rotation.z = -side * 0.16;
    neckHead.add(ear);
  }

  // Flowing Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.94, -0.54);
  bodyPivot.add(tailPivot);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, -0.18, -0.16),
    new THREE.Vector3(0, -0.52, -0.18),
    new THREE.Vector3(0, -0.74, -0.1),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 18, 0.068, 10, false), maneMat);
  tail.castShadow = true;
  tailPivot.add(tail);

  const update = (elapsed: number, phaseOffset: number, excited: number) => {
    const t = elapsed + phaseOffset;
    bodyPivot.position.y = Math.sin(t * 1.9) * 0.012;
    neckHead.rotation.x = Math.sin(t * 1.2) * 0.06 - excited * 0.08;
    neckHead.rotation.y = Math.sin(t * 0.7) * 0.1;
    tailPivot.rotation.z = Math.sin(t * (2.2 + excited * 4)) * (0.18 + excited * 0.14);
  };

  return { root, update, dispose: () => disposeObject3D(root) };
}

export function buildAnimalCharacter(appearance: AnimalAppearance, isOffspring = false): AnimatedCharacterRig {
  if (appearance.species === 'cat') return buildCat3D(appearance, isOffspring);
  if (appearance.species === 'dog') return buildDog3D(appearance, isOffspring);
  if (appearance.species === 'rabbit') return buildRabbit3D(appearance, isOffspring);
  return buildHorse3D(appearance, isOffspring);
}
