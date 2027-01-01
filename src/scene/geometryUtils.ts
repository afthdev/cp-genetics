import * as THREE from 'three';
import type { Sex } from '../types/genetics';

export interface HumanProportions {
  sex: Sex;
  isChild: boolean;
  shoulderHalfW: number;
  chestW: number;
  chestD: number;
  waistW: number;
  waistD: number;
  hipW: number;
  hipD: number;
  thighSpacing: number;
  thighRadius: number;
  armRadius: number;
  jawScale: number;
  neckRadius: number;
}

export function getHumanProportions(sex: Sex, isChild = false): HumanProportions {
  if (isChild) {
    return {
      sex,
      isChild: true,
      shoulderHalfW: 0.165,
      chestW: 0.136,
      chestD: 0.092,
      waistW: 0.118,
      waistD: 0.086,
      hipW: 0.142,
      hipD: 0.096,
      thighSpacing: 0.084,
      thighRadius: 0.06,
      armRadius: 0.036,
      jawScale: 0.9,
      neckRadius: 0.047,
    };
  }
  if (sex === 'female') {
    return {
      sex: 'female',
      isChild: false,
      shoulderHalfW: 0.18,
      chestW: 0.146,
      chestD: 0.098,
      waistW: 0.112,
      waistD: 0.086,
      hipW: 0.174,
      hipD: 0.112,
      thighSpacing: 0.096,
      thighRadius: 0.068,
      armRadius: 0.038,
      jawScale: 0.9,
      neckRadius: 0.052,
    };
  }
  return {
    sex: 'male',
    isChild: false,
    shoulderHalfW: 0.218,
    chestW: 0.172,
    chestD: 0.114,
    waistW: 0.136,
    waistD: 0.098,
    hipW: 0.156,
    hipD: 0.104,
    thighSpacing: 0.094,
    thighRadius: 0.072,
    armRadius: 0.046,
    jawScale: 1.04,
    neckRadius: 0.061,
  };
}

export interface LoftSlice {
  y: number;
  rx: number;
  rz: number;
  ox?: number;
  oz?: number;
  shape?: (angle: number) => { sx: number; sz: number; dx?: number; dz?: number };
}

/**
 * Generates a smooth, watertight 3D lofted geometry along the Y axis using Catmull-Rom spline interpolation
 * between horizontal elliptical slices (same sculpting foundation as Humanitor).
 */
