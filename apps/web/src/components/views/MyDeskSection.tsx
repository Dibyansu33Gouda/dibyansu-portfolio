'use client';

import type { CSSProperties, KeyboardEvent } from 'react';
import { useState } from 'react';
import {
  DESK_ITEMS,
  DESK_MODES,
  type DeskItemId,
  type DeskModeId,
} from '@/data/my-desk';

interface MyDeskSectionProps {
  onTick: (freq?: number) => void;
}

const CX = 460;
const CY = 264;
const COS30 = 0.8660254;
const SIN30 = 0.5;

type IsoCoord = readonly [number, number, number?];

/**
 * Project architectural workspace coordinates (u: down-right, v: down-left, h: up)
 * into 30-degree isometric SVG coordinates inside viewBox 0..920 x 0..500.
 */
function iso(u: number, v: number, h = 0): [number, number] {
  return [
    Math.round((CX + COS30 * (u - v)) * 10) / 10,
    Math.round((CY + SIN30 * (u + v) - h) * 10) / 10,
  ];
}

function pts(coords: readonly IsoCoord[]): string {
  return coords.map(([u, v, h = 0]) => iso(u, v, h).join(',')).join(' ');
}

function linePath(coords: readonly IsoCoord[]): string {
  return coords
    .map(([u, v, h = 0], idx) => `${idx === 0 ? 'M' : 'L'}${iso(u, v, h).join(',')}`)
    .join(' ');
}

const DESK_MAT_TOP = pts([
  [-240, -155, 0],
  [240, -155, 0],
  [240, 155, 0],
  [-240, 155, 0],
]);

const DESK_MAT_EDGE_LEFT = pts([
  [-240, 155, 0],
  [240, 155, 0],
  [240, 155, -7],
  [-240, 155, -7],
]);

const DESK_MAT_EDGE_RIGHT = pts([
  [240, -155, 0],
  [240, 155, 0],
  [240, 155, -7],
  [240, -155, -7],
]);

// Isometric guide ticks at mat corners
const MAT_INSET_BORDER = pts([
  [-228, -143, 0],
  [228, -143, 0],
  [228, 143, 0],
  [-228, 143, 0],
]);

const DSA_FLOW_PATH = (() => {
  const [sx, sy] = iso(6, 56, 2);
  const [mx, my] = iso(22, 34, 18);
  const [ex, ey] = iso(-10, -24, 12);
  return `M${sx},${sy} Q${mx},${my} ${ex},${ey}`;
})();

// --- 1. LAPTOP (u in [-82, 58], v in [-68, 24]) ---
const LAPTOP_SHADOW = pts([
  [-86, -64, 0],
  [64, -64, 0],
  [64, 30, 0],
  [-86, 30, 0],
]);
const LAPTOP_BASE_TOP = pts([
  [-82, -68, 5],
  [58, -68, 5],
  [58, 24, 5],
  [-82, 24, 5],
]);
const LAPTOP_BASE_FRONT = pts([
  [-82, 24, 5],
  [58, 24, 5],
  [58, 24, 0],
  [-82, 24, 0],
]);
const LAPTOP_BASE_RIGHT = pts([
  [58, -68, 5],
  [58, 24, 5],
  [58, 24, 0],
  [58, -68, 0],
]);
const LAPTOP_KEYWELL = pts([
  [-70, -56, 5],
  [46, -56, 5],
  [46, -12, 5],
  [-70, -12, 5],
]);
const LAPTOP_TRACKPAD = pts([
  [-32, -4, 5],
  [8, -4, 5],
  [8, 18, 5],
  [-32, 18, 5],
]);
const LAPTOP_KEY_ROWS = [-49, -40, -31, -22].map((vRow) =>
  linePath([
    [-66, vRow, 5],
    [42, vRow, 5],
  ])
);
const LAPTOP_LID_SHELL = pts([
  [-82, -68, 5],
  [58, -68, 5],
  [58, -96, 102],
  [-82, -96, 102],
]);
const LAPTOP_LID_THICKNESS = pts([
  [58, -68, 5],
  [61, -70, 5],
  [61, -98, 102],
  [58, -96, 102],
]);
const LAPTOP_LID_TOP = pts([
  [-82, -96, 102],
  [58, -96, 102],
  [61, -98, 102],
  [-79, -98, 102],
]);
const LAPTOP_SCREEN = pts([
  [-74, -71, 13],
  [50, -71, 13],
  [50, -93, 95],
  [-74, -93, 95],
]);
// VS Code sidebar + editor + bottom PowerShell split inside screen plane
const LAPTOP_SIDEBAR = pts([
  [-74, -71, 13],
  [-50, -71, 13],
  [-50, -93, 95],
  [-74, -93, 95],
]);
const LAPTOP_TERMINAL = pts([
  [-50, -71, 13],
  [50, -71, 13],
  [50, -77, 36],
  [-50, -77, 36],
]);
const LAPTOP_CODE_LINES = [
  linePath([
    [-42, -90, 84],
    [10, -90, 84],
  ]),
  linePath([
    [-36, -87, 73],
    [28, -87, 73],
  ]),
  linePath([
    [-36, -84, 62],
    [18, -84, 62],
  ]),
  linePath([
    [-42, -81, 51],
    [-4, -81, 51],
  ]),
];
const LAPTOP_TERM_LINES = [
  linePath([
    [-42, -74, 27],
    [22, -74, 27],
  ]),
  linePath([
    [-42, -72.5, 20],
    [-12, -72.5, 20],
  ]),
];
const [SCREEN_GLOW_X, SCREEN_GLOW_Y] = iso(-12, -72, 48);

