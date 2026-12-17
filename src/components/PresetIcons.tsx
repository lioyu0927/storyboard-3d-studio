import React from 'react';
import { CharacterPoseId } from '../types/scene';

interface PresetSymbolProps {
  type: string;
  pose?: CharacterPoseId;
  color?: string;
  size?: number;
}

export const PresetSymbol: React.FC<PresetSymbolProps> = ({
  type,
  pose,
  color = '#334155',
  size = 24,
}) => {
  const lightColors = ['#e2e8f0', '#cbd5e1', '#f8fafc', '#f1f5f9', '#94a3b8'];
  const stroke = lightColors.includes(color.toLowerCase()) ? '#334155' : color;
  const fillSoft = `${color}44`;

  // Characters
  if (type === 'character_mannequin') {
    if (pose === 'sitting_chair' || pose === 'sitting_ground') {
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="10" cy="5.5" r="2.2" fill={fillSoft} />
          <path d="M9 8.5v5.5h5.5v5" />
          <path d="M9 11l3.5 1.5" />
          {pose === 'sitting_chair' && <path d="M6.5 10v9M6.5 14h6.5" opacity="0.45" />}
        </svg>
      );
    }
    if (pose === 'running' || pose === 'action') {
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="13" cy="5" r="2.2" fill={fillSoft} />
          <path d="M12 8l-2 5 4 2-1.5 5" />
          <path d="M10 13l-4 3.5" />
          <path d="M8 10l4-1.5 4 2" />
        </svg>
      );
    }
    if (pose === 'walking') {
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="5" r="2.2" fill={fillSoft} />
          <path d="M12 7.5v6" />
          <path d="M12 13.5l-3 6.5M12 13.5l3 6.5" />
          <path d="M8.5 11.5L12 9l3.5 2.5" />
        </svg>
      );
    }
    if (pose === 'crouching') {
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8.5" r="2.2" fill={fillSoft} />
          <path d="M12 11l-3 4 3 4h4" />
          <path d="M9.5 12.5l4.5 1.5" />
        </svg>
      );
    }
    if (pose === 'lying') {
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="5.5" cy="14" r="2.2" fill={fillSoft} />
          <path d="M8 15.5h12" />
          <path d="M11 15.5l2-3M16 15.5l3 2" />
        </svg>
      );
    }
    if (pose === 'pointing') {
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="10.5" cy="5" r="2.2" fill={fillSoft} />
          <path d="M10.5 7.5v6.5l-2 6M10.5 14l2.5 6" />
          <path d="M10.5 10h7.5M7.5 12l3-2" />
        </svg>
      );
    }
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="5" r="2.2" fill={fillSoft} />
        <path d="M12 7.5v6.5M9 10.5h6M10 20l2-6 2 6" />
      </svg>
    );
  }

  // Modular blocks
  switch (type) {
    case 'wall':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round">
          <rect x="3" y="5" width="18" height="14" rx="1" fill={fillSoft} />
          <path d="M3 9.5h18M3 14.5h18M9 5v4.5M15 9.5v5M9 14.5V19" />
        </svg>
      );
    case 'window_wall':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="16" rx="1" fill={fillSoft} />
          <rect x="7.5" y="7.5" width="9" height="8" fill="#09090b" />
          <path d="M12 7.5v8M7.5 11.5h9" />
        </svg>
      );
    case 'door_wall':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="16" rx="1" fill={fillSoft} />
          <rect x="8.5" y="9" width="7" height="11" fill="#09090b" />
        </svg>
      );
    case 'pillar_square':
    case 'pillar_round':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round">
          <path d="M6 4h12v2.5H6zM6 17.5h12V20H6z" fill={fillSoft} />
          <rect x="8.5" y="6.5" width="7" height="11" fill={fillSoft} />
          {type === 'pillar_round' && <path d="M10.5 6.5v11M13.5 6.5v11" opacity="0.6" />}
        </svg>
      );
    case 'floor_slab':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round">
          <polygon points="12,6 21,10.5 12,15 3,10.5" fill={fillSoft} />
          <path d="M3 10.5v3l9 4.5 9-4.5v-3" />
        </svg>
      );
    case 'roof_gable':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round">
          <polygon points="3,17 12,6 21,17" fill={fillSoft} />
        </svg>
      );
    case 'roof_flat':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round">
          <rect x="3" y="10" width="18" height="4" rx="0.5" fill={fillSoft} />
          <path d="M3 10V7.5M21 10V7.5" />
        </svg>
      );
    case 'stairs':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round">
          <path d="M4 19h16V5h-4v3.5h-4V12H8v3.5H4V19z" fill={fillSoft} />
        </svg>
      );
    case 'fence':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round">
          <path d="M5 7v12M12 7v12M19 7v12M3 10.5h18M3 15.5h18" />
        </svg>
      );
    case 'archway':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round">
          <path d="M4 20V5h16v15h-4v-7a4 4 0 0 0-8 0v7H4z" fill={fillSoft} />
        </svg>
      );
    case 'box_block':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round">
          <polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" fill={fillSoft} />
          <path d="M4 7.5l8 4.5 8-4.5M12 12v9" />
        </svg>
      );
    case 'ramp':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round">
          <polygon points="4,18 20,18 20,7" fill={fillSoft} />
        </svg>
      );

    // Building presets
    case 'preset_house':
    case 'preset_modern_house':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round">
          <path d="M3 11l9-7 9 7" />
          <path d="M5 10v10h14V10" fill={fillSoft} />
          <rect x="10" y="14" width="4" height="6" />
        </svg>
      );
    case 'preset_building_tower':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round">
          <rect x="6" y="3" width="12" height="18" fill={fillSoft} />
          <path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2" />
        </svg>
      );
    case 'preset_room_cutaway':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round">
          <path d="M4 7l8-3 8 3v10l-8 3-8-3V7z" fill={fillSoft} />
          <path d="M12 4v9l8 4M12 13l-8 4" />
        </svg>
      );
    case 'preset_pavilion':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round">
          <polygon points="3,10 12,4 21,10" fill={fillSoft} />
          <path d="M6 10v9M18 10v9M4 19h16" />
        </svg>
      );
    case 'preset_alley':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round">
          <path d="M3 4l6 4v8l-6 4V4zM21 4l-6 4v8l6 4V4z" fill={fillSoft} />
          <path d="M9 16h6" />
        </svg>
      );
    case 'preset_bridge':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round">
          <path d="M2 12h20M4 12v6M20 12v6M7 18a5 5 0 0 1 10 0" />
        </svg>
      );

    // Nature & Props
    case 'nature_grass':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round">
          <path d="M7 19c0-4-1.5-7-3-9M12 19V6M17 19c0-4 1.5-7 3-9" />
          <path d="M4 19h16" />
        </svg>
      );
    case 'nature_bush':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8">
          <path d="M6 18a4 4 0 0 1-.5-7.9A5.5 5.5 0 0 1 16.5 9a4 4 0 0 1 1.5 9H6z" fill={fillSoft} />
        </svg>
      );
    case 'nature_tree_broad':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8">
          <circle cx="12" cy="9.5" r="5.5" fill={fillSoft} />
          <path d="M12 15v6M9.5 21h5" strokeLinecap="round" />
        </svg>
      );
    case 'nature_tree_pine':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round">
          <polygon points="12,3 6,12 10,12 5,18 19,18 14,12 18,12" fill={fillSoft} />
          <path d="M12 18v3" />
        </svg>
      );
    case 'nature_rock':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round">
          <polygon points="4,18 7,10 13,7 19,12 20,18" fill={fillSoft} />
        </svg>
      );
    case 'nature_hill':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8">
          <path d="M3 18c2.5-6 6-9 9-9s6.5 3 9 9H3z" fill={fillSoft} />
        </svg>
      );
    case 'prop_chair':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round">
          <path d="M7 5v14M7 13h10v6M17 13h-10" />
        </svg>
      );
    case 'prop_bench':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round">
          <path d="M4 9h16M4 14h16M6 9v10M18 9v10" />
        </svg>
      );
    case 'prop_table':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round">
          <path d="M3 9h18M6 9v10M18 9v10" />
        </svg>
      );
    case 'prop_car':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round">
          <path d="M4 15l1.5-5h13l1.5 5v3H4v-3z" fill={fillSoft} />
          <circle cx="7.5" cy="18" r="1.5" />
          <circle cx="16.5" cy="18" r="1.5" />
        </svg>
      );
    case 'prop_streetlamp':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round">
          <path d="M9 21V6a3 3 0 0 1 3-3h4v2" />
          <circle cx="16" cy="7" r="1.5" fill={fillSoft} />
        </svg>
      );
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8">
          <rect x="5" y="5" width="14" height="14" rx="2" fill={fillSoft} />
        </svg>
      );
  }
};
