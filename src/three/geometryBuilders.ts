import * as THREE from 'three';
import {
  CharacterPoseId,
  DEFAULT_POSE_OVERRIDES,
  PoseOverrides,
  SceneObjectData,
} from '../types/scene';

const deg = THREE.MathUtils.degToRad;

function createMat(color: string | number, roughness = 0.78, metalness = 0.05): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness,
    metalness,
  });
}

function addMeshWithEdge(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  pos: [number, number, number] = [0, 0, 0],
  rot: [number, number, number] = [0, 0, 0],
  edgeThreshold = 24
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.rotation.set(rot[0], rot[1], rot[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.baseColor = (mat as THREE.MeshStandardMaterial).color?.getHex() ?? 0xcccccc;
  parent.add(mesh);

  const edgesGeo = new THREE.EdgesGeometry(geo, edgeThreshold);
  const edgesMat = new THREE.LineBasicMaterial({
    color: 0x0f172a,
    transparent: true,
    opacity: 0.48,
  });
  const line = new THREE.LineSegments(edgesGeo, edgesMat);
  line.userData.isEdge = true;
  mesh.add(line);

  return mesh;
}

// ============================================================================
// 1. ARTICULATED CHARACTER MANNEQUIN (12 Poses + Joint Overrides + Gaze Cue)
// ============================================================================

interface CharacterJoints {
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  gazeGroup: THREE.Group;
  lShoulder: THREE.Group;
  lElbow: THREE.Group;
  rShoulder: THREE.Group;
  rElbow: THREE.Group;
  lHip: THREE.Group;
  lKnee: THREE.Group;
  rHip: THREE.Group;
  rKnee: THREE.Group;
}

function buildCharacter(colorHex: string, pose: CharacterPoseId, overrides?: PoseOverrides): THREE.Group {
  const root = new THREE.Group();
  const mainMat = createMat(colorHex, 0.65, 0.05);
  const accentMat = createMat('#1e293b', 0.5, 0.1);
  const jointMat = createMat('#f8fafc', 0.7, 0.05);

  const hips = new THREE.Group();
  hips.position.set(0, 0.92, 0);
  root.add(hips);

  // Pelvis
  addMeshWithEdge(hips, new THREE.BoxGeometry(0.32, 0.16, 0.2), mainMat, [0, 0, 0]);

  // Torso
  const torso = new THREE.Group();
  torso.position.set(0, 0.08, 0);
  hips.add(torso);
  addMeshWithEdge(torso, new THREE.BoxGeometry(0.36, 0.46, 0.22), mainMat, [0, 0.23, 0]);
  // Chest front marker (subtle lapel/chest plate so front torso is unmistakable)
  addMeshWithEdge(torso, new THREE.BoxGeometry(0.22, 0.16, 0.04), jointMat, [0, 0.3, 0.11]);

  // Neck & Head
  const head = new THREE.Group();
  head.position.set(0, 0.52, 0);
  torso.add(head);
  addMeshWithEdge(head, new THREE.CylinderGeometry(0.055, 0.06, 0.08, 10), jointMat, [0, 0.02, 0]);
  addMeshWithEdge(head, new THREE.BoxGeometry(0.2, 0.24, 0.22), mainMat, [0, 0.16, 0]);
  // Visor / Eyes Band (Front indicator)
  addMeshWithEdge(head, new THREE.BoxGeometry(0.18, 0.06, 0.04), accentMat, [0, 0.18, 0.105]);
  // Nose bridge cue
  addMeshWithEdge(head, new THREE.BoxGeometry(0.04, 0.06, 0.04), jointMat, [0, 0.13, 0.115]);

  // 3D Gaze Arrow
  const gazeGroup = new THREE.Group();
  gazeGroup.position.set(0, 0.18, 0.14);
  gazeGroup.userData.isGaze = true;
  const gazeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.52, 8), gazeMat);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = 0.26;
  shaft.userData.isGaze = true;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 8), gazeMat);
  tip.rotation.x = Math.PI / 2;
  tip.position.z = 0.56;
  tip.userData.isGaze = true;
  gazeGroup.add(shaft, tip);
  head.add(gazeGroup);

  // Arms helper
  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.23, 0.43, 0);
    torso.add(shoulder);
    addMeshWithEdge(shoulder, new THREE.SphereGeometry(0.06, 10, 8), jointMat, [0, 0, 0]);
    addMeshWithEdge(shoulder, new THREE.BoxGeometry(0.1, 0.26, 0.1), mainMat, [0, -0.14, 0]);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.28, 0);
    shoulder.add(elbow);
    addMeshWithEdge(elbow, new THREE.SphereGeometry(0.05, 8, 8), jointMat, [0, 0, 0]);
    addMeshWithEdge(elbow, new THREE.BoxGeometry(0.085, 0.25, 0.085), mainMat, [0, -0.13, 0]);
    addMeshWithEdge(elbow, new THREE.BoxGeometry(0.08, 0.09, 0.09), jointMat, [0, -0.28, 0]); // hand
    return { shoulder, elbow };
  };

  const { shoulder: lShoulder, elbow: lElbow } = makeArm(1);
  const { shoulder: rShoulder, elbow: rElbow } = makeArm(-1);

  // Legs helper
  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.1, -0.05, 0);
    hips.add(hip);
    addMeshWithEdge(hip, new THREE.BoxGeometry(0.13, 0.42, 0.13), mainMat, [0, -0.21, 0]);

    const knee = new THREE.Group();
    knee.position.set(0, -0.43, 0);
    hip.add(knee);
    addMeshWithEdge(knee, new THREE.SphereGeometry(0.055, 8, 8), jointMat, [0, 0, 0]);
    addMeshWithEdge(knee, new THREE.BoxGeometry(0.11, 0.4, 0.11), mainMat, [0, -0.2, 0]);
    // Foot extending forward (+Z)
    addMeshWithEdge(knee, new THREE.BoxGeometry(0.11, 0.07, 0.22), accentMat, [0, -0.41, 0.05]);
    return { hip, knee };
  };

  const { hip: lHip, knee: lKnee } = makeLeg(1);
  const { hip: rHip, knee: rKnee } = makeLeg(-1);

  const joints: CharacterJoints = {
    hips,
    torso,
    head,
    gazeGroup,
    lShoulder,
    lElbow,
    rShoulder,
    rElbow,
    lHip,
    lKnee,
    rHip,
    rKnee,
  };

  applyCharacterPose(joints, pose, overrides);
  return root;
}