// --- 2. OPEN NOTEBOOK & PEN (u in [-68, 52], v in [62, 132]) ---
const NOTEBOOK_SHADOW = pts([
  [-72, 66, 0],
  [56, 66, 0],
  [56, 137, 0],
  [-72, 137, 0],
]);
const NOTEBOOK_COVER_LEFT = pts([
  [-68, 62, 2],
  [-8, 62, 2],
  [-8, 132, 2],
  [-68, 132, 2],
]);
const NOTEBOOK_COVER_RIGHT = pts([
  [-8, 62, 2],
  [52, 62, 2],
  [52, 132, 2],
  [-8, 132, 2],
]);
const NOTEBOOK_PAGE_LEFT = pts([
  [-64, 65, 5],
  [-8, 65, 4],
  [-8, 128, 4],
  [-64, 128, 5],
]);
const NOTEBOOK_PAGE_RIGHT = pts([
  [-8, 65, 4],
  [48, 65, 5],
  [48, 128, 5],
  [-8, 128, 4],
]);
const NOTEBOOK_SPINE = linePath([
  [-8, 64, 4],
  [-8, 129, 4],
]);
// Left page: Linked List [A] -> [B] -> [C] + Striver A2Z lines
const LINKED_LIST_ARROWS = [
  linePath([
    [-54, 78, 5],
    [-18, 78, 4.5],
  ]),
  linePath([
    [-54, 108, 5],
    [-22, 108, 4.5],
  ]),
  linePath([
    [-54, 118, 5],
    [-28, 118, 4.5],
  ]),
];
const LINKED_LIST_NODES = [
  pts([
    [-56, 74, 5],
    [-46, 74, 5],
    [-46, 82, 5],
    [-56, 82, 5],
  ]),
  pts([
    [-40, 74, 5],
    [-30, 74, 5],
    [-30, 82, 5],
    [-40, 82, 5],
  ]),
  pts([
    [-24, 74, 5],
    [-14, 74, 5],
    [-14, 82, 5],
    [-24, 82, 5],
  ]),
];
// Right page: Binary Tree nodes & edges
const TREE_EDGES = [
  linePath([
    [20, 76, 4.5],
    [7, 94, 4.5],
  ]),
  linePath([
    [20, 76, 4.5],
    [33, 94, 4.5],
  ]),
  linePath([
    [7, 94, 4.5],
    [1, 114, 4.5],
  ]),
  linePath([
    [7, 94, 4.5],
    [14, 114, 4.5],
  ]),
  linePath([
    [33, 94, 4.5],
    [39, 114, 4.5],
  ]),
];
const TREE_NODES: Array<[number, number]> = [
  iso(20, 76, 4.5),
  iso(7, 94, 4.5),
  iso(33, 94, 4.5),
  iso(1, 114, 4.5),
  iso(14, 114, 4.5),
  iso(39, 114, 4.5),
];
// Architectural Pen next to notebook
const PEN_BODY = pts([
  [66, 68, 3],
  [71, 68, 3],
  [71, 122, 3],
  [66, 122, 3],
]);
const PEN_TIP = pts([
  [66, 122, 3],
  [71, 122, 3],
  [68.5, 132, 2],
]);
const PEN_CLIP = linePath([
  [72.5, 72, 4],
  [72.5, 90, 4],
]);

