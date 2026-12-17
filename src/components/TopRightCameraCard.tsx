import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Download, Focus, Copy, Check, ChevronDown, ChevronUp, BookmarkPlus, Trash2, Pin, PinOff } from 'lucide-react';
import { LIGHTING_PRESETS } from '../data/presets';
import {
  ASPECT_RATIOS,
  AspectRatioId,
  CameraState,
  LightingPresetId,
  LightingState,
  OverlaySettings,
  RenderMode,
  SavedCut,
} from '../types/scene';

interface TopRightCameraCardProps {
  camera: CameraState;
  onChangeCamera: (next: CameraState) => void;
  onAutoFocus: () => void;
  renderMode: RenderMode;
  onChangeRenderMode: (m: RenderMode) => void;
  overlays: OverlaySettings;
  onChangeOverlays: (next: OverlaySettings) => void;
  lighting: LightingState;
  onChangeLighting: (next: LightingState) => void;
  onDownloadPng: () => void;
  savedCuts: SavedCut[];
  onSaveCut: () => void;
  onRestoreCut: (cut: SavedCut) => void;
  onDeleteCut: (id: string) => void;
  altHeld: boolean;
  collapseTick: number;
  screenLayout: { label: string; zone: 'left' | 'center' | 'right'; dist: number }[];
}

const FOCAL_PRESETS = [14, 24, 35, 50, 85, 135];
const APERTURE_PRESETS = [1.4, 2.0, 2.8, 5.6, 16];
const RENDER_MODES: { id: RenderMode; label: string }[] = [
  { id: 'studio', label: '스튜디오' },
  { id: 'semantic', label: '컬러ID' },
  { id: 'depth', label: '뎁스맵' },
  { id: 'normal', label: '노멀' },
  { id: 'sketch', label: '스케치' },
];

