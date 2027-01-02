import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import type { AnimalAppearance, AnimalSpeciesId, HumanAppearance, SubjectMode } from '../types/genetics';
import {
  buildAnimalGlbCharacter,
  getCachedAnimalGlbAsset,
  loadAnimalGlbAsset,
} from './animalGlbLoader';
import { type AnimatedCharacterRig, buildAnimalCharacter, buildHumanCharacter } from './characterBuilders';
import { type DnaBridgeRig, buildDnaBridge } from './dnaHelixBuilder';
import {
  buildHumanGlbCharacter,
  getCachedHumanFleshGeometry,
  loadHumanFleshGeometry,
} from './humanGlbLoader';
import {
  createStudioBackdropTexture,
  createStudioHdriEnvironment,
  createStudioPbrTextures,
  type StudioPbrTextureSet,
} from './studioTextures';

export type StageCameraMode = 'parents' | 'trio' | 'offspring';

export interface StageSpecimens {
  mode: SubjectMode;
  maleHuman?: HumanAppearance;
  femaleHuman?: HumanAppearance;
  offspringHuman?: HumanAppearance;
  maleAnimal?: AnimalAppearance;
  femaleAnimal?: AnimalAppearance;
  offspringAnimal?: AnimalAppearance;
}

/**
 * GTAOPass subclass skipping translucent pedestals & DNA bridge so sculpted Humanitor
 * MakeHuman anatomical figures receive crisp real-time Ground-Truth Ambient Occlusion.
 */
class TranslucentAwareGTAOPass extends GTAOPass {
  _overrideVisibility(): void {
    const scene = this.scene;
    const cache = (this as unknown as { _visibilityCache: Map<THREE.Object3D, boolean> })._visibilityCache;
    scene.traverse((object) => {
      cache.set(object, object.visible);
      if (object instanceof THREE.Points || object instanceof THREE.Line || object.userData.skipAoPass) {
        object.visible = false;
        return;
      }
      if (object instanceof THREE.Mesh) {
        const mat = Array.isArray(object.material) ? object.material[0] : object.material;
        if (mat && mat.transparent && mat.opacity < 0.72) {
          object.visible = false;
        }
      }
    });
  }
}

const CAMERA_PRESETS: Record<StageCameraMode, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
  parents: {
    pos: new THREE.Vector3(0, 1.24, 4.35),
    target: new THREE.Vector3(0, 0.88, -0.1),
  },
  trio: {
    pos: new THREE.Vector3(0, 1.36, 5.15),
    target: new THREE.Vector3(0, 0.86, 0.1),
  },
  offspring: {
    pos: new THREE.Vector3(0, 0.90, 3.12),
    target: new THREE.Vector3(0, 0.72, 0.44),
  },
};

export class GeneticsSceneController {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly resizeObserver: ResizeObserver;
  private readonly clock = new THREE.Clock();

  private composer: EffectComposer | null = null;
  private gtaoPass: TranslucentAwareGTAOPass | null = null;

  private envRenderTarget: THREE.WebGLRenderTarget;
  private backdropTexture: THREE.CanvasTexture;
  private readonly pbrTextures: StudioPbrTextureSet;

  private readonly dnaBridge: DnaBridgeRig;
  private readonly floorMesh: THREE.Mesh;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;

  private maleRig: AnimatedCharacterRig | null = null;
  private femaleRig: AnimatedCharacterRig | null = null;
  private offspringRig: AnimatedCharacterRig | null = null;
  private lastSpecimens: StageSpecimens | null = null;

  private cameraMode: StageCameraMode = 'trio';
  private desiredCamPos = CAMERA_PRESETS.trio.pos.clone();
  private desiredCamTarget = CAMERA_PRESETS.trio.target.clone();
  private isLerpingCamera = false;

  private crossAnimActive = false;
  private crossAnimElapsed = 0;
  private readonly crossAnimDuration = 1.6;
  private reducedMotion = false;
  private currentMode: SubjectMode = 'human';

  private rafId = 0;
  private disposed = false;

  constructor(container: HTMLElement, darkMode: boolean) {
    this.container = container;
    this.reducedMotion =
      typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const theme: 'light' | 'dark' = darkMode ? 'dark' : 'light';
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 260);

    // 1. Physically Based Renderer calibrated to Humanitor's medical-atlas look
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.95;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    // 2. Scene + 32-bit Softbox Studio HDRI + Radial Backdrop
    this.scene = new THREE.Scene();
    this.backdropTexture = createStudioBackdropTexture(theme);
    this.scene.background = this.backdropTexture;
    this.envRenderTarget = createStudioHdriEnvironment(this.renderer, theme);
    this.scene.environment = this.envRenderTarget.texture;
    this.scene.environmentIntensity = darkMode ? 0.72 : 0.66;