// --- 3. MINI F1 CAR MODEL (u in [115, 215], v in [-126, -72]) ---
const F1_PLINTH_TOP = pts([
  [115, -126, 4],
  [215, -126, 4],
  [215, -72, 4],
  [115, -72, 4],
]);
const F1_PLINTH_FRONT = pts([
  [115, -72, 4],
  [215, -72, 4],
  [215, -72, 0],
  [115, -72, 0],
]);
const F1_PLINTH_RIGHT = pts([
  [215, -126, 4],
  [215, -72, 4],
  [215, -72, 0],
  [215, -126, 0],
]);
const F1_FRONT_WING = pts([
  [192, -114, 6],
  [206, -114, 6],
  [206, -84, 6],
  [192, -84, 6],
]);
const F1_CHASSIS = pts([
  [128, -106, 8],
  [172, -109, 10],
  [202, -102, 7],
  [202, -96, 7],
  [172, -89, 10],
  [128, -92, 8],
]);
const F1_COCKPIT_HALO = pts([
  [154, -102, 13],
  [176, -101, 12],
  [176, -97, 12],
  [154, -96, 13],
]);
const F1_REAR_WING = pts([
  [124, -112, 16],
  [133, -112, 16],
  [133, -86, 16],
  [124, -86, 16],
]);
const F1_WHEELS: Array<[number, number]> = [
  iso(186, -113, 8),
  iso(186, -85, 8),
  iso(138, -114, 9),
  iso(138, -84, 9),
];
const [F1_CENTER_X, F1_CENTER_Y] = iso(165, -99, 10);

// --- 4. CHAI / COFFEE MUG (center around u=175, v=32) ---
const [MUG_COASTER_X, MUG_COASTER_Y] = iso(175, 32, 1);
const [MUG_BASE_X, MUG_BASE_Y] = iso(175, 32, 3);
const [MUG_TOP_X, MUG_TOP_Y] = iso(175, 32, 31);
const MUG_BODY_PATH = [
  `M${MUG_TOP_X - 18},${MUG_TOP_Y}`,
  `L${MUG_BASE_X - 16},${MUG_BASE_Y}`,
  `A16,9.5 0 0,0 ${MUG_BASE_X + 16},${MUG_BASE_Y}`,
  `L${MUG_TOP_X + 18},${MUG_TOP_Y}`,
  'Z',
].join(' ');
const MUG_HANDLE_PATH = [
  `M${MUG_TOP_X + 17},${MUG_TOP_Y + 6}`,
  `C${MUG_TOP_X + 29},${MUG_TOP_Y + 4} ${MUG_BASE_X + 27},${MUG_BASE_Y - 6} ${MUG_BASE_X + 15},${MUG_BASE_Y - 7}`,
].join(' ');

// --- 5. HEADPHONES (left side around u in [-205, -145], v in [30, 92]) ---
const [HP_L_X, HP_L_Y] = iso(-186, 44, 5);
const [HP_R_X, HP_R_Y] = iso(-154, 78, 5);
const [HP_ARC_X, HP_ARC_Y] = iso(-198, 72, 26);
const HP_HEADBAND_OUTER = `M${HP_L_X - 6},${HP_L_Y - 2} C${HP_ARC_X - 18},${HP_ARC_Y - 12} ${HP_ARC_X - 10},${HP_ARC_Y + 26} ${HP_R_X - 4},${HP_R_Y - 4}`;
const HP_HEADBAND_INNER = `M${HP_L_X - 1},${HP_L_Y + 1} C${HP_ARC_X - 11},${HP_ARC_Y - 6} ${HP_ARC_X - 5},${HP_ARC_Y + 21} ${HP_R_X + 1},${HP_R_Y - 1}`;
const [HP_CENTER_X, HP_CENTER_Y] = iso(-174, 62, 12);