function applyCharacterPose(
  j: CharacterJoints,
  pose: CharacterPoseId,
  overrides: PoseOverrides = DEFAULT_POSE_OVERRIDES
) {
  switch (pose) {
    case 'standing':
      j.lShoulder.rotation.set(0, 0, deg(5));
      j.rShoulder.rotation.set(0, 0, deg(-5));
      j.lElbow.rotation.set(deg(-10), 0, 0);
      j.rElbow.rotation.set(deg(-10), 0, 0);
      break;

    case 'casual':
      j.hips.position.y = 0.9;
      j.hips.rotation.y = deg(8);
      j.torso.rotation.set(deg(3), deg(-6), deg(2));
      j.lShoulder.rotation.set(deg(8), 0, deg(10));
      j.lElbow.rotation.set(deg(-25), 0, 0);
      j.rShoulder.rotation.set(deg(-10), 0, deg(-12));
      j.rElbow.rotation.set(deg(-35), 0, 0);
      j.lHip.rotation.set(deg(-6), 0, deg(4));
      j.lKnee.rotation.set(deg(10), 0, 0);
      j.rHip.rotation.set(deg(8), 0, deg(-4));
      break;

    case 'sitting_chair':
      // Hips at 0.46m so thighs are horizontal and feet touch ground (y=0)
      j.hips.position.set(0, 0.46, -0.05);
      j.torso.rotation.set(deg(-5), 0, 0);
      j.lHip.rotation.set(deg(-88), deg(5), 0);
      j.lKnee.rotation.set(deg(88), 0, 0);
      j.rHip.rotation.set(deg(-88), deg(-5), 0);
      j.rKnee.rotation.set(deg(88), 0, 0);
      j.lShoulder.rotation.set(deg(-18), 0, deg(8));
      j.lElbow.rotation.set(deg(-55), 0, 0);
      j.rShoulder.rotation.set(deg(-18), 0, deg(-8));
      j.rElbow.rotation.set(deg(-55), 0, 0);
      break;

    case 'sitting_ground':
      j.hips.position.set(0, 0.14, 0);
      j.torso.rotation.set(deg(-8), 0, 0);
      j.lHip.rotation.set(deg(-82), deg(18), 0);
      j.lKnee.rotation.set(deg(14), 0, 0);
      j.rHip.rotation.set(deg(-82), deg(-18), 0);
      j.rKnee.rotation.set(deg(14), 0, 0);
      j.lShoulder.rotation.set(deg(15), 0, deg(18));
      j.lElbow.rotation.set(deg(-20), 0, 0);
      j.rShoulder.rotation.set(deg(15), 0, deg(-18));
      j.rElbow.rotation.set(deg(-20), 0, 0);
      break;

    case 'walking':
      j.hips.position.y = 0.89;
      j.torso.rotation.set(deg(6), deg(-5), 0);
      j.lHip.rotation.set(deg(-26), 0, 0);
      j.lKnee.rotation.set(deg(18), 0, 0);
      j.rHip.rotation.set(deg(24), 0, 0);
      j.rKnee.rotation.set(deg(22), 0, 0);
      j.lShoulder.rotation.set(deg(22), 0, deg(6));
      j.lElbow.rotation.set(deg(-25), 0, 0);
      j.rShoulder.rotation.set(deg(-24), 0, deg(-6));
      j.rElbow.rotation.set(deg(-30), 0, 0);
      break;

    case 'running':
      j.hips.position.y = 0.82;
      j.torso.rotation.set(deg(22), 0, 0);
      j.lHip.rotation.set(deg(-55), 0, 0);
      j.lKnee.rotation.set(deg(65), 0, 0);
      j.rHip.rotation.set(deg(42), 0, 0);
      j.rKnee.rotation.set(deg(45), 0, 0);
      j.lShoulder.rotation.set(deg(45), 0, deg(10));
      j.lElbow.rotation.set(deg(-85), 0, 0);
      j.rShoulder.rotation.set(deg(-55), 0, deg(-10));
      j.rElbow.rotation.set(deg(-90), 0, 0);
      break;

    case 'leaning':
      j.hips.position.set(0, 0.88, -0.08);
      j.torso.rotation.set(deg(-10), deg(10), deg(-6));
      j.lHip.rotation.set(deg(-12), 0, deg(6));
      j.lKnee.rotation.set(deg(20), 0, 0);
      j.rHip.rotation.set(deg(6), 0, deg(-4));
      j.lShoulder.rotation.set(deg(-8), 0, deg(12));
      j.lElbow.rotation.set(deg(-65), 0, 0);
      j.rShoulder.rotation.set(deg(15), 0, deg(-12));
      j.rElbow.rotation.set(deg(-25), 0, 0);
      break;

    case 'crouching':
      j.hips.position.set(0, 0.48, -0.08);
      j.torso.rotation.set(deg(26), 0, 0);
      j.lHip.rotation.set(deg(-85), deg(12), 0);
      j.lKnee.rotation.set(deg(115), 0, 0);
      j.rHip.rotation.set(deg(-75), deg(-12), 0);
      j.rKnee.rotation.set(deg(105), 0, 0);
      j.lShoulder.rotation.set(deg(-35), 0, deg(14));
      j.lElbow.rotation.set(deg(-55), 0, 0);
      j.rShoulder.rotation.set(deg(-35), 0, deg(-14));
      j.rElbow.rotation.set(deg(-55), 0, 0);
      break;

    case 'pointing':
      j.hips.position.y = 0.9;
      j.torso.rotation.set(deg(4), deg(-12), 0);
      j.rShoulder.rotation.set(deg(-88), deg(-8), deg(-6));
      j.rElbow.rotation.set(deg(-6), 0, 0);
      j.lShoulder.rotation.set(deg(8), 0, deg(10));
      j.lElbow.rotation.set(deg(-20), 0, 0);
      j.lHip.rotation.set(deg(-8), 0, deg(4));
      j.rHip.rotation.set(deg(8), 0, deg(-4));
      break;

    case 'arms_crossed':
      j.hips.position.y = 0.91;
      j.torso.rotation.set(deg(-3), 0, 0);
      j.lShoulder.rotation.set(deg(-38), deg(-30), deg(18));
      j.lElbow.rotation.set(deg(-95), deg(25), 0);
      j.rShoulder.rotation.set(deg(-38), deg(30), deg(-18));
      j.rElbow.rotation.set(deg(-95), deg(-25), 0);
      j.lHip.rotation.set(0, 0, deg(4));
      j.rHip.rotation.set(0, 0, deg(-4));
      break;

    case 'action':
      j.hips.position.y = 0.76;
      j.hips.rotation.y = deg(-20);
      j.torso.rotation.set(deg(18), deg(15), 0);
      j.lHip.rotation.set(deg(-42), deg(15), deg(12));
      j.lKnee.rotation.set(deg(55), 0, 0);
      j.rHip.rotation.set(deg(28), deg(-12), deg(-12));
      j.rKnee.rotation.set(deg(32), 0, 0);
      j.lShoulder.rotation.set(deg(-60), deg(20), deg(25));
      j.lElbow.rotation.set(deg(-75), 0, 0);
      j.rShoulder.rotation.set(deg(20), deg(-15), deg(-20));
      j.rElbow.rotation.set(deg(-60), 0, 0);
      break;

    case 'lying':
      j.hips.position.set(0, 0.14, 0);
      j.hips.rotation.set(deg(-88), 0, 0);
      j.lHip.rotation.set(deg(4), 0, deg(6));
      j.rHip.rotation.set(deg(4), 0, deg(-6));
      j.lShoulder.rotation.set(deg(-10), 0, deg(28));
      j.rShoulder.rotation.set(deg(-10), 0, deg(-28));
      break;
  }

  // Additive user joint overrides
  j.hips.position.y += overrides.hipHeightOffset ?? 0;

  j.head.rotation.y += deg(overrides.headYaw ?? 0);
  j.head.rotation.x += deg(overrides.headPitch ?? 0);
  j.head.rotation.z += deg(overrides.headRoll ?? 0);

  j.torso.rotation.x += deg(overrides.torsoLean ?? 0);
  j.torso.rotation.y += deg(overrides.torsoTwist ?? 0);
  j.torso.rotation.z += deg(overrides.torsoTilt ?? 0);

  j.lShoulder.rotation.x += deg(overrides.leftArmPitch ?? 0);
  j.lShoulder.rotation.z += deg(overrides.leftArmSpread ?? 0);
  j.lElbow.rotation.x -= deg(overrides.leftElbowBend ?? 0);

  j.rShoulder.rotation.x += deg(overrides.rightArmPitch ?? 0);
  j.rShoulder.rotation.z -= deg(overrides.rightArmSpread ?? 0);
  j.rElbow.rotation.x -= deg(overrides.rightElbowBend ?? 0);

  j.lHip.rotation.x += deg(overrides.leftLegPitch ?? 0);
  j.lHip.rotation.z += deg(overrides.leftLegSpread ?? 0);
  j.lKnee.rotation.x += deg(overrides.leftKneeBend ?? 0);

  j.rHip.rotation.x += deg(overrides.rightLegPitch ?? 0);
  j.rHip.rotation.z -= deg(overrides.rightLegSpread ?? 0);
  j.rKnee.rotation.x += deg(overrides.rightKneeBend ?? 0);

  j.gazeGroup.visible = overrides.showGaze ?? true;
}

