import * as THREE from 'three';

export interface DnaBridgeRig {
  group: THREE.Group;
  helixGroup: THREE.Group;
  burstRing: THREE.Mesh;
  gameteGroup: THREE.Group;
  update: (elapsed: number, crossProgress: number) => void;
}

/**
 * Refined studio-grade 3D Double-Helix DNA Bridge with continuous pearlescent backbone tubes
 * and base-pair rungs connecting Male (cobalt) and Female (rose) figures.
 */
export function buildDnaBridge(): DnaBridgeRig {
  const group = new THREE.Group();
  const helixGroup = new THREE.Group();
  group.add(helixGroup);

  const strandBlueMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b82f6,
    emissive: 0x1e40af,
    emissiveIntensity: 0.22,
    roughness: 0.22,
    metalness: 0.15,
    clearcoat: 0.7,
    transparent: true,
    opacity: 0.88,
  });
  const strandPinkMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9467e,
    emissive: 0x9d174d,
    emissiveIntensity: 0.22,
    roughness: 0.22,
    metalness: 0.15,
    clearcoat: 0.7,
    transparent: true,
    opacity: 0.88,
  });
  const rungTealMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e8e7e,
    roughness: 0.28,
    metalness: 0.1,
    clearcoat: 0.5,
    transparent: true,
    opacity: 0.76,
  });
  const rungWarmMat = new THREE.MeshPhysicalMaterial({
    color: 0xd99b43,
    roughness: 0.28,
    metalness: 0.1,
    clearcoat: 0.5,
    transparent: true,
    opacity: 0.76,
  });

  const span = 2.05;
  const steps = 42;
  const radius = 0.135;

  const pts1: THREE.Vector3[] = [];
  const pts2: THREE.Vector3[] = [];
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const x = (t - 0.5) * span;
    const angle = t * Math.PI * 3.6;
    const y1 = Math.sin(angle) * radius;
    const z1 = Math.cos(angle) * radius;
    pts1.push(new THREE.Vector3(x, y1, z1));
    pts2.push(new THREE.Vector3(x, -y1, -z1));
  }

  // Smooth continuous helical backbones (no toy-like dotted balls)
  const curve1 = new THREE.CatmullRomCurve3(pts1);
  const curve2 = new THREE.CatmullRomCurve3(pts2);
  helixGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve1, 64, 0.017, 10, false), strandBlueMat));
  helixGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve2, 64, 0.017, 10, false), strandPinkMat));

  // Delicate base-pair rungs with subtle center nucleotide joints
  const rungGeo = new THREE.CylinderGeometry(0.0085, 0.0085, radius * 2, 8);
  const jointGeo = new THREE.SphereGeometry(0.016, 10, 10);
  for (let i = 2; i < steps - 2; i += 3) {
    const t = i / (steps - 1);
    const x = (t - 0.5) * span;
    const angle = t * Math.PI * 3.6;
    const mat = i % 6 === 0 ? rungTealMat : rungWarmMat;
    const rung = new THREE.Mesh(rungGeo, mat);
    rung.position.set(x, 0, 0);
    rung.rotation.x = Math.PI / 2 - angle;
    helixGroup.add(rung);

    const joint = new THREE.Mesh(jointGeo, mat);
    joint.position.set(x, 0, 0);
    helixGroup.add(joint);
  }

  helixGroup.position.set(0, 1.38, -0.52);
  helixGroup.userData.skipAoPass = true;
  helixGroup.traverse((c) => {
    c.userData.skipAoPass = true;
  });

  // Subtle luminous recombination ring during "Simulate Cross"
  const burstRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.018, 14, 56),
    new THREE.MeshStandardMaterial({
      color: 0x1e8e7e,
      emissive: 0x14b8a6,
      emissiveIntensity: 0.75,
      transparent: true,
      opacity: 0,
      roughness: 0.2,
    })
  );
  burstRing.position.set(0, 0.92, 0.22);
  burstRing.userData.skipAoPass = true;
  group.add(burstRing);

  const gameteGroup = new THREE.Group();
  const maleGametes: THREE.Mesh[] = [];
  const femaleGametes: THREE.Mesh[] = [];
  const orbGeo = new THREE.SphereGeometry(0.04, 14, 14);

  for (let i = 0; i < 4; i++) {
    const mg = new THREE.Mesh(orbGeo, strandBlueMat);
    mg.visible = false;
    mg.userData.skipAoPass = true;
    gameteGroup.add(mg);
    maleGametes.push(mg);

    const fg = new THREE.Mesh(orbGeo, strandPinkMat);
    fg.visible = false;
    fg.userData.skipAoPass = true;
    gameteGroup.add(fg);
    femaleGametes.push(fg);
  }
  group.add(gameteGroup);

  const update = (elapsed: number, crossProgress: number) => {
    helixGroup.rotation.x = elapsed * 0.65;
    helixGroup.position.y = 1.38 + Math.sin(elapsed * 1.1) * 0.025;

    if (crossProgress > 0 && crossProgress < 1) {
      const travel = Math.min(1, crossProgress / 0.55);
      const easeTravel = 1 - Math.pow(1 - travel, 3);
      for (let i = 0; i < maleGametes.length; i++) {
        const mg = maleGametes[i]!;
        const fg = femaleGametes[i]!;
        const show = crossProgress < 0.62;
        mg.visible = show;
        fg.visible = show;
        const phase = elapsed * 5.2 + i * (Math.PI / 2);
        const swirlR = (1 - easeTravel) * 0.26;
        mg.position.set(-1.3 * (1 - easeTravel), 0.96 + Math.sin(phase) * swirlR, 0.12 + Math.cos(phase) * swirlR);
        fg.position.set(1.3 * (1 - easeTravel), 0.96 - Math.sin(phase) * swirlR, 0.12 - Math.cos(phase) * swirlR);
        const sc = 0.75 + Math.sin(travel * Math.PI) * 0.45;
        mg.scale.setScalar(sc);
        fg.scale.setScalar(sc);
      }

      const burstMat = burstRing.material as THREE.MeshStandardMaterial;
      if (crossProgress >= 0.45) {
        const bt = (crossProgress - 0.45) / 0.55;
        burstRing.scale.setScalar(0.35 + bt * 1.9);
        burstRing.rotation.y = bt * Math.PI * 1.4;
        burstRing.rotation.x = Math.PI * 0.35 + bt * 0.5;
        burstMat.opacity = Math.sin(bt * Math.PI) * 0.78;
      } else {
        burstMat.opacity = 0;
      }
    } else {
      for (const mg of maleGametes) mg.visible = false;
      for (const fg of femaleGametes) fg.visible = false;
      (burstRing.material as THREE.MeshStandardMaterial).opacity = 0;
    }
  };

  return { group, helixGroup, burstRing, gameteGroup, update };
}
