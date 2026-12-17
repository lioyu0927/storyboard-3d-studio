import React from 'react';
import {
  Move,
  RotateCw,
  Maximize2,
  ArrowDownToLine,
  Copy,
  Trash2,
  X,
} from 'lucide-react';
import { AI_COLOR_SWATCHES, POSE_LIST } from '../data/presets';
import { CharacterPoseId, GizmoMode, SceneObjectData } from '../types/scene';

interface SelectedObjectBarProps {
  obj: SceneObjectData;
  gizmoMode: GizmoMode;
  altHeld: boolean;
  onChangeGizmoMode: (m: GizmoMode) => void;
  onUpdate: (id: string, patch: Partial<SceneObjectData>) => void;
  onDropToGround: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export const SelectedObjectBar: React.FC<SelectedObjectBarProps> = ({
  obj,
  gizmoMode,
  altHeld,
  onChangeGizmoMode,
  onUpdate,
  onDropToGround,
  onDuplicate,
  onDelete,
  onClose,
}) => {
  const xyzStep = altHeld ? 0.02 : 0.25;
  const rotStep = altHeld ? 0.5 : 5;

  const setAxis = (idx: 0 | 1 | 2, val: number) => {
    const next: [number, number, number] = [...obj.position];
    next[idx] = Number.isFinite(val) ? val : 0;
    onUpdate(obj.id, { position: next });
  };

  return (
    <div className="liquid-glass selected-obj-bar" onMouseDown={(e) => e.stopPropagation()}>
      <span className="sel-name" title={obj.label}>
        {obj.label}
      </span>

      <div className="bar-divider" />

      {/* 3D Gizmo Mode */}
      <div className="pill-row" style={{ marginTop: 0 }}>
        <button
          className={`pill-btn ${gizmoMode === 'translate' ? 'active' : ''}`}
          onClick={() => onChangeGizmoMode('translate')}
          title="3D XYZ 축 이동"
        >
          <Move size={11} /> 이동
        </button>
        <button
          className={`pill-btn ${gizmoMode === 'rotate' ? 'active' : ''}`}
          onClick={() => onChangeGizmoMode('rotate')}
          title="3D 방향 회전"
        >
          <RotateCw size={11} /> 회전
        </button>
        <button
          className={`pill-btn ${gizmoMode === 'scale' ? 'active' : ''}`}
          onClick={() => onChangeGizmoMode('scale')}
          title="크기 조절"
        >
          <Maximize2 size={11} /> 크기
        </button>
      </div>

      <div className="bar-divider" />

      {/* Direct X / Y / Z Coordinates */}
      <div className="xyz-group">
        {(['X', 'Y', 'Z'] as const).map((axis, idx) => (
          <label key={axis} className="xyz-field">
            <span>{axis}</span>
            <input
              type="number"
              step={xyzStep}
              value={Math.round(obj.position[idx] * 100) / 100}
              onChange={(e) => setAxis(idx as 0 | 1 | 2, parseFloat(e.target.value))}
            />
          </label>
        ))}
      </div>

      <div className="bar-divider" />

      {/* Direct Direction (Y Rotation) */}
      <div className="dir-group">
        <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>방향</span>
        <input
          type="range"
          min={-180}
          max={180}
          step={rotStep}
          value={obj.rotation[1]}
          onChange={(e) =>
            onUpdate(obj.id, {
              rotation: [obj.rotation[0], Number(e.target.value), obj.rotation[2]],
            })
          }
          style={{ width: 72 }}
        />
        <span className="mono" style={{ fontSize: 10.5, minWidth: 34 }}>
          {Math.round(obj.rotation[1])}°
        </span>
      </div>

      {/* Simple Pose Dropdown for Characters */}
      {obj.category === 'character' && (
        <>
          <div className="bar-divider" />
          <select
            className="mini-select"
            value={obj.pose ?? 'standing'}
            onChange={(e) => onUpdate(obj.id, { pose: e.target.value as CharacterPoseId })}
            title="인물 기본 포즈"
          >
            {POSE_LIST.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </>
      )}

      <div className="bar-divider" />

      {/* Quick Color Dots */}
      <div style={{ display: 'flex', gap: 3 }}>
        {AI_COLOR_SWATCHES.slice(0, 5).map((sw) => (
          <button
            key={sw.hex}
            className={`swatch-dot ${obj.color === sw.hex ? 'active' : ''}`}
            style={{ background: sw.hex, width: 13, height: 13 }}
            onClick={() => onUpdate(obj.id, { color: sw.hex })}
          />
        ))}
      </div>

      <div className="bar-divider" />

      {/* Quick Actions */}
      <button className="icon-btn-tiny" onClick={() => onDropToGround(obj.id)} title="바닥(Y=0)에 붙이기">
        <ArrowDownToLine size={13} />
      </button>
      <button className="icon-btn-tiny" onClick={() => onDuplicate(obj.id)} title="복제">
        <Copy size={13} />
      </button>
      <button className="icon-btn-tiny danger" onClick={() => onDelete(obj.id)} title="삭제">
        <Trash2 size={13} />
      </button>
      <button className="icon-btn-tiny" onClick={onClose} title="선택 해제">
        <X size={13} />
      </button>
    </div>
  );
};
