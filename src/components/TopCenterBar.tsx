import React, { useEffect, useRef, useState } from 'react';
import { Camera, MousePointer, Eye, EyeOff, LocateFixed, Gamepad2, Mouse } from 'lucide-react';
import { InteractionMode, LookMode, OverlaySettings } from '../types/scene';

interface TopCenterBarProps {
  interactionMode: InteractionMode;
  onChangeMode: (m: InteractionMode) => void;
  lookMode: LookMode;
  onChangeLookMode: (m: LookMode) => void;
  onSnapCameraHere: () => void;
  overlays: OverlaySettings;
  onChangeOverlays: (next: OverlaySettings) => void;
  altHeld: boolean;
  collapseTick: number;
}

export const TopCenterBar: React.FC<TopCenterBarProps> = ({
  interactionMode,
  onChangeMode,
  lookMode,
  onChangeLookMode,
  onSnapCameraHere,
  overlays,
  onChangeOverlays,
  altHeld,
  collapseTick,
}) => {
  const [hovered, setHovered] = useState(false);
  const leaveTimer = useRef<number | null>(null);

  useEffect(() => {
    if (collapseTick > 0) {
      if (leaveTimer.current) window.clearTimeout(leaveTimer.current);
      setHovered(false);
    }
  }, [collapseTick]);

  const handleEnter = () => {
    if (leaveTimer.current) window.clearTimeout(leaveTimer.current);
    setHovered(true);
  };
  const handleLeave = () => {
    leaveTimer.current = window.setTimeout(() => setHovered(false), 140);
  };

  return (
    <div
      className={`liquid-glass top-center-pod ${hovered ? 'expanded' : 'collapsed'}`}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="pod-expanded-row" style={{ padding: hovered ? '5px 9px' : '4px 7px' }}>
        {/* 1-Click Camera vs Edit Mode */}
        <div className="mode-pill-group">
          <button
            className={`mode-btn ${interactionMode === 'camera' ? 'active' : ''}`}
            onClick={() => onChangeMode('camera')}
            title="카메라 시점으로 구도를 잡습니다 (C)"
          >
            <Camera size={12} />
            카메라
          </button>
          <button
            className={`mode-btn ${interactionMode === 'edit' ? 'active edit' : ''}`}
            onClick={() => onChangeMode('edit')}
            title="카메라를 고정하고 유체이탈하여 배치를 수정합니다 (C)"
          >
            <MousePointer size={12} />
            수정
          </button>
        </div>

        {/* V Key Look Mode Toggle */}
        <button
          className={`mini-action-btn ${lookMode === 'free' ? 'look-free' : 'look-drag'}`}
          onClick={() => onChangeLookMode(lookMode === 'free' ? 'drag' : 'free')}
          title="V 키로 전환: 자유시점(커서 따라 회전) ↔ 드래그시점(좌클릭 드래그 회전 + 커서 클릭)"
        >
          {lookMode === 'free' ? <Gamepad2 size={12} /> : <Mouse size={12} />}
          {lookMode === 'free' ? '자유시점 (V)' : '드래그시점 (V)'}
        </button>

        {altHeld && <span className="alt-badge active">🎯 미세조작</span>}

        {/* Extra controls revealed smoothly on hover */}
        {hovered && (
          <>
            {interactionMode === 'edit' && (
              <button className="mini-action-btn" onClick={onSnapCameraHere}>
                <LocateFixed size={12} />
                현 위치로
              </button>
            )}

            <div className="bar-divider" />

            <button
              className={`helper-master-btn ${overlays.showAllHelpers ? 'on' : 'off'}`}
              onClick={() => onChangeOverlays({ ...overlays, showAllHelpers: !overlays.showAllHelpers })}
            >
              {overlays.showAllHelpers ? <Eye size={13} /> : <EyeOff size={13} />}
              {overlays.showAllHelpers ? '보조선 끄기' : '보조선 켜기'}
            </button>

            {overlays.showAllHelpers && (
              <div className="helper-chips">
                <button
                  className={`chip-toggle ${overlays.showGrid ? 'active' : ''}`}
                  onClick={() => onChangeOverlays({ ...overlays, showGrid: !overlays.showGrid })}
                >
                  격자
                </button>
                <button
                  className={`chip-toggle ${overlays.guideThirds ? 'active' : ''}`}
                  onClick={() => onChangeOverlays({ ...overlays, guideThirds: !overlays.guideThirds })}
                >
                  3분할
                </button>
                <button
                  className={`chip-toggle ${overlays.showGazeVectors ? 'active' : ''}`}
                  onClick={() => onChangeOverlays({ ...overlays, showGazeVectors: !overlays.showGazeVectors })}
                >
                  시선
                </button>
                <button
                  className={`chip-toggle ${overlays.showEdges ? 'active' : ''}`}
                  onClick={() => onChangeOverlays({ ...overlays, showEdges: !overlays.showEdges })}
                >
                  윤곽선
                </button>
                <button
                  className={`chip-toggle ${overlays.showCrosshair ? 'active' : ''}`}
                  onClick={() => onChangeOverlays({ ...overlays, showCrosshair: !overlays.showCrosshair })}
                >
                  조준점
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
