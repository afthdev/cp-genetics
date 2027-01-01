import * as THREE from 'three';

export interface StudioPbrTextureSet {
  skinBump: THREE.CanvasTexture;
  skinNormal: THREE.CanvasTexture;
  skinRoughness: THREE.CanvasTexture;
  furNormal: THREE.CanvasTexture;
  furRoughness: THREE.CanvasTexture;
  fabricNormal: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return [canvas, canvas.getContext('2d')];
}

function seededNoise(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function configureTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, isColor = false): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function heightCanvasToNormalCanvas(heightCanvas: HTMLCanvasElement, strength = 2.0): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d');
  const [outCanvas, outCtx] = makeCanvas(w);
  outCanvas.height = h;
  if (!srcCtx || !outCtx) return outCanvas;

  const src = srcCtx.getImageData(0, 0, w, h).data;
  const dstImg = outCtx.createImageData(w, h);
  const dst = dstImg.data;

  const sample = (x: number, y: number) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return (src[(wy * w + wx) * 4] ?? 128) / 255;
  };

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }

  outCtx.putImageData(dstImg, 0, 0);
  return outCanvas;
}

/**
 * Synthesizes a 32-bit floating-point Medical Studio Softbox HDRI environment map
 * prefiltered through PMREMGenerator (same studio realism as Humanitor).
 */
export function createStudioHdriEnvironment(
  renderer: THREE.WebGLRenderer,
  theme: 'light' | 'dark'
): THREE.WebGLRenderTarget {
  const width = 256;
  const height = 128;
  const data = new Float32Array(width * height * 4);
  const isDark = theme === 'dark';
  const ambientSky: [number, number, number] = isDark ? [0.16, 0.19, 0.25] : [0.38, 0.39, 0.42];
  const ambientFloor: [number, number, number] = isDark ? [0.06, 0.07, 0.09] : [0.24, 0.22, 0.20];

  const softboxes = [
    { dir: new THREE.Vector3(0.62, 0.54, 0.57).normalize(), radius: 0.48, softness: 0.35, color: [1.0, 0.96, 0.91], intensity: isDark ? 4.3 : 4.7 },
    { dir: new THREE.Vector3(-0.74, 0.34, 0.58).normalize(), radius: 0.55, softness: 0.42, color: [0.82, 0.90, 1.0], intensity: isDark ? 2.2 : 2.5 },
    { dir: new THREE.Vector3(0.0, 0.98, 0.18).normalize(), radius: 0.40, softness: 0.30, color: [0.98, 0.99, 1.0], intensity: isDark ? 3.1 : 3.4 },
    { dir: new THREE.Vector3(-0.18, 0.46, -0.87).normalize(), radius: 0.44, softness: 0.32, color: [1.0, 0.89, 0.78], intensity: isDark ? 2.9 : 2.8 },
    { dir: new THREE.Vector3(0.18, 0.24, 0.95).normalize(), radius: 0.22, softness: 0.18, color: [1.0, 0.98, 0.96], intensity: isDark ? 2.4 : 2.2 },
  ];

  const dir = new THREE.Vector3();
  for (let y = 0; y < height; y += 1) {
    const v = (y + 0.5) / height;
    const theta = v * Math.PI;
    const sinTheta = Math.sin(theta);
    const cosTheta = Math.cos(theta);
    const skyMix = Math.max(0, Math.min(1, cosTheta * 0.5 + 0.5));

    for (let x = 0; x < width; x += 1) {
      const u = (x + 0.5) / width;
      const phi = u * Math.PI * 2;
      dir.set(-sinTheta * Math.cos(phi), cosTheta, sinTheta * Math.sin(phi));

      let r = ambientFloor[0] * (1 - skyMix) + ambientSky[0] * skyMix;
      let g = ambientFloor[1] * (1 - skyMix) + ambientSky[1] * skyMix;
      let b = ambientFloor[2] * (1 - skyMix) + ambientSky[2] * skyMix;

      for (const box of softboxes) {
        const angle = Math.acos(Math.max(-1, Math.min(1, dir.dot(box.dir))));
        if (angle < box.radius + box.softness) {
          const t = Math.max(0, Math.min(1, (angle - box.radius) / box.softness));
          const falloff = 1 - t * t * (3 - 2 * t);
          r += (box.color[0] ?? 1) * box.intensity * falloff;
          g += (box.color[1] ?? 1) * box.intensity * falloff;
          b += (box.color[2] ?? 1) * box.intensity * falloff;
        }
      }

      const idx = (y * width + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 1;
    }
  }

  const hdrTex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.FloatType);
  hdrTex.mapping = THREE.EquirectangularReflectionMapping;
  hdrTex.needsUpdate = true;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envTarget = pmrem.fromEquirectangular(hdrTex);
  hdrTex.dispose();
  pmrem.dispose();
  return envTarget;
}

