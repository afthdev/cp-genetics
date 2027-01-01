import * as THREE from 'three';

export interface DnaBridgeRig {
  group: THREE.Group;
  helixGroup: THREE.Group;
  burstRing: THREE.Mesh;
  gameteGroup: THREE.Group;
  update: (elapsed: number, crossProgress: number) => void;
}

/**
 * Builds an animated horizontal 3D Double-Helix DNA bridge connecting Male (left, cobalt)
 * and Female (right, rose) specimens, plus a recombination energy burst for mating animations.
 */
export function buildDnaBridge(): DnaBridgeRig {
  const group = new THREE.Group();
  const helixGroup = new THREE.Group();
  group.add(helixGroup);

  const strandBlueMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.2,
  });
  const strandPinkMat = new THREE.MeshStandardMaterial({
    color: 0xec4899,
    emissive: 0xbe185d,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.2,
  });
  const rungTealMat = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    emissive: 0x0f766e,
    emissiveIntensity: 0.35,
    roughness: 0.3,
    metalness: 0.15,
  });
  const rungAmberMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xb45309,
    emissiveIntensity: 0.3,
    roughness: 0.3,
    metalness: 0.15,
  });

  const span = 2.6;
  const steps = 20;
  const radius = 0.22;
  const nodeGeo = new THREE.SphereGeometry(0.042, 12, 12);
  const rungGeo = new THREE.CylinderGeometry(0.015, 0.015, radius * 2, 8);

  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const x = (t - 0.5) * span;
    const angle = t * Math.PI * 3.5;

    const y1 = Math.sin(angle) * radius;
    const z1 = Math.cos(angle) * radius;
    const y2 = -y1;
    const z2 = -z1;

    const s1 = new THREE.Mesh(nodeGeo, strandBlueMat);
    s1.position.set(x, y1, z1);
    helixGroup.add(s1);

    const s2 = new THREE.Mesh(nodeGeo, strandPinkMat);
    s2.position.set(x, y2, z2);
    helixGroup.add(s2);

    if (i % 2 === 0) {
      const rung = new THREE.Mesh(rungGeo, i % 4 === 0 ? rungTealMat : rungAmberMat);
      rung.position.set(x, 0, 0);
      rung.rotation.x = Math.PI / 2 - angle;
      helixGroup.add(rung);
    }
  }

  helixGroup.position.set(0, 1.32, -0.35);

  // Recombination energy ring at center (animates during "Simulate Cross")
  const burstRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.032, 16, 48),
    new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x14b8a6,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0,
      roughness: 0.2,
    })
  );
  burstRing.position.set(0, 1.1, 0.1);
  group.add(burstRing);

  // Gamete orbs that travel from left (male) and right (female) toward center during cross
  const gameteGroup = new THREE.Group();
  const maleGametes: THREE.Mesh[] = [];
  const femaleGametes: THREE.Mesh[] = [];
  const orbGeo = new THREE.SphereGeometry(0.068, 16, 16);

  for (let i = 0; i < 4; i++) {
    const mg = new THREE.Mesh(orbGeo, strandBlueMat);
    mg.visible = false;
    gameteGroup.add(mg);
    maleGametes.push(mg);

    const fg = new THREE.Mesh(orbGeo, strandPinkMat);
    fg.visible = false;
    gameteGroup.add(fg);
    femaleGametes.push(fg);
  }
  group.add(gameteGroup);

  const update = (elapsed: number, crossProgress: number) => {
    helixGroup.rotation.x = elapsed * 0.95;
    helixGroup.position.y = 1.32 + Math.sin(elapsed * 1.4) * 0.04;

    if (crossProgress > 0 && crossProgress < 1) {
      // Phase 1 (0..0.55): gametes spiral inward from both pedestals toward center
      const travel = Math.min(1, crossProgress / 0.55);
      const easeTravel = 1 - Math.pow(1 - travel, 3);
      for (let i = 0; i < maleGametes.length; i++) {
        const mg = maleGametes[i]!;
        const fg = femaleGametes[i]!;
        const show = crossProgress < 0.62;
        mg.visible = show;
        fg.visible = show;
        const phase = elapsed * 6 + i * (Math.PI / 2);
        const swirlR = (1 - easeTravel) * 0.34;
        mg.position.set(-1.55 * (1 - easeTravel), 1.1 + Math.sin(phase) * swirlR, 0.1 + Math.cos(phase) * swirlR);
        fg.position.set(1.55 * (1 - easeTravel), 1.1 - Math.sin(phase) * swirlR, 0.1 - Math.cos(phase) * swirlR);
        const sc = 0.7 + Math.sin(travel * Math.PI) * 0.5;
        mg.scale.setScalar(sc);
        fg.scale.setScalar(sc);
      }

      // Phase 2 (0.48..1): teal recombination ring expands & fades gracefully
      const burstMat = burstRing.material as THREE.MeshStandardMaterial;
      if (crossProgress >= 0.45) {
        const bt = (crossProgress - 0.45) / 0.55;
        burstRing.scale.setScalar(0.35 + bt * 2.2);
        burstRing.rotation.y = bt * Math.PI * 1.6;
        burstRing.rotation.x = Math.PI * 0.35 + bt * 0.6;
        burstMat.opacity = Math.sin(bt * Math.PI) * 0.85;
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