export const TopRightCameraCard: React.FC<TopRightCameraCardProps> = ({
  camera,
  onChangeCamera,
  onAutoFocus,
  renderMode,
  onChangeRenderMode,
  overlays,
  onChangeOverlays,
  lighting,
  onChangeLighting,
  onDownloadPng,
  savedCuts,
  onSaveCut,
  onRestoreCut,
  onDeleteCut,
  altHeld,
  collapseTick,
  screenLayout,
}) => {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [promptLang, setPromptLang] = useState<'en' | 'ko'>('en');
  const [copied, setCopied] = useState(false);
  const leaveTimer = useRef<number | null>(null);

  useEffect(() => {
    if (collapseTick > 0) {
      if (leaveTimer.current) window.clearTimeout(leaveTimer.current);
      setHovered(false);
      setPinned(false);
    }
  }, [collapseTick]);

  const isExpanded = hovered || pinned;
  const hFovDeg = Math.round(((2 * Math.atan(36 / (2 * camera.focalLength))) * 180) / Math.PI);

  const handleEnter = () => {
    if (leaveTimer.current) window.clearTimeout(leaveTimer.current);
    setHovered(true);
  };
  const handleLeave = () => {
    leaveTimer.current = window.setTimeout(() => setHovered(false), 140);
  };

  const aiPrompt = useMemo(() => {
    const angleEn = camera.pitch >= 14 ? 'low-angle shot' : camera.pitch <= -18 ? 'high-angle shot' : 'eye-level shot';
    const angleKo = camera.pitch >= 14 ? '로우앵글' : camera.pitch <= -18 ? '하이앵글' : '아이레벨';
    const dofEn = camera.dofEnabled && camera.fStop <= 2.8 ? `shallow DoF (f/${camera.fStop.toFixed(1)})` : `deep focus (f/${camera.fStop.toFixed(1)})`;
    const dofKo = camera.dofEnabled && camera.fStop <= 2.8 ? `얕은 심도(f/${camera.fStop.toFixed(1)})` : `팬포커스(f/${camera.fStop.toFixed(1)})`;
    const rollEn = Math.abs(camera.roll) >= 1 ? `, Dutch tilt ${Math.round(camera.roll)}°` : '';
    const rollKo = Math.abs(camera.roll) >= 1 ? `, 기울기 ${Math.round(camera.roll)}°` : '';
    const zoneKo: Record<'left' | 'center' | 'right', string> = { left: '좌측', center: '중앙', right: '우측' };

    const layoutEn = screenLayout.slice(0, 5).map((s) => `${s.label} (${s.zone}, ${s.dist.toFixed(1)}m)`).join(', ');
    const layoutKo = screenLayout.slice(0, 5).map((s) => `${zoneKo[s.zone]} ${s.label}(${s.dist.toFixed(1)}m)`).join(', ');

    if (promptLang === 'en') {
      return `Cinematic ${angleEn}, ${camera.focalLength}mm lens, ${dofEn}${rollEn}, ${camera.aspect}, ${LIGHTING_PRESETS[lighting.preset].eng}. Layout: ${layoutEn || 'minimal stage'}.`;
    }
    return `${angleKo}, ${camera.focalLength}mm, ${dofKo}${rollKo}, ${camera.aspect}, ${LIGHTING_PRESETS[lighting.preset].label}. 배치: ${layoutKo || '빈 공간'}.`;
  }, [camera, lighting.preset, screenLayout, promptLang]);

  return (
    <aside
      className={`liquid-glass top-right-pod ${isExpanded ? 'expanded' : 'collapsed'}`}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {!isExpanded ? (
        <div className="pod-capsule" style={{ gap: 8 }}>
          <Camera size={13} color="#2563eb" />
          <span className="mono" style={{ fontWeight: 700, fontSize: 11.5 }}>
            {camera.focalLength}mm · f/{camera.fStop.toFixed(1)}
          </span>
          <button
            className="btn-shutter-mini"
            onClick={onDownloadPng}
            title="구도 사진 바로 저장 (PNG)"
          >
            📸
          </button>
        </div>
      ) : (
        <div style={{ width: 256 }}>
          <div className="card-header" style={{ marginBottom: 8 }}>
            <div className="card-title">
              <Camera size={14} color="#2563eb" />
              <span>카메라 설정</span>
            </div>
            <button
              className={`icon-btn ${pinned ? 'active' : ''}`}
              onClick={() => setPinned((v) => !v)}
              title={pinned ? '고정 해제' : '패널 고정'}
            >
              {pinned ? <Pin size={13} /> : <PinOff size={13} />}
            </button>
          </div>

          <div style={{ display: 'flex', gap: 5, marginBottom: 8 }}>
            <button className="btn-primary-full" style={{ flex: 1, marginBottom: 0 }} onClick={onDownloadPng}>
              <Download size={13} />
              구도 사진 저장 (PNG)
            </button>
            <button className="icon-btn" style={{ width: 34, height: 34 }} onClick={onSaveCut} title="현재 컷 북마크">
              <BookmarkPlus size={14} />
            </button>
          </div>

          {savedCuts.length > 0 && (
            <div className="cut-strip">
              {savedCuts.map((cut, i) => (
                <div key={cut.id} className="cut-chip" onClick={() => onRestoreCut(cut)} title="클릭하여 이 컷으로 복원">
                  <img src={cut.thumbnail} alt={cut.label} />
                  <span className="cut-num">#{i + 1}</span>
                  <button
                    className="cut-del"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteCut(cut.id);
                    }}
                  >
                    <Trash2 size={9} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Focal Length */}
          <div className="drawer-sec">
            <div className="drawer-row-label">
              <span>포컬렝스 (Focal Length)</span>
              <span className="mono">{camera.focalLength}mm ({hFovDeg}°)</span>
            </div>
            <input
              type="range"
              min={12}
              max={200}
              step={altHeld ? 0.1 : 1}
              value={camera.focalLength}
              onChange={(e) => onChangeCamera({ ...camera, focalLength: Number(e.target.value) })}
            />
            <div className="pill-row">
              {FOCAL_PRESETS.map((fl) => (
                <button
                  key={fl}
                  className={`pill-btn ${camera.focalLength === fl ? 'active' : ''}`}
                  onClick={() => onChangeCamera({ ...camera, focalLength: fl })}
                >
                  {fl}
                </button>
              ))}
            </div>
          </div>

          {/* Aperture */}
          <div className="drawer-sec">
            <div className="drawer-row-label">
              <span>조리개 (Aperture)</span>
              <span className="mono">f/{camera.fStop.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min={1.2}
              max={22}
              step={altHeld ? 0.05 : 0.1}
              value={camera.fStop}
              onChange={(e) => onChangeCamera({ ...camera, fStop: Number(e.target.value) })}
            />
            <div className="pill-row">
              {APERTURE_PRESETS.map((f) => (
                <button
                  key={f}
                  className={`pill-btn ${Math.abs(camera.fStop - f) < 0.08 ? 'active' : ''}`}
                  onClick={() => onChangeCamera({ ...camera, fStop: f, dofEnabled: true })}
                >
                  f/{f}
                </button>
              ))}
            </div>
            <label className="check-row">
              <input
                type="checkbox"
                checked={camera.dofEnabled}
                onChange={(e) => onChangeCamera({ ...camera, dofEnabled: e.target.checked })}
              />
              아웃포커싱 (DoF) 활성화
            </label>
          </div>

          {/* Focus Distance */}
          <div className="drawer-sec">
            <div className="drawer-row-label">
              <span>초점 거리</span>
              <span className="mono">{camera.focusDistance.toFixed(1)}m</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={50}
              step={altHeld ? 0.05 : 0.1}
              value={camera.focusDistance}
              onChange={(e) => onChangeCamera({ ...camera, focusDistance: Number(e.target.value) })}
            />
            <div style={{ display: 'flex', gap: 6, marginTop: 4, alignItems: 'center' }}>
              <button className="pill-btn" style={{ flex: 1 }} onClick={onAutoFocus}>
                <Focus size={11} /> 중앙 AF (F)
              </button>
              <label className="check-row" style={{ marginTop: 0 }}>
                <input
                  type="checkbox"
                  checked={camera.autoFocus}
                  onChange={(e) => onChangeCamera({ ...camera, autoFocus: e.target.checked })}
                />
                연속 AF
              </label>
            </div>
          </div>

          {/* Dutch Tilt (Q / E) */}
          <div className="drawer-sec">
            <div className="drawer-row-label">
              <span>기울기 (Q / E)</span>
              <span className="mono">
                {camera.roll.toFixed(1)}°
                {Math.abs(camera.roll) >= 0.05 && (
                  <button
                    className="pill-btn"
                    style={{ marginLeft: 5, padding: '1px 5px' }}
                    onClick={() => onChangeCamera({ ...camera, roll: 0 })}
                  >
                    0°
                  </button>
                )}
              </span>
            </div>
            <input
              type="range"
              min={-50}
              max={50}
              step={altHeld ? 0.1 : 1}
              value={camera.roll}
              onChange={(e) => onChangeCamera({ ...camera, roll: Number(e.target.value) })}
            />
          </div>

          {/* Aspect Ratio & Render Mode */}
          <div className="drawer-sec">
            <div className="drawer-row-label">
              <span>화면비</span>
              <select
                value={camera.aspect}
                onChange={(e) => onChangeCamera({ ...camera, aspect: e.target.value as AspectRatioId })}
                className="mini-select"
              >
                {(Object.keys(ASPECT_RATIOS) as AspectRatioId[]).map((k) => (
                  <option key={k} value={k}>{ASPECT_RATIOS[k].label}</option>
                ))}
              </select>
            </div>
            <div className="pill-row">
              {RENDER_MODES.map((rm) => (
                <button
                  key={rm.id}
                  className={`pill-btn ${renderMode === rm.id ? 'active' : ''}`}
                  onClick={() => onChangeRenderMode(rm.id)}
                >
                  {rm.label}
                </button>
              ))}
            </div>
          </div>

          {/* Collapsible Lighting & AI Prompt */}
          <div style={{ paddingTop: 6 }}>
            <button
              className="drawer-row-label"
              style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
              onClick={() => setAdvancedOpen((v) => !v)}
            >
              <span style={{ fontWeight: 600 }}>조명 · AI 프롬프트 · 옵션</span>
              {advancedOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>

            {advancedOpen && (
              <div style={{ marginTop: 6 }}>
                <div className="pill-row" style={{ marginBottom: 6 }}>
                  {(Object.keys(LIGHTING_PRESETS) as LightingPresetId[]).map((k) => (
                    <button
                      key={k}
                      className={`pill-btn ${lighting.preset === k ? 'active' : ''}`}
                      onClick={() => onChangeLighting({ ...LIGHTING_PRESETS[k].state })}
                    >
                      {LIGHTING_PRESETS[k].label}
                    </button>
                  ))}
                </div>

                <div className="check-grid" style={{ marginBottom: 6 }}>
                  <label className="check-row">
                    <input type="checkbox" checked={overlays.exportGrid} onChange={(e) => onChangeOverlays({ ...overlays, exportGrid: e.target.checked })} />
                    사진에 격자 포함
                  </label>
                  <label className="check-row">
                    <input type="checkbox" checked={overlays.exportSlateBar} onChange={(e) => onChangeOverlays({ ...overlays, exportSlateBar: e.target.checked })} />
                    렌즈 정보 바
                  </label>
                </div>

                <div className="drawer-row-label">
                  <span>AI 구도 프롬프트</span>
                  <div style={{ display: 'flex', gap: 3 }}>
                    <button className={`pill-btn ${promptLang === 'en' ? 'active' : ''}`} onClick={() => setPromptLang('en')}>EN</button>
                    <button className={`pill-btn ${promptLang === 'ko' ? 'active' : ''}`} onClick={() => setPromptLang('ko')}>KR</button>
                  </div>
                </div>
                <textarea readOnly value={aiPrompt} rows={3} className="prompt-box" />
                <button
                  className="pill-btn"
                  style={{ width: '100%', marginTop: 4, padding: '4px 0' }}
                  onClick={() => {
                    navigator.clipboard.writeText(aiPrompt);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1200);
                  }}
                >
                  {copied ? <Check size={12} color="#16a34a" /> : <Copy size={12} />}
                  {copied ? '복사 완료!' : '프롬프트 복사'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
};