export function createStudioBackdropTexture(theme: 'light' | 'dark'): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512);
  if (ctx) {
    const grad = ctx.createRadialGradient(256, 210, 28, 256, 256, 370);
    if (theme === 'dark') {
      grad.addColorStop(0, '#1e2531');
      grad.addColorStop(0.58, '#131820');
      grad.addColorStop(1, '#0b0e14');
    } else {
      grad.addColorStop(0, '#fcfbf8');
      grad.addColorStop(0.6, '#f3efe6');
      grad.addColorStop(1, '#e6e0d4');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates shared procedural PBR micro-maps for human skin, animal fur, and subtle woven fabric.
 */
export function createStudioPbrTextures(): StudioPbrTextureSet {
  // 1. Human Dermis Micro-Pores & Oil Roughness
  const [skinBumpCanvas, sbCtx] = makeCanvas(256);
  if (sbCtx) {
    sbCtx.fillStyle = '#868686';
    sbCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3000; i += 1) {
      const x = seededNoise(i, 51) * 256;
      const y = seededNoise(i, 52) * 256;
      const r = 0.45 + seededNoise(i, 53) * 1.1;
      const shade = Math.floor(104 + seededNoise(i, 54) * 56);
      sbCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
      sbCtx.beginPath();
      sbCtx.arc(x, y, r, 0, Math.PI * 2);
      sbCtx.fill();
    }
  }
  const skinBump = configureTexture(skinBumpCanvas, 4, 4);
  const skinNormal = configureTexture(heightCanvasToNormalCanvas(skinBumpCanvas, 1.5), 4, 4);

  const [skinRoughCanvas, srCtx] = makeCanvas(256);
  if (srCtx) {
    srCtx.fillStyle = '#8e8e8e';
    srCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i += 1) {
      const x = seededNoise(i, 61) * 256;
      const y = seededNoise(i, 62) * 256;
      const r = 5 + seededNoise(i, 63) * 14;
      const shade = Math.floor(118 + seededNoise(i, 64) * 52);
      srCtx.fillStyle = `rgba(${shade},${shade},${shade},0.25)`;
      srCtx.beginPath();
      srCtx.arc(x, y, r, 0, Math.PI * 2);
      srCtx.fill();
    }
  }
  const skinRoughness = configureTexture(skinRoughCanvas, 4, 4);

  // 2. Animal Directional Fur Micro-Strand Normal & Roughness
  const [furHCanvas, fhCtx] = makeCanvas(256);
  if (fhCtx) {
    fhCtx.fillStyle = '#808080';
    fhCtx.fillRect(0, 0, 256, 256);
    fhCtx.lineCap = 'round';
    for (let i = 0; i < 2200; i += 1) {
      const x = seededNoise(i, 101) * 256;
      const y = seededNoise(i, 102) * 256;
      const len = 8 + seededNoise(i, 103) * 14;
      const shade = Math.floor(85 + seededNoise(i, 104) * 95);
      fhCtx.strokeStyle = `rgba(${shade},${shade},${shade},0.55)`;
      fhCtx.lineWidth = 1.1;
      fhCtx.beginPath();
      fhCtx.moveTo(x, y);
      fhCtx.lineTo(x + len, y + (seededNoise(i, 105) - 0.5) * 3);
      fhCtx.stroke();
    }
  }
  const furNormal = configureTexture(heightCanvasToNormalCanvas(furHCanvas, 2.2), 3, 3);

  const [furRCanvas, frCtx] = makeCanvas(256);
  if (frCtx) {
    frCtx.fillStyle = '#b4b4b4';
    frCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1200; i += 1) {
      const x = seededNoise(i, 121) * 256;
      const y = seededNoise(i, 122) * 256;
      const shade = Math.floor(145 + seededNoise(i, 123) * 65);
      frCtx.fillStyle = `rgba(${shade},${shade},${shade},0.3)`;
      frCtx.fillRect(x, y, 10, 1.5);
    }
  }
  const furRoughness = configureTexture(furRCanvas, 3, 3);

  // 3. Subtle studio athletic knit normal
  const [fabCanvas, fbCtx] = makeCanvas(128);
  if (fbCtx) {
    fbCtx.fillStyle = '#808080';
    fbCtx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 4) {
      fbCtx.fillStyle = y % 8 === 0 ? '#929292' : '#707070';
      fbCtx.fillRect(0, y, 128, 2);
    }
    for (let x = 0; x < 128; x += 4) {
      fbCtx.fillStyle = 'rgba(255,255,255,0.12)';
      fbCtx.fillRect(x, 0, 2, 128);
    }
  }
  const fabricNormal = configureTexture(heightCanvasToNormalCanvas(fabCanvas, 1.2), 10, 10);

  return {
    skinBump,
    skinNormal,
    skinRoughness,
    furNormal,
    furRoughness,
    fabricNormal,
    dispose: () => {
      skinBump.dispose();
      skinNormal.dispose();
      skinRoughness.dispose();
      furNormal.dispose();
      furRoughness.dispose();
      fabricNormal.dispose();
    },
  };
}

