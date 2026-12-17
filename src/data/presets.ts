import {
  CameraState,
  CatalogItem,
  CharacterPoseId,
  DEFAULT_POSE_OVERRIDES,
  HotbarSlot,
  LightingPresetId,
  LightingState,
  SceneObjectData,
} from '../types/scene';

export const POSE_LIST: { id: CharacterPoseId; label: string; eng: string }[] = [
  { id: 'standing', label: '차렷/서있기', eng: 'standing upright' },
  { id: 'casual', label: '자연스럽게 서있기', eng: 'standing casually' },
  { id: 'sitting_chair', label: '의자/벤치에 앉기', eng: 'sitting on a seat' },
  { id: 'sitting_ground', label: '바닥에 앉기', eng: 'sitting on the ground' },
  { id: 'walking', label: '걷기', eng: 'walking forward' },
  { id: 'running', label: '달리기', eng: 'running dynamically' },
  { id: 'leaning', label: '기대어 서기', eng: 'leaning casually' },
  { id: 'crouching', label: '쭈그려 앉기', eng: 'crouching low' },
  { id: 'pointing', label: '손으로 가리키기', eng: 'pointing forward' },
  { id: 'arms_crossed', label: '팔짱 끼기', eng: 'standing with arms crossed' },
  { id: 'action', label: '액션/전투 자세', eng: 'in a dynamic action stance' },
  { id: 'lying', label: '눕기/쓰러짐', eng: 'lying down on the ground' },
];

export const AI_COLOR_SWATCHES = [
  { name: '스카이 블루 (인물 A)', hex: '#3b82f6' },
  { name: '코랄 오렌지 (인물 B)', hex: '#f97316' },
  { name: '에메랄드 (인물 C)', hex: '#10b981' },
  { name: '바이올렛', hex: '#8b5cf6' },
  { name: '골드 옐로우', hex: '#eab308' },
  { name: '로즈 레드', hex: '#ef4444' },
  { name: '스톤 그레이', hex: '#cbd5e1' },
  { name: '테라코타 (지붕)', hex: '#c2593f' },
  { name: '우드 브라운', hex: '#8b5a2b' },
  { name: '포레스트 그린', hex: '#2e7d32' },
];

export const CHARACTER_CATALOG: CatalogItem[] = [
  { type: 'character_mannequin', category: 'character', label: '서있기', description: '기본 성인 1.75m', defaultColor: '#3b82f6', pose: 'standing', stackHeight: 1.75 },
  { type: 'character_mannequin', category: 'character', label: '자연스러운 자세', description: '편안한 스탠스', defaultColor: '#3b82f6', pose: 'casual', stackHeight: 1.75 },
  { type: 'character_mannequin', category: 'character', label: '의자/벤치 앉기', description: '무릎 90도 착석', defaultColor: '#f97316', pose: 'sitting_chair', stackHeight: 1.35 },
  { type: 'character_mannequin', category: 'character', label: '바닥 앉기', description: '바닥에 앉기', defaultColor: '#f97316', pose: 'sitting_ground', stackHeight: 0.95 },
  { type: 'character_mannequin', category: 'character', label: '걷기', description: '보행 스텝', defaultColor: '#3b82f6', pose: 'walking', stackHeight: 1.75 },
  { type: 'character_mannequin', category: 'character', label: '달리기', description: '역동적 질주', defaultColor: '#ef4444', pose: 'running', stackHeight: 1.65 },
  { type: 'character_mannequin', category: 'character', label: '기대어 서기', description: '벽/난간 기대기', defaultColor: '#8b5cf6', pose: 'leaning', stackHeight: 1.7 },
  { type: 'character_mannequin', category: 'character', label: '쭈그려 앉기', description: '낮은 은신 자세', defaultColor: '#10b981', pose: 'crouching', stackHeight: 1.05 },
  { type: 'character_mannequin', category: 'character', label: '가리키기', description: '방향 지시', defaultColor: '#eab308', pose: 'pointing', stackHeight: 1.75 },
  { type: 'character_mannequin', category: 'character', label: '팔짱 끼기', description: '관찰/대치', defaultColor: '#6366f1', pose: 'arms_crossed', stackHeight: 1.75 },
  { type: 'character_mannequin', category: 'character', label: '액션 자세', description: '전투/긴장 자세', defaultColor: '#ef4444', pose: 'action', stackHeight: 1.55 },
  { type: 'character_mannequin', category: 'character', label: '눕기/쓰러짐', description: '바닥에 누움', defaultColor: '#ec4899', pose: 'lying', stackHeight: 0.35 },
  { type: 'character_mannequin', category: 'character', label: '아이 인물', description: '0.72배 어린이', defaultColor: '#38bdf8', defaultScale: [0.72, 0.72, 0.72], pose: 'casual', stackHeight: 1.26 },
  { type: 'character_mannequin', category: 'character', label: '장신 인물', description: '1.1배 큰 체형', defaultColor: '#6366f1', defaultScale: [1.1, 1.1, 1.1], pose: 'standing', stackHeight: 1.92 },
];