// ============================================================================
// 2. MODULAR BUILDING BLOCKS (직접 쌓기용 구조물)
// ============================================================================

function buildGableRoofGeo(width: number, height: number, depth: number): THREE.BufferGeometry {
  const hw = width / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(0, height);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

function buildModular(type: string, colorHex: string): THREE.Group {
  const g = new THREE.Group();
  const mat = createMat(colorHex, 0.82, 0.04);
  const trimMat = createMat('#475569', 0.7, 0.1);

  switch (type) {
    case 'wall': {
      addMeshWithEdge(g, new THREE.BoxGeometry(4, 3, 0.3), mat, [0, 1.5, 0]);
      break;
    }
    case 'window_wall': {
      // 4m wide x 3m tall x 0.3m thick with a real hollow 1.8m x 1.3m window opening
      addMeshWithEdge(g, new THREE.BoxGeometry(4, 0.9, 0.3), mat, [0, 0.45, 0]); // sill
      addMeshWithEdge(g, new THREE.BoxGeometry(4, 0.8, 0.3), mat, [0, 2.6, 0]); // lintel
      addMeshWithEdge(g, new THREE.BoxGeometry(1.1, 1.3, 0.3), mat, [-1.45, 1.55, 0]); // left
      addMeshWithEdge(g, new THREE.BoxGeometry(1.1, 1.3, 0.3), mat, [1.45, 1.55, 0]); // right
      // Window frame crossbars
      addMeshWithEdge(g, new THREE.BoxGeometry(1.8, 0.05, 0.08), trimMat, [0, 1.55, 0]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.05, 1.3, 0.08), trimMat, [0, 1.55, 0]);
      break;
    }
    case 'door_wall': {
      // 4m wide x 3m tall x 0.3m thick with a real hollow 1.1m x 2.2m doorway
      addMeshWithEdge(g, new THREE.BoxGeometry(1.45, 3, 0.3), mat, [-1.275, 1.5, 0]);
      addMeshWithEdge(g, new THREE.BoxGeometry(1.45, 3, 0.3), mat, [1.275, 1.5, 0]);
      addMeshWithEdge(g, new THREE.BoxGeometry(1.1, 0.8, 0.3), mat, [0, 2.6, 0]);
      break;
    }
    case 'pillar_square': {
      addMeshWithEdge(g, new THREE.BoxGeometry(0.7, 0.15, 0.7), trimMat, [0, 0.075, 0]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.5, 2.7, 0.5), mat, [0, 1.5, 0]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.7, 0.15, 0.7), trimMat, [0, 2.925, 0]);
      break;
    }
    case 'pillar_round': {
      addMeshWithEdge(g, new THREE.CylinderGeometry(0.35, 0.38, 0.16, 16), trimMat, [0, 0.08, 0]);
      addMeshWithEdge(g, new THREE.CylinderGeometry(0.24, 0.26, 2.68, 16), mat, [0, 1.5, 0]);
      addMeshWithEdge(g, new THREE.CylinderGeometry(0.38, 0.35, 0.16, 16), trimMat, [0, 2.92, 0]);
      break;
    }
    case 'floor_slab': {
      addMeshWithEdge(g, new THREE.BoxGeometry(4, 0.2, 4), mat, [0, 0.1, 0]);
      break;
    }
    case 'roof_gable': {
      addMeshWithEdge(g, buildGableRoofGeo(4.4, 1.6, 4.4), mat, [0, 0, 0]);
      break;
    }
    case 'roof_flat': {
      addMeshWithEdge(g, new THREE.BoxGeometry(4.4, 0.2, 4.4), mat, [0, 0.1, 0]);
      // Parapet rim
      addMeshWithEdge(g, new THREE.BoxGeometry(4.4, 0.15, 0.16), trimMat, [0, 0.275, 2.12]);
      addMeshWithEdge(g, new THREE.BoxGeometry(4.4, 0.15, 0.16), trimMat, [0, 0.275, -2.12]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.16, 0.15, 4.08), trimMat, [-2.12, 0.275, 0]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.16, 0.15, 4.08), trimMat, [2.12, 0.275, 0]);
      break;
    }
    case 'stairs': {
      const steps = 8;
      const stepH = 0.2;
      const stepD = 0.35;
      for (let i = 0; i < steps; i++) {
        const h = (i + 1) * stepH;
        const z = -((steps - 1) * stepD) / 2 + i * stepD;
        addMeshWithEdge(g, new THREE.BoxGeometry(1.8, h, stepD), mat, [0, h / 2, z]);
      }
      break;
    }
    case 'fence': {
      addMeshWithEdge(g, new THREE.BoxGeometry(0.12, 1.0, 0.12), mat, [-1.4, 0.5, 0]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.12, 1.0, 0.12), mat, [0, 0.5, 0]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.12, 1.0, 0.12), mat, [1.4, 0.5, 0]);
      addMeshWithEdge(g, new THREE.BoxGeometry(3.0, 0.1, 0.06), mat, [0, 0.85, 0]);
      addMeshWithEdge(g, new THREE.BoxGeometry(3.0, 0.1, 0.06), mat, [0, 0.45, 0]);
      break;
    }
    case 'archway': {
      addMeshWithEdge(g, new THREE.BoxGeometry(0.6, 2.2, 0.6), mat, [-1.2, 1.1, 0]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.6, 2.2, 0.6), mat, [1.2, 1.1, 0]);
      addMeshWithEdge(g, new THREE.BoxGeometry(3.0, 0.5, 0.6), mat, [0, 3.15, 0]);
      // Arch top
      const archShape = new THREE.Shape();
      archShape.absarc(0, 0, 1.5, 0, Math.PI, false);
      archShape.absarc(0, 0, 0.9, Math.PI, 0, true);
      const archGeo = new THREE.ExtrudeGeometry(archShape, { depth: 0.6, bevelEnabled: false });
      archGeo.translate(0, 0, -0.3);
      addMeshWithEdge(g, archGeo, mat, [0, 2.2, 0]);
      break;
    }
    case 'box_block': {
      addMeshWithEdge(g, new THREE.BoxGeometry(1, 1, 1), mat, [0, 0.5, 0]);
      break;
    }
    case 'ramp': {
      const shape = new THREE.Shape();
      shape.moveTo(-1.5, 0);
      shape.lineTo(1.5, 0);
      shape.lineTo(1.5, 1.0);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 2.0, bevelEnabled: false });
      geo.rotateY(Math.PI / 2);
      geo.translate(-1.0, 0, 0);
      addMeshWithEdge(g, geo, mat, [0, 0, 0]);
      break;
    }
  }
  return g;
}