    // 3. Camera & Smooth Damped OrbitControls
    this.camera = new THREE.PerspectiveCamera(34, width / height, 0.08, 40);
    this.camera.position.copy(CAMERA_PRESETS.trio.pos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.enablePan = false;
    this.controls.minDistance = 1.15;
    this.controls.maxDistance = 8.0;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.minPolarAngle = Math.PI * 0.12;
    this.controls.target.copy(CAMERA_PRESETS.trio.target);
    this.controls.addEventListener('start', () => {
      this.isLerpingCamera = false;
    });

    // 4. Exact Humanitor 4-Point Sculpted Medical Studio Lighting Rig
    this.hemiLight = new THREE.HemisphereLight('#FFFDF9', '#B9C7D8', 0.46);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#FFF6EA', 1.38);
    this.keyLight.position.set(2.8, 4.4, 3.6);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 14;
    this.keyLight.shadow.camera.left = -3.4;
    this.keyLight.shadow.camera.right = 3.4;
    this.keyLight.shadow.camera.top = 3.0;
    this.keyLight.shadow.camera.bottom = -1.2;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.radius = 4;
    this.scene.add(this.keyLight);

    const fillLight = new THREE.DirectionalLight('#CFE3FC', 0.72);
    fillLight.position.set(-3.2, 2.4, 2.2);
    this.scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#FFE4C9', 0.94);
    rimLight.position.set(0.3, 2.8, -3.4);
    this.scene.add(rimLight);

    const bounceLight = new THREE.DirectionalLight('#F2D5C4', 0.30);
    bounceLight.position.set(0, -1.6, 1.8);
    this.scene.add(bounceLight);

    // 5. Soft contact shadow floor
    this.floorMesh = new THREE.Mesh(
      new THREE.CircleGeometry(6.5, 64),
      new THREE.ShadowMaterial({ opacity: darkMode ? 0.34 : 0.15 })
    );
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.position.y = 0;
    this.floorMesh.receiveShadow = true;
    this.floorMesh.userData.skipAoPass = true;
    this.scene.add(this.floorMesh);

    // 6. Shared Procedural PBR Micro-Textures (Humanitor dermis + animal fur)
    this.pbrTextures = createStudioPbrTextures();

    // 7. Sleek DNA Helix Bridge
    this.dnaBridge = buildDnaBridge();
    this.scene.add(this.dnaBridge.group);

    // 8. Real-time GTAO Ambient Occlusion Post-Processing (matching Humanitor)
    this.initPostProcessing(width, height);

    // 9. Stream real MakeHuman CC0 flesh GLBs once and upgrade human figures immediately on arrival
    void Promise.all([loadHumanFleshGeometry('male'), loadHumanFleshGeometry('female')]).then(([maleGeo, femaleGeo]) => {
      if (this.disposed) return;
      if ((maleGeo || femaleGeo) && this.lastSpecimens?.mode === 'human') {
        this.rebuildRigs(this.lastSpecimens);
      }
    });

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.animate();
  }

  private initPostProcessing(width: number, height: number): void {
    try {
      if (!this.renderer.capabilities.isWebGL2) return;
      const rt = new THREE.WebGLRenderTarget(width, height, {
        type: THREE.HalfFloatType,
        samples: 4,
      });
      const composer = new EffectComposer(this.renderer, rt);
      composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      composer.setSize(width, height);

      composer.addPass(new RenderPass(this.scene, this.camera));

      const gtaoPass = new TranslucentAwareGTAOPass(this.scene, this.camera, width, height);
      gtaoPass.output = GTAOPass.OUTPUT.Default;
      gtaoPass.blendIntensity = 0.56;
      gtaoPass.updateGtaoMaterial({
        radius: 0.095,
        distanceExponent: 1.8,
        thickness: 0.45,
        scale: 1.14,
        samples: 12,
        distanceFallOff: 0.85,
      });
      gtaoPass.updatePdMaterial({
        lumaPhi: 10,
        depthPhi: 2,
        normalPhi: 3,
        radius: 3.4,
        radiusExponent: 1.5,
        rings: 2,
        samples: 12,
      });
      composer.addPass(gtaoPass);
      composer.addPass(new OutputPass());

      this.composer = composer;
      this.gtaoPass = gtaoPass;
    } catch {
      this.composer = null;
      this.gtaoPass = null;
    }
  }

