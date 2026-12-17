export type ObjectCategory = 'character' | 'modular' | 'building' | 'nature' | 'prop';

export type CharacterPoseId =
  | 'standing'
  | 'casual'
  | 'sitting_chair'
  | 'sitting_ground'
  | 'walking'
  | 'running'
  | 'leaning'
  | 'crouching'
  | 'pointing'
  | 'arms_crossed'
  | 'action'
  | 'lying';

export interface PoseOverrides {
  headYaw: number;
  headPitch: number;
  headRoll: number;
  torsoLean: number;
  torsoTwist: number;
  torsoTilt: number;
  hipHeightOffset: number;
  leftArmPitch: number;
  leftArmSpread: number;
  leftElbowBend: number;
  rightArmPitch: number;
  rightArmSpread: number;
  rightElbowBend: number;
  leftLegPitch: number;
  leftLegSpread: number;
  leftKneeBend: number;
  rightLegPitch: number;
  rightLegSpread: number;
  rightKneeBend: number;
  showGaze: boolean;
}

export const DEFAULT_POSE_OVERRIDES: PoseOverrides = {
  headYaw: 0,
  headPitch: 0,
  headRoll: 0,
  torsoLean: 0,
  torsoTwist: 0,
  torsoTilt: 0,
  hipHeightOffset: 0,
  leftArmPitch: 0,
  leftArmSpread: 0,
  leftElbowBend: 0,
  rightArmPitch: 0,
  rightArmSpread: 0,
  rightElbowBend: 0,
  leftLegPitch: 0,
  leftLegSpread: 0,
  leftKneeBend: 0,
  rightLegPitch: 0,
  rightLegSpread: 0,
  rightKneeBend: 0,
  showGaze: true,
};

export interface SceneObjectData {
  id: string;
  type: string;
  category: ObjectCategory;
  label: string;
  color: string;
  position: [number, number, number];
  rotation: [number, number, number]; // degrees [x, y, z]
  scale: [number, number, number];
  visible?: boolean;
  pose?: CharacterPoseId;
  poseOverrides?: PoseOverrides;
}

export type AspectRatioId = '16:9' | '2.39:1' | '1.85:1' | '4:3' | '1:1' | '9:16';

export const ASPECT_RATIOS: Record<AspectRatioId, { label: string; value: number; desc: string }> = {
  '16:9': { label: '16:9', value: 16 / 9, desc: '표준 와이드' },
  '2.39:1': { label: '2.39:1', value: 2.39, desc: '시네마스코프' },
  '1.85:1': { label: '1.85:1', value: 1.85, desc: '아카데미 플랫' },
  '4:3': { label: '4:3', value: 4 / 3, desc: '클래식' },
  '1:1': { label: '1:1', value: 1, desc: '정방형' },
  '9:16': { label: '9:16', value: 9 / 16, desc: '세로형' },
};

export type RenderMode = 'studio' | 'semantic' | 'depth' | 'normal' | 'sketch';
export type InteractionMode = 'camera' | 'edit';
export type LookMode = 'free' | 'drag';
export type GizmoMode = 'translate' | 'rotate' | 'scale';

export interface CameraState {
  position: [number, number, number];
  yaw: number;   // degrees (0 = looking toward -Z)
  pitch: number; // degrees (-85 to +85)
  roll: number;  // degrees (-50 to +50, Q = +left tilt, E = -right tilt)
  focalLength: number; // 12 to 200 mm (35mm full-frame 36mm gauge)
  fStop: number;       // 1.2 to 22
  focusDistance: number; // 0.5 to 60 m
  autoFocus: boolean;
  dofEnabled: boolean;
  aspect: AspectRatioId;
}

export interface OverlaySettings {
  showAllHelpers: boolean;
  showGrid: boolean;
  exportGrid: boolean;
  showEdges: boolean;
  showGazeVectors: boolean;
  guideThirds: boolean;
  guideDiagonals: boolean;
  showCrosshair: boolean;
  exportSlateBar: boolean;
}

export type LightingPresetId = 'day' | 'sunset' | 'backlight' | 'overcast';

export interface LightingState {
  sunAzimuth: number;
  sunElevation: number;
  sunIntensity: number;
  ambientIntensity: number;
  preset: LightingPresetId;
}

export interface CatalogItem {
  type: string;
  category: ObjectCategory;
  label: string;
  description: string;
  defaultColor: string;
  defaultScale?: [number, number, number];
  pose?: CharacterPoseId;
  stackHeight?: number;
}

export interface HotbarSlot {
  item: CatalogItem;
  color: string;
}

export interface SavedCut {
  id: string;
  label: string;
  thumbnail: string;
  camera: CameraState;
  renderMode: RenderMode;
  objects: SceneObjectData[];
}