export function MyDeskSection({ onTick }: MyDeskSectionProps) {
  const [mode, setMode] = useState<DeskModeId>('daylight');
  const [hoveredItem, setHoveredItem] = useState<DeskItemId | null>(null);
  const [selectedItem, setSelectedItem] = useState<DeskItemId | null>(null);

  const activeItemId = hoveredItem ?? selectedItem;
  const activeSpec = DESK_ITEMS.find((item) => item.id === activeItemId) ?? null;
  const activeModeSpec = DESK_MODES.find((m) => m.id === mode) ?? DESK_MODES[0];

  const isNightMode = mode === 'night-ship';
  const isDsaMode = mode === 'dsa-grind';
  const isRaceMode = mode === 'race-weekend';

  const getItemStateClass = (id: DeskItemId) => {
    const isActive = activeItemId === id;
    const isDsaSpot = isDsaMode && (id === 'laptop' || id === 'notebook');
    const isRaceSpot = isRaceMode && (id === 'f1-car' || id === 'headphones');
    const isDimmed =
      (isDsaMode && !isDsaSpot && !isActive) ||
      (isRaceMode && !isRaceSpot && !isActive);

    return [
      'desk-item',
      isActive ? 'desk-item--active' : '',
      isDsaSpot ? 'desk-item--dsa-spot' : '',
      isRaceSpot ? 'desk-item--race-spot' : '',
      isDimmed ? 'desk-item--dimmed' : '',
    ]
      .filter(Boolean)
      .join(' ');
  };

  const handleItemHover = (id: DeskItemId | null) => {
    setHoveredItem(id);
    if (id) onTick(660);
  };

  const handleItemToggle = (id: DeskItemId) => {
    setSelectedItem((prev) => (prev === id ? null : id));
    onTick(760);
  };

  const handleItemKeyDown = (e: KeyboardEvent<SVGGElement>, id: DeskItemId) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleItemToggle(id);
    }
  };

  const handleModeChange = (nextMode: DeskModeId) => {
    setMode(nextMode);
    onTick(nextMode === 'night-ship' ? 440 : 620);
  };

  const makeItemBindings = (id: DeskItemId, label: string) => ({
    className: getItemStateClass(id),
    role: 'button' as const,
    tabIndex: 0,
    'aria-label': `Inspect ${label}`,
    'aria-pressed': activeItemId === id,
    onMouseEnter: () => handleItemHover(id),
    onMouseLeave: () => handleItemHover(null),
    onFocus: () => setHoveredItem(id),
    onBlur: () => setHoveredItem(null),
    onClick: (e: React.MouseEvent<SVGGElement>) => {
      e.stopPropagation();
      handleItemToggle(id);
    },
    onKeyDown: (e: KeyboardEvent<SVGGElement>) => handleItemKeyDown(e, id),
  });

  return (
    <section
      id="deskSec"
      className="mt-20 mb-20"
      aria-labelledby="deskHeading"
    >
      {/* Header matching architectural aesthetic */}
      <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-mono text-[11px] font-semibold tracking-[0.22em] text-blue-600 uppercase dark:text-blue-400">
            INSIDE THE WORKSPACE
          </p>
          <h2
            id="deskHeading"
            className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white"
          >
            Built in Berhampur. Shipped from this desk.
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400 sm:text-[15px]">
            Hover over any item to inspect my setup, or toggle a mode below.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 self-start rounded-full border border-slate-200/80 bg-white/80 px-3 py-1.5 font-mono text-[11px] font-medium text-slate-600 shadow-xs backdrop-blur-md dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
          <span
            className={`h-2 w-2 rounded-full ${
              isNightMode
                ? 'bg-blue-400 shadow-[0_0_8px_#38BDF8]'
                : isRaceMode
                  ? 'bg-red-500 animate-pulse'
                  : 'bg-blue-600'
            }`}
            aria-hidden="true"
          />
          <span>{activeModeSpec.caption}</span>
        </div>
      </div>

      {/* Isometric Stage Container */}
      <div
        className={`desk-stage ${isNightMode ? 'desk-stage--night' : 'desk-stage--day'} ${
          isDsaMode ? 'desk-stage--dsa' : ''
        } ${isRaceMode ? 'desk-stage--race' : ''}`}
        onClick={() => setSelectedItem(null)}
      >
        {/* Subtle night-mode radial blue glow behind laptop */}
        <div className="desk-night-ambient" aria-hidden="true" />

        <div className="relative w-full">
          <svg
            viewBox="0 0 920 500"
            className="block h-auto w-full select-none overflow-visible"
            role="img"
            aria-label="Isometric illustration of Dibyansu's desk workspace with Laptop, Notebook, Mini F1 Car, Chai Mug, and Headphones"
          >
            <defs>
              <radialGradient id="deskNightGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.42" />
                <stop offset="48%" stopColor="#2563EB" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
              </radialGradient>
              <filter id="deskSoftShadow" x="-15%" y="-15%" width="130%" height="140%">
                <feDropShadow
                  dx="0"
                  dy="8"
                  stdDeviation="6"
                  floodColor={isNightMode ? '#000000' : '#0f172a'}
                  floodOpacity={isNightMode ? '0.45' : '0.09'}
                />
              </filter>
            </defs>

            {/* Desk Mat Base */}
            <g className="desk-mat" filter="url(#deskSoftShadow)">
              <polygon points={DESK_MAT_EDGE_LEFT} className="desk-mat-bevel-left" />
              <polygon points={DESK_MAT_EDGE_RIGHT} className="desk-mat-bevel-right" />
              <polygon points={DESK_MAT_TOP} className="desk-mat-surface" />
              <polygon
                points={MAT_INSET_BORDER}
                className="desk-mat-hairline"
                strokeDasharray="4 4"
              />
            </g>

            {/* Night-mode screen spill onto mat */}
            {isNightMode && (
              <ellipse
                cx={SCREEN_GLOW_X}
                cy={SCREEN_GLOW_Y + 46}
                rx="175"
                ry="105"
                fill="url(#deskNightGlow)"
                className="pointer-events-none transition-opacity duration-500"
              />
            )}

            {/* DSA Mode subtle problem-solving connector arc */}
            {isDsaMode && (
              <path
                d={DSA_FLOW_PATH}
                className="desk-dsa-connector pointer-events-none"
                fill="none"
              />
            )}

            {/* 5. HEADPHONES (Left Side) */}
            <g {...makeItemBindings('headphones', 'Headphones')}>
              {isRaceMode && (
                <ellipse
                  cx={HP_CENTER_X}
                  cy={HP_CENTER_Y}
                  rx="48"
                  ry="28"
                  className="desk-race-pulse-blue pointer-events-none"
                />
              )}
              <ellipse cx={HP_L_X} cy={HP_L_Y + 4} rx="22" ry="13" className="desk-item-shadow" />
              <ellipse cx={HP_R_X} cy={HP_R_Y + 4} rx="22" ry="13" className="desk-item-shadow" />
              {/* Left & Right Earcups */}
              <ellipse cx={HP_L_X} cy={HP_L_Y} rx="21" ry="12" className="desk-surface" />
              <ellipse cx={HP_L_X} cy={HP_L_Y - 5} rx="20" ry="11.5" className="desk-surface-top" />
              <ellipse cx={HP_L_X} cy={HP_L_Y - 5} rx="11" ry="6.2" className="desk-detail-fill" />

              <ellipse cx={HP_R_X} cy={HP_R_Y} rx="21" ry="12" className="desk-surface" />
              <ellipse cx={HP_R_X} cy={HP_R_Y - 5} rx="20" ry="11.5" className="desk-surface-top" />
              <ellipse cx={HP_R_X} cy={HP_R_Y - 5} rx="11" ry="6.2" className="desk-detail-fill" />

              {/* Headband Arch */}
              <path d={HP_HEADBAND_OUTER} className="desk-stroke-thick" fill="none" />
              <path d={HP_HEADBAND_INNER} className="desk-stroke-thin" fill="none" />
            </g>

            {/* 3. MINI F1 CAR MODEL (Top Corner) */}
            <g {...makeItemBindings('f1-car', 'Mini F1 Car Model')}>
              {isRaceMode && (
                <>
                  <ellipse
                    cx={F1_CENTER_X}
                    cy={F1_CENTER_Y + 8}
                    rx="66"
                    ry="34"
                    className="desk-race-pulse-red pointer-events-none"
                  />
                  <ellipse
                    cx={F1_CENTER_X}
                    cy={F1_CENTER_Y + 8}
                    rx="52"
                    ry="26"
                    className="desk-race-pulse-blue pointer-events-none"
                  />
                </>
              )}
              {/* Collector Display Plinth */}
              <polygon points={F1_PLINTH_FRONT} className="desk-surface-edge" />
              <polygon points={F1_PLINTH_RIGHT} className="desk-surface-side" />
              <polygon points={F1_PLINTH_TOP} className="desk-surface-top" />

              {/* Wheels */}
              {F1_WHEELS.map(([wx, wy], i) => (
                <g key={i}>
                  <ellipse cx={wx} cy={wy + 2} rx="9.5" ry="5.5" className="desk-dark-fill" />
                  <ellipse cx={wx} cy={wy} rx="9" ry="5" className="desk-surface" />
                  <ellipse cx={wx} cy={wy} rx="3.8" ry="2.2" className="desk-accent-stroke" />
                </g>
              ))}

              {/* Front Wing, Chassis, Halo, Rear Wing */}
              <polygon points={F1_FRONT_WING} className="desk-surface-top" />
              <polygon points={F1_CHASSIS} className="desk-surface-top" />
              <polygon points={F1_COCKPIT_HALO} className="desk-detail-fill" />
              <polygon points={F1_REAR_WING} className="desk-accent-fill" />
            </g>

            {/* 1. LAPTOP (Centerpiece — VS Code + PowerShell) */}
            <g {...makeItemBindings('laptop', 'Laptop')}>
              <polygon points={LAPTOP_SHADOW} className="desk-item-shadow" />
              {/* Lower Deck */}
              <polygon points={LAPTOP_BASE_FRONT} className="desk-surface-edge" />
              <polygon points={LAPTOP_BASE_RIGHT} className="desk-surface-side" />
              <polygon points={LAPTOP_BASE_TOP} className="desk-surface-top" />
              <polygon points={LAPTOP_KEYWELL} className="desk-detail-fill" />
              {LAPTOP_KEY_ROWS.map((d, i) => (
                <path key={i} d={d} className="desk-stroke-hairline" fill="none" />
              ))}
              <polygon points={LAPTOP_TRACKPAD} className="desk-stroke-box" />

              {/* Hinged Display */}
              <polygon points={LAPTOP_LID_THICKNESS} className="desk-surface-side" />
              <polygon points={LAPTOP_LID_TOP} className="desk-surface-top" />
              <polygon points={LAPTOP_LID_SHELL} className="desk-surface-top" />

              {/* Screen Surface: VS Code + PowerShell */}
              <polygon points={LAPTOP_SCREEN} className="desk-screen-bg" />
              <polygon points={LAPTOP_SIDEBAR} className="desk-screen-sidebar" />
              <polygon points={LAPTOP_TERMINAL} className="desk-screen-terminal" />
              {LAPTOP_CODE_LINES.map((d, i) => (
                <path
                  key={i}
                  d={d}
                  className={i === 0 ? 'desk-code-accent' : 'desk-code-line'}
                  fill="none"
                />
              ))}
              {LAPTOP_TERM_LINES.map((d, i) => (
                <path
                  key={i}
                  d={d}
                  className={i === 0 ? 'desk-term-accent' : 'desk-code-line'}
                  fill="none"
                />
              ))}
              {/* Active subtle screen beacon dot */}
              <circle
                cx={iso(-62, -91, 86)[0]}
                cy={iso(-62, -91, 86)[1]}
                r="2.2"
                className="desk-screen-led"
              />
            </g>

            {/* 4. CHAI / COFFEE MUG (Right of Laptop with CSS Steam) */}
            <g {...makeItemBindings('mug', 'Chai / Coffee Mug')}>
              <ellipse cx={MUG_COASTER_X} cy={MUG_COASTER_Y + 2} rx="24" ry="13.5" className="desk-item-shadow" />
              <ellipse cx={MUG_COASTER_X} cy={MUG_COASTER_Y} rx="23" ry="13" className="desk-detail-fill" />
              {/* Handle */}
              <path d={MUG_HANDLE_PATH} className="desk-stroke-thick" fill="none" />
              {/* Ceramic Cylinder */}
              <path d={MUG_BODY_PATH} className="desk-surface" />
              <ellipse cx={MUG_TOP_X} cy={MUG_TOP_Y} rx="18" ry="10" className="desk-surface-top" />
              <ellipse cx={MUG_TOP_X} cy={MUG_TOP_Y + 1} rx="14" ry="7.4" className="desk-chai-fill" />
              {/* Rising CSS Steam Wisps */}
              <g className="pointer-events-none" aria-hidden="true">
                <path
                  d={`M${MUG_TOP_X - 6},${MUG_TOP_Y - 5} q-4,-8 1,-15 t-1,-14`}
                  className="desk-steam-path desk-steam-1"
                  fill="none"
                />
                <path
                  d={`M${MUG_TOP_X + 3},${MUG_TOP_Y - 6} q4,-7 -1,-14 t2,-13`}
                  className="desk-steam-path desk-steam-2"
                  fill="none"
                />
              </g>
            </g>

            {/* 2. OPEN NOTEBOOK & PEN (Foreground — Linked List & Binary Tree) */}
            <g {...makeItemBindings('notebook', 'Open Notebook & Pen')}>
              <polygon points={NOTEBOOK_SHADOW} className="desk-item-shadow" />
              <polygon points={NOTEBOOK_COVER_LEFT} className="desk-surface-edge" />
              <polygon points={NOTEBOOK_COVER_RIGHT} className="desk-surface-edge" />
              <polygon points={NOTEBOOK_PAGE_LEFT} className="desk-surface-top" />
              <polygon points={NOTEBOOK_PAGE_RIGHT} className="desk-surface-top" />
              <path d={NOTEBOOK_SPINE} className="desk-stroke-hairline" fill="none" />

              {/* Linked List & DSA notes (Left Page) */}
              {LINKED_LIST_ARROWS.map((d, i) => (
                <path key={i} d={d} className="desk-sketch-line" fill="none" />
              ))}
              {LINKED_LIST_NODES.map((poly, i) => (
                <polygon key={i} points={poly} className="desk-sketch-node" />
              ))}

              {/* Binary Tree (Right Page) */}
              {TREE_EDGES.map((d, i) => (
                <path key={i} d={d} className="desk-sketch-line" fill="none" />
              ))}
              {TREE_NODES.map(([nx, ny], i) => (
                <circle key={i} cx={nx} cy={ny} r="3.4" className="desk-sketch-circle" />
              ))}

              {/* Architectural Pen */}
              <polygon points={PEN_BODY} className="desk-surface" />
              <polygon points={PEN_TIP} className="desk-accent-fill" />
              <path d={PEN_CLIP} className="desk-stroke-hairline" fill="none" />
            </g>
          </svg>

          {/* Desktop Floating Telemetry Tooltip Card (md+ screens) */}
          {activeSpec && (
            <div
              role="status"
              aria-live="polite"
              className="desk-tooltip hidden md:block"
              style={
                {
                  left: `${activeSpec.tooltipAnchor.leftPct}%`,
                  top: `${activeSpec.tooltipAnchor.topPct}%`,
                } as CSSProperties
              }
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10.5px] font-semibold tracking-wider text-blue-600 uppercase dark:text-blue-400">
                  {activeSpec.tag}
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-blue-600" aria-hidden="true" />
              </div>
              <p className="mt-1 font-display text-sm font-bold text-slate-900 dark:text-white">
                {activeSpec.title}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {activeSpec.description}
              </p>
            </div>
          )}
        </div>

        {/* Mobile Non-Clipped Telemetry Bar (< 768px) */}
        <div
          className="desk-mobile-bar md:hidden"
          role="status"
          aria-live="polite"
          onClick={(e) => e.stopPropagation()}
        >
          {activeSpec ? (
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-bold">
                  {activeSpec.title}
                </span>
                <span className="font-mono text-[10px] font-semibold tracking-wider text-blue-500 uppercase">
                  {activeSpec.tag}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed opacity-85">
                {activeSpec.description}
              </p>
            </div>
          ) : (
            <p className="text-center font-mono text-[11px] opacity-75">
              Tap any object on the desk above to inspect specs.
            </p>
          )}
        </div>

        {/* Quick Mobile Item Tap Chips (tiny helper on touch screens) */}
        <div
          className="mt-3 flex flex-wrap items-center justify-center gap-1.5 md:hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {DESK_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleItemToggle(item.id)}
              aria-pressed={activeItemId === item.id}
              className={`rounded-full px-2.5 py-1 font-mono text-[10.5px] transition-colors ${
                activeItemId === item.id
                  ? 'bg-blue-600 text-white'
                  : isNightMode
                    ? 'bg-white/10 text-slate-300 hover:bg-white/15'
                    : 'bg-slate-900/5 text-slate-600 hover:bg-slate-900/10'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Pill Bar: 4 Interactive Desk Modes */}
      <div
        className="mt-5 flex flex-wrap items-center justify-center gap-2"
        role="tablist"
        aria-label="Desk workspace modes"
      >
        {DESK_MODES.map((m) => {
          const isCurrent = mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              onClick={() => handleModeChange(m.id)}
              className={`desk-mode-pill ${isCurrent ? 'desk-mode-pill--active' : ''}`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full transition-colors ${
                  isCurrent ? 'bg-blue-500' : 'bg-slate-400/50'
                }`}
                aria-hidden="true"
              />
              <span>{m.label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
