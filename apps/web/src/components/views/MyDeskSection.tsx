'use client';

import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react';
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

// Full-width perspective wooden desk surface + thick solid wood front lip inside 920x475
const WOOD_TABLE_TOP = '0,66 920,66 920,454 0,454';
const WOOD_TABLE_FRONT_EDGE = '0,454 920,454 920,475 0,475';

// Centered architectural felt desk mat resting on top of the wooden tabletop
const DESK_MAT_TOP = '118,104 802,104 866,438 54,438';
const DESK_MAT_FRONT_BEVEL = '54,438 866,438 866,447 54,447';
const DESK_MAT_STITCH = '128,113 792,113 850,428 70,428';
const DESK_MAT_AMBIENT_SHADOW = '48,444 872,444 872,456 48,456';

// Subtle upward blueprint curve connecting centered Notebook spiral/BST to Laptop in DSA Grind mode
const DSA_FLOW_PATH = 'M460,316 Q504,255 460,212';

interface RenderedAssetBox {
  id: DeskItemId;
  label: string;
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
  shadow: {
    cx: number;
    cy: number;
    rx: number;
    ry: number;
    rotate: number;
  };
  aura: {
    cx: number;
    cy: number;
    rx: number;
    ry: number;
    rotate: number;
  };
}

// Aligned viewer-facing POV layout:
// Center axis (x=460): Front-facing Laptop + Open Notebook (spiral spine locked on x=460)
// Left wing: Sony WH-1000XM5 Headphones
// Right wing: #16 Ferrari F1-75 (top-right) & Artisanal Chai Mug aligned below it
const DESK_ASSETS: readonly RenderedAssetBox[] = [
  {
    id: 'laptop',
    label: 'Laptop',
    src: '/images/desk/laptop.png',
    x: 346,
    y: 20,
    width: 228,
    height: 260,
    shadow: { cx: 460, cy: 232, rx: 112, ry: 44, rotate: 0 },
    aura: { cx: 460, cy: 226, rx: 122, ry: 50, rotate: 0 },
  },
  {
    id: 'f1-car',
    label: 'Ferrari F1-75 Model',
    src: '/images/desk/ferrari-f1-75.png',
    x: 584,
    y: 134,
    width: 194,
    height: 121,
    shadow: { cx: 680, cy: 208, rx: 82, ry: 27, rotate: -14 },
    aura: { cx: 680, cy: 204, rx: 94, ry: 35, rotate: -14 },
  },
  {
    id: 'headphones',
    label: 'Studio Headphones',
    src: '/images/desk/headphones.png',
    x: 134,
    y: 186,
    width: 166,
    height: 141,
    shadow: { cx: 222, cy: 268, rx: 70, ry: 40, rotate: -10 },
    aura: { cx: 222, cy: 262, rx: 82, ry: 46, rotate: -10 },
  },
  {
    id: 'mug',
    label: 'Chai / Coffee Mug',
    src: '/images/desk/mug.png',
    x: 634,
    y: 274,
    width: 104,
    height: 105,
    shadow: { cx: 684, cy: 356, rx: 44, ry: 18, rotate: 0 },
    aura: { cx: 684, cy: 350, rx: 52, ry: 23, rotate: 0 },
  },
  {
    id: 'notebook',
    label: 'Open Notebook & Pen',
    src: '/images/desk/notebook.png',
    x: 358,
    y: 294,
    width: 224,
    height: 134,
    shadow: { cx: 468, cy: 368, rx: 108, ry: 44, rotate: 0 },
    aura: { cx: 468, cy: 362, rx: 120, ry: 52, rotate: 0 },
  },
];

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
      id === 'laptop' ? 'desk-item--laptop' : '',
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

  const renderAssetItem = (asset: RenderedAssetBox) => {
    const isActive = activeItemId === asset.id;
    const isRaceFerrari = isRaceMode && asset.id === 'f1-car';
    const isRaceHeadphones = isRaceMode && asset.id === 'headphones';
    const isDsaSpot = isDsaMode && (asset.id === 'laptop' || asset.id === 'notebook');

    return (
      <g
        key={asset.id}
        className={getItemStateClass(asset.id)}
        role="button"
        tabIndex={0}
        aria-label={`Inspect ${asset.label}`}
        aria-pressed={isActive}
        onMouseEnter={() => handleItemHover(asset.id)}
        onMouseLeave={() => handleItemHover(null)}
        onFocus={() => setHoveredItem(asset.id)}
        onBlur={() => setHoveredItem(null)}
        onClick={(e: MouseEvent<SVGGElement>) => {
          e.stopPropagation();
          handleItemToggle(asset.id);
        }}
        onKeyDown={(e: KeyboardEvent<SVGGElement>) => handleItemKeyDown(e, asset.id)}
      >
        <g className="desk-item-ground-shadow" pointerEvents="none">
          <ellipse
            cx={asset.shadow.cx}
            cy={asset.shadow.cy}
            rx={asset.shadow.rx}
            ry={asset.shadow.ry}
            transform={`rotate(${asset.shadow.rotate} ${asset.shadow.cx} ${asset.shadow.cy})`}
            fill={isNightMode ? 'rgba(0, 0, 0, 0.72)' : 'rgba(15, 23, 42, 0.22)'}
            filter="url(#deskContactShadow)"
          />
          <ellipse
            cx={asset.shadow.cx}
            cy={asset.shadow.cy + 3}
            rx={asset.shadow.rx * 0.76}
            ry={asset.shadow.ry * 0.72}
            transform={`rotate(${asset.shadow.rotate} ${asset.shadow.cx} ${asset.shadow.cy + 3})`}
            fill={isNightMode ? 'rgba(0, 0, 0, 0.85)' : 'rgba(15, 23, 42, 0.24)'}
            filter="url(#deskTightShadow)"
          />
        </g>

        {(isActive || isDsaSpot || isRaceFerrari || isRaceHeadphones) && (
          <g
            transform={`rotate(${asset.aura.rotate} ${asset.aura.cx} ${asset.aura.cy})`}
            pointerEvents="none"
          >
            {isRaceFerrari ? (
              <>
                <ellipse
                  cx={asset.aura.cx}
                  cy={asset.aura.cy}
                  rx={asset.aura.rx * 1.06}
                  ry={asset.aura.ry * 1.06}
                  className="desk-race-pulse-ferrari"
                />
                <ellipse
                  cx={asset.aura.cx}
                  cy={asset.aura.cy}
                  rx={asset.aura.rx * 0.88}
                  ry={asset.aura.ry * 0.88}
                  className="desk-race-pulse-blue"
                />
              </>
            ) : isRaceHeadphones ? (
              <>
                <ellipse
                  cx={asset.aura.cx}
                  cy={asset.aura.cy}
                  rx={asset.aura.rx * 1.04}
                  ry={asset.aura.ry * 1.04}
                  className="desk-race-pulse-blue"
                />
                <ellipse
                  cx={asset.aura.cx}
                  cy={asset.aura.cy}
                  rx={asset.aura.rx * 0.84}
                  ry={asset.aura.ry * 0.84}
                  className="desk-race-pulse-ferrari"
                />
              </>
            ) : (
              <ellipse
                cx={asset.aura.cx}
                cy={asset.aura.cy}
                rx={asset.aura.rx}
                ry={asset.aura.ry}
                className="desk-focus-ring"
              />
            )}
          </g>
        )}

        <g className="desk-item-body">
          <image
            href={asset.src}
            x={asset.x}
            y={asset.y}
            width={asset.width}
            height={asset.height}
            preserveAspectRatio="xMidYMid meet"
            className="desk-asset-img"
          />

          {asset.id === 'mug' && (
            <g filter="url(#deskSteamBlur)" pointerEvents="none" aria-hidden="true">
              <path
                d="M674,290 q-5,-12 2,-22 t-2,-20"
                className="desk-steam-path desk-steam-1"
                fill="none"
              />
              <path
                d="M686,288 q6,-11 -2,-21 t3,-19"
                className="desk-steam-path desk-steam-2"
                fill="none"
              />
            </g>
          )}
        </g>
      </g>
    );
  };

  return (
    <section
      id="deskSec"
      className="desk-section"
      aria-labelledby="deskHeading"
    >
      <div className="desk-header">
        <div>
          <p className="desk-eyebrow">INSIDE THE WORKSPACE</p>
          <h2 id="deskHeading" className="desk-title">
            Built in Berhampur. Shipped from this desk.
          </h2>
          <p className="desk-subtitle">
            Hover over any item to inspect my setup, or toggle a mode below.
          </p>
        </div>

        <div className="desk-status-badge">
          <span
            className={`desk-status-dot ${
              isNightMode
                ? 'desk-status-dot--night'
                : isRaceMode
                  ? 'desk-status-dot--race'
                  : 'desk-status-dot--day'
            }`}
            aria-hidden="true"
          />
          <span>{activeModeSpec.caption}</span>
        </div>
      </div>

      {/* Horizontal Perspective Wooden Table Stage */}
      <div
        className={`desk-stage ${isNightMode ? 'desk-stage--night' : 'desk-stage--day'} ${
          isDsaMode ? 'desk-stage--dsa' : ''
        } ${isRaceMode ? 'desk-stage--race' : ''}`}
        onClick={() => setSelectedItem(null)}
      >
        <div className="desk-night-ambient" aria-hidden="true" />

        <div className="desk-canvas-wrap">
          <svg
            viewBox="0 0 920 475"
            className="desk-svg"
            role="img"
            aria-label="Viewer-facing warm wooden desk setup with front-facing laptop, open engineering notebook in front, Ferrari F1-75 and chai mug on the right, and headphones on the left"
          >
            <defs>
              {/* Warm Oak / Walnut Wooden Desk Tabletop Gradients */}
              <linearGradient id="woodDayGrad" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#cca177" />
                <stop offset="48%" stopColor="#bc8c5e" />
                <stop offset="100%" stopColor="#a77549" />
              </linearGradient>
              <linearGradient id="woodDayFrontLip" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#855832" />
                <stop offset="100%" stopColor="#653f20" />
              </linearGradient>
              <linearGradient id="woodNightGrad" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#2c1e15" />
                <stop offset="55%" stopColor="#21160f" />
                <stop offset="100%" stopColor="#160f0a" />
              </linearGradient>
              <linearGradient id="woodNightFrontLip" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#150d08" />
                <stop offset="100%" stopColor="#090604" />
              </linearGradient>

              {/* Soft overhead wood studio sheen */}
              <radialGradient id="woodStudioSheen" cx="50%" cy="46%" r="58%">
                <stop offset="0%" stopColor="#fff4e6" stopOpacity={isNightMode ? '0.04' : '0.26'} />
                <stop offset="70%" stopColor="#f3d9b8" stopOpacity={isNightMode ? '0.01' : '0.08'} />
                <stop offset="100%" stopColor="#5e3b1e" stopOpacity="0.16" />
              </radialGradient>

              {/* Procedural fine anisotropic horizontal walnut wood grain pattern */}
              <pattern id="woodGrainPattern" width="320" height="72" patternUnits="userSpaceOnUse">
                <path
                  d="M0,12 Q80,9 160,13 T320,11 M0,29 Q95,33 185,27 T320,30 M0,48 Q70,45 150,50 T320,47 M0,64 Q110,67 210,62 T320,65"
                  fill="none"
                  stroke={isNightMode ? 'rgba(0,0,0,0.28)' : 'rgba(92,51,18,0.13)'}
                  strokeWidth="1.2"
                />
                <path
                  d="M0,20 Q60,22 140,19 T320,21 M0,39 Q120,36 220,41 T320,38 M0,56 Q90,59 190,54 T320,57"
                  fill="none"
                  stroke={isNightMode ? 'rgba(255,220,185,0.04)' : 'rgba(255,244,225,0.16)'}
                  strokeWidth="0.9"
                />
              </pattern>

              {/* Desk Mat Gradients */}
              <linearGradient id="deskMatDayGrad" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="68%" stopColor="#f8fafc" />
                <stop offset="100%" stopColor="#edf2f7" />
              </linearGradient>
              <linearGradient id="deskMatNightGrad" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#162036" />
                <stop offset="60%" stopColor="#0f172a" />
                <stop offset="100%" stopColor="#090e1a" />
              </linearGradient>

              <radialGradient id="deskNightScreenSpill" cx="50%" cy="38%" r="54%">
                <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.48" />
                <stop offset="44%" stopColor="#2563EB" stopOpacity="0.22" />
                <stop offset="76%" stopColor="#1D4ED8" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0" />
              </radialGradient>

              <clipPath id="woodTopClip">
                <polygon points={WOOD_TABLE_TOP} />
              </clipPath>

              <filter id="deskMatShadow" x="-15%" y="-30%" width="130%" height="200%">
                <feGaussianBlur stdDeviation="8" />
              </filter>
              <filter id="deskContactShadow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="7" />
              </filter>
              <filter id="deskTightShadow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2.8" />
              </filter>
              <filter id="deskSteamBlur" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="1.4" />
              </filter>
            </defs>

            {/* Realistic Warm Wooden Tabletop Surface + Beveled Front Wood Lip */}
            <g className="desk-wood-table" pointerEvents="none">
              <polygon
                points={WOOD_TABLE_TOP}
                fill={isNightMode ? 'url(#woodNightGrad)' : 'url(#woodDayGrad)'}
                className="desk-wood-surface"
              />
              <g clipPath="url(#woodTopClip)">
                <rect x="0" y="64" width="920" height="392" fill="url(#woodGrainPattern)" />
                <rect x="0" y="64" width="920" height="392" fill="url(#woodStudioSheen)" />
                {/* Subtle organic plank join lines matching perspective depth */}
                <line
                  x1="34"
                  y1="176"
                  x2="886"
                  y2="176"
                  stroke={isNightMode ? 'rgba(0,0,0,0.22)' : 'rgba(92,51,18,0.1)'}
                  strokeWidth="1"
                />
                <line
                  x1="18"
                  y1="306"
                  x2="902"
                  y2="306"
                  stroke={isNightMode ? 'rgba(0,0,0,0.24)' : 'rgba(92,51,18,0.11)'}
                  strokeWidth="1"
                />
              </g>
              <polygon
                points={WOOD_TABLE_FRONT_EDGE}
                fill={isNightMode ? 'url(#woodNightFrontLip)' : 'url(#woodDayFrontLip)'}
              />
              <line
                x1="0"
                y1="454"
                x2="920"
                y2="454"
                stroke={isNightMode ? 'rgba(255,255,255,0.08)' : 'rgba(255,244,225,0.45)'}
                strokeWidth="1.2"
              />
            </g>

            {/* Soft drop shadow cast by Desk Mat onto Wooden Table */}
            <polygon
              points={DESK_MAT_AMBIENT_SHADOW}
              fill={isNightMode ? 'rgba(0, 0, 0, 0.8)' : 'rgba(54, 28, 8, 0.28)'}
              filter="url(#deskMatShadow)"
              pointerEvents="none"
            />

            {/* Centered Architectural Desk Mat resting on Wood */}
            <g className="desk-mat" pointerEvents="none">
              <polygon points={DESK_MAT_FRONT_BEVEL} className="desk-mat-bevel-right" />
              <polygon
                points={DESK_MAT_TOP}
                fill={isNightMode ? 'url(#deskMatNightGrad)' : 'url(#deskMatDayGrad)'}
                className="desk-mat-surface-stroke"
              />
              <polygon
                points={DESK_MAT_STITCH}
                className="desk-mat-hairline"
                strokeDasharray="4 4"
              />
            </g>

            {isNightMode && (
              <ellipse
                cx="460"
                cy="275"
                rx="240"
                ry="145"
                fill="url(#deskNightScreenSpill)"
                pointerEvents="none"
              />
            )}

            {isDsaMode && (
              <path
                d={DSA_FLOW_PATH}
                className="desk-dsa-connector"
                fill="none"
                pointerEvents="none"
              />
            )}

            {DESK_ASSETS.map(renderAssetItem)}
          </svg>

          {activeSpec && (
            <div
              role="status"
              aria-live="polite"
              className="desk-tooltip"
              style={
                {
                  left: `${activeSpec.tooltipAnchor.leftPct}%`,
                  top: `${activeSpec.tooltipAnchor.topPct}%`,
                } as CSSProperties
              }
            >
              <div className="desk-tooltip-head">
                <span className="desk-tooltip-tag">{activeSpec.tag}</span>
                <span
                  className={`desk-tooltip-dot ${
                    activeSpec.id === 'f1-car' && isRaceMode
                      ? 'desk-tooltip-dot--race'
                      : ''
                  }`}
                  aria-hidden="true"
                />
              </div>
              <p className="desk-tooltip-title">{activeSpec.title}</p>
              <p className="desk-tooltip-desc">{activeSpec.description}</p>
            </div>
          )}
        </div>

        <div
          className="desk-mobile-bar"
          role="status"
          aria-live="polite"
          onClick={(e) => e.stopPropagation()}
        >
          {activeSpec ? (
            <div>
              <div className="desk-mobile-bar-head">
                <span className="desk-mobile-bar-title">{activeSpec.title}</span>
                <span className="desk-mobile-bar-tag">{activeSpec.tag}</span>
              </div>
              <p className="desk-mobile-bar-desc">{activeSpec.description}</p>
            </div>
          ) : (
            <p className="desk-mobile-bar-hint">
              Tap any object on the desk above to inspect specs.
            </p>
          )}
        </div>

        <div className="desk-mobile-chips" onClick={(e) => e.stopPropagation()}>
          {DESK_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleItemToggle(item.id)}
              aria-pressed={activeItemId === item.id}
              className={`desk-mobile-chip ${
                activeItemId === item.id ? 'desk-mobile-chip--active' : ''
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div
        className="desk-mode-bar"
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
                className={`desk-mode-dot ${
                  isCurrent
                    ? m.id === 'race-weekend'
                      ? 'desk-mode-dot--race'
                      : 'desk-mode-dot--active'
                    : ''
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