export const MODULAR_CATALOG: CatalogItem[] = [
  { type: 'wall', category: 'modular', label: '기본 벽', description: '4×3m 직선 벽체', defaultColor: '#cbd5e1', stackHeight: 3.0 },
  { type: 'window_wall', category: 'modular', label: '창문 벽', description: '창틀이 뚫린 벽', defaultColor: '#cbd5e1', stackHeight: 3.0 },
  { type: 'door_wall', category: 'modular', label: '출입문 벽', description: '문이 뚫린 벽체', defaultColor: '#cbd5e1', stackHeight: 3.0 },
  { type: 'pillar_square', category: 'modular', label: '사각 기둥', description: '3m 사각 기둥', defaultColor: '#94a3b8', stackHeight: 3.0 },
  { type: 'pillar_round', category: 'modular', label: '원형 기둥', description: '3m 원통 기둥', defaultColor: '#94a3b8', stackHeight: 3.0 },
  { type: 'floor_slab', category: 'modular', label: '바닥/천장판', description: '4×4m 슬래브', defaultColor: '#64748b', stackHeight: 0.2 },
  { type: 'roof_gable', category: 'modular', label: '박공 지붕', description: '경사 삼각 지붕', defaultColor: '#c2593f', stackHeight: 1.6 },
  { type: 'roof_flat', category: 'modular', label: '평지붕', description: '난간 평지붕', defaultColor: '#78716c', stackHeight: 0.35 },
  { type: 'stairs', category: 'modular', label: '계단 (8단)', description: '층간 계단', defaultColor: '#94a3b8', stackHeight: 1.6 },
  { type: 'fence', category: 'modular', label: '울타리', description: '3m 난간', defaultColor: '#8b5a2b', stackHeight: 1.0 },
  { type: 'archway', category: 'modular', label: '아치 게이트', description: '아치형 통로', defaultColor: '#cbd5e1', stackHeight: 3.4 },
  { type: 'box_block', category: 'modular', label: '기본 박스', description: '1m³ 블록', defaultColor: '#94a3b8', stackHeight: 1.0 },
  { type: 'ramp', category: 'modular', label: '경사로', description: '삼각 경사로', defaultColor: '#64748b', stackHeight: 1.0 },
];

export const BUILDING_PRESET_CATALOG: CatalogItem[] = [
  { type: 'preset_house', category: 'building', label: '단독 주택', description: '지붕·창문·굴뚝 완성형', defaultColor: '#e2e8f0', stackHeight: 4.8 },
  { type: 'preset_modern_house', category: 'building', label: '모던 2층집', description: '테라스 2층 주택', defaultColor: '#cbd5e1', stackHeight: 6.2 },
  { type: 'preset_building_tower', category: 'building', label: '고층 빌딩', description: '도시 배경 빌딩', defaultColor: '#64748b', stackHeight: 14.0 },
  { type: 'preset_room_cutaway', category: 'building', label: '실내 세트장', description: 'L자 오픈 룸', defaultColor: '#cbd5e1', stackHeight: 3.2 },
  { type: 'preset_pavilion', category: 'building', label: '정자/파빌리온', description: '4기둥 야외 정자', defaultColor: '#a8a29e', stackHeight: 4.2 },
  { type: 'preset_alley', category: 'building', label: '골목길 세트', description: '양쪽 벽+인도', defaultColor: '#64748b', stackHeight: 6.0 },
  { type: 'preset_bridge', category: 'building', label: '육교/다리', description: '교각과 난간', defaultColor: '#94a3b8', stackHeight: 3.5 },
];

