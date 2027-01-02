import * as THREE from 'three';

export interface StudioPbrTextureSet {
  // Humanitor MakeHuman world-space box-UV dermis maps (repeat 1x1 because GLB UVs are pre-scaled at 5.5 tiles/m)
  humanFleshAlbedo: THREE.CanvasTexture;
  humanFleshNormal: THREE.CanvasTexture;
  humanFleshRoughness: THREE.CanvasTexture;
  // Anisotropic directional hair-strand maps
  hairAlbedo: THREE.CanvasTexture;
  hairNormal: THREE.CanvasTexture;
  hairRoughness: THREE.CanvasTexture;
  // Procedural fallback / animal PBR maps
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
 * prefiltered through PMREMGenerator (exact Humanitor medical-atlas studio light rig).
 */
export function createStudioHdriEnvironment(
  renderer: THREE.WebGLRenderer,
  theme: 'light' | 'dark'
): THREE.WebGLRenderTarget {
  const width = 256;
  const height = 128;
  const data = new Float32Array(width * height * 4);
  const isDark = theme === 'dark';
  const ambientSky: [number, number, number] = isDark ? [0.16, 0.19, 0.25] : [0.36, 0.37, 0.40];
  const ambientFloor: [number, number, number] = isDark ? [0.06, 0.07, 0.09] : [0.22, 0.20, 0.18];

  const softboxes = [
    { dir: new THREE.Vector3(0.62, 0.54, 0.57).normalize(), radius: 0.48, softness: 0.35, color: [1.0, 0.96, 0.91], intensity: isDark ? 4.4 : 4.8 },
    { dir: new THREE.Vector3(-0.74, 0.34, 0.58).normalize(), radius: 0.55, softness: 0.42, color: [0.80, 0.89, 1.0], intensity: isDark ? 2.2 : 2.5 },
    { dir: new THREE.Vector3(0.0, 0.98, 0.18).normalize(), radius: 0.40, softness: 0.30, color: [0.98, 0.99, 1.0], intensity: isDark ? 3.2 : 3.4 },
    { dir: new THREE.Vector3(-0.18, 0.46, -0.87).normalize(), radius: 0.44, softness: 0.32, color: [1.0, 0.88, 0.76], intensity: isDark ? 3.0 : 2.8 },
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
  hdrTex.magFilter = THREE.LinearFilter;
  hdrTex.minFilter = THREE.LinearFilter;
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
    const grad = ctx.createRadialGradient(256, 215, 24, 256, 256, 360);
    if (theme === 'dark') {
      grad.addColorStop(0, '#1e2430');
      grad.addColorStop(0.58, '#13171f');
      grad.addColorStop(1, '#0b0d12');
    } else {
      grad.addColorStop(0, '#fcfbf8');
      grad.addColorStop(0.62, '#f3efe6');
      grad.addColorStop(1, '#e7e1d5');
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
 * Generates shared procedural PBR micro-maps calibrated to Humanitor's anatomical dermal realism
 * (world-space 1x1 dermis maps for MakeHuman GLB meshes + fur micro-strand maps for animals).
 */
export function createStudioPbrTextures(): StudioPbrTextureSet {
  // 1. Humanitor Real Flesh Albedo Micro-Mottling (subtle fine dermal grain — zero blotchiness!)
  const [fleshAlbCanvas, faCtx] = makeCanvas(512);
  if (faCtx) {
    faCtx.fillStyle = '#FAF5F0';
    faCtx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 320; i += 1) {
      const x = seededNoise(i, 31) * 512;
      const y = seededNoise(i, 32) * 512;
      const r = 10 + seededNoise(i, 33) * 24;
      const warm = seededNoise(i, 34) > 0.46;
      faCtx.fillStyle = warm ? 'rgba(208, 152, 132, 0.028)' : 'rgba(255, 248, 242, 0.026)';
      faCtx.beginPath();
      faCtx.arc(x, y, r, 0, Math.PI * 2);
      faCtx.fill();
    }

    for (let i = 0; i < 2800; i += 1) {
      const x = seededNoise(i, 41) * 512;
      const y = seededNoise(i, 42) * 512;
      const r = 0.6 + seededNoise(i, 43) * 1.2;
      const dark = seededNoise(i, 44) > 0.5;
      faCtx.fillStyle = dark ? 'rgba(176, 134, 114, 0.026)' : 'rgba(255, 248, 240, 0.022)';
      faCtx.beginPath();
      faCtx.arc(x, y, r, 0, Math.PI * 2);
      faCtx.fill();
    }
  }
  const humanFleshAlbedo = configureTexture(fleshAlbCanvas, 1, 1, true);

  // Humanitor Dermal Micro-Pore Height & Normal Map (1x1 for 5.5 tiles/m MakeHuman GLB)
  const [fleshBumpCanvas, fbHctx] = makeCanvas(256);
  if (fbHctx) {
    fbHctx.fillStyle = '#868686';
    fbHctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3200; i += 1) {
      const x = seededNoise(i, 51) * 256;
      const y = seededNoise(i, 52) * 256;
      const r = 0.45 + seededNoise(i, 53) * 1.15;
      const shade = Math.floor(104 + seededNoise(i, 54) * 56);
      fbHctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      fbHctx.beginPath();
      fbHctx.arc(x, y, r, 0, Math.PI * 2);
      fbHctx.fill();
    }
    fbHctx.strokeStyle = 'rgba(110,110,110,0.16)';
    fbHctx.lineWidth = 0.6;
    for (let y = 0; y < 256; y += 8) {
      fbHctx.beginPath();
      fbHctx.moveTo(0, y);
      fbHctx.lineTo(256, y + Math.sin(y * 0.15) * 3.5);
      fbHctx.stroke();
    }
  }
  const fleshNormCanvas = heightCanvasToNormalCanvas(fleshBumpCanvas, 1.8);
  const humanFleshNormal = configureTexture(fleshNormCanvas, 1, 1);

  const [fleshRoughCanvas, frHctx] = makeCanvas(256);
  if (frHctx) {
    frHctx.fillStyle = '#8c8c8c'; // ~0.55 base oil roughness matching Humanitor
    frHctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 500; i += 1) {
      const x = seededNoise(i, 61) * 256;
      const y = seededNoise(i, 62) * 256;
      const r = 5 + seededNoise(i, 63) * 16;
      const shade = Math.floor(118 + seededNoise(i, 64) * 54);
      frHctx.fillStyle = `rgba(${shade},${shade},${shade},0.26)`;
      frHctx.beginPath();
      frHctx.arc(x, y, r, 0, Math.PI * 2);
      frHctx.fill();
    }
  }
  const humanFleshRoughness = configureTexture(fleshRoughCanvas, 1, 1);

  // Repeat 4x4 clones for procedural fallback mesh
  const skinBump = configureTexture(fleshBumpCanvas, 4, 4);
  const skinNormal = configureTexture(fleshNormCanvas, 4, 4);
  const skinRoughness = configureTexture(fleshRoughCanvas, 4, 4);

  // 2. Animal Directional Fur Micro-Strand Normal & Roughness
  const [furHCanvas, fhCtx] = makeCanvas(256);
  if (fhCtx) {
    fhCtx.fillStyle = '#808080';
    fhCtx.fillRect(0, 0, 256, 256);
    fhCtx.lineCap = 'round';
    for (let i = 0; i < 2400; i += 1) {
      const x = seededNoise(i, 101) * 256;
      const y = seededNoise(i, 102) * 256;
      const len = 8 + seededNoise(i, 103) * 15;
      const shade = Math.floor(82 + seededNoise(i, 104) * 98);
      fhCtx.strokeStyle = `rgba(${shade},${shade},${shade},0.58)`;
      fhCtx.lineWidth = 1.05;
      fhCtx.beginPath();
      fhCtx.moveTo(x, y);
      fhCtx.lineTo(x + len, y + (seededNoise(i, 105) - 0.5) * 2.8);
      fhCtx.stroke();
    }
  }
  const furNormal = configureTexture(heightCanvasToNormalCanvas(furHCanvas, 2.5), 3, 3);

  const [furRCanvas, frCtx] = makeCanvas(256);
  if (frCtx) {
    frCtx.fillStyle = '#bcbcbc';
    frCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1200; i += 1) {
      const x = seededNoise(i, 121) * 256;
      const y = seededNoise(i, 122) * 256;
      const shade = Math.floor(150 + seededNoise(i, 123) * 65);
      frCtx.fillStyle = `rgba(${shade},${shade},${shade},0.32)`;
      frCtx.fillRect(x, y, 10, 1.5);
    }
  }
  const furRoughness = configureTexture(furRCanvas, 3, 3);