// ============================================================================
// 3. BUILDING & SPACE PRESETS (건물/공간 프리셋)
// ============================================================================

function buildBuildingPreset(type: string, colorHex: string): THREE.Group {
  const g = new THREE.Group();
  const wallMat = createMat(colorHex, 0.84, 0.03);
  const roofMat = createMat('#b85038', 0.8, 0.05);
  const darkMat = createMat('#334155', 0.7, 0.1);
  const woodMat = createMat('#8b5a2b', 0.8, 0.05);

  switch (type) {
    case 'preset_house': {
      // Base foundation
      addMeshWithEdge(g, new THREE.BoxGeometry(5.2, 0.2, 4.2), darkMat, [0, 0.1, 0]);
      // Back wall
      addMeshWithEdge(g, new THREE.BoxGeometry(5.0, 2.8, 0.25), wallMat, [0, 1.6, -1.875]);
      // Left wall with window opening
      addMeshWithEdge(g, new THREE.BoxGeometry(0.25, 0.9, 3.5), wallMat, [-2.375, 0.65, 0]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.25, 0.8, 3.5), wallMat, [-2.375, 2.6, 0]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.25, 1.1, 1.1), wallMat, [-2.375, 1.65, -1.2]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.25, 1.1, 1.1), wallMat, [-2.375, 1.65, 1.2]);
      // Right wall
      addMeshWithEdge(g, new THREE.BoxGeometry(0.25, 2.8, 3.5), wallMat, [2.375, 1.6, 0]);
      // Front wall with doorway + window
      addMeshWithEdge(g, new THREE.BoxGeometry(1.1, 2.8, 0.25), wallMat, [-1.95, 1.6, 1.875]);
      addMeshWithEdge(g, new THREE.BoxGeometry(1.1, 2.1, 0.25), woodMat, [-0.85, 1.25, 1.875]); // Door recessed
      addMeshWithEdge(g, new THREE.BoxGeometry(1.1, 0.7, 0.25), wallMat, [-0.85, 2.65, 1.875]);
      addMeshWithEdge(g, new THREE.BoxGeometry(2.8, 0.9, 0.25), wallMat, [1.1, 0.65, 1.875]);
      addMeshWithEdge(g, new THREE.BoxGeometry(2.8, 0.8, 0.25), wallMat, [1.1, 2.6, 1.875]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.8, 1.1, 0.25), wallMat, [0.1, 1.65, 1.875]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.8, 1.1, 0.25), wallMat, [2.1, 1.65, 1.875]);
      // Gable roof
      addMeshWithEdge(g, buildGableRoofGeo(5.6, 1.8, 4.6), roofMat, [0, 3.0, 0]);
      // Chimney
      addMeshWithEdge(g, new THREE.BoxGeometry(0.55, 1.4, 0.55), darkMat, [1.4, 4.1, -0.8]);
      // Front step
      addMeshWithEdge(g, new THREE.BoxGeometry(1.4, 0.2, 0.7), darkMat, [-0.85, 0.1, 2.3]);
      break;
    }

    case 'preset_modern_house': {
      // Ground floor
      addMeshWithEdge(g, new THREE.BoxGeometry(6.4, 0.2, 5.2), darkMat, [0, 0.1, 0]);
      addMeshWithEdge(g, new THREE.BoxGeometry(6.0, 2.8, 4.6), wallMat, [0, 1.6, -0.1]);
      // Dark window cutouts (recessed visual panels)
      addMeshWithEdge(g, new THREE.BoxGeometry(2.4, 1.8, 0.08), darkMat, [-1.2, 1.4, 2.22]);
      addMeshWithEdge(g, new THREE.BoxGeometry(1.1, 2.2, 0.08), woodMat, [1.6, 1.3, 2.22]);
      // Second floor shifted with terrace overhang
      addMeshWithEdge(g, new THREE.BoxGeometry(6.6, 0.22, 5.4), darkMat, [0, 3.11, 0.2]);
      addMeshWithEdge(g, new THREE.BoxGeometry(4.4, 2.6, 4.0), wallMat, [-0.8, 4.5, -0.3]);
      addMeshWithEdge(g, new THREE.BoxGeometry(2.2, 1.4, 0.08), darkMat, [-0.8, 4.5, 1.72]);
      // Terrace railing
      addMeshWithEdge(g, new THREE.BoxGeometry(2.0, 0.9, 0.08), darkMat, [2.1, 3.65, 2.8]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.08, 0.9, 4.0), darkMat, [3.1, 3.65, 0.8]);
      // Flat roof cap
      addMeshWithEdge(g, new THREE.BoxGeometry(4.8, 0.22, 4.4), darkMat, [-0.8, 5.9, -0.3]);
      break;
    }

    case 'preset_building_tower': {
      addMeshWithEdge(g, new THREE.BoxGeometry(6, 14, 6), wallMat, [0, 7, 0]);
      addMeshWithEdge(g, new THREE.BoxGeometry(6.3, 0.4, 6.3), darkMat, [0, 14.2, 0]);
      // Rooftop mechanical box
      addMeshWithEdge(g, new THREE.BoxGeometry(2.4, 1.4, 2.4), darkMat, [-0.8, 15.1, -0.6]);
      // Window bands on front & sides
      for (let floor = 1; floor <= 5; floor++) {
        const y = floor * 2.3;
        addMeshWithEdge(g, new THREE.BoxGeometry(4.6, 1.1, 6.12), darkMat, [0, y, 0]);
      }
      break;
    }

    case 'preset_room_cutaway': {
      // 6x6 floor
      addMeshWithEdge(g, new THREE.BoxGeometry(6, 0.2, 6), darkMat, [0, 0.1, 0]);
      // Back wall with large window opening
      addMeshWithEdge(g, new THREE.BoxGeometry(6, 0.9, 0.25), wallMat, [0, 0.65, -2.875]);
      addMeshWithEdge(g, new THREE.BoxGeometry(6, 0.7, 0.25), wallMat, [0, 2.85, -2.875]);
      addMeshWithEdge(g, new THREE.BoxGeometry(1.6, 1.4, 0.25), wallMat, [-2.2, 1.8, -2.875]);
      addMeshWithEdge(g, new THREE.BoxGeometry(1.6, 1.4, 0.25), wallMat, [2.2, 1.8, -2.875]);
      // Left wall with doorway
      addMeshWithEdge(g, new THREE.BoxGeometry(0.25, 3.0, 2.2), wallMat, [-2.875, 1.7, -1.7]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.25, 3.0, 2.5), wallMat, [-2.875, 1.7, 1.75]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.25, 0.8, 1.3), wallMat, [-2.875, 2.8, 0.05]);
      break;
    }

    case 'preset_pavilion': {
      addMeshWithEdge(g, new THREE.BoxGeometry(4.4, 0.25, 4.4), darkMat, [0, 0.125, 0]);
      const offsets: [number, number][] = [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]];
      for (const [px, pz] of offsets) {
        addMeshWithEdge(g, new THREE.CylinderGeometry(0.16, 0.18, 2.8, 12), woodMat, [px, 1.65, pz]);
      }
      addMeshWithEdge(g, new THREE.ConeGeometry(3.4, 1.4, 4), roofMat, [0, 3.75, 0], [0, Math.PI / 4, 0]);
      break;
    }

    case 'preset_alley': {
      // Asphalt road
      addMeshWithEdge(g, new THREE.BoxGeometry(6.0, 0.06, 14.0), darkMat, [0, 0.03, 0]);
      // Sidewalks
      addMeshWithEdge(g, new THREE.BoxGeometry(1.2, 0.16, 14.0), wallMat, [-2.4, 0.08, 0]);
      addMeshWithEdge(g, new THREE.BoxGeometry(1.2, 0.16, 14.0), wallMat, [2.4, 0.08, 0]);
      // Left & Right tall alley walls
      addMeshWithEdge(g, new THREE.BoxGeometry(1.6, 6.0, 14.0), wallMat, [-3.8, 3.0, 0]);
      addMeshWithEdge(g, new THREE.BoxGeometry(1.6, 5.2, 14.0), wallMat, [3.8, 2.6, 0]);
      // Side door & pipe details for scale
      addMeshWithEdge(g, new THREE.BoxGeometry(0.15, 2.2, 1.1), woodMat, [-2.95, 1.25, -2.0]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.15, 2.2, 1.1), woodMat, [2.95, 1.25, 2.5]);
      break;
    }

    case 'preset_bridge': {
      // Deck
      addMeshWithEdge(g, new THREE.BoxGeometry(3.4, 0.35, 12.0), wallMat, [0, 2.4, 0]);
      // Side railings
      addMeshWithEdge(g, new THREE.BoxGeometry(0.12, 0.9, 12.0), darkMat, [-1.6, 3.0, 0]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.12, 0.9, 12.0), darkMat, [1.6, 3.0, 0]);
      // Pillars
      addMeshWithEdge(g, new THREE.BoxGeometry(0.7, 2.3, 0.7), darkMat, [-1.2, 1.15, -3.5]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.7, 2.3, 0.7), darkMat, [1.2, 1.15, -3.5]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.7, 2.3, 0.7), darkMat, [-1.2, 1.15, 3.5]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.7, 2.3, 0.7), darkMat, [1.2, 1.15, 3.5]);
      break;
    }
  }
  return g;
}