export const NATURE_PROP_CATALOG: CatalogItem[] = [
  { type: 'nature_grass', category: 'nature', label: '풀숲', description: '뾰족한 풀 다발', defaultColor: '#4caf50', stackHeight: 0.5 },
  { type: 'nature_bush', category: 'nature', label: '덤불', description: '둥근 관목', defaultColor: '#2e7d32', stackHeight: 1.0 },
  { type: 'nature_tree_broad', category: 'nature', label: '활엽수 나무', description: '둥근 큰 나무', defaultColor: '#2e7d32', stackHeight: 4.5 },
  { type: 'nature_tree_pine', category: 'nature', label: '소나무', description: '원뿔형 침엽수', defaultColor: '#1b5e20', stackHeight: 5.2 },
  { type: 'nature_rock', category: 'nature', label: '바위 무더기', description: '각진 자연 바위', defaultColor: '#64748b', stackHeight: 1.1 },
  { type: 'nature_hill', category: 'nature', label: '낮은 언덕', description: '완만한 지형', defaultColor: '#4d7c0f', stackHeight: 1.8 },
  { type: 'prop_chair', category: 'prop', label: '의자', description: '앉기 포즈 높이 일치', defaultColor: '#8b5a2b', stackHeight: 0.9 },
  { type: 'prop_bench', category: 'prop', label: '공원 벤치', description: '2인용 벤치', defaultColor: '#8b5a2b', stackHeight: 0.9 },
  { type: 'prop_table', category: 'prop', label: '테이블', description: '실내 책상/식탁', defaultColor: '#a16207', stackHeight: 0.75 },
  { type: 'prop_car', category: 'prop', label: '자동차', description: '세단 차량', defaultColor: '#ef4444', stackHeight: 1.45 },
  { type: 'prop_streetlamp', category: 'prop', label: '가로등', description: '4.2m 가로등', defaultColor: '#334155', stackHeight: 4.2 },
];

export const DEFAULT_HOTBAR_SLOTS: HotbarSlot[] = [
  { item: MODULAR_CATALOG[0], color: MODULAR_CATALOG[0].defaultColor }, // 1: 기본 벽
  { item: MODULAR_CATALOG[1], color: MODULAR_CATALOG[1].defaultColor }, // 2: 창문 벽
  { item: MODULAR_CATALOG[3], color: MODULAR_CATALOG[3].defaultColor }, // 3: 사각 기둥
  { item: MODULAR_CATALOG[6], color: MODULAR_CATALOG[6].defaultColor }, // 4: 박공 지붕
  { item: CHARACTER_CATALOG[0], color: CHARACTER_CATALOG[0].defaultColor }, // 5: 인물 (서있기)
  { item: CHARACTER_CATALOG[2], color: CHARACTER_CATALOG[2].defaultColor }, // 6: 인물 (앉기)
  { item: BUILDING_PRESET_CATALOG[0], color: BUILDING_PRESET_CATALOG[0].defaultColor }, // 7: 단독 주택
  { item: NATURE_PROP_CATALOG[2], color: NATURE_PROP_CATALOG[2].defaultColor }, // 8: 활엽수 나무
  { item: NATURE_PROP_CATALOG[0], color: NATURE_PROP_CATALOG[0].defaultColor }, // 9: 풀숲
];

export const LIGHTING_PRESETS: Record<LightingPresetId, { label: string; state: LightingState; eng: string }> = {
  day: {
    label: '맑은 낮',
    eng: 'bright daylight',
    state: { sunAzimuth: 45, sunElevation: 55, sunIntensity: 2.1, ambientIntensity: 0.95, preset: 'day' },
  },
  sunset: {
    label: '석양',
    eng: 'golden hour sunset lighting with long shadows',
    state: { sunAzimuth: 115, sunElevation: 14, sunIntensity: 2.4, ambientIntensity: 0.65, preset: 'sunset' },
  },
  backlight: {
    label: '역광',
    eng: 'strong dramatic backlighting',
    state: { sunAzimuth: 195, sunElevation: 22, sunIntensity: 2.6, ambientIntensity: 0.55, preset: 'backlight' },
  },
  overcast: {
    label: '흐림/실내',
    eng: 'soft diffused overcast lighting',
    state: { sunAzimuth: 30, sunElevation: 75, sunIntensity: 1.1, ambientIntensity: 1.35, preset: 'overcast' },
  },
};