/**
 * Generates a realistic radial fibrous iris texture tinted to the exact biological eye color
 * (deep pupil, warm collarette ring, stromal radial fibers, and crisp dark limbal ring).
 */
export function createRealisticIrisTexture(irisHex: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128);
  if (ctx) {
    const base = new THREE.Color(irisHex);
    const darkLimbal = base.clone().multiplyScalar(0.32);
    const brightMid = base.clone().lerp(new THREE.Color('#ffffff'), 0.18);
    const collarette = base.clone().lerp(new THREE.Color('#d4a359'), 0.32);

    const cx = 64;
    const cy = 64;
    const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 62);
    grad.addColorStop(0, '#090B0E');
    grad.addColorStop(0.31, '#090B0E');
    grad.addColorStop(0.36, `#${collarette.getHexString()}`);
    grad.addColorStop(0.62, `#${brightMid.getHexString()}`);
    grad.addColorStop(0.86, `#${base.getHexString()}`);
    grad.addColorStop(1, `#${darkLimbal.getHexString()}`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    // Radial iris stromal fibers
    for (let k = 0; k < 104; k += 1) {
      const a = (k / 104) * Math.PI * 2;
      const rInner = 22 + seededNoise(k, 71) * 4;
      const rOuter = 54 + seededNoise(k, 72) * 5;
      ctx.strokeStyle = k % 3 === 0 ? 'rgba(255,255,255,0.24)' : 'rgba(0,0,0,0.20)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * rInner, cy + Math.sin(a) * rInner);
      ctx.lineTo(cx + Math.cos(a) * rOuter, cy + Math.sin(a) * rOuter);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an organic dermis skin albedo map tinted to the exact genetic melanin level,
 * with subtle dermal undertones and optional facial freckles.
 */
export function createHumanSkinAlbedo(skinHex: string, freckles: boolean): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512);
  if (ctx) {
    const base = new THREE.Color(skinHex);
    const warmTint = base.clone().lerp(new THREE.Color('#c87158'), 0.22);
    const highlight = base.clone().lerp(new THREE.Color('#fff2e6'), 0.2);

    ctx.fillStyle = skinHex;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle organic dermal capillary/melanin mottling
    for (let i = 0; i < 320; i += 1) {
      const x = seededNoise(i, 31) * 512;
      const y = seededNoise(i, 32) * 512;
      const r = 12 + seededNoise(i, 33) * 30;
      const c = seededNoise(i, 34) > 0.48 ? warmTint : highlight;
      ctx.fillStyle = `rgba(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)}, 0.08)`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Optional facial freckles concentrated around mid-face front band (u ≈ 0.25 -> +Z front of loft, v ≈ 0.56)
    if (freckles) {
      ctx.fillStyle = 'rgba(122, 68, 36, 0.38)';
      for (let i = 0; i < 85; i += 1) {
        const fx = 512 * (0.16 + seededNoise(i, 81) * 0.18);
        const fy = 512 * (0.42 + seededNoise(i, 82) * 0.18);
        const fr = 1.1 + seededNoise(i, 83) * 1.4;
        ctx.beginPath();
        ctx.arc(fx, fy, fr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
