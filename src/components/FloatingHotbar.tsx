import React, { useEffect, useRef, useState } from 'react';
import { MousePointer, Grid, RotateCw, ArrowLeftRight, X } from 'lucide-react';
import {
  AI_COLOR_SWATCHES,
  BUILDING_PRESET_CATALOG,
  CHARACTER_CATALOG,
  MODULAR_CATALOG,
  NATURE_PROP_CATALOG,
  SCENE_TEMPLATES,
  SceneTemplate,
} from '../data/presets';
import { CatalogItem, HotbarSlot } from '../types/scene';
import { PresetSymbol } from './PresetIcons';

type LibraryTab = 'character' | 'modular' | 'building' | 'nature' | 'template';

interface FloatingHotbarProps {
  slots: HotbarSlot[];
  activeSlot: number | null; // 0..8, or null for empty hand (camera mode)
  onSelectSlot: (idx: number | null) => void;
  onAssignSlot: (idx: number, item: CatalogItem, color?: string) => void;
  onChangeSlotColor: (idx: number, color: string) => void;
  onLoadTemplate: (tpl: SceneTemplate) => void;
  libraryOpen: boolean;
  onToggleLibrary: () => void;
  swapMouse: boolean;
  onToggleSwapMouse: () => void;
  onRotateGhost: () => void;
  isPointerLocked: boolean;
  collapseTick: number;
}

export const FloatingHotbar: React.FC<FloatingHotbarProps> = ({
  slots,
  activeSlot,
  onSelectSlot,
  onAssignSlot,
  onChangeSlotColor,
  onLoadTemplate,
  libraryOpen,
  onToggleLibrary,
  swapMouse,
  onToggleSwapMouse,
  onRotateGhost,
  collapseTick,
}) => {
  const [tab, setTab] = useState<LibraryTab>('modular');
  const [hovered, setHovered] = useState(false);
  const leaveTimer = useRef<number | null>(null);
  const activeItem = activeSlot !== null ? slots[activeSlot] : null;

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
    leaveTimer.current = window.setTimeout(() => setHovered(false), 160);
  };

  const activeCatalog =
    tab === 'character'
      ? CHARACTER_CATALOG
      : tab === 'modular'
        ? MODULAR_CATALOG
        : tab === 'building'
          ? BUILDING_PRESET_CATALOG
          : tab === 'nature'
            ? NATURE_PROP_CATALOG
            : [];

  return (
    <div
      className={`floating-hotbar-wrap ${hovered || libraryOpen ? 'hovered' : ''}`}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
    >
      {/* Expanded Preset Library Popover (hidden until expanded) */}
      {libraryOpen && (
        <div className="liquid-glass preset-popover" onMouseDown={(e) => e.stopPropagation()}>
          <div className="popover-header">
            <div className="popover-tabs">
              <button className={`pop-tab ${tab === 'modular' ? 'active' : ''}`} onClick={() => setTab('modular')}>구조물</button>
              <button className={`pop-tab ${tab === 'character' ? 'active' : ''}`} onClick={() => setTab('character')}>인물</button>
              <button className={`pop-tab ${tab === 'building' ? 'active' : ''}`} onClick={() => setTab('building')}>건물</button>
              <button className={`pop-tab ${tab === 'nature' ? 'active' : ''}`} onClick={() => setTab('nature')}>자연·소품</button>
              <button className={`pop-tab ${tab === 'template' ? 'active' : ''}`} onClick={() => setTab('template')}>씬 프리셋</button>
            </div>
            <button className="icon-btn" onClick={onToggleLibrary} title="닫기 (Tab)">
              <X size={14} />
            </button>
          </div>

          {tab !== 'template' && (
            <div className="swatch-row">
              <span className="swatch-label">슬롯 색상:</span>
              {AI_COLOR_SWATCHES.map((sw) => (
                <button
                  key={sw.hex}
                  className={`swatch-dot ${activeItem?.color === sw.hex ? 'active' : ''}`}
                  style={{ background: sw.hex }}
                  title={sw.name}
                  onClick={() => {
                    const targetIdx = activeSlot ?? 0;
                    onChangeSlotColor(targetIdx, sw.hex);
                  }}
                />
              ))}
            </div>
          )}

          <div className="popover-grid">
            {tab !== 'template'
              ? activeCatalog.map((item, idx) => (
                  <button
                    key={`${item.type}_${item.pose ?? ''}_${idx}`}
                    className="pop-card"
                    onClick={() => {
                      const targetIdx = activeSlot ?? 0;
                      onAssignSlot(targetIdx, item);
                      onSelectSlot(targetIdx);
                    }}
                  >
                    <PresetSymbol type={item.type} pose={item.pose} color={item.defaultColor} size={22} />
                    <div className="pop-card-text">
                      <div className="pop-card-title">{item.label}</div>
                      <div className="pop-card-desc">{item.description}</div>
                    </div>
                  </button>
                ))
              : SCENE_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    className="pop-card"
                    onClick={() => {
                      onLoadTemplate(tpl);
                      onToggleLibrary();
                    }}
                  >
                    <div className="pop-card-text">
                      <div className="pop-card-title">{tpl.label}</div>
                      <div className="pop-card-desc">{tpl.description}</div>
                    </div>
                  </button>
                ))}
          </div>
        </div>
      )}

      {/* Subtle Active Slot Info Pill (only on hover or when building) */}
      {(hovered || libraryOpen || activeItem) && (
        <div className="liquid-glass hotbar-caption" onMouseDown={(e) => e.stopPropagation()}>
          <span>{activeItem ? activeItem.item.label : '선택 · 배치 수정'}</span>
          {activeItem && (
            <>
              <span className="sep">·</span>
              <button className="caption-btn" onClick={onRotateGhost} title="R 또는 마우스 휠로 회전">
                <RotateCw size={10} /> R/휠 회전
              </button>
            </>
          )}
          <span className="sep">·</span>
          <button className="caption-btn" onClick={onToggleSwapMouse} title="좌/우클릭 설치·파괴 반전">
            <ArrowLeftRight size={10} />
            {swapMouse ? '좌:파괴 · 우:설치' : '좌:설치 · 우:파괴'}
          </button>
        </div>
      )}

      {/* Bottom Floating Liquid Glass Symbol Hotbar */}
      <div className="liquid-glass hotbar-dock" onMouseDown={(e) => e.stopPropagation()}>
        <button
          className={`hotbar-slot ${activeSlot === null ? 'active' : ''}`}
          onClick={() => onSelectSlot(null)}
          title="0: 선택·배치 수정 도구"
        >
          <span className="slot-num">0</span>
          <MousePointer size={17} color={activeSlot === null ? '#2563eb' : '#475569'} />
        </button>

        {slots.map((slot, idx) => (
          <button
            key={idx}
            className={`hotbar-slot ${activeSlot === idx ? 'active' : ''}`}
            onClick={() => onSelectSlot(idx)}
            title={`${idx + 1}: ${slot.item.label}`}
          >
            <span className="slot-num">{idx + 1}</span>
            <PresetSymbol type={slot.item.type} pose={slot.item.pose} color={slot.color} size={22} />
          </button>
        ))}

        <div className="hotbar-divider" />

        <button
          className={`hotbar-slot expand-btn ${libraryOpen ? 'active' : ''}`}
          onClick={onToggleLibrary}
          title="프리셋 보관함 확장 (Tab)"
        >
          <Grid size={17} />
        </button>
      </div>
    </div>
  );
};