export interface SceneTemplate {
  id: string;
  label: string;
  description: string;
  camera: CameraState;
  lighting: LightingPresetId;
  objects: SceneObjectData[];
}

export const SCENE_TEMPLATES: SceneTemplate[] = [
  {
    id: 'house_garden',
    label: '집과 마당 데모',
    description: '단독주택, 풀숲, 나무, 벤치에 앉은 인물 & 걷는 인물',
    lighting: 'day',
    camera: {
      position: [4.8, 1.65, 9.2],
      yaw: 29,
      pitch: -3,
      roll: 0,
      focalLength: 50,
      fStop: 2.0,
      focusDistance: 7.4,
      autoFocus: false,
      dofEnabled: true,
      aspect: '16:9',
    },
    objects: [
      { id: 'demo_house', type: 'preset_house', category: 'building', label: '단독 주택', color: '#e2e8f0', position: [-2.8, 0, -4.5], rotation: [0, 12, 0], scale: [1, 1, 1] },
      { id: 'demo_tree1', type: 'nature_tree_broad', category: 'nature', label: '큰 나무', color: '#2e7d32', position: [-6.8, 0, -2.5], rotation: [0, 20, 0], scale: [1.1, 1.1, 1.1] },
      { id: 'demo_tree2', type: 'nature_tree_pine', category: 'nature', label: '소나무', color: '#1b5e20', position: [4.5, 0, -5.2], rotation: [0, 0, 0], scale: [1, 1, 1] },
      { id: 'demo_fence1', type: 'fence', category: 'modular', label: '울타리', color: '#8b5a2b', position: [2.2, 0, -2.2], rotation: [0, 0, 0], scale: [1, 1, 1] },
      { id: 'demo_bush1', type: 'nature_bush', category: 'nature', label: '덤불', color: '#2e7d32', position: [0.6, 0, -1.8], rotation: [0, 45, 0], scale: [1, 1, 1] },
      { id: 'demo_grass1', type: 'nature_grass', category: 'nature', label: '전경 풀숲 1', color: '#4caf50', position: [2.5, 0, 4.2], rotation: [0, 15, 0], scale: [1.2, 1.2, 1.2] },
      { id: 'demo_grass2', type: 'nature_grass', category: 'nature', label: '전경 풀숲 2', color: '#4caf50', position: [-2.4, 0, 3.8], rotation: [0, 60, 0], scale: [1, 1, 1] },
      { id: 'demo_bench', type: 'prop_bench', category: 'prop', label: '공원 벤치', color: '#8b5a2b', position: [1.4, 0, 1.2], rotation: [0, -25, 0], scale: [1, 1, 1] },
      {
        id: 'demo_char_sit',
        type: 'character_mannequin',
        category: 'character',
        label: '앉아있는 인물 B',
        color: '#f97316',
        position: [1.4, 0, 1.2],
        rotation: [0, -25, 0],
        scale: [1, 1, 1],
        pose: 'sitting_chair',
        poseOverrides: { ...DEFAULT_POSE_OVERRIDES, headYaw: 18, showGaze: true },
      },
      {
        id: 'demo_char_walk',
        type: 'character_mannequin',
        category: 'character',
        label: '걸어오는 인물 A',
        color: '#3b82f6',
        position: [-0.8, 0, 2.8],
        rotation: [0, 35, 0],
        scale: [1, 1, 1],
        pose: 'walking',
        poseOverrides: { ...DEFAULT_POSE_OVERRIDES, headYaw: -15, showGaze: true },
      },
    ],
  },
  {
    id: 'interior_dialogue',
    label: '실내 2인 대화 (OTS)',
    description: '오픈 룸 세트, 테이블, 마주 앉은 2인 구도',
    lighting: 'overcast',
    camera: {
      position: [2.3, 1.45, 3.2],
      yaw: 39,
      pitch: -5,
      roll: 0,
      focalLength: 85,
      fStop: 1.8,
      focusDistance: 4.5,
      autoFocus: false,
      dofEnabled: true,
      aspect: '2.39:1',
    },
    objects: [
      { id: 'int_room', type: 'preset_room_cutaway', category: 'building', label: '실내 세트장', color: '#cbd5e1', position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
      { id: 'int_table', type: 'prop_table', category: 'prop', label: '테이블', color: '#a16207', position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
      { id: 'int_chair1', type: 'prop_chair', category: 'prop', label: '의자 A', color: '#8b5a2b', position: [0.95, 0, 0], rotation: [0, -90, 0], scale: [1, 1, 1] },
      { id: 'int_chair2', type: 'prop_chair', category: 'prop', label: '의자 B', color: '#8b5a2b', position: [-0.95, 0, 0], rotation: [0, 90, 0], scale: [1, 1, 1] },
      {
        id: 'int_char1',
        type: 'character_mannequin',
        category: 'character',
        label: '인물 A',
        color: '#3b82f6',
        position: [0.95, 0, 0],
        rotation: [0, -90, 0],
        scale: [1, 1, 1],
        pose: 'sitting_chair',
        poseOverrides: { ...DEFAULT_POSE_OVERRIDES, torsoLean: 8, showGaze: true },
      },
      {
        id: 'int_char2',
        type: 'character_mannequin',
        category: 'character',
        label: '인물 B',
        color: '#f97316',
        position: [-0.95, 0, 0],
        rotation: [0, 90, 0],
        scale: [1, 1, 1],
        pose: 'sitting_chair',
        poseOverrides: { ...DEFAULT_POSE_OVERRIDES, headPitch: 5, showGaze: true },
      },
    ],
  },
  {
    id: 'urban_alley',
    label: '골목길 대치 (로우앵글)',
    description: '24mm 광각 + 더치 틸트 대치 구도',
    lighting: 'sunset',
    camera: {
      position: [0.4, 0.75, 6.2],
      yaw: 4,
      pitch: 5,
      roll: -8,
      focalLength: 24,
      fStop: 2.8,
      focusDistance: 4.5,
      autoFocus: false,
      dofEnabled: true,
      aspect: '2.39:1',
    },
    objects: [
      { id: 'alley_set', type: 'preset_alley', category: 'building', label: '골목길 세트', color: '#64748b', position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
      { id: 'alley_tower', type: 'preset_building_tower', category: 'building', label: '배경 빌딩', color: '#475569', position: [-3.5, 0, -14], rotation: [0, 8, 0], scale: [1, 1, 1] },
      { id: 'alley_lamp', type: 'prop_streetlamp', category: 'prop', label: '가로등', color: '#334155', position: [2.3, 0, -1.5], rotation: [0, -90, 0], scale: [1, 1, 1] },
      { id: 'alley_car', type: 'prop_car', category: 'prop', label: '세단 차량', color: '#ef4444', position: [1.5, 0, -6.5], rotation: [0, 10, 0], scale: [1, 1, 1] },
      {
        id: 'alley_char1',
        type: 'character_mannequin',
        category: 'character',
        label: '전경 인물 A',
        color: '#3b82f6',
        position: [-0.85, 0, 2.2],
        rotation: [0, 165, 0],
        scale: [1, 1, 1],
        pose: 'action',
        poseOverrides: { ...DEFAULT_POSE_OVERRIDES, showGaze: true },
      },
      {
        id: 'alley_char2',
        type: 'character_mannequin',
        category: 'character',
        label: '후경 인물 B',
        color: '#f97316',
        position: [0.6, 0, -2.6],
        rotation: [0, -10, 0],
        scale: [1, 1, 1],
        pose: 'pointing',
        poseOverrides: { ...DEFAULT_POSE_OVERRIDES, showGaze: true },
      },
    ],
  },
  {
    id: 'empty_stage',
    label: '빈 스튜디오',
    description: '바닥 격자만 있는 빈 공간',
    lighting: 'day',
    camera: {
      position: [0, 1.7, 7.5],
      yaw: 0,
      pitch: -6,
      roll: 0,
      focalLength: 35,
      fStop: 8.0,
      focusDistance: 7.5,
      autoFocus: false,
      dofEnabled: false,
      aspect: '16:9',
    },
    objects: [],
  },
];