export function createEllipticalLoft(
  slices: LoftSlice[],
  radialSegments = 36,
  subdivisionsPerSpan = 3
): THREE.BufferGeometry {
  if (slices.length < 2) {
    return new THREE.SphereGeometry(0.05, 16, 12);
  }

  const yPts = slices.map((s, i) => new THREE.Vector2(i, s.y));
  const rxPts = slices.map((s, i) => new THREE.Vector2(i, s.rx));
  const rzPts = slices.map((s, i) => new THREE.Vector2(i, s.rz));
  const oxPts = slices.map((s, i) => new THREE.Vector2(i, s.ox ?? 0));
  const ozPts = slices.map((s, i) => new THREE.Vector2(i, s.oz ?? 0));

  const totalSteps = (slices.length - 1) * subdivisionsPerSpan;
  const sampled: { y: number; rx: number; rz: number; ox: number; oz: number; tIndex: number }[] = [];

  const evalSpline = (pts: THREE.Vector2[], idx: number): number => {
    const n = pts.length;
    const i1 = Math.min(Math.floor(idx), n - 2);
    const localT = idx - i1;
    const p0 = pts[Math.max(0, i1 - 1)]!.y;
    const p1 = pts[i1]!.y;
    const p2 = pts[Math.min(n - 1, i1 + 1)]!.y;
    const p3 = pts[Math.min(n - 1, i1 + 2)]!.y;
    const t2 = localT * localT;
    const t3 = t2 * localT;
    return (
      0.5 *
      (2 * p1 +
        (-p0 + p2) * localT +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
        (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
    );
  };

  for (let step = 0; step <= totalSteps; step += 1) {
    const idx = (step / totalSteps) * (slices.length - 1);
    sampled.push({
      y: evalSpline(yPts, idx),
      rx: Math.max(0.001, evalSpline(rxPts, idx)),
      rz: Math.max(0.001, evalSpline(rzPts, idx)),
      ox: evalSpline(oxPts, idx),
      oz: evalSpline(ozPts, idx),
      tIndex: idx,
    });
  }

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const ringCount = sampled.length;
  const stride = radialSegments + 1;

  for (let r = 0; r < ringCount; r += 1) {
    const s = sampled[r]!;
    const v = r / (ringCount - 1);
    const baseIdx = Math.min(Math.floor(s.tIndex), slices.length - 2);
    const frac = s.tIndex - baseIdx;
    const smoothFrac = frac * frac * (3 - 2 * frac);
    const shapeA = slices[baseIdx]?.shape;
    const shapeB = slices[baseIdx + 1]?.shape;

    for (let seg = 0; seg <= radialSegments; seg += 1) {
      const u = seg / radialSegments;
      const angle = u * Math.PI * 2;
      let sx = 1;
      let sz = 1;
      let dx = 0;
      let dz = 0;

      if (shapeA || shapeB) {
        const a = shapeA ? shapeA(angle) : { sx: 1, sz: 1, dx: 0, dz: 0 };
        const b = shapeB ? shapeB(angle) : { sx: 1, sz: 1, dx: 0, dz: 0 };
        sx = a.sx * (1 - smoothFrac) + b.sx * smoothFrac;
        sz = a.sz * (1 - smoothFrac) + b.sz * smoothFrac;
        dx = (a.dx ?? 0) * (1 - smoothFrac) + (b.dx ?? 0) * smoothFrac;
        dz = (a.dz ?? 0) * (1 - smoothFrac) + (b.dz ?? 0) * smoothFrac;
      }

      const x = s.ox + Math.cos(angle) * s.rx * sx + dx;
      const z = s.oz + Math.sin(angle) * s.rz * sz + dz;
      positions.push(x, s.y, z);
      uvs.push(u, v);
    }
  }

  for (let r = 0; r < ringCount - 1; r += 1) {
    for (let seg = 0; seg < radialSegments; seg += 1) {
      const a = r * stride + seg;
      const b = a + 1;
      const c = (r + 1) * stride + seg;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Generates a watertight organic elliptical loft along the Z axis (ideal for quadruped bodies,
 * animal ribcages, muscular haunches, necks, and tapered anatomical muzzles!).
 */
export interface ZLoftSlice {
  z: number;
  rx: number;
  ry: number;
  ox?: number;
  oy?: number;
  shape?: (angle: number) => { sx: number; sy: number; dx?: number; dy?: number };
}

export function createHorizontalLoft(
  slices: ZLoftSlice[],
  radialSegments = 36,
  subdivisionsPerSpan = 3
): THREE.BufferGeometry {
  if (slices.length < 2) {
    return new THREE.SphereGeometry(0.05, 16, 12);
  }
  const zPts = slices.map((s, i) => new THREE.Vector2(i, s.z));
  const rxPts = slices.map((s, i) => new THREE.Vector2(i, s.rx));
  const ryPts = slices.map((s, i) => new THREE.Vector2(i, s.ry));
  const oxPts = slices.map((s, i) => new THREE.Vector2(i, s.ox ?? 0));
  const oyPts = slices.map((s, i) => new THREE.Vector2(i, s.oy ?? 0));

  const totalSteps = (slices.length - 1) * subdivisionsPerSpan;
  const sampled: { z: number; rx: number; ry: number; ox: number; oy: number; tIndex: number }[] = [];

  const evalSpline = (pts: THREE.Vector2[], idx: number): number => {
    const n = pts.length;
    const i1 = Math.min(Math.floor(idx), n - 2);
    const localT = idx - i1;
    const p0 = pts[Math.max(0, i1 - 1)]!.y;
    const p1 = pts[i1]!.y;
    const p2 = pts[Math.min(n - 1, i1 + 1)]!.y;
    const p3 = pts[Math.min(n - 1, i1 + 2)]!.y;
    const t2 = localT * localT;
    const t3 = t2 * localT;
    return (
      0.5 *
      (2 * p1 +
        (-p0 + p2) * localT +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
        (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
    );
  };

  for (let step = 0; step <= totalSteps; step += 1) {
    const idx = (step / totalSteps) * (slices.length - 1);
    sampled.push({
      z: evalSpline(zPts, idx),
      rx: Math.max(0.001, evalSpline(rxPts, idx)),
      ry: Math.max(0.001, evalSpline(ryPts, idx)),
      ox: evalSpline(oxPts, idx),
      oy: evalSpline(oyPts, idx),
      tIndex: idx,
    });
  }

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const ringCount = sampled.length;
  const stride = radialSegments + 1;

  for (let r = 0; r < ringCount; r += 1) {
    const s = sampled[r]!;
    const uLen = r / (ringCount - 1);
    const baseIdx = Math.min(Math.floor(s.tIndex), slices.length - 2);
    const frac = s.tIndex - baseIdx;
    const smoothFrac = frac * frac * (3 - 2 * frac);
    const shapeA = slices[baseIdx]?.shape;
    const shapeB = slices[baseIdx + 1]?.shape;

    for (let seg = 0; seg <= radialSegments; seg += 1) {
      const vRing = seg / radialSegments;
      // Angle 0 at top (+Y), PI/2 at right (+X), PI at belly (-Y) so coat UV v=0 is spine & v=1 is belly!
      const angle = vRing * Math.PI * 2;
      let sx = 1;
      let sy = 1;
      let dx = 0;
      let dy = 0;

      if (shapeA || shapeB) {
        const a = shapeA ? shapeA(angle) : { sx: 1, sy: 1, dx: 0, dy: 0 };
        const b = shapeB ? shapeB(angle) : { sx: 1, sy: 1, dx: 0, dy: 0 };
        sx = a.sx * (1 - smoothFrac) + b.sx * smoothFrac;
        sy = a.sy * (1 - smoothFrac) + b.sy * smoothFrac;
        dx = (a.dx ?? 0) * (1 - smoothFrac) + (b.dx ?? 0) * smoothFrac;
        dy = (a.dy ?? 0) * (1 - smoothFrac) + (b.dy ?? 0) * smoothFrac;
      }

      const x = s.ox + Math.sin(angle) * s.rx * sx + dx;
      const y = s.oy + Math.cos(angle) * s.ry * sy + dy;
      positions.push(x, y, s.z);
      // With CanvasTexture flipY=true: v=1 is TOP of canvas (spine, angle=0) and v=0 is BOTTOM (belly, angle=PI)!
      const spineToBellyV = (1 + Math.cos(angle)) * 0.5;
      uvs.push(uLen, spineToBellyV);
    }
  }

  for (let r = 0; r < ringCount - 1; r += 1) {
    for (let seg = 0; seg < radialSegments; seg += 1) {
      const a = r * stride + seg;
      const b = a + 1;
      const c = (r + 1) * stride + seg;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function createEllipticalTube(
  points: THREE.Vector3[],
  radiusNFn: number | ((t: number) => number),
  radiusBFn: number | ((t: number) => number),
  tubularSegments = 24,
  radialSegments = 14,
  capEnds = true,
  upRef?: THREE.Vector3
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const stride = radialSegments + 1;

  const tangent = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const binormal = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i += 1) {
    const t = i / tubularSegments;
    const p = curve.getPointAt(t);

    if (upRef) {
      curve.getTangentAt(t, tangent).normalize();
      binormal.crossVectors(tangent, upRef);
      if (binormal.lengthSq() < 1e-6) {
        binormal.copy(frames.binormals[i]!);
      } else {
        binormal.normalize();
      }
      normal.crossVectors(binormal, tangent).normalize();
    } else {
      normal.copy(frames.normals[i]!);
      binormal.copy(frames.binormals[i]!);
    }

    const rN = typeof radiusNFn === 'function' ? Math.max(0.0005, radiusNFn(t)) : radiusNFn;
    const rB = typeof radiusBFn === 'function' ? Math.max(0.0005, radiusBFn(t)) : radiusBFn;

    for (let j = 0; j <= radialSegments; j += 1) {
      const v = j / radialSegments;
      const theta = v * Math.PI * 2;
      const sin = Math.sin(theta);
      const cos = -Math.cos(theta);

      const vx = p.x + cos * rN * normal.x + sin * rB * binormal.x;
      const vy = p.y + cos * rN * normal.y + sin * rB * binormal.y;
      const vz = p.z + cos * rN * normal.z + sin * rB * binormal.z;
      positions.push(vx, vy, vz);
      uvs.push(t, v);
    }
  }

  for (let i = 0; i < tubularSegments; i += 1) {
    for (let j = 0; j < radialSegments; j += 1) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  if (capEnds) {
    const startCenterIdx = positions.length / 3;
    const p0 = curve.getPointAt(0);
    positions.push(p0.x, p0.y, p0.z);
    uvs.push(0, 0.5);
    for (let j = 0; j < radialSegments; j += 1) {
      indices.push(startCenterIdx, j + 1, j);
    }

    const endCenterIdx = positions.length / 3;
    const p1 = curve.getPointAt(1);
    positions.push(p1.x, p1.y, p1.z);
    uvs.push(1, 0.5);
    const lastRing = tubularSegments * stride;
    for (let j = 0; j < radialSegments; j += 1) {
      indices.push(endCenterIdx, lastRing + j, lastRing + j + 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function createTaperedTube(
  points: THREE.Vector3[],
  radiusFn: number | ((t: number) => number),
  tubularSegments = 24,
  radialSegments = 14,
  capEnds = true
): THREE.BufferGeometry {
  return createEllipticalTube(points, radiusFn, radiusFn, tubularSegments, radialSegments, capEnds);
}

export function buildSymmetricPair(buildSide: (sign: -1 | 1) => THREE.Object3D): THREE.Group {
  const group = new THREE.Group();
  group.add(buildSide(-1));
  group.add(buildSide(1));
  return group;
}

/**
 * Natural asymmetric respiratory waveform (matching Humanitor's physiological breathing curve).
 */
export function evalBreathWave(phase: number): number {
  const p = ((phase % 1) + 1) % 1;
  if (p < 0.42) {
    return 0.5 - 0.5 * Math.cos((p / 0.42) * Math.PI);
  }
  const exT = (p - 0.42) / 0.58;
  return Math.pow(0.5 + 0.5 * Math.cos(exT * Math.PI), 1.28);
}