  const [fabCanvas, fbCtx] = makeCanvas(128);
  if (fbCtx) {
    fbCtx.fillStyle = '#808080';
    fbCtx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 4) {
      fbCtx.fillStyle = y % 8 === 0 ? '#929292' : '#707070';
      fbCtx.fillRect(0, y, 128, 2);
    }
  }
  const fabricNormal = configureTexture(heightCanvasToNormalCanvas(fabCanvas, 1.2), 10, 10);

  // 4. Anisotropic Longitudinal Hair-Strand Albedo, Normal & Roughness Maps
  const [hairAlbCanvas, haCtx] = makeCanvas(256);
  const [hairHCanvas, hhCtx] = makeCanvas(256);
  const [hairRCanvas, hrCtx] = makeCanvas(256);
  if (haCtx && hhCtx && hrCtx) {
    haCtx.fillStyle = '#E8E6E2';
    haCtx.fillRect(0, 0, 256, 256);
    hhCtx.fillStyle = '#808080';
    hhCtx.fillRect(0, 0, 256, 256);
    hrCtx.fillStyle = '#909090';
    hrCtx.fillRect(0, 0, 256, 256);

    for (let x = 0; x < 256; x += 2) {
      const n = seededNoise(x, 401);
      const bright = Math.floor(194 + n * 58);
      const hShade = Math.floor(62 + n * 132);
      const rShade = Math.floor(110 + n * 70);
      haCtx.strokeStyle = `rgb(${bright},${bright},${bright})`;
      haCtx.lineWidth = 1.4;
      hhCtx.strokeStyle = `rgb(${hShade},${hShade},${hShade})`;
      hhCtx.lineWidth = 1.5;
      hrCtx.strokeStyle = `rgb(${rShade},${rShade},${rShade})`;
      hrCtx.lineWidth = 1.5;

      const phase = seededNoise(x, 402) * Math.PI * 2;
      const amp = 1.2 + seededNoise(x, 403) * 1.4;
      for (const ctx of [haCtx, hhCtx, hrCtx]) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        for (let y = 0; y <= 256; y += 32) {
          ctx.lineTo(x + Math.sin((y / 256) * Math.PI * 2 + phase) * amp, y);
        }
        ctx.stroke();
      }
    }
  }
  const hairAlbedo = configureTexture(hairAlbCanvas, 1, 1, true);
  const hairNormal = configureTexture(heightCanvasToNormalCanvas(hairHCanvas, 2.6), 1, 1);
  const hairRoughness = configureTexture(hairRCanvas, 1, 1);

  return {
    humanFleshAlbedo,
    humanFleshNormal,
    humanFleshRoughness,
    hairAlbedo,
    hairNormal,
    hairRoughness,
    skinBump,
    skinNormal,
    skinRoughness,
    furNormal,
    furRoughness,
    fabricNormal,
    dispose: () => {
      humanFleshAlbedo.dispose();
      humanFleshNormal.dispose();
      humanFleshRoughness.dispose();
      hairAlbedo.dispose();
      hairNormal.dispose();
      hairRoughness.dispose();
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
 * Generates a realistic radial fibrous human iris texture tinted to the exact biological eye color
 * (deep pupil, warm collarette ring, stromal radial fibers, and crisp dark limbal ring).
 */
export function createRealisticIrisTexture(irisHex: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  if (ctx) {
    const base = new THREE.Color(irisHex);
    const hsl = { h: 0, s: 0, l: 0 };
    base.getHSL(hsl);
    // Boost iris chromatic clarity slightly so Brown, Hazel, Green & Blue read vividly at full-body Trio distance
    const vivid = new THREE.Color().setHSL(
      hsl.h,
      Math.min(1, hsl.s * 1.28 + 0.08),
      Math.max(0.24, Math.min(0.56, hsl.l * 1.15))
    );
    const darkLimbal = vivid.clone().multiplyScalar(0.26);
    const brightMid = vivid.clone().lerp(new THREE.Color('#ffffff'), 0.22);
    const collarette = vivid.clone().lerp(new THREE.Color('#e2b15b'), 0.28);

    const cx = 128;
    const cy = 128;
    const grad = ctx.createRadialGradient(cx, cy, 14, cx, cy, 124);
    grad.addColorStop(0, '#07080B');
    grad.addColorStop(0.30, '#07080B');
    grad.addColorStop(0.35, `#${collarette.getHexString()}`);
    grad.addColorStop(0.60, `#${brightMid.getHexString()}`);
    grad.addColorStop(0.84, `#${vivid.getHexString()}`);
    grad.addColorStop(0.95, `#${darkLimbal.getHexString()}`);
    grad.addColorStop(1, '#121318');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    for (let k = 0; k < 140; k += 1) {
      const a = (k / 140) * Math.PI * 2;
      const rInner = 40 + seededNoise(k, 71) * 10;
      const rOuter = 110 + seededNoise(k, 72) * 10;
      ctx.strokeStyle = k % 3 === 0 ? 'rgba(255,255,255,0.26)' : 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * rInner, cy + Math.sin(a) * rInner);
      ctx.lineTo(cx + Math.cos(a) * rOuter, cy + Math.sin(a) * rOuter);
      ctx.stroke();
    }

    // Crisp lifelike studio softbox specular glint in upper-right iris quadrant
    ctx.fillStyle = 'rgba(255, 253, 248, 0.88)';
    ctx.beginPath();
    ctx.arc(cx + 28, cy - 28, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.beginPath();
    ctx.arc(cx - 24, cy + 30, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an anatomically lifelike mammalian animal eye texture (full iris with dark limbal border
 * and natural dark/slit pupil — eliminates cartoon white sclera rings!).
 */
export function createRealisticAnimalEyeTexture(irisHex: string, felineSlit = false): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128);
  if (ctx) {
    const base = new THREE.Color(irisHex);
    const darkRim = base.clone().multiplyScalar(0.24);
    const richMid = base.clone().multiplyScalar(0.86);
    const innerGlow = base.clone().lerp(new THREE.Color('#fff1d6'), 0.22);

    const cx = 64;
    const cy = 64;
    const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 62);
    grad.addColorStop(0, `#${innerGlow.getHexString()}`);
    grad.addColorStop(0.55, `#${richMid.getHexString()}`);
    grad.addColorStop(0.84, `#${darkRim.getHexString()}`);
    grad.addColorStop(1, '#09090b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    // Subtle iris fibers
    for (let k = 0; k < 72; k += 1) {
      const a = (k / 72) * Math.PI * 2;
      ctx.strokeStyle = k % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18);
      ctx.lineTo(cx + Math.cos(a) * 56, cy + Math.sin(a) * 56);
      ctx.stroke();
    }

    // Realistic pupil (vertical elliptical slit for cats; deep dark round pupil for dog/rabbit/horse)
    ctx.fillStyle = '#07080a';
    ctx.beginPath();
    if (felineSlit) {
      ctx.ellipse(cx, cy, 11, 34, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(cx, cy, 28, 0, Math.PI * 2);
    }
    ctx.fill();

    // Soft studio specular catchlight baked lightly for living depth
    ctx.fillStyle = 'rgba(255, 252, 245, 0.72)';
    ctx.beginPath();
    ctx.arc(cx + 14, cy - 14, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(cx - 12, cy + 16, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an organic dermis skin albedo map tinted to the exact genetic melanin level,
 * used by procedural fallback when GLB is streaming.
 */
export function createHumanSkinAlbedo(skinHex: string, freckles: boolean): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512);
  if (ctx) {
    const base = new THREE.Color(skinHex);
    const warmTint = base.clone().lerp(new THREE.Color('#c87158'), 0.22);
    const highlight = base.clone().lerp(new THREE.Color('#fff2e6'), 0.2);

    ctx.fillStyle = skinHex;
    ctx.fillRect(0, 0, 512, 512);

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
