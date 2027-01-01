import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { AnimalAppearance, HumanAppearance, SubjectMode } from '../types/genetics';
import { type AnimatedCharacterRig, buildAnimalCharacter, buildHumanCharacter } from './characterBuilders';
import { type DnaBridgeRig, buildDnaBridge } from './dnaHelixBuilder';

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

const CAMERA_PRESETS: Record<StageCameraMode, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
  parents: {
    pos: new THREE.Vector3(0, 1.9, 5.65),
    target: new THREE.Vector3(0, 0.95, 0),
  },
  trio: {
    pos: new THREE.Vector3(0, 2.1, 6.45),
    target: new THREE.Vector3(0, 0.92, 0.15),
  },
  offspring: {
    pos: new THREE.Vector3(0, 1.55, 3.35),
    target: new THREE.Vector3(0, 0.78, 0.55),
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

  private readonly dnaBridge: DnaBridgeRig;
  private readonly floorMesh: THREE.Mesh;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;

  private maleRig: AnimatedCharacterRig | null = null;
  private femaleRig: AnimatedCharacterRig | null = null;
  private offspringRig: AnimatedCharacterRig | null = null;

  private cameraMode: StageCameraMode = 'trio';
  private desiredCamPos = CAMERA_PRESETS.trio.pos.clone();
  private desiredCamTarget = CAMERA_PRESETS.trio.target.clone();
  private isLerpingCamera = false;

  private crossAnimActive = false;
  private crossAnimElapsed = 0;
  private readonly crossAnimDuration = 1.65;
  private reducedMotion = false;

  private rafId = 0;
  private disposed = false;

  constructor(container: HTMLElement, darkMode: boolean) {
    this.container = container;
    this.reducedMotion =
      typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    this.scene = new THREE.Scene();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 260);

    this.camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    this.camera.position.copy(CAMERA_PRESETS.trio.pos);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 2.1;
    this.controls.maxDistance = 9.5;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.minPolarAngle = Math.PI * 0.14;
    this.controls.target.copy(CAMERA_PRESETS.trio.target);
    this.controls.addEventListener('start', () => {
      this.isLerpingCamera = false;
    });

    // Three-point Biolab Studio Lighting
    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.05);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfffcf5, 1.55);
    this.keyLight.position.set(3.5, 6.2, 4.4);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 18;
    this.keyLight.shadow.camera.left = -4.5;
    this.keyLight.shadow.camera.right = 4.5;
    this.keyLight.shadow.camera.top = 4.5;
    this.keyLight.shadow.camera.bottom = -2.5;
    this.keyLight.shadow.bias = -0.0004;
    this.scene.add(this.keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
    rimLight.position.set(-4.2, 3.2, -3.5);
    this.scene.add(rimLight);

    const warmFill = new THREE.DirectionalLight(0xf9a8d4, 0.35);
    warmFill.position.set(4.0, 2.2, -2.5);
    this.scene.add(warmFill);

    // Subtle matte studio shadow floor
    this.floorMesh = new THREE.Mesh(
      new THREE.CircleGeometry(7.5, 64),
      new THREE.ShadowMaterial({ opacity: 0.16 })
    );
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.position.y = 0;
    this.floorMesh.receiveShadow = true;
    this.scene.add(this.floorMesh);

    // Subtle circular grid ring on floor
    const studioRing = new THREE.Mesh(
      new THREE.RingGeometry(2.35, 2.38, 72),
      new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
    );
    studioRing.rotation.x = -Math.PI / 2;
    studioRing.position.y = 0.003;
    this.scene.add(studioRing);

    // 3D DNA Double Helix Bridge
    this.dnaBridge = buildDnaBridge();
    this.scene.add(this.dnaBridge.group);

    this.setTheme(darkMode);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.animate();
  }

  public setTheme(darkMode: boolean): void {
    this.hemiLight.intensity = darkMode ? 0.88 : 1.15;
    this.keyLight.intensity = darkMode ? 1.65 : 1.48;
    (this.floorMesh.material as THREE.ShadowMaterial).opacity = darkMode ? 0.34 : 0.15;
  }

  public setCameraMode(mode: StageCameraMode): void {
    this.cameraMode = mode;
    const preset = CAMERA_PRESETS[mode];
    this.desiredCamPos.copy(preset.pos);
    this.desiredCamTarget.copy(preset.target);
    this.isLerpingCamera = !this.reducedMotion;
    if (this.reducedMotion) {
      this.camera.position.copy(preset.pos);
      this.controls.target.copy(preset.target);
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
    this.clearRigs();

    if (specimens.mode === 'human') {
      if (specimens.maleHuman) {
        this.maleRig = buildHumanCharacter(specimens.maleHuman, false);
        this.scene.add(this.maleRig.root);
      }
      if (specimens.femaleHuman) {
        this.femaleRig = buildHumanCharacter(specimens.femaleHuman, false);
        this.scene.add(this.femaleRig.root);
      }
      if (specimens.offspringHuman) {
        this.offspringRig = buildHumanCharacter(specimens.offspringHuman, true);
        this.scene.add(this.offspringRig.root);
      }
    } else {
      if (specimens.maleAnimal) {
        this.maleRig = buildAnimalCharacter(specimens.maleAnimal, false);
        this.scene.add(this.maleRig.root);
      }
      if (specimens.femaleAnimal) {
        this.femaleRig = buildAnimalCharacter(specimens.femaleAnimal, false);
        this.scene.add(this.femaleRig.root);
      }
      if (specimens.offspringAnimal) {
        this.offspringRig = buildAnimalCharacter(specimens.offspringAnimal, true);
        this.scene.add(this.offspringRig.root);
      }
    }

    this.applyStagePositions(this.crossAnimActive ? this.crossAnimElapsed / this.crossAnimDuration : 0);
  }

  private applyStagePositions(crossProgress: number): void {
    const showParents = this.cameraMode !== 'offspring';
    const showOffspring = this.cameraMode !== 'parents';

    // Pull parents gently inward during the genetic cross peak
    const inward = crossProgress > 0 ? Math.sin(crossProgress * Math.PI) * 0.34 : 0;
    const parentX = (this.cameraMode === 'trio' ? 1.44 : 1.2) - inward;
    const parentZ = this.cameraMode === 'trio' ? -0.35 : 0.0;

    if (this.maleRig) {
      this.maleRig.root.visible = showParents;
      this.maleRig.root.position.set(-parentX, 0, parentZ);
      this.maleRig.root.rotation.y = this.cameraMode === 'trio' ? 0.34 : 0.42;
    }

    if (this.femaleRig) {
      this.femaleRig.root.visible = showParents;
      this.femaleRig.root.position.set(parentX, 0, parentZ);
      this.femaleRig.root.rotation.y = this.cameraMode === 'trio' ? -0.34 : -0.42;
    }

    if (this.offspringRig) {
      this.offspringRig.root.visible = showOffspring;
      this.offspringRig.root.position.set(0, 0, 0.55);
      this.offspringRig.root.rotation.y = 0.14;
      if (crossProgress > 0 && crossProgress < 1) {
        // Offspring scales in right at the fertilization burst (progress >= 0.45)
        const reveal = Math.max(0.01, Math.min(1, (crossProgress - 0.42) / 0.45));
        const overshoot = reveal < 1 ? 1 - Math.pow(1 - reveal, 3) * 0.95 : 1;
        this.offspringRig.root.scale.setScalar(overshoot);
      } else {
        this.offspringRig.root.scale.setScalar(1);
      }
    }

    this.dnaBridge.group.visible = showParents;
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
    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    this.disposed = true;
    window.cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.clearRigs();
    this.controls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