// ============================================================================
// 4. NATURE & PROPS (풀, 나무, 바위, 자동차, 벤치 등)
// ============================================================================

function buildNatureOrProp(type: string, colorHex: string): THREE.Group {
  const g = new THREE.Group();
  const mainMat = createMat(colorHex, 0.8, 0.04);
  const trunkMat = createMat('#6d4c3d', 0.9, 0.02);
  const darkMat = createMat('#1e293b', 0.6, 0.15);

  switch (type) {
    case 'nature_grass': {
      // Cluster of 18 tapered grass blades
      for (let i = 0; i < 18; i++) {
        const angle = (i / 18) * Math.PI * 2 + (i % 3) * 0.4;
        const dist = (i % 4) * 0.13 + 0.06;
        const h = 0.35 + (i % 5) * 0.07;
        const blade = new THREE.ConeGeometry(0.055, h, 4);
        addMeshWithEdge(
          g,
          blade,
          mainMat,
          [Math.cos(angle) * dist, h / 2, Math.sin(angle) * dist],
          [(i % 3 - 1) * 0.18, angle, (i % 2 === 0 ? 1 : -1) * 0.15],
          35
        );
      }
      break;
    }
    case 'nature_bush': {
      addMeshWithEdge(g, new THREE.DodecahedronGeometry(0.55, 0), mainMat, [0, 0.48, 0], [0, 0, 0], 30);
      addMeshWithEdge(g, new THREE.DodecahedronGeometry(0.4, 0), mainMat, [-0.4, 0.36, 0.15], [0, 0.5, 0], 30);
      addMeshWithEdge(g, new THREE.DodecahedronGeometry(0.42, 0), mainMat, [0.42, 0.38, -0.1], [0, 1.1, 0], 30);
      break;
    }
    case 'nature_tree_broad': {
      addMeshWithEdge(g, new THREE.CylinderGeometry(0.18, 0.28, 2.2, 8), trunkMat, [0, 1.1, 0]);
      addMeshWithEdge(g, new THREE.DodecahedronGeometry(1.35, 0), mainMat, [0, 3.1, 0], [0, 0, 0], 30);
      addMeshWithEdge(g, new THREE.DodecahedronGeometry(0.95, 0), mainMat, [-0.8, 2.7, 0.5], [0, 0.7, 0], 30);
      addMeshWithEdge(g, new THREE.DodecahedronGeometry(0.9, 0), mainMat, [0.85, 2.8, -0.4], [0, 1.4, 0], 30);
      break;
    }
    case 'nature_tree_pine': {
      addMeshWithEdge(g, new THREE.CylinderGeometry(0.14, 0.22, 1.6, 8), trunkMat, [0, 0.8, 0]);
      addMeshWithEdge(g, new THREE.ConeGeometry(1.4, 1.6, 7), mainMat, [0, 2.1, 0], [0, 0, 0], 30);
      addMeshWithEdge(g, new THREE.ConeGeometry(1.1, 1.5, 7), mainMat, [0, 3.1, 0], [0, 0.4, 0], 30);
      addMeshWithEdge(g, new THREE.ConeGeometry(0.8, 1.4, 7), mainMat, [0, 4.0, 0], [0, 0.8, 0], 30);
      addMeshWithEdge(g, new THREE.ConeGeometry(0.5, 1.1, 7), mainMat, [0, 4.75, 0], [0, 1.2, 0], 30);
      break;
    }
    case 'nature_rock': {
      addMeshWithEdge(g, new THREE.DodecahedronGeometry(0.65, 0), mainMat, [0, 0.45, 0], [0.2, 0.5, 0.1], 30);
      addMeshWithEdge(g, new THREE.DodecahedronGeometry(0.42, 0), mainMat, [0.6, 0.28, 0.25], [0.4, 1.2, 0], 30);
      addMeshWithEdge(g, new THREE.DodecahedronGeometry(0.35, 0), mainMat, [-0.5, 0.22, -0.2], [0, 0.8, 0.3], 30);
      break;
    }
    case 'nature_hill': {
      const hillGeo = new THREE.SphereGeometry(4, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2);
      hillGeo.scale(1.1, 0.42, 1.0);
      addMeshWithEdge(g, hillGeo, mainMat, [0, 0, 0], [0, 0, 0], 35);
      break;
    }
    case 'prop_chair': {
      // Seat height = 0.45m matching sitting_chair character pose
      addMeshWithEdge(g, new THREE.BoxGeometry(0.5, 0.06, 0.5), mainMat, [0, 0.42, 0]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.5, 0.5, 0.06), mainMat, [0, 0.67, -0.22]);
      const legPos: [number, number][] = [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]];
      for (const [lx, lz] of legPos) {
        addMeshWithEdge(g, new THREE.BoxGeometry(0.06, 0.4, 0.06), mainMat, [lx, 0.2, lz]);
      }
      break;
    }
    case 'prop_bench': {
      addMeshWithEdge(g, new THREE.BoxGeometry(1.8, 0.08, 0.55), mainMat, [0, 0.41, 0]);
      addMeshWithEdge(g, new THREE.BoxGeometry(1.8, 0.45, 0.07), mainMat, [0, 0.68, -0.24]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.1, 0.4, 0.5), darkMat, [-0.75, 0.2, 0]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.1, 0.4, 0.5), darkMat, [0.75, 0.2, 0]);
      break;
    }
    case 'prop_table': {
      addMeshWithEdge(g, new THREE.BoxGeometry(1.6, 0.08, 0.9), mainMat, [0, 0.71, 0]);
      const legPos: [number, number][] = [[-0.7, -0.36], [0.7, -0.36], [-0.7, 0.36], [0.7, 0.36]];
      for (const [lx, lz] of legPos) {
        addMeshWithEdge(g, new THREE.BoxGeometry(0.08, 0.7, 0.08), mainMat, [lx, 0.35, lz]);
      }
      break;
    }
    case 'prop_car': {
      const glassMat = createMat('#0f172a', 0.25, 0.2);
      const lightMat = createMat('#fef08a', 0.3, 0.1);
      const tailMat = createMat('#dc2626', 0.3, 0.1);
      // Lower chassis
      addMeshWithEdge(g, new THREE.BoxGeometry(1.85, 0.62, 4.3), mainMat, [0, 0.56, 0]);
      // Cabin
      addMeshWithEdge(g, new THREE.BoxGeometry(1.62, 0.52, 2.2), mainMat, [0, 1.12, -0.2]);
      // Front windshield & rear glass
      addMeshWithEdge(g, new THREE.BoxGeometry(1.5, 0.42, 0.1), glassMat, [0, 1.1, 0.9]);
      addMeshWithEdge(g, new THREE.BoxGeometry(1.5, 0.42, 0.1), glassMat, [0, 1.1, -1.3]);
      // Headlights (+Z front)
      addMeshWithEdge(g, new THREE.BoxGeometry(0.32, 0.16, 0.08), lightMat, [-0.62, 0.58, 2.16]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.32, 0.16, 0.08), lightMat, [0.62, 0.58, 2.16]);
      // Taillights (-Z rear)
      addMeshWithEdge(g, new THREE.BoxGeometry(0.32, 0.16, 0.08), tailMat, [-0.62, 0.58, -2.16]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.32, 0.16, 0.08), tailMat, [0.62, 0.58, -2.16]);
      // 4 Wheels
      const wheelPos: [number, number][] = [[-0.92, 1.3], [0.92, 1.3], [-0.92, -1.3], [0.92, -1.3]];
      for (const [wx, wz] of wheelPos) {
        addMeshWithEdge(g, new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14), darkMat, [wx, 0.34, wz], [0, 0, Math.PI / 2]);
      }
      break;
    }
    case 'prop_streetlamp': {
      const lampMat = createMat('#fef08a', 0.2, 0.0);
      addMeshWithEdge(g, new THREE.CylinderGeometry(0.18, 0.22, 0.3, 10), mainMat, [0, 0.15, 0]);
      addMeshWithEdge(g, new THREE.CylinderGeometry(0.06, 0.1, 3.8, 10), mainMat, [0, 2.2, 0]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.08, 0.08, 0.9), mainMat, [0, 4.05, 0.4]);
      addMeshWithEdge(g, new THREE.BoxGeometry(0.24, 0.12, 0.36), lampMat, [0, 3.96, 0.8]);
      break;
    }
  }
  return g;
}

// ============================================================================
// PUBLIC FACTORY
// ============================================================================

export function buildSceneObjectMesh(data: SceneObjectData): THREE.Group {
  let group: THREE.Group;

  if (data.category === 'character') {
    group = buildCharacter(data.color, data.pose ?? 'standing', data.poseOverrides);
  } else if (data.category === 'modular') {
    group = buildModular(data.type, data.color);
  } else if (data.category === 'building') {
    group = buildBuildingPreset(data.type, data.color);
  } else {
    group = buildNatureOrProp(data.type, data.color);
  }

  group.name = data.id;
  group.userData.objectId = data.id;
  group.position.set(data.position[0], data.position[1], data.position[2]);
  group.rotation.set(deg(data.rotation[0]), deg(data.rotation[1]), deg(data.rotation[2]));
  group.scale.set(data.scale[0], data.scale[1], data.scale[2]);
  group.visible = data.visible !== false;

  // Tag all descendants with objectId for raycasting
  group.traverse((child) => {
    child.userData.objectId = data.id;
  });

  return group;
}
