import React, { useEffect, useState } from 'react';
import { ASPECT_RATIOS, CameraState, InteractionMode, LookMode, OverlaySettings } from '../types/scene';

interface ViewportOverlayProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  camera: CameraState;
  overlays: OverlaySettings;
  interactionMode: InteractionMode;
  lookMode: LookMode;
  isPointerLocked: boolean;
}

export const ViewportOverlay: React.FC<ViewportOverlayProps> = ({
  containerRef,
  camera,
  overlays,
  interactionMode,
  lookMode,
  isPointerLocked,
}) => {
  const [box, setBox] = useState({ left: 0, top: 0, width: 1280, height: 720 });

  useEffect(() => {
    const update = () => {
      const el = containerRef.current;
      if (!el) return;
      const cw = el.clientWidth;
      const ch = el.clientHeight;
      if (cw <= 0 || ch <= 0) return;

      const targetAspect = ASPECT_RATIOS[camera.aspect].value;
      let fw = cw;
      let fh = cw / targetAspect;
      if (fh > ch) {
        fh = ch;
        fw = ch * targetAspect;
      }
      setBox({
        left: (cw - fw) / 2,
        top: (ch - fh) / 2,
        width: fw,
        height: fh,
      });
    };

    update();
    const ro = new ResizeObserver(update);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [containerRef, camera.aspect]);

  const showHelpers = overlays.showAllHelpers;

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      {/* Aspect Ratio Letterbox Mask in Camera Mode */}
      {interactionMode === 'camera' && (
        <>
          <div style={{ position: 'absolute', left: 0, top: 0, right: 0, height: box.top, background: 'rgba(15, 23, 42, 0.55)' }} />
          <div style={{ position: 'absolute', left: 0, bottom: 0, right: 0, height: box.top, background: 'rgba(15, 23, 42, 0.55)' }} />
          <div style={{ position: 'absolute', left: 0, top: box.top, width: box.left, height: box.height, background: 'rgba(15, 23, 42, 0.55)' }} />
          <div style={{ position: 'absolute', right: 0, top: box.top, width: box.left, height: box.height, background: 'rgba(15, 23, 42, 0.55)' }} />

          {/* Active Frame Border & Guides */}
          <div
            style={{
              position: 'absolute',
              left: box.left,
              top: box.top,
              width: box.width,
              height: box.height,
              border: '1px solid rgba(255, 255, 255, 0.65)',
            }}
          >
            {showHelpers && (
              <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                {overlays.guideThirds && (
                  <g stroke="rgba(15, 23, 42, 0.35)" strokeWidth="0.24">
                    <line x1="33.33" y1="0" x2="33.33" y2="100" />
                    <line x1="66.66" y1="0" x2="66.66" y2="100" />
                    <line x1="0" y1="33.33" x2="100" y2="33.33" />
                    <line x1="0" y1="66.66" x2="100" y2="66.66" />
                  </g>
                )}
                {overlays.guideDiagonals && (
                  <g stroke="rgba(37, 99, 235, 0.35)" strokeWidth="0.24">
                    <line x1="0" y1="0" x2="100" y2="100" />
                    <line x1="100" y1="0" x2="0" y2="100" />
                  </g>
                )}
              </svg>
            )}
          </div>
        </>
      )}

      {/* Minimal Center Crosshair */}
      {showHelpers && overlays.showCrosshair && (
        <div className="fps-crosshair">
          <span className="ch-h" />
          <span className="ch-v" />
        </div>
      )}

      {/* Subtle Pointer-Lock Prompt when in Free-Look before lock */}
      {lookMode === 'free' && !isPointerLocked && (
        <div
          className="liquid-glass"
          style={{
            position: 'absolute',
            top: 56,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '4px 12px',
            borderRadius: 99,
            fontSize: 11,
            fontWeight: 600,
            color: '#334155',
            whiteSpace: 'nowrap',
          }}
        >
          화면을 클릭하면 커서가 중앙에 고정됩니다 (V 또는 ESC로 해제)
        </div>
      )}
    </div>
  );
};