  public setTheme(darkMode: boolean): void {
    const theme: 'light' | 'dark' = darkMode ? 'dark' : 'light';
    const nextBackdrop = createStudioBackdropTexture(theme);
    this.scene.background = nextBackdrop;
    this.backdropTexture.dispose();
    this.backdropTexture = nextBackdrop;

    const nextEnv = createStudioHdriEnvironment(this.renderer, theme);
    this.scene.environment = nextEnv.texture;
    this.scene.environmentIntensity = darkMode ? 0.72 : 0.66;
    this.envRenderTarget.dispose();
    this.envRenderTarget = nextEnv;

    this.hemiLight.intensity = darkMode ? 0.44 : 0.46;
    this.keyLight.intensity = darkMode ? 1.48 : 1.38;
    (this.floorMesh.material as THREE.ShadowMaterial).opacity = darkMode ? 0.34 : 0.15;
  }

  public setCameraMode(mode: StageCameraMode): void {
    this.cameraMode = mode;
    const preset = CAMERA_PRESETS[mode];
    const yAdj = this.currentMode === 'animal' ? -0.22 : 0;
    const zAdj = this.currentMode === 'animal' && mode === 'trio' ? -0.45 : 0;
    this.desiredCamPos.set(preset.pos.x, preset.pos.y + yAdj, preset.pos.z + zAdj);
    this.desiredCamTarget.set(preset.target.x, preset.target.y + yAdj * 0.9, preset.target.z);
    this.isLerpingCamera = !this.reducedMotion;
    if (this.reducedMotion) {
      this.camera.position.copy(this.desiredCamPos);
      this.controls.target.copy(this.desiredCamTarget);
    }
    this.applyStagePositions(0);
  }

  public triggerCrossAnimation(): void {
    if (this.reducedMotion) {
      this.setCameraMode('trio');
      return;
    }
    this.crossAnimActive = true;
    this.crossAnimElapsed = 0;
    this.setCameraMode('trio');
  }

  public updateSpecimens(specimens: StageSpecimens): void {
    const modeChanged = this.currentMode !== specimens.mode;
    this.currentMode = specimens.mode;
    this.lastSpecimens = specimens;
    this.rebuildRigs(specimens);
    if (modeChanged) {
      this.setCameraMode(this.cameraMode);
    }
  }

  private buildHumanRig(appearance: HumanAppearance, isChild: boolean): AnimatedCharacterRig {
    const cached = getCachedHumanFleshGeometry(appearance.sex);
    if (cached) {
      return buildHumanGlbCharacter(appearance, cached, this.pbrTextures, isChild);
    }
    return buildHumanCharacter(appearance, this.pbrTextures, isChild);
  }

  private buildAnimalRig(appearance: AnimalAppearance, isOffspring: boolean): AnimatedCharacterRig {
    const cached = getCachedAnimalGlbAsset(appearance.species);
    if (cached) {
      return buildAnimalGlbCharacter(appearance, cached, this.pbrTextures, isOffspring);
    }
    // Kick off async GLB stream for this species and upgrade seamlessly when ready
    this.ensureAnimalGlbLoaded(appearance.species);
    return buildAnimalCharacter(appearance, this.pbrTextures, isOffspring);
  }

  private ensureAnimalGlbLoaded(species: AnimalSpeciesId): void {
    void loadAnimalGlbAsset(species).then((loaded) => {
      if (this.disposed || !loaded) return;
      if (
        this.lastSpecimens?.mode === 'animal' &&
        (this.lastSpecimens.maleAnimal?.species === species ||
          this.lastSpecimens.femaleAnimal?.species === species)
      ) {
        this.rebuildRigs(this.lastSpecimens);
      }
    });
  }

  private rebuildRigs(specimens: StageSpecimens): void {
    this.clearRigs();

    if (specimens.mode === 'human') {
      if (specimens.maleHuman) {
        this.maleRig = this.buildHumanRig(specimens.maleHuman, false);
        this.scene.add(this.maleRig.root);
      }
      if (specimens.femaleHuman) {
        this.femaleRig = this.buildHumanRig(specimens.femaleHuman, false);
        this.scene.add(this.femaleRig.root);
      }
      if (specimens.offspringHuman) {
        this.offspringRig = this.buildHumanRig(specimens.offspringHuman, true);
        this.scene.add(this.offspringRig.root);
      }
    } else {
      if (specimens.maleAnimal) {
        this.maleRig = this.buildAnimalRig(specimens.maleAnimal, false);
        this.scene.add(this.maleRig.root);
      }
      if (specimens.femaleAnimal) {
        this.femaleRig = this.buildAnimalRig(specimens.femaleAnimal, false);
        this.scene.add(this.femaleRig.root);
      }
      if (specimens.offspringAnimal) {
        this.offspringRig = this.buildAnimalRig(specimens.offspringAnimal, true);
        this.scene.add(this.offspringRig.root);
      }
    }

    this.applyStagePositions(this.crossAnimActive ? this.crossAnimElapsed / this.crossAnimDuration : 0);
  }

