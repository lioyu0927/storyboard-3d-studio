import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Trash2, Undo2, Maximize2, Minimize2, Layers } from 'lucide-react';
import { ASPECT_RATIOS, CameraState, InteractionMode, SceneObjectData } from '../types/scene';
import { PresetSymbol } from './PresetIcons';

interface LeftScenePanelProps {
  interactionMode: InteractionMode;
  pipCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  camera: CameraState;
  onPipClickFocus: (u: number, v: number) => void;
  onDownloadPng: () => void;
  objects: SceneObjectData[];
  selectedId: string | null;
  onSelectObject: (id: string) => void;
  onToggleVisibility: (id: string) => void;
  onDeleteObject: (id: string) => void;
  canUndo: boolean;
  onUndo: () => void;
  collapseTick: number;
}

export const LeftScenePanel: React.FC<LeftScenePanelProps> = ({
  interactionMode,
  pipCanvasRef,
  camera,
  onPipClickFocus,
  onDownloadPng,
  objects,
  selectedId,
  onSelectObject,
  onToggleVisibility,
  onDeleteObject,
  canUndo,
  onUndo,
  collapseTick,
}) => {
  const [pipExpanded, setPipExpanded] = useState(false);
  const [pipHovered, setPipHovered] = useState(false);
  const [focusFlash, setFocusFlash] = useState(false);
  const [listHovered, setListHovered] = useState(false);
  const leaveTimer = useRef<number | null>(null);

  useEffect(() => {
    if (collapseTick > 0) {
      if (leaveTimer.current) window.clearTimeout(leaveTimer.current);
      setListHovered(false);
      setPipHovered(false);
    }
  }, [collapseTick]);

  const pipWidth = pipExpanded ? 336 : 216;
  const targetAspect = ASPECT_RATIOS[camera.aspect].value;
  const pipHeight = Math.max(90, Math.min(220, Math.round(pipWidth / targetAspect)));

  const handleListEnter = () => {
    if (leaveTimer.current) window.clearTimeout(leaveTimer.current);
    setListHovered(true);
  };
  const handleListLeave = () => {
    leaveTimer.current = window.setTimeout(() => setListHovered(false), 140);
  };

  return (
    <div className="left-column" onMouseDown={(e) => e.stopPropagation()}>
      {/* Top-Left Live Fixed Camera View (Frameless Liquid Glass in Edit Mode) */}
      {interactionMode === 'edit' && (
        <div
          className="liquid-glass pip-pod"
          style={{ width: pipWidth }}
          onMouseEnter={() => setPipHovered(true)}
          onMouseLeave={() => setPipHovered(false)}
        >
          <div
            className="pip-canvas-wrap"
            title="클릭한 피사체에 초점(AF)을 맞춥니다"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const u = (e.clientX - rect.left) / rect.width;
              const v = (e.clientY - rect.top) / rect.height;
              onPipClickFocus(u, v);
              setFocusFlash(true);
              setTimeout(() => setFocusFlash(false), 700);
            }}
          >
            <canvas
              ref={pipCanvasRef}
              width={pipWidth}
              height={pipHeight}
              style={{ width: '100%', height: pipHeight, display: 'block', cursor: 'crosshair' }}
            />

            {/* Minimal Live Tag */}
            <div className="pip-corner-badge">
              <span className="live-dot" />
              <span className="mono">{camera.focalLength}mm</span>
            </div>

            {/* Hover Controls */}
            {pipHovered && (
              <div className="pip-hover-bar" onClick={(e) => e.stopPropagation()}>
                <button
                  className="icon-btn"
                  style={{ width: 22, height: 22 }}
                  onClick={() => setPipExpanded((v) => !v)}
                  title={pipExpanded ? '축소' : '확대'}
                >
                  {pipExpanded ? <Minimize2 size={11} /> : <Maximize2 size={11} />}
                </button>
                <button className="btn-shutter-mini" onClick={onDownloadPng}>
                  📸 촬영
                </button>
              </div>
            )}

            {focusFlash && <div className="pip-af-toast">🎯 초점 맞춤</div>}
          </div>
        </div>
      )}

      {/* Auto-Minimizing Placed Objects Capsule */}
      <div
        className={`liquid-glass objects-pod ${listHovered ? 'expanded' : 'collapsed'}`}
        onMouseEnter={handleListEnter}
        onMouseLeave={handleListLeave}
      >
        {!listHovered ? (
          <div className="pod-capsule" style={{ gap: 6 }}>
            <Layers size={13} color="#2563eb" />
            <span style={{ fontWeight: 700, fontSize: 11.5 }}>오브젝트 {objects.length}</span>
            {canUndo && (
              <button
                className="icon-btn-tiny"
                onClick={(e) => {
                  e.stopPropagation();
                  onUndo();
                }}
                title="실행 취소 (Ctrl+Z)"
              >
                <Undo2 size={12} />
              </button>
            )}
          </div>
        ) : (
          <div style={{ width: 228 }}>
            <div className="card-header" style={{ marginBottom: 6 }}>
              <div className="card-title">
                <Layers size={13} color="#2563eb" />
                <span>놓여진 오브젝트 ({objects.length})</span>
              </div>
              <button className="icon-btn" disabled={!canUndo} onClick={onUndo} title="실행 취소 (Ctrl+Z)">
                <Undo2 size={12} />
              </button>
            </div>

            <div className="objects-list">
              {objects.length === 0 ? (
                <div className="empty-msg">놓여진 오브젝트가 없습니다.</div>
              ) : (
                objects.map((obj) => (
                  <div
                    key={obj.id}
                    className={`obj-row ${selectedId === obj.id ? 'selected' : ''}`}
                    onClick={() => onSelectObject(obj.id)}
                  >
                    <div className="obj-row-left">
                      <PresetSymbol type={obj.type} pose={obj.pose} color={obj.color} size={15} />
                      <span className="obj-label" style={{ opacity: obj.visible === false ? 0.4 : 1 }}>
                        {obj.label}
                      </span>
                    </div>
                    <div className="obj-row-actions">
                      <button
                        className="icon-btn-tiny"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleVisibility(obj.id);
                        }}
                        title="표시/숨기기"
                      >
                        {obj.visible === false ? <EyeOff size={12} /> : <Eye size={12} />}
                      </button>
                      <button
                        className="icon-btn-tiny danger"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteObject(obj.id);
                        }}
                        title="삭제"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
