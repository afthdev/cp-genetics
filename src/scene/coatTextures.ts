import * as THREE from 'three';
import type { AnimalAppearance } from '../types/genetics';

function seededVal(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates a procedural canvas texture for animal coats representing biological genetic patterns
 * (tabby, tortoiseshell, calico, merle, double-merle, colorpoint, brindle, tobiano, overo, etc.).
 */
export function createAnimalCoatTexture(appearance: AnimalAppearance): THREE.CanvasTexture {
  const width = 512;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const rand = seededVal(
    appearance.primaryHex.charCodeAt(1) * 97 +
      appearance.secondaryHex.charCodeAt(1) * 31 +
      appearance.pattern.length * 131
  );

  // Fill base coat
  ctx.fillStyle = appearance.primaryHex;
  ctx.fillRect(0, 0, width, height);

  const p = appearance.pattern;

  if (p === 'tabby') {
    // Authentic mackerel tabby stripes + dorsal line
    ctx.strokeStyle = appearance.accentHex;
    ctx.lineCap = 'round';
    for (let x = 24; x < width; x += 36) {
      ctx.lineWidth = 10 + rand() * 8;
      ctx.globalAlpha = 0.62;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x - 16, height * 0.35, x + 18, height * 0.65, x - 6, height);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = appearance.accentHex;
    ctx.fillRect(0, height * 0.45, width, 24);
    ctx.globalAlpha = 1;
  } else if (p === 'tortie') {
    // Random embryonic X-inactivation mosaic patches (Lyonization)
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = i % 2 === 0 ? appearance.accentHex : appearance.primaryHex;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      const cx = rand() * width;
      const cy = rand() * height;
      const rx = 22 + rand() * 54;
      const ry = 18 + rand() * 44;
      ctx.ellipse(cx, cy, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (p === 'calico') {
    // White spotting (S) + bold distinct orange and black/blue mosaic patches
    ctx.fillStyle = '#F7F5F0';
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = i % 2 === 0 ? appearance.primaryHex : appearance.accentHex;
      ctx.beginPath();
      const cx = rand() * width;
      const cy = rand() * height * 0.78;
      const rx = 38 + rand() * 58;
      const ry = 32 + rand() * 52;
      ctx.ellipse(cx, cy, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p === 'bicolor') {
    // Tuxedo / Bicolor white chest & underbelly
    ctx.fillStyle = '#F7F5F0';
    ctx.beginPath();
    ctx.ellipse(width * 0.5, height * 0.85, width * 0.55, height * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(width * 0.25, height * 0.78, 80, 62, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (p === 'colorpoint' || p === 'himalayan') {
    // Creamy body with subtle warm shading (extremities painted dark on 3D geometry)
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, appearance.primaryHex);
    grad.addColorStop(0.5, appearance.primaryHex);
    grad.addColorStop(1, appearance.secondaryHex);
    ctx.fillStyle = grad;
    ctx.globalAlpha = 0.28;
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1;
  } else if (p === 'merle') {
    // Silvery mottled eumelanin marbling
    for (let i = 0; i < 75; i++) {
      ctx.fillStyle = i % 5 === 0 ? appearance.accentHex : appearance.secondaryHex;
      ctx.globalAlpha = i % 5 === 0 ? 0.55 : 0.78;
      ctx.beginPath();
      const cx = rand() * width;
      const cy = rand() * height;
      const rx = 12 + rand() * 44;
      const ry = 10 + rand() * 34;
      ctx.ellipse(cx, cy, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (p === 'double-merle') {
    // Excessive white with sparse pale dilute patches
    ctx.fillStyle = '#F7F6F3';
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = i % 2 === 0 ? appearance.accentHex : appearance.secondaryHex;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.ellipse(rand() * width, rand() * height, 10 + rand() * 26, 8 + rand() * 20, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (p === 'brindle') {
    // Bold tiger striping on tan/red coat
    ctx.strokeStyle = appearance.secondaryHex;
    ctx.lineCap = 'round';
    for (let x = -40; x < width + 40; x += 26) {
      ctx.lineWidth = 8 + rand() * 7;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + 24, height * 0.33, x - 14, height * 0.68, x + 20, height);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (p === 'tan-points' || p === 'otter') {
    // Dark dorsal with warm tan/pale belly & chest
    const grad = ctx.createLinearGradient(0, height * 0.45, 0, height);
    grad.addColorStop(0, appearance.primaryHex);
    grad.addColorStop(1, appearance.secondaryHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, height * 0.55, width, height * 0.45);
  } else if (p === 'sable') {
    // Dark dorsal tipping fading into warm golden flanks
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, appearance.secondaryHex);
    grad.addColorStop(0.32, appearance.primaryHex);
    grad.addColorStop(1, appearance.accentHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else if (p === 'agouti') {
    // Fine banded salt-and-pepper wild agouti fur
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = i % 3 === 0 ? appearance.accentHex : appearance.secondaryHex;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(rand() * width, rand() * height, 5, 2);
    }
    ctx.globalAlpha = 1;
  } else if (p === 'broken') {
    // Balanced English Spotted / Broken patches
    ctx.fillStyle = '#FAF9F6';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = appearance.primaryHex;
    // Dorsal blanket + flank spots
    ctx.fillRect(0, 0, width, height * 0.28);
    for (let i = 0; i < 22; i++) {
      ctx.beginPath();
      ctx.ellipse(rand() * width, height * 0.25 + rand() * height * 0.55, 20 + rand() * 34, 16 + rand() * 28, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p === 'charlie') {
    // EnEn Charlie high-white with sparse markings
    ctx.fillStyle = '#FAF9F6';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = appearance.secondaryHex;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(width * 0.2 + rand() * width * 0.6, height * 0.1 + rand() * height * 0.3, 14 + rand() * 18, 10 + rand() * 14, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p === 'tobiano') {
    // Organic large pinto white saddle/flank clouds
    ctx.fillStyle = appearance.accentHex;
    ctx.beginPath();
    ctx.ellipse(width * 0.36, height * 0.48, 84, 128, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(width * 0.44, height * 0.62, 68, 92, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(width * 0.72, height * 0.42, 64, 96, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (p === 'overo') {
    // Organic irregular frame-overo white flank blotches (leaving colored back & legs!)
    ctx.fillStyle = appearance.accentHex;
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.ellipse(
        width * 0.22 + rand() * width * 0.48,
        height * 0.42 + rand() * height * 0.22,
        28 + rand() * 34,
        24 + rand() * 34,
        rand() * Math.PI,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  // Subtle organic fur micro-texture pass for tactile realism
  ctx.globalAlpha = 0.06;
  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#000000';
    ctx.fillRect(rand() * width, rand() * height, 2, 6);
  }
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a subtle human face skin texture with optional freckles and warm blush shading.
 */
export function createHumanFaceTexture(skinHex: string, freckles: boolean, dimples: boolean): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, size, size);

  // Soft natural cheek warmth
  const cheekGradL = ctx.createRadialGradient(size * 0.36, size * 0.56, 2, size * 0.36, size * 0.56, 28);
  cheekGradL.addColorStop(0, 'rgba(218, 110, 102, 0.22)');
  cheekGradL.addColorStop(1, 'rgba(218, 110, 102, 0)');
  ctx.fillStyle = cheekGradL;
  ctx.fillRect(0, 0, size, size);

  const cheekGradR = ctx.createRadialGradient(size * 0.64, size * 0.56, 2, size * 0.64, size * 0.56, 28);
  cheekGradR.addColorStop(0, 'rgba(218, 110, 102, 0.22)');
  cheekGradR.addColorStop(1, 'rgba(218, 110, 102, 0)');
  ctx.fillStyle = cheekGradR;
  ctx.fillRect(0, 0, size, size);

  if (freckles) {
    const rand = seededVal(8821);
    ctx.fillStyle = 'rgba(130, 72, 38, 0.52)';
    for (let i = 0; i < 42; i++) {
      const fx = size * (0.31 + rand() * 0.38);
      const fy = size * (0.48 + rand() * 0.12);
      ctx.beginPath();
      ctx.arc(fx, fy, 1.1 + rand() * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (dimples) {
    ctx.strokeStyle = 'rgba(72, 42, 30, 0.34)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(size * 0.38, size * 0.61, 4, 0.6, 2.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(size * 0.62, size * 0.61, 4, 0.8, 2.5);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