  private applyStagePositions(crossProgress: number): void {
    const showParents = this.cameraMode !== 'offspring';
    const showOffspring = this.cameraMode !== 'parents';

    const inward = crossProgress > 0 ? Math.sin(crossProgress * Math.PI) * 0.28 : 0;
    const isAnimal = this.currentMode === 'animal';
    const parentX = (this.cameraMode === 'trio' ? 1.12 : 0.90) - inward;
    const parentZ = this.cameraMode === 'trio' ? -0.28 : 0.0;

    if (this.maleRig) {
      this.maleRig.root.visible = showParents;
      this.maleRig.root.position.set(-parentX, 0, parentZ);
      this.maleRig.root.rotation.y = isAnimal ? 0.52 : 0.18;
    }
    if (this.femaleRig) {
      this.femaleRig.root.visible = showParents;
      this.femaleRig.root.position.set(parentX, 0, parentZ);
      this.femaleRig.root.rotation.y = isAnimal ? -0.52 : -0.18;
    }
    if (this.offspringRig) {
      this.offspringRig.root.visible = showOffspring;
      this.offspringRig.root.position.set(0, 0, 0.44);
      this.offspringRig.root.rotation.y = isAnimal ? 0.26 : 0.04;
      if (crossProgress > 0 && crossProgress < 1) {
        const reveal = Math.max(0.01, Math.min(1, (crossProgress - 0.42) / 0.45));
        const overshoot = reveal < 1 ? 1 - Math.pow(1 - reveal, 3) * 0.95 : 1;
        this.offspringRig.root.scale.setScalar(overshoot);
      } else {
        this.offspringRig.root.scale.setScalar(1);
      }
    }

    this.dnaBridge.group.visible = showParents;
    this.dnaBridge.group.position.y = isAnimal ? -0.32 : 0;
  }

  private clearRigs(): void {
    if (this.maleRig) {
      this.scene.remove(this.maleRig.root);
      this.maleRig.dispose();
      this.maleRig = null;
    }
    if (this.femaleRig) {
      this.scene.remove(this.femaleRig.root);
      this.femaleRig.dispose();
      this.femaleRig = null;
    }
    if (this.offspringRig) {
      this.scene.remove(this.offspringRig.root);
      this.offspringRig.dispose();
      this.offspringRig = null;
    }
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 280);
    const height = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.composer?.setSize(width, height);
    this.gtaoPass?.setSize(width, height);
  }

  private animate = (): void => {
    if (this.disposed) return;
    this.rafId = window.requestAnimationFrame(this.animate);

    const delta = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    let crossProgress = 0;
    if (this.crossAnimActive) {
      this.crossAnimElapsed += delta;
      crossProgress = Math.min(1, this.crossAnimElapsed / this.crossAnimDuration);
      this.applyStagePositions(crossProgress);
      if (crossProgress >= 1) {
        this.crossAnimActive = false;
        this.applyStagePositions(0);
      }
    }

    const excited = crossProgress > 0 ? Math.sin(crossProgress * Math.PI) : 0;

    if (!this.reducedMotion) {
      this.maleRig?.update(elapsed, 0, excited);
      this.femaleRig?.update(elapsed, 1.8, excited);
      this.offspringRig?.update(elapsed, 3.4, excited);
      this.dnaBridge.update(elapsed, crossProgress);
    }

    if (this.isLerpingCamera) {
      const alpha = 1 - Math.exp(-delta * 6.5);
      this.camera.position.lerp(this.desiredCamPos, alpha);
      this.controls.target.lerp(this.desiredCamTarget, alpha);
      if (this.camera.position.distanceTo(this.desiredCamPos) < 0.015) {
        this.isLerpingCamera = false;
      }
    }

    this.controls.update();
    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  };

  public dispose(): void {
    this.disposed = true;
    window.cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.clearRigs();
    this.composer?.dispose();
    this.envRenderTarget.dispose();
    this.backdropTexture.dispose();
    this.pbrTextures.dispose();
    this.controls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
