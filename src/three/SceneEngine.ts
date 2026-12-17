import * as THREE from 'three';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import {
  ASPECT_RATIOS,
  CameraState,
  CatalogItem,
  DEFAULT_POSE_OVERRIDES,
  GizmoMode,
  InteractionMode,
  LightingState,
  LookMode,
  OverlaySettings,
  RenderMode,
  SceneObjectData,
} from '../types/scene';
import { buildSceneObjectMesh } from './geometryBuilders';
import { createDofPostMaterial } from './dofShader';

export interface EngineCallbacks {
  onCameraChange: (next: CameraState) => void;
  onPlaceObject: (data: Omit<SceneObjectData, 'id'>) => void;
  onDestroyObject: (id: string) => void;
  onSelectObject: (id: string | null) => void;
  onObjectTransformed: (
    id: string,
    pos: [number, number, number],
    rot: [number, number, number],
    scale: [number, number, number]
  ) => void;
  onPointerLockChange: (locked: boolean) => void;
  onLookModeChange: (mode: LookMode) => void;
  onAltChange: (held: boolean) => void;
}

export class SceneEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private overlayScene: THREE.Scene;

  private shotCamera: THREE.PerspectiveCamera;
  private editCamera: THREE.PerspectiveCamera;
  private transformControls: TransformControls;

  private objectsGroup: THREE.Group;
  private objectMap = new Map<string, THREE.Group>();

  private groundMesh: THREE.Mesh;
  private gridHelper: THREE.GridHelper;
  private dirLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;

  // Fixed Shot Camera 3D Gizmo (visible in edit mode)
  private cameraGizmoGroup: THREE.Group;
  private frustumLines: THREE.LineSegments;
  private focusPlaneMesh: THREE.Mesh;

  // Ghost preview & selection/target highlights
  private ghostGroup: THREE.Group | null = null;
  private activeBuildItem: { item: CatalogItem; color: string } | null = null;
  private ghostRotationY = 0;
  private targetBox: THREE.BoxHelper | null = null;
  private selectionBox: THREE.BoxHelper | null = null;
  private aimedObjectId: string | null = null;
  private selectedId: string | null = null;
  private lastPlacePos: [number, number, number] | null = null;
  private swapMouseButtons = false;

  // Post-processing (main)
  private renderTarget: THREE.WebGLRenderTarget;
  private postScene: THREE.Scene;
  private postCamera: THREE.OrthographicCamera;
  private postMaterial: THREE.ShaderMaterial;

  // Offscreen PIP render targets (no main canvas resize flicker)
  private pipSceneRT: THREE.WebGLRenderTarget | null = null;
  private pipOutRT: THREE.WebGLRenderTarget | null = null;
  private pipPixelBuf: Uint8Array | null = null;
  private pipW = 0;
  private pipH = 0;

  // State mirrors
  private interactionMode: InteractionMode = 'camera';
  private lookMode: LookMode = 'free';
  private isLeftDraggingLook = false;
  private cameraState: CameraState;
  private editState = { position: [0, 2.5, 8] as [number, number, number], yaw: 0, pitch: -10 };
  private overlays: OverlaySettings;
  private renderMode: RenderMode = 'studio';
  private animId = 0;
  private clock = new THREE.Clock();
  private heldKeys = new Set<string>();
  private lastReactSync = 0;
  private stateDirty = false;

  // Pointer & Look
  private isPointerLocked = false;
  private isAltHeld = false;
  private isDraggingGizmo = false;
  private hasLastCursor = false;
  private lastCursorPos = new THREE.Vector2();
  private pointerDownPos = new THREE.Vector2();
  private mouseNdc = new THREE.Vector2(0, 0);
  private raycaster = new THREE.Raycaster();
  private callbacks: EngineCallbacks;

  private normalMat = new THREE.MeshNormalMaterial();
  private originalMaterials = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();

  constructor(
    container: HTMLElement,
    initialCamera: CameraState,
    initialOverlays: OverlaySettings,
    initialLighting: LightingState,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.cameraState = { ...initialCamera };
    this.overlays = { ...initialOverlays };
    this.callbacks = callbacks;

    const w = Math.max(container.clientWidth, 300);
    const h = Math.max(container.clientHeight, 200);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.autoClear = false;
    this.renderer.domElement.style.cursor = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#e8eef5');
    this.overlayScene = new THREE.Scene();

    this.shotCamera = new THREE.PerspectiveCamera(40, w / h, 0.1, 180);
    this.shotCamera.filmGauge = 36;
    this.shotCamera.rotation.order = 'YXZ';

    this.editCamera = new THREE.PerspectiveCamera(60, w / h, 0.1, 220);
    this.editCamera.rotation.order = 'YXZ';

    // Lights
    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0x94a3b8, initialLighting.ambientIntensity);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfffbeb, initialLighting.sunIntensity);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(2048, 2048);
    this.dirLight.shadow.camera.near = 1;
    this.dirLight.shadow.camera.far = 70;
    const d = 22;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0005;
    this.scene.add(this.dirLight);
    this.applyLighting(initialLighting);

    // Light-mode Studio Ground & Grid
    const groundGeo = new THREE.PlaneGeometry(160, 160);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xdce3ec,
      roughness: 0.94,
      metalness: 0.02,
    });
    this.groundMesh = new THREE.Mesh(groundGeo, groundMat);
    this.groundMesh.rotation.x = -Math.PI / 2;
    this.groundMesh.receiveShadow = true;
    this.groundMesh.userData.isGround = true;
    this.scene.add(this.groundMesh);

    this.gridHelper = new THREE.GridHelper(80, 80, 0x94a3b8, 0xc5ced9);
    this.gridHelper.position.y = 0.01;
    this.scene.add(this.gridHelper);

    this.objectsGroup = new THREE.Group();
    this.scene.add(this.objectsGroup);

    // Fixed Shot Camera 3D Gizmo (for edit mode)
    this.cameraGizmoGroup = new THREE.Group();
    const camBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.28, 0.54),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    const camLens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.14, 0.24, 12),
      new THREE.MeshBasicMaterial({ color: 0x0f172a })
    );
    camLens.rotation.x = Math.PI / 2;
    camLens.position.z = -0.36;
    this.cameraGizmoGroup.add(camBody, camLens);

    const frustumGeo = new THREE.BufferGeometry();
    frustumGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(16 * 3), 3));
    this.frustumLines = new THREE.LineSegments(
      frustumGeo,
      new THREE.LineBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.85 })
    );
    this.cameraGizmoGroup.add(this.frustumLines);

    this.focusPlaneMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        color: 0x2563eb,
        transparent: true,
        opacity: 0.12,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.cameraGizmoGroup.add(this.focusPlaneMesh);
    this.cameraGizmoGroup.visible = false;
    this.overlayScene.add(this.cameraGizmoGroup);

    // TransformControls for moving/rotating/scaling selected objects
    this.transformControls = new TransformControls(this.shotCamera, this.renderer.domElement);
    this.transformControls.setSize(0.75);
    this.transformControls.addEventListener('dragging-changed', (event) => {
      this.isDraggingGizmo = Boolean(event.value);
      if (this.isDraggingGizmo) {
        this.isLeftDraggingLook = false;
      }
      if (!this.isDraggingGizmo && this.selectedId) {
        const obj = this.objectMap.get(this.selectedId);
        if (obj) {
          this.callbacks.onObjectTransformed(
            this.selectedId,
            [round2(obj.position.x), round2(obj.position.y), round2(obj.position.z)],
            [
              round1(THREE.MathUtils.radToDeg(obj.rotation.x)),
              round1(THREE.MathUtils.radToDeg(obj.rotation.y)),
              round1(THREE.MathUtils.radToDeg(obj.rotation.z)),
            ],
            [round2(obj.scale.x), round2(obj.scale.y), round2(obj.scale.z)]
          );
        }
      }
    });
    this.transformControls.addEventListener('objectChange', () => {
      if (this.selectionBox) this.selectionBox.update();
    });
    this.overlayScene.add(this.transformControls.getHelper());

    // Post-processing RenderTarget & Quad
    const dpr = this.renderer.getPixelRatio();
    this.renderTarget = new THREE.WebGLRenderTarget(Math.floor(w * dpr), Math.floor(h * dpr), {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    });
    this.renderTarget.depthTexture = new THREE.DepthTexture(Math.floor(w * dpr), Math.floor(h * dpr), THREE.FloatType);

    this.postScene = new THREE.Scene();
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.postMaterial = createDofPostMaterial();
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.postMaterial);
    this.postScene.add(quad);

    // Events
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('pointerenter', this.handlePointerEnterLeave);
    dom.addEventListener('pointerleave', this.handlePointerEnterLeave);
    dom.addEventListener('wheel', this.handleWheel, { passive: false });
    dom.addEventListener('contextmenu', this.handleContextMenu);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    window.addEventListener('resize', this.handleResize);

    this.applyCameraTransformAndOptics();
    this.animate();
  }

  private getActiveViewCamera(): THREE.PerspectiveCamera {
    return this.interactionMode === 'camera' ? this.shotCamera : this.editCamera;
  }

  public setInteractionMode(mode: InteractionMode) {
    if (this.interactionMode === mode) return;
    this.interactionMode = mode;
    this.hasLastCursor = false;
    this.isLeftDraggingLook = false;

    if (mode === 'edit') {
      // Astral projection ("유체이탈"): detach editCamera slightly behind & above fixed shotCamera
      const yawRad = THREE.MathUtils.degToRad(this.cameraState.yaw);
      const backX = Math.sin(yawRad) * 1.8;
      const backZ = Math.cos(yawRad) * 1.8;
      this.editState = {
        position: [
          round2(this.cameraState.position[0] + backX),
          round2(Math.max(0.8, this.cameraState.position[1] + 0.7)),
          round2(this.cameraState.position[2] + backZ),
        ],
        yaw: this.cameraState.yaw,
        pitch: Math.max(-65, this.cameraState.pitch - 8),
      };
      this.applyEditCameraTransform();
      this.transformControls.camera = this.editCamera;
    } else {
      this.transformControls.camera = this.shotCamera;
    }
    this.setSelectedObject(this.selectedId);
    this.applyOverlayVisibility();
  }

  public setLookMode(mode: LookMode) {
    if (this.lookMode === mode) return;
    this.lookMode = mode;
    this.hasLastCursor = false;
    this.isLeftDraggingLook = false;
    this.renderer.domElement.style.cursor = mode === 'free' ? 'none' : 'default';
    if (mode === 'drag') {
      this.exitFpsLock();
    }
    this.setSelectedObject(this.selectedId);
    this.applyOverlayVisibility();
  }

  public snapShotCameraToEditView(): CameraState {
    const next: CameraState = {
      ...this.cameraState,
      position: [...this.editState.position],
      yaw: this.editState.yaw,
      pitch: this.editState.pitch,
    };
    this.cameraState = next;
    this.applyCameraTransformAndOptics();
    return next;
  }

  private applyEditCameraTransform() {
    const w = Math.max(this.container.clientWidth, 300);
    const h = Math.max(this.container.clientHeight, 200);
    this.editCamera.aspect = w / h;
    this.editCamera.updateProjectionMatrix();
    this.editCamera.position.set(...this.editState.position);
    this.editCamera.rotation.set(
      THREE.MathUtils.degToRad(this.editState.pitch),
      THREE.MathUtils.degToRad(this.editState.yaw),
      0
    );
  }

  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private handlePointerLockChange = () => {
    const wasLocked = this.isPointerLocked;
    this.isPointerLocked = document.pointerLockElement === this.renderer.domElement;
    if (this.isPointerLocked) {
      this.mouseNdc.set(0, 0);
      this.renderer.domElement.style.cursor = 'none';
    } else if (wasLocked && this.lookMode === 'free') {
      // User pressed ESC to unlock pointer -> switch cleanly to drag-look cursor mode
      this.lookMode = 'drag';
      this.hasLastCursor = false;
      this.renderer.domElement.style.cursor = 'default';
      this.callbacks.onLookModeChange('drag');
    }
    this.callbacks.onPointerLockChange(this.isPointerLocked);
  };

  private setAltHeld(held: boolean) {
    if (this.isAltHeld !== held) {
      this.isAltHeld = held;
      this.transformControls.setTranslationSnap(held ? 0.02 : null);
      this.transformControls.setRotationSnap(held ? THREE.MathUtils.degToRad(1) : null);
      this.callbacks.onAltChange(held);
    }
  }

  private handlePointerEnterLeave = () => {
    this.hasLastCursor = false;
  };

  private handleWindowBlur = () => {
    this.heldKeys.clear();
    this.setAltHeld(false);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.altKey || e.code === 'AltLeft' || e.code === 'AltRight') {
      this.setAltHeld(true);
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyR', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
    }

    if (
      e.code === 'Space' ||
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight'
    ) {
      e.preventDefault();
    }
    this.heldKeys.add(e.code);

    if (
      this.lookMode === 'free' &&
      !this.isPointerLocked &&
      [
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'Space',
        'ShiftLeft',
        'ShiftRight',
        'KeyQ',
        'KeyE',
      ].includes(e.code)
    ) {
      this.requestFpsLock();
    }

    if (e.code === 'KeyR') {
      this.rotateGhost(this.isAltHeld ? 5 : 45);
    } else if (e.code === 'KeyF') {
      this.triggerCenterAutoFocus();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
    if (e.code === 'AltLeft' || e.code === 'AltRight' || !e.altKey) {
      this.setAltHeld(e.altKey);
    }
  };

  private handleWheel = (e: WheelEvent) => {
    e.preventDefault();
    if (this.activeBuildItem) {
      const step = this.isAltHeld ? 2 : 15;
      this.rotateGhost(e.deltaY > 0 ? step : -step);
    } else if (this.selectedId && this.objectMap.has(this.selectedId)) {
      const obj = this.objectMap.get(this.selectedId)!;
      const step = this.isAltHeld ? 2 : 15;
      const delta = e.deltaY > 0 ? step : -step;
      obj.rotation.y += THREE.MathUtils.degToRad(delta);
      if (this.selectionBox) this.selectionBox.update();
      this.callbacks.onObjectTransformed(
        this.selectedId,
        [round2(obj.position.x), round2(obj.position.y), round2(obj.position.z)],
        [
          round1(THREE.MathUtils.radToDeg(obj.rotation.x)),
          round1(THREE.MathUtils.radToDeg(obj.rotation.y)),
          round1(THREE.MathUtils.radToDeg(obj.rotation.z)),
        ],
        [round2(obj.scale.x), round2(obj.scale.y), round2(obj.scale.z)]
      );
    }
  };

  public rotateGhost(deltaDeg: number) {
    this.ghostRotationY = (this.ghostRotationY + deltaDeg + 360) % 360;
    if (this.ghostGroup) {
      this.ghostGroup.rotation.y = THREE.MathUtils.degToRad(this.ghostRotationY);
    }
  }

  private rotateActiveView(dx: number, dy: number, s: number) {
    if (this.interactionMode === 'camera') {
      this.cameraState.yaw -= dx * s;
      this.cameraState.pitch = THREE.MathUtils.clamp(this.cameraState.pitch - dy * s, -85, 85);
      this.applyCameraTransformAndOptics();
      this.stateDirty = true;
    } else {
      this.editState.yaw -= dx * s;
      this.editState.pitch = THREE.MathUtils.clamp(this.editState.pitch - dy * s, -85, 85);
      this.applyEditCameraTransform();
    }
  }

  private handlePointerDown = (e: PointerEvent) => {
    const gizmoAxis = (this.transformControls as unknown as { axis: string | null }).axis;
    if (this.isDraggingGizmo || gizmoAxis !== null) return;
    this.pointerDownPos.set(e.clientX, e.clientY);

    if (this.isPointerLocked) {
      this.executeClickAction(e.button);
      return;
    }

    if (this.lookMode === 'free') {
      this.requestFpsLock();
      return;
    }

    if (this.lookMode === 'drag' && e.button === 0) {
      this.isLeftDraggingLook = true;
      this.lastCursorPos.set(e.clientX, e.clientY);
      this.hasLastCursor = true;
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (this.isDraggingGizmo) return;

    const sens = this.isAltHeld ? 0.031 : 0.14;
    const dragSens = this.isAltHeld ? 0.04 : 0.18;

    if (this.isPointerLocked) {
      this.rotateActiveView(e.movementX, e.movementY, sens);
      return;
    }

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouseNdc.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );

    if (this.lookMode === 'free') {
      if (this.hasLastCursor) {
        this.rotateActiveView(e.clientX - this.lastCursorPos.x, e.clientY - this.lastCursorPos.y, dragSens);
      }
      this.lastCursorPos.set(e.clientX, e.clientY);
      this.hasLastCursor = true;
    } else if (this.isLeftDraggingLook) {
      if (this.hasLastCursor) {
        this.rotateActiveView(e.clientX - this.lastCursorPos.x, e.clientY - this.lastCursorPos.y, dragSens);
      }
      this.lastCursorPos.set(e.clientX, e.clientY);
      this.hasLastCursor = true;
    } else {
      this.hasLastCursor = false;
    }
  };

  private handlePointerUp = async (e: PointerEvent) => {
    this.isLeftDraggingLook = false;
    this.hasLastCursor = false;
    if (this.isPointerLocked || this.isDraggingGizmo) return;

    const dist = this.pointerDownPos.distanceTo(new THREE.Vector2(e.clientX, e.clientY));
    if (dist > 5) return; // Was a look drag

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouseNdc.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    this.updateRaycastAndGhost();

    if (e.button === 2) {
      this.executeClickAction(2);
      return;
    }

    if (e.button === 0) {
      if (this.lookMode === 'drag') {
        const aimedGroup = this.aimedObjectId ? this.objectMap.get(this.aimedObjectId) : null;
        const aimedCategory = aimedGroup?.userData.objectCategory as string | undefined;
        if (aimedCategory === 'character' || !this.activeBuildItem) {
          this.callbacks.onSelectObject(this.aimedObjectId);
        } else {
          this.executeClickAction(0);
        }
        return;
      }

      // lookMode === 'free'
      if (e.isTrusted) {
        try {
          await this.renderer.domElement.requestPointerLock?.();
        } catch {
          // Fallback below
        }
        if (document.pointerLockElement === this.renderer.domElement) {
          return;
        }
      }
      this.executeClickAction(0);
    }
  };

  public requestFpsLock() {
    try {
      const res = this.renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
      res?.catch?.(() => {});
    } catch {
      // Ignore
    }
  }

  public exitFpsLock() {
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
  }

  private executeClickAction(button: number) {
    const isPlace = this.swapMouseButtons ? button === 2 : button === 0;
    const isDestroy = this.swapMouseButtons ? button === 0 : button === 2;

    const aimedGroup = this.aimedObjectId ? this.objectMap.get(this.aimedObjectId) : null;
    const aimedCategory = aimedGroup?.userData.objectCategory as string | undefined;

    if (isPlace && (!this.activeBuildItem || aimedCategory === 'character')) {
      this.callbacks.onSelectObject(this.aimedObjectId);
      return;
    }

    if (isPlace && this.activeBuildItem && this.lastPlacePos) {
      const { item, color } = this.activeBuildItem;
      this.callbacks.onPlaceObject({
        type: item.type,
        category: item.category,
        label: item.label,
        color,
        position: [...this.lastPlacePos],
        rotation: [0, this.ghostRotationY, 0],
        scale: item.defaultScale ? [...item.defaultScale] : [1, 1, 1],
        pose: item.pose,
        poseOverrides: item.category === 'character' ? { ...DEFAULT_POSE_OVERRIDES } : undefined,
      });
    } else if (isDestroy && this.aimedObjectId) {
      this.callbacks.onDestroyObject(this.aimedObjectId);
    }
  }

  public setSwapMouseButtons(swap: boolean) {
    this.swapMouseButtons = swap;
  }

  public setGizmoMode(mode: GizmoMode) {
    this.transformControls.setMode(mode);
  }

  public setSelectedObject(id: string | null) {
    this.selectedId = id;
    if (this.selectionBox) {
      this.overlayScene.remove(this.selectionBox);
      this.selectionBox.dispose();
      this.selectionBox = null;
    }

    if (id && this.objectMap.has(id) && !this.activeBuildItem && (this.interactionMode === 'edit' || this.lookMode === 'drag')) {
      const obj = this.objectMap.get(id)!;
      this.transformControls.attach(obj);
      this.selectionBox = new THREE.BoxHelper(obj, 0x2563eb);
      this.overlayScene.add(this.selectionBox);
    } else {
      this.transformControls.detach();
    }
    this.applyOverlayVisibility();
  }

  public setActiveBuildItem(build: { item: CatalogItem; color: string } | null) {
    this.activeBuildItem = build;
    if (this.ghostGroup) {
      this.overlayScene.remove(this.ghostGroup);
      this.ghostGroup = null;
    }

    if (!build) {
      this.setSelectedObject(this.selectedId);
      return;
    }

    // Hide transform gizmo while placing blocks
    this.transformControls.detach();

    const previewData: SceneObjectData = {
      id: '__ghost__',
      type: build.item.type,
      category: build.item.category,
      label: build.item.label,
      color: build.color,
      position: [0, 0, 0],
      rotation: [0, this.ghostRotationY, 0],
      scale: build.item.defaultScale ? [...build.item.defaultScale] : [1, 1, 1],
      pose: build.item.pose,
      poseOverrides: build.item.category === 'character' ? { ...DEFAULT_POSE_OVERRIDES, showGaze: false } : undefined,
    };

    const g = buildSceneObjectMesh(previewData);
    g.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.castShadow = false;
        m.receiveShadow = false;
        const cloned = (m.material as THREE.MeshStandardMaterial).clone();
        cloned.transparent = true;
        cloned.opacity = 0.48;
        cloned.depthWrite = false;
        m.material = cloned;
      } else if ((child as THREE.LineSegments).isLineSegments) {
        const l = child as THREE.LineSegments;
        l.material = new THREE.LineBasicMaterial({ color: 0x2563eb, transparent: true, opacity: 0.9 });
      }
    });
    g.visible = false;
    this.ghostGroup = g;
    this.overlayScene.add(g);
  }

  public handleResize = () => {
    const w = Math.max(this.container.clientWidth, 300);
    const h = Math.max(this.container.clientHeight, 200);
    const dpr = this.renderer.getPixelRatio();
    this.renderer.setSize(w, h);
    this.renderTarget.setSize(Math.floor(w * dpr), Math.floor(h * dpr));
    this.applyCameraTransformAndOptics();
    this.applyEditCameraTransform();
  };

  public syncObjects(objects: SceneObjectData[]) {
    const incomingIds = new Set(objects.map((o) => o.id));
    for (const [id, group] of this.objectMap.entries()) {
      if (!incomingIds.has(id)) {
        if (this.transformControls.object === group) {
          this.transformControls.detach();
        }
        this.objectsGroup.remove(group);
        this.objectMap.delete(id);
      }
    }

    for (const data of objects) {
      const existing = this.objectMap.get(data.id);
      if (existing) {
        if (this.transformControls.object === existing) {
          this.transformControls.detach();
        }
        this.objectsGroup.remove(existing);
      }
      const mesh = buildSceneObjectMesh(data);
      mesh.userData.objectCategory = data.category;
      this.objectsGroup.add(mesh);
      this.objectMap.set(data.id, mesh);
    }

    this.applyRenderModeMaterials();
    this.applyOverlayVisibility();
    this.setSelectedObject(this.selectedId);
  }

  public updateCameraState(next: CameraState) {
    this.cameraState = { ...next };
    this.applyCameraTransformAndOptics();
  }

  private applyCameraTransformAndOptics(overrideCanvasAspect?: number) {
    const w = Math.max(this.container.clientWidth, 300);
    const h = Math.max(this.container.clientHeight, 200);
    const canvasAspect = overrideCanvasAspect ?? w / h;
    const targetAspect = ASPECT_RATIOS[this.cameraState.aspect].value;

    const hFovRad = 2 * Math.atan(36 / (2 * this.cameraState.focalLength));
    const halfFrameH = Math.tan(hFovRad / 2) / targetAspect;
    const canvasHFactor = canvasAspect < targetAspect ? targetAspect / canvasAspect : 1;
    const vFovRad = 2 * Math.atan(halfFrameH * canvasHFactor);

    this.shotCamera.fov = THREE.MathUtils.radToDeg(vFovRad);
    this.shotCamera.aspect = canvasAspect;
    this.shotCamera.updateProjectionMatrix();

    this.shotCamera.position.set(...this.cameraState.position);
    this.shotCamera.rotation.set(
      THREE.MathUtils.degToRad(this.cameraState.pitch),
      THREE.MathUtils.degToRad(this.cameraState.yaw),
      THREE.MathUtils.degToRad(this.cameraState.roll)
    );

    this.updateCameraGizmo();
  }

  private updateCameraGizmo() {
    this.cameraGizmoGroup.position.copy(this.shotCamera.position);
    this.cameraGizmoGroup.quaternion.copy(this.shotCamera.quaternion);

    const targetAspect = ASPECT_RATIOS[this.cameraState.aspect].value;
    const hFov = 2 * Math.atan(36 / (2 * this.cameraState.focalLength));
    const dist = Math.min(this.cameraState.focusDistance, 12);
    const halfW = Math.tan(hFov / 2) * dist;
    const halfH = halfW / targetAspect;

    const pts = new Float32Array([
      0, 0, 0, -halfW, halfH, -dist,
      0, 0, 0, halfW, halfH, -dist,
      0, 0, 0, halfW, -halfH, -dist,
      0, 0, 0, -halfW, -halfH, -dist,
      -halfW, halfH, -dist, halfW, halfH, -dist,
      halfW, halfH, -dist, halfW, -halfH, -dist,
      halfW, -halfH, -dist, -halfW, -halfH, -dist,
      -halfW, -halfH, -dist, -halfW, halfH, -dist,
    ]);
    this.frustumLines.geometry.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    this.frustumLines.geometry.computeBoundingSphere();

    const fDist = this.cameraState.focusDistance;
    const fW = 2 * Math.tan(hFov / 2) * fDist;
    const fH = fW / targetAspect;
    this.focusPlaneMesh.position.set(0, 0, -fDist);
    this.focusPlaneMesh.scale.set(fW, fH, 1);
  }

  public triggerCenterAutoFocus() {
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.shotCamera);
    const hits = this.raycaster.intersectObjects(this.objectsGroup.children, true);
    if (hits.length > 0) {
      this.cameraState.focusDistance = round2(Math.max(0.5, hits[0].distance));
      this.cameraState.dofEnabled = true;
      this.callbacks.onCameraChange({ ...this.cameraState });
    }
  }

  public focusAtPipUv(u: number, v: number): boolean {
    const ndc = new THREE.Vector2(u * 2 - 1, -(v * 2 - 1));
    this.raycaster.setFromCamera(ndc, this.shotCamera);
    const hits = this.raycaster.intersectObjects(this.objectsGroup.children, true);
    if (hits.length > 0) {
      this.cameraState.focusDistance = round2(Math.max(0.5, hits[0].distance));
      this.cameraState.dofEnabled = true;
      this.callbacks.onCameraChange({ ...this.cameraState });
      return true;
    }
    return false;
  }

  public focusOnObject(id: string): boolean {
    const obj = this.objectMap.get(id);
    if (!obj) return false;
    const box = new THREE.Box3().setFromObject(obj);
    const center = new THREE.Vector3();
    box.getCenter(center);
    const dist = center.distanceTo(this.shotCamera.position);
    this.cameraState.focusDistance = round2(Math.max(0.5, dist));
    this.cameraState.dofEnabled = true;
    this.callbacks.onCameraChange({ ...this.cameraState });
    return true;
  }

  public updateOverlays(next: OverlaySettings) {
    this.overlays = { ...next };
    this.applyOverlayVisibility();
  }

  private applyOverlayVisibility() {
    const master = this.overlays.showAllHelpers;
    this.gridHelper.visible = master && this.overlays.showGrid;
    this.cameraGizmoGroup.visible = master && this.interactionMode === 'edit';
    this.transformControls.getHelper().visible =
      master && (this.interactionMode === 'edit' || this.lookMode === 'drag') && !!this.transformControls.object;
    if (this.selectionBox) this.selectionBox.visible = master;

    this.objectsGroup.traverse((child) => {
      if (child.userData.isEdge) {
        child.visible = (master && this.overlays.showEdges) || this.renderMode === 'semantic';
      }
      if (child.userData.isGaze) {
        child.visible =
          master &&
          this.overlays.showGazeVectors &&
          (this.renderMode === 'studio' || this.renderMode === 'semantic');
      }
    });
  }

  public applyLighting(lighting: LightingState) {
    const az = THREE.MathUtils.degToRad(lighting.sunAzimuth);
    const el = THREE.MathUtils.degToRad(lighting.sunElevation);
    const radius = 28;
    this.dirLight.position.set(
      Math.cos(el) * Math.sin(az) * radius,
      Math.sin(el) * radius,
      Math.cos(el) * Math.cos(az) * radius
    );
    this.dirLight.intensity = lighting.sunIntensity;
    this.hemiLight.intensity = lighting.ambientIntensity;
    this.dirLight.color.setHex(
      lighting.preset === 'sunset' ? 0xffb775 : lighting.preset === 'backlight' ? 0xffe4b5 : 0xfffbeb
    );
  }

  public setRenderMode(mode: RenderMode) {
    this.renderMode = mode;
    this.applyRenderModeMaterials();
    this.applyOverlayVisibility();
  }

  private applyRenderModeMaterials() {
    for (const [mesh, mat] of this.originalMaterials.entries()) {
      mesh.material = mat;
    }
    this.originalMaterials.clear();

    if (this.renderMode === 'normal') {
      this.scene.background = new THREE.Color('#8080ff');
      this.objectsGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh && !obj.userData.isGaze) {
          const m = obj as THREE.Mesh;
          this.originalMaterials.set(m, m.material);
          m.material = this.normalMat;
        }
      });
      this.originalMaterials.set(this.groundMesh, this.groundMesh.material);
      this.groundMesh.material = this.normalMat;
    } else if (this.renderMode === 'semantic') {
      this.scene.background = new THREE.Color('#f1f5f9');
      this.objectsGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh && !obj.userData.isGaze) {
          const m = obj as THREE.Mesh;
          this.originalMaterials.set(m, m.material);
          m.material = new THREE.MeshBasicMaterial({ color: m.userData.baseColor ?? 0xcccccc });
        }
      });
      this.originalMaterials.set(this.groundMesh, this.groundMesh.material);
      this.groundMesh.material = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    } else if (this.renderMode === 'depth') {
      this.scene.background = new THREE.Color('#000000');
    } else if (this.renderMode === 'sketch') {
      this.scene.background = new THREE.Color('#f5f2eb');
    } else {
      this.scene.background = new THREE.Color('#e8eef5');
    }
  }

  private updateMovement(dt: number) {
    if (this.heldKeys.size === 0) return;

    const fineScale = this.isAltHeld ? 0.18 : 1.0;
    const rollFineScale = this.isAltHeld ? 0.15 : 1.0;
    const moveSpeed = 7.0 * fineScale * dt;
    const vertSpeed = 5.5 * fineScale * dt;
    const rollSpeed = 48.0 * rollFineScale * dt;

    const activeState = this.interactionMode === 'camera' ? this.cameraState : this.editState;
    const yawRad = THREE.MathUtils.degToRad(activeState.yaw);
    const forwardX = -Math.sin(yawRad);
    const forwardZ = -Math.cos(yawRad);
    const rightX = Math.cos(yawRad);
    const rightZ = -Math.sin(yawRad);

    let moved = false;
    const pos = [...activeState.position] as [number, number, number];

    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) {
      pos[0] += forwardX * moveSpeed;
      pos[2] += forwardZ * moveSpeed;
      moved = true;
    }
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) {
      pos[0] -= forwardX * moveSpeed;
      pos[2] -= forwardZ * moveSpeed;
      moved = true;
    }
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) {
      pos[0] -= rightX * moveSpeed;
      pos[2] -= rightZ * moveSpeed;
      moved = true;
    }
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) {
      pos[0] += rightX * moveSpeed;
      pos[2] += rightZ * moveSpeed;
      moved = true;
    }
    if (this.heldKeys.has('Space')) {
      pos[1] += vertSpeed;
      moved = true;
    }
    if (this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight')) {
      pos[1] = Math.max(0.2, pos[1] - vertSpeed);
      moved = true;
    }

    if (this.interactionMode === 'camera') {
      if (this.heldKeys.has('KeyQ')) {
        this.cameraState.roll = round1(THREE.MathUtils.clamp(this.cameraState.roll + rollSpeed, -50, 50));
        moved = true;
      }
      if (this.heldKeys.has('KeyE')) {
        this.cameraState.roll = round1(THREE.MathUtils.clamp(this.cameraState.roll - rollSpeed, -50, 50));
        moved = true;
      }
    }

    if (moved) {
      if (this.interactionMode === 'camera') {
        this.cameraState.position = [round2(pos[0]), round2(pos[1]), round2(pos[2])];
        this.applyCameraTransformAndOptics();
        this.stateDirty = true;
      } else {
        this.editState.position = [round2(pos[0]), round2(pos[1]), round2(pos[2])];
        this.applyEditCameraTransform();
      }
    }
  }

  private updateRaycastAndGhost() {
    const activeCam = this.getActiveViewCamera();
    const ndc = this.isPointerLocked ? new THREE.Vector2(0, 0) : this.mouseNdc;
    this.raycaster.setFromCamera(ndc, activeCam);
    const targets: THREE.Object3D[] = [this.groundMesh, ...this.objectsGroup.children];
    const hits = this.raycaster.intersectObjects(targets, true);

    if (this.targetBox) {
      this.overlayScene.remove(this.targetBox);
      this.targetBox.dispose();
      this.targetBox = null;
    }
    this.aimedObjectId = null;
    this.lastPlacePos = null;

    if (hits.length === 0 || hits[0].distance > 55) {
      if (this.ghostGroup) this.ghostGroup.visible = false;
      return;
    }

    const hit = hits[0];
    const hitId = hit.object.userData.objectId as string | undefined;

    if (hitId && this.objectMap.has(hitId)) {
      this.aimedObjectId = hitId;
      if (this.overlays.showAllHelpers) {
        const objGroup = this.objectMap.get(hitId)!;
        const boxCol = !this.activeBuildItem ? 0x2563eb : this.swapMouseButtons ? 0x2563eb : 0xef4444;
        this.targetBox = new THREE.BoxHelper(objGroup, boxCol);
        this.overlayScene.add(this.targetBox);
      }
    }

    if (this.cameraState.autoFocus && this.interactionMode === 'camera' && hitId) {
      const nextDist = round2(Math.max(0.5, hit.distance));
      if (Math.abs(nextDist - this.cameraState.focusDistance) > 0.1) {
        this.cameraState.focusDistance = nextDist;
        this.stateDirty = true;
      }
    }

    if (!this.ghostGroup || !this.activeBuildItem) return;

    const item = this.activeBuildItem.item;
    const snap = this.isAltHeld ? 0.02 : item.category === 'modular' ? 0.5 : 0.05;
    let px = hit.point.x;
    let py = 0;
    let pz = hit.point.z;

    if (hitId && this.objectMap.has(hitId)) {
      const hitGroup = this.objectMap.get(hitId)!;
      const hitBox = new THREE.Box3().setFromObject(hitGroup);
      const worldNormal = hit.face
        ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld)
        : new THREE.Vector3(0, 1, 0);

      if (worldNormal.y > 0.45) {
        if (item.pose === 'sitting_chair') {
          py = hitGroup.position.y;
        } else {
          py = round2(hitBox.max.y);
          if (item.type === 'roof_gable' || item.type === 'roof_flat' || item.type === 'floor_slab') {
            px = hitGroup.position.x;
            pz = hitGroup.position.z;
          }
        }
      } else {
        const ghostBox = new THREE.Box3().setFromObject(this.ghostGroup);
        const gSize = new THREE.Vector3();
        ghostBox.getSize(gSize);
        const offset = Math.max(0.35, Math.min(gSize.x, gSize.z) * 0.5);
        px = hit.point.x + worldNormal.x * offset;
        pz = hit.point.z + worldNormal.z * offset;
        py = hitGroup.position.y;
      }
    }

    if (item.category === 'modular' && !(hitId && (item.type === 'roof_gable' || item.type === 'roof_flat'))) {
      px = Math.round(px / snap) * snap;
      pz = Math.round(pz / snap) * snap;
    } else {
      px = round2(px);
      pz = round2(pz);
    }

    this.lastPlacePos = [px, round2(py), pz];
    this.ghostGroup.position.set(px, py, pz);
    this.ghostGroup.rotation.y = THREE.MathUtils.degToRad(this.ghostRotationY);
    this.ghostGroup.visible = true;
  }

  private animate = () => {
    this.animId = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.updateMovement(dt);
    this.updateRaycastAndGhost();

    const now = performance.now();
    if (this.stateDirty && now - this.lastReactSync > 80) {
      this.stateDirty = false;
      this.lastReactSync = now;
      this.callbacks.onCameraChange({ ...this.cameraState });
    }

    this.renderMain();
  };

  private getActiveFrameWidthPx(): number {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const targetAspect = ASPECT_RATIOS[this.cameraState.aspect].value;
    const dpr = this.renderer.getPixelRatio();
    return w / h > targetAspect ? h * targetAspect * dpr : w * dpr;
  }

  private renderMain() {
    const activeCam = this.getActiveViewCamera();
    const dpr = this.renderer.getPixelRatio();
    const w = Math.max(this.container.clientWidth, 300);
    const h = Math.max(this.container.clientHeight, 200);

    const usePost =
      (this.interactionMode === 'camera' && this.cameraState.dofEnabled) ||
      this.renderMode === 'depth' ||
      this.renderMode === 'sketch';

    if (usePost) {
      this.renderer.setRenderTarget(this.renderTarget);
      this.renderer.clear();
      this.renderer.render(this.scene, activeCam);

      this.postMaterial.uniforms.tColor.value = this.renderTarget.texture;
      this.postMaterial.uniforms.tDepth.value = this.renderTarget.depthTexture;
      this.postMaterial.uniforms.uResolution.value.set(w * dpr, h * dpr);
      this.postMaterial.uniforms.uNear.value = activeCam.near;
      this.postMaterial.uniforms.uFar.value = activeCam.far;
      this.postMaterial.uniforms.uFocalLength.value = this.cameraState.focalLength;
      this.postMaterial.uniforms.uFStop.value = this.cameraState.fStop;
      this.postMaterial.uniforms.uFocusDistance.value = this.cameraState.focusDistance;
      this.postMaterial.uniforms.uFrameWidthPx.value = this.getActiveFrameWidthPx();
      this.postMaterial.uniforms.uDofEnabled.value =
        this.interactionMode === 'camera' && this.cameraState.dofEnabled;
      this.postMaterial.uniforms.uPostMode.value =
        this.renderMode === 'depth' ? 1 : this.renderMode === 'sketch' ? 2 : 0;

      this.renderer.setRenderTarget(null);
      this.renderer.clear();
      this.renderer.render(this.postScene, this.postCamera);
    } else {
      this.renderer.setRenderTarget(null);
      this.renderer.clear();
      this.renderer.render(this.scene, activeCam);
    }

    this.renderer.clearDepth();
    this.renderer.render(this.overlayScene, activeCam);
  }

  public renderPipToCanvas(pipCanvas: HTMLCanvasElement) {
    if (this.interactionMode !== 'edit') return;
    const pw = pipCanvas.width;
    const ph = pipCanvas.height;
    if (pw <= 0 || ph <= 0) return;

    if (!this.pipSceneRT || !this.pipOutRT || this.pipW !== pw || this.pipH !== ph) {
      this.pipSceneRT?.dispose();
      this.pipOutRT?.dispose();
      this.pipSceneRT = new THREE.WebGLRenderTarget(pw, ph, {
        type: THREE.HalfFloatType,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
      });
      this.pipSceneRT.depthTexture = new THREE.DepthTexture(pw, ph, THREE.FloatType);
      this.pipOutRT = new THREE.WebGLRenderTarget(pw, ph, {
        type: THREE.UnsignedByteType,
        colorSpace: THREE.SRGBColorSpace,
      });
      this.pipPixelBuf = new Uint8Array(pw * ph * 4);
      this.pipW = pw;
      this.pipH = ph;
    }

    const prevGrid = this.gridHelper.visible;
    this.gridHelper.visible = this.overlays.showAllHelpers && this.overlays.showGrid;
    this.applyCameraTransformAndOptics(pw / ph);

    const usePost =
      this.cameraState.dofEnabled ||
      this.renderMode === 'depth' ||
      this.renderMode === 'sketch';

    if (usePost) {
      this.renderer.setRenderTarget(this.pipSceneRT);
      this.renderer.clear();
      this.renderer.render(this.scene, this.shotCamera);

      this.postMaterial.uniforms.tColor.value = this.pipSceneRT.texture;
      this.postMaterial.uniforms.tDepth.value = this.pipSceneRT.depthTexture;
      this.postMaterial.uniforms.uResolution.value.set(pw, ph);
      this.postMaterial.uniforms.uNear.value = this.shotCamera.near;
      this.postMaterial.uniforms.uFar.value = this.shotCamera.far;
      this.postMaterial.uniforms.uFocalLength.value = this.cameraState.focalLength;
      this.postMaterial.uniforms.uFStop.value = this.cameraState.fStop;
      this.postMaterial.uniforms.uFocusDistance.value = this.cameraState.focusDistance;
      this.postMaterial.uniforms.uFrameWidthPx.value = pw;
      this.postMaterial.uniforms.uDofEnabled.value = this.cameraState.dofEnabled;
      this.postMaterial.uniforms.uPostMode.value =
        this.renderMode === 'depth' ? 1 : this.renderMode === 'sketch' ? 2 : 0;

      this.renderer.setRenderTarget(this.pipOutRT);
      this.renderer.clear();
      this.renderer.render(this.postScene, this.postCamera);
    } else {
      // Render through postScene with DoF off so linear->sRGB matches main screen cleanly
      this.renderer.setRenderTarget(this.pipSceneRT);
      this.renderer.clear();
      this.renderer.render(this.scene, this.shotCamera);

      this.postMaterial.uniforms.tColor.value = this.pipSceneRT.texture;
      this.postMaterial.uniforms.tDepth.value = this.pipSceneRT.depthTexture;
      this.postMaterial.uniforms.uResolution.value.set(pw, ph);
      this.postMaterial.uniforms.uDofEnabled.value = false;
      this.postMaterial.uniforms.uPostMode.value = 0;

      this.renderer.setRenderTarget(this.pipOutRT);
      this.renderer.clear();
      this.renderer.render(this.postScene, this.postCamera);
    }

    const buf = this.pipPixelBuf!;
    this.renderer.readRenderTargetPixels(this.pipOutRT, 0, 0, pw, ph, buf);
    this.renderer.setRenderTarget(null);
    this.gridHelper.visible = prevGrid;
    this.applyCameraTransformAndOptics();

    const ctx = pipCanvas.getContext('2d');
    if (!ctx) return;
    const imgData = ctx.createImageData(pw, ph);
    const rowBytes = pw * 4;
    for (let y = 0; y < ph; y++) {
      const srcOffset = (ph - 1 - y) * rowBytes;
      const dstOffset = y * rowBytes;
      imgData.data.set(buf.subarray(srcOffset, srcOffset + rowBytes), dstOffset);
    }
    ctx.putImageData(imgData, 0, 0);
  }

  public exportCleanImage(longEdge = 1600, slateText?: string): string {
    const targetAspect = ASPECT_RATIOS[this.cameraState.aspect].value;
    let exportW = longEdge;
    let exportH = Math.round(longEdge / targetAspect);
    if (targetAspect < 1) {
      exportH = longEdge;
      exportW = Math.round(longEdge * targetAspect);
    }

    const prevGrid = this.gridHelper.visible;
    this.gridHelper.visible = this.overlays.exportGrid;

    const prevSize = new THREE.Vector2();
    this.renderer.getSize(prevSize);
    const prevDpr = this.renderer.getPixelRatio();

    this.renderer.setPixelRatio(1);
    this.renderer.setSize(exportW, exportH, false);
    this.renderTarget.setSize(exportW, exportH);
    this.applyCameraTransformAndOptics(targetAspect);

    const usePost =
      this.cameraState.dofEnabled ||
      this.renderMode === 'depth' ||
      this.renderMode === 'sketch';

    if (usePost) {
      this.renderer.setRenderTarget(this.renderTarget);
      this.renderer.clear();
      this.renderer.render(this.scene, this.shotCamera);

      this.postMaterial.uniforms.tColor.value = this.renderTarget.texture;
      this.postMaterial.uniforms.tDepth.value = this.renderTarget.depthTexture;
      this.postMaterial.uniforms.uResolution.value.set(exportW, exportH);
      this.postMaterial.uniforms.uNear.value = this.shotCamera.near;
      this.postMaterial.uniforms.uFar.value = this.shotCamera.far;
      this.postMaterial.uniforms.uFocalLength.value = this.cameraState.focalLength;
      this.postMaterial.uniforms.uFStop.value = this.cameraState.fStop;
      this.postMaterial.uniforms.uFocusDistance.value = this.cameraState.focusDistance;
      this.postMaterial.uniforms.uFrameWidthPx.value = exportW;
      this.postMaterial.uniforms.uDofEnabled.value = this.cameraState.dofEnabled;
      this.postMaterial.uniforms.uPostMode.value =
        this.renderMode === 'depth' ? 1 : this.renderMode === 'sketch' ? 2 : 0;

      this.renderer.setRenderTarget(null);
      this.renderer.clear();
      this.renderer.render(this.postScene, this.postCamera);
    } else {
      this.renderer.setRenderTarget(null);
      this.renderer.clear();
      this.renderer.render(this.scene, this.shotCamera);
    }

    const outCanvas = document.createElement('canvas');
    const slateH = slateText && this.overlays.exportSlateBar ? Math.round(exportH * 0.06) : 0;
    outCanvas.width = exportW;
    outCanvas.height = exportH + slateH;
    const ctx = outCanvas.getContext('2d')!;
    ctx.drawImage(this.renderer.domElement, 0, 0, exportW, exportH);

    if (slateH > 0 && slateText) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, exportH, exportW, slateH);
      ctx.fillStyle = '#f8fafc';
      ctx.font = `600 ${Math.max(14, Math.round(slateH * 0.45))}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textBaseline = 'middle';
      ctx.fillText(slateText, 24, exportH + slateH / 2);
    }

    const dataUrl = outCanvas.toDataURL('image/png');

    this.gridHelper.visible = prevGrid;
    this.renderer.setPixelRatio(prevDpr);
    this.renderer.setSize(prevSize.x, prevSize.y, false);
    this.renderTarget.setSize(Math.floor(prevSize.x * prevDpr), Math.floor(prevSize.y * prevDpr));
    this.applyCameraTransformAndOptics();

    return dataUrl;
  }

  public getObjectScreenLayout(objects: SceneObjectData[]): { label: string; zone: 'left' | 'center' | 'right'; dist: number }[] {
    const res: { label: string; zone: 'left' | 'center' | 'right'; dist: number }[] = [];
    this.shotCamera.updateMatrixWorld();
    for (const o of objects) {
      const mesh = this.objectMap.get(o.id);
      if (!mesh) continue;
      const p = mesh.position.clone().add(new THREE.Vector3(0, 1.0, 0));
      const dist = p.distanceTo(this.shotCamera.position);
      const projected = p.project(this.shotCamera);
      if (projected.z > 1) continue;
      const zone = projected.x < -0.22 ? 'left' : projected.x > 0.22 ? 'right' : 'center';
      res.push({ label: o.label, zone, dist });
    }
    return res.sort((a, b) => a.dist - b.dist);
  }

  public dispose() {
    cancelAnimationFrame(this.animId);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('pointerenter', this.handlePointerEnterLeave);
    dom.removeEventListener('pointerleave', this.handlePointerEnterLeave);
    dom.removeEventListener('wheel', this.handleWheel);
    dom.removeEventListener('contextmenu', this.handleContextMenu);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    window.removeEventListener('resize', this.handleResize);
    this.transformControls.dispose();
    this.renderTarget.dispose();
    this.pipSceneRT?.dispose();
    this.pipOutRT?.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
