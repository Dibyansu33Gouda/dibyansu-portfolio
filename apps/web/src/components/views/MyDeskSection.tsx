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

// Physical table surface geometry inside 920x475 stage
const WOOD_TABLE_TOP = '0,66 920,66 920,446 0,446';
const WOOD_TABLE_BEVEL_TOP = '0,446 920,446 920,449 0,449';
const WOOD_TABLE_FRONT_FACE = '0,449 920,449 920,464 0,464';
const WOOD_TABLE_UNDER_SHADOW = '0,464 920,464 920,475 0,475';

// Formula 1 Ferrari-inspired carbon-fiber desk mat on top of wooden desk
const DESK_MAT_TOP = '118,104 802,104 866,432 54,432';
const DESK_MAT_BEVEL_BOTTOM = '54,432 866,432 866,436 54,436';
const DESK_MAT_STITCH = '127,112 793,112 851,423 69,423';
const DESK_MAT_AO_PERIMETER = '116,105 804,105 869,436 52,436';
const DESK_MAT_CAST_SHADOW = '122,109 810,109 874,442 60,442';

// Subtle upward blueprint curve connecting centered Notebook spiral/BST to Laptop in DSA Grind mode
const DSA_FLOW_PATH = 'M460,316 Q504,255 460,212';

interface ShadowEllipse {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rotate: number;
}

interface RenderedAssetBox {
  id: DeskItemId;
  label: string;
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
  cast: ShadowEllipse;
  aura: ShadowEllipse;
  hotspot: { cx: number; cy: number };
}

const DESK_ASSETS: readonly RenderedAssetBox[] = [
  {
    id: 'laptop',
    label: 'Laptop',
    src: '/images/desk/laptop.webp',
    x: 346,
    y: 20,
    width: 228,
    height: 260,
    cast: { cx: 472, cy: 242, rx: 112, ry: 42, rotate: 0 },
    aura: { cx: 460, cy: 228, rx: 122, ry: 48, rotate: 0 },
    hotspot: { cx: 562, cy: 48 },
  },
  {
    id: 'f1-car',
    label: 'Ferrari F1-75 Model',
    src: '/images/desk/ferrari-f1-75.webp',
    x: 120,
    y: 196,
    width: 194,
    height: 121,
    cast: { cx: 227, cy: 281, rx: 86, ry: 29, rotate: -14 },
    aura: { cx: 216, cy: 266, rx: 94, ry: 35, rotate: -14 },
    hotspot: { cx: 134, cy: 212 },
  },
  {
    id: 'headphones',
    label: 'Studio Headphones',
    src: '/images/desk/headphones.webp',
    x: 598,
    y: 118,
    width: 166,
    height: 141,
    cast: { cx: 695, cy: 209, rx: 74, ry: 43, rotate: -10 },
    aura: { cx: 686, cy: 194, rx: 82, ry: 46, rotate: -10 },
    hotspot: { cx: 612, cy: 136 },
  },
  {
    id: 'mug',
    label: 'Chai / Coffee Mug',
    src: '/images/desk/mug.webp',
    x: 634,
    y: 274,
    width: 104,
    height: 105,
    cast: { cx: 694, cy: 364, rx: 47, ry: 20, rotate: 0 },
    aura: { cx: 684, cy: 350, rx: 52, ry: 23, rotate: 0 },
    hotspot: { cx: 644, cy: 288 },
  },
  {
    id: 'notebook',
    label: 'Open Notebook & Pen',
    src: '/images/desk/notebook.webp',
    x: 358,
    y: 294,
    width: 224,
    height: 134,
    cast: { cx: 479, cy: 382, rx: 110, ry: 46, rotate: 0 },
    aura: { cx: 468, cy: 362, rx: 120, ry: 52, rotate: 0 },
    hotspot: { cx: 368, cy: 310 },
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

  /** Tight pin-point ambient-occlusion contact patches matching each object's true ground footprint */
  const renderConformingAo = (id: DeskItemId) => {
    const aoFill = isNightMode ? 'rgba(0, 0, 0, 0.92)' : 'rgba(2, 6, 23, 0.84)';
    const aoSoft = isNightMode ? 'rgba(0, 0, 0, 0.82)' : 'rgba(2, 6, 23, 0.64)';

    switch (id) {
      case 'laptop':
        return (
          <g>
            {/* Full trapezoidal base plate occlusion */}
            <polygon
              points="370,150 550,150 564,277 356,277"
              fill={aoSoft}
              filter="url(#deskAoTightBlur)"
            />
            {/* Sharp dark front bevel contact line + rear rubber feet pads */}
            <line
              x1="357"
              y1="277"
              x2="563"
              y2="277"
              stroke={aoFill}
              strokeWidth="4.2"
              strokeLinecap="round"
              filter="url(#deskAoPinBlur)"
            />
            <ellipse cx="364" cy="276" rx="9" ry="3.5" fill={aoFill} />
            <ellipse cx="556" cy="276" rx="9" ry="3.5" fill={aoFill} />
          </g>
        );
      case 'f1-car':
        return (
          <g>
            {/* Grounded underfloor carbon plank & front wing occlusion */}
            <polygon
              points="132,294 182,309 280,262 262,246"
              fill={aoSoft}
              filter="url(#deskAoTightBlur)"
            />
            {/* 4 pinpoint Pirelli tire contact patches where rubber meets carbon mat */}
            <ellipse cx="150" cy="280" rx="13" ry="6" transform="rotate(-12 150 280)" fill={aoFill} filter="url(#deskAoPinBlur)" />
            <ellipse cx="188" cy="311" rx="15" ry="6.5" transform="rotate(-14 188 311)" fill={aoFill} filter="url(#deskAoPinBlur)" />
            <ellipse cx="258" cy="268" rx="13" ry="5.5" transform="rotate(-12 258 268)" fill={aoFill} filter="url(#deskAoPinBlur)" />
            <ellipse cx="294" cy="252" rx="14" ry="6" transform="rotate(-12 294 252)" fill={aoFill} filter="url(#deskAoPinBlur)" />
            {/* Front wing lowest skirt crease */}
            <line
              x1="131"
              y1="296"
              x2="170"
              y2="312"
              stroke={aoFill}
              strokeWidth="3.5"
              strokeLinecap="round"
              filter="url(#deskAoPinBlur)"
            />
          </g>
        );
      case 'headphones':
        return (
          <g>
            {/* Left & Right leather ear cushion compression contact patches */}
            <ellipse
              cx="672"
              cy="228"
              rx="32"
              ry="23"
              transform="rotate(-14 672 228)"
              fill={aoFill}
              filter="url(#deskAoTightBlur)"
            />
            <ellipse
              cx="727"
              cy="200"
              rx="29"
              ry="20"
              transform="rotate(10 727 200)"
              fill={aoFill}
              filter="url(#deskAoTightBlur)"
            />
            {/* Elevated headband arc subtle shadow on mat */}
            <path
              d="M622,188 Q629,136 710,136"
              stroke={aoSoft}
              strokeWidth="12"
              strokeLinecap="round"
              fill="none"
              filter="url(#deskCastShadowBlur)"
            />
          </g>
        );
      case 'notebook':
        return (
          <g>
            {/* Exact hardcover A5 footprint contact + tight bottom spine crease */}
            <polygon
              points="374,298 552,298 559,424 368,424"
              fill={aoSoft}
              filter="url(#deskAoTightBlur)"
            />
            <line
              x1="369"
              y1="424"
              x2="559"
              y2="424"
              stroke={aoFill}
              strokeWidth="4.5"
              strokeLinecap="round"
              filter="url(#deskAoPinBlur)"
            />
            {/* Dedicated tight diagonal AO & cast shadow under gunmetal rollerball pen */}
            <line
              x1="564"
              y1="331"
              x2="574"
              y2="394"
              stroke={aoFill}
              strokeWidth="5.5"
              strokeLinecap="round"
              filter="url(#deskAoPinBlur)"
            />
          </g>
        );
      case 'mug':
        return (
          <g>
            {/* Tight dark coaster rim contact occlusion */}
            <ellipse
              cx="685"
              cy="364"
              rx="39"
              ry="14"
              fill={aoFill}
              filter="url(#deskAoTightBlur)"
            />
          </g>
        );
    }
  };

  const renderAssetItem = (asset: RenderedAssetBox) => {
    const isActive = activeItemId === asset.id;
    const isRaceFerrari = isRaceMode && asset.id === 'f1-car';
    const isRaceHeadphones = isRaceMode && asset.id === 'headphones';
    const isDsaSpot = isDsaMode && (asset.id === 'laptop' || asset.id === 'notebook');
    const isDimmed =
      (isDsaMode && !isDsaSpot && !isActive) ||
      (isRaceMode && !(asset.id === 'f1-car' || asset.id === 'headphones') && !isActive);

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
        {/* Dual-layer Grounded Shadow: Directional Soft Bottom-Right Cast + Conforming Pin-Point AO Footprint */}
        <g pointerEvents="none">
          <g className="desk-shadow-cast">
            <ellipse
              cx={asset.cast.cx}
              cy={asset.cast.cy}
              rx={asset.cast.rx}
              ry={asset.cast.ry}
              transform={`rotate(${asset.cast.rotate} ${asset.cast.cx} ${asset.cast.cy})`}
              fill={isNightMode ? 'rgba(0, 0, 0, 0.78)' : 'rgba(2, 6, 23, 0.52)'}
              filter="url(#deskCastShadowBlur)"
            />
          </g>
          <g className="desk-shadow-ao">{renderConformingAo(asset.id)}</g>
        </g>

        {/* Grounded selection / Race / DSA aura ring on F1 mat */}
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

        {/* Photorealistic 3D PNG asset layer with smooth vertical hover lift */}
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

          {/* Livelier VS Code Display: brightened syntax accents, blinking cursor & status pill */}
          {asset.id === 'laptop' && (
            <g className="desk-laptop-live" pointerEvents="none" aria-hidden="true">
              <rect
                x="398"
                y="42"
                width="148"
                height="92"
                rx="4"
                fill={isNightMode ? 'rgba(56, 189, 248, 0.14)' : 'rgba(56, 189, 248, 0.06)'}
                filter="url(#deskScreenLuma)"
              />

              <line x1="414" y1="49" x2="462" y2="49" stroke="#38BDF8" strokeWidth="1.25" opacity="0.88" strokeLinecap="round" />
              <line x1="418" y1="56" x2="448" y2="56" stroke="#C084FC" strokeWidth="1.15" opacity="0.8" strokeLinecap="round" />
              <line x1="418" y1="63" x2="454" y2="63" stroke="#FBBF24" strokeWidth="1.2" opacity="0.85" strokeLinecap="round" />
              <line x1="422" y1="69" x2="472" y2="69" stroke="#34D399" strokeWidth="1.2" opacity="0.88" strokeLinecap="round" />

              <line x1="412" y1="108" x2="456" y2="108" stroke="#34D399" strokeWidth="1.25" opacity="0.9" strokeLinecap="round" />
              <rect x="460" y="104.5" width="3" height="6.2" rx="0.6" className="desk-term-cursor" />

              <rect
                x="371"
                y="136.5"
                width="178"
                height="10.5"
                rx="1.5"
                fill="rgba(15, 23, 42, 0.92)"
                stroke="rgba(56, 189, 248, 0.25)"
                strokeWidth="0.5"
              />
              <circle cx="379" cy="141.7" r="1.9" fill="#22C55E" className="desk-status-pulse-dot" />
              <text
                x="384"
                y="144"
                fontSize="5.4"
                fontWeight="700"
                fontFamily="ui-monospace, Consolas, monospace"
                fill="#E2E8F0"
                letterSpacing="0.2"
              >
                FastAPI :8000
              </text>
              <text
                x="544"
                y="144"
                textAnchor="end"
                fontSize="4.9"
                fontWeight="600"
                fontFamily="ui-monospace, Consolas, monospace"
                fill="#38BDF8"
              >
                Py 3.12 · UTF-8
              </text>
            </g>
          )}

          {/* Subtle CSS steam wisps rising above the chai crema */}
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

        {/* Subtle pulsing electric-blue discoverability hotspot dot */}
        <g
          className={`desk-hotspot ${isActive || isDimmed ? 'desk-hotspot--hidden' : ''}`}
          transform={`translate(${asset.hotspot.cx}, ${asset.hotspot.cy})`}
          pointerEvents="none"
          aria-hidden="true"
        >
          <circle cx="0" cy="0" r="8" className="desk-hotspot-ping" />
          <circle cx="0" cy="0" r="3.4" className="desk-hotspot-core" />
        </g>
      </g>
    );
  };

  return (
    <section
      id="deskSec"
      className="desk-section reveal-section"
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

      {/* Physical Studio Ash/Oak Wooden Desk Stage */}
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
            aria-label="Viewer-facing ash-oak desk with Scuderia Ferrari carbon-fiber Monza desk mat, active Space Black laptop wired via USB-C running FastAPI, open notebook, #16 Ferrari F1-75, chai mug, and headphones"
          >
            <defs>
              {/* Finely Textured Matte Ash / Natural Oak Wood Tabletop */}
              <linearGradient id="woodAshDayGrad" x1="15%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#d2c1ad" />
                <stop offset="50%" stopColor="#bea88e" />
                <stop offset="100%" stopColor="#a38b70" />
              </linearGradient>
              <linearGradient id="woodAshNightGrad" x1="15%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#26201b" />
                <stop offset="55%" stopColor="#1c1714" />
                <stop offset="100%" stopColor="#130f0d" />
              </linearGradient>

              <radialGradient id="woodDirectionalLight" cx="22%" cy="14%" r="82%">
                <stop offset="0%" stopColor="#fff9f0" stopOpacity={isNightMode ? '0.03' : '0.3'} />
                <stop offset="52%" stopColor="#f5e9da" stopOpacity={isNightMode ? '0.01' : '0.1'} />
                <stop offset="100%" stopColor="#291d12" stopOpacity={isNightMode ? '0.35' : '0.18'} />
              </radialGradient>

              <linearGradient id="woodWallCreaseGrad" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#1a120b" stopOpacity={isNightMode ? '0.68' : '0.32'} />
                <stop offset="40%" stopColor="#1a120b" stopOpacity={isNightMode ? '0.26' : '0.1'} />
                <stop offset="100%" stopColor="#1a120b" stopOpacity="0" />
              </linearGradient>

              <linearGradient id="woodBevelTopGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={isNightMode ? '#332b24' : '#e2d2be'} />
                <stop offset="55%" stopColor={isNightMode ? '#29221c' : '#cfb99e'} />
                <stop offset="100%" stopColor={isNightMode ? '#1e1914' : '#b2977a'} />
              </linearGradient>
              <linearGradient id="woodFrontFaceGrad" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor={isNightMode ? '#181410' : '#8e7459'} />
                <stop offset="100%" stopColor={isNightMode ? '#0d0a08' : '#6c543e'} />
              </linearGradient>
              <linearGradient id="woodUnderShadowGrad" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#090604" stopOpacity={isNightMode ? '0.88' : '0.45'} />
                <stop offset="100%" stopColor="#090604" stopOpacity="0" />
              </linearGradient>

              <pattern id="woodAshGrainPattern" width="360" height="84" patternUnits="userSpaceOnUse">
                <rect x="0" y="0" width="360" height="42" fill={isNightMode ? 'rgba(0,0,0,0.06)' : 'rgba(130,98,64,0.04)'} />
                <path
                  d="M0,10 Q95,7 180,11 T360,9 M0,26 Q110,29 215,24 T360,27 M0,42 Q85,39 175,43 T360,41 M0,59 Q130,62 245,57 T360,60 M0,76 Q90,73 190,77 T360,75"
                  fill="none"
                  stroke={isNightMode ? 'rgba(0,0,0,0.34)' : 'rgba(72,50,28,0.12)'}
                  strokeWidth="1.05"
                />
                <path
                  d="M0,18 Q70,21 155,17 T360,19 M0,35 Q140,32 250,37 T360,34 M0,50 Q100,53 200,48 T360,51 M0,68 Q115,65 230,70 T360,67"
                  fill="none"
                  stroke={isNightMode ? 'rgba(255,235,210,0.035)' : 'rgba(255,248,236,0.18)'}
                  strokeWidth="0.8"
                />
              </pattern>

              {/* Ferrari F1-Inspired Matte Carbon-Fiber Desk Mat & Woven Twill */}
              <linearGradient id="f1MatBaseGrad" x1="20%" y1="0%" x2="84%" y2="100%">
                <stop offset="0%" stopColor={isNightMode ? '#181e2c' : '#232a3a'} />
                <stop offset="52%" stopColor={isNightMode ? '#121722' : '#181e2a'} />
                <stop offset="100%" stopColor={isNightMode ? '#0b0e16' : '#11151f'} />
              </linearGradient>

              {/* 2x2 Forged Carbon-Fiber Twill Micro-Weave Pattern */}
              <pattern id="f1CarbonTwill" width="10" height="10" patternUnits="userSpaceOnUse">
                <rect width="10" height="10" fill="transparent" />
                <path d="M0,5 L5,0 L10,0 L5,5 Z M5,10 L10,5 L10,10 Z" fill="rgba(255,255,255,0.035)" />
                <path d="M0,0 L5,0 L0,5 Z M0,10 L5,5 L5,10 Z" fill="rgba(0,0,0,0.22)" />
              </pattern>

              {/* Braided USB-C Cable Cord Sheen */}
              <linearGradient id="usbCordGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#334155" />
                <stop offset="50%" stopColor="#1e293b" />
                <stop offset="100%" stopColor="#0f172a" />
              </linearGradient>

              {/* Unified Studio Top-Left Softbox Scene Harmonization Pass */}
              <radialGradient id="studioHarmonyLight" cx="18%" cy="10%" r="86%">
                <stop offset="0%" stopColor="#fff8ef" stopOpacity={isNightMode ? '0.02' : '0.07'} />
                <stop offset="65%" stopColor="#0f172a" stopOpacity="0" />
                <stop offset="100%" stopColor="#020617" stopOpacity={isNightMode ? '0.32' : '0.14'} />
              </radialGradient>

              {/* Night Blue Screen Reflection Cast onto F1 Carbon Mat */}
              <radialGradient id="deskNightScreenSpill" cx="50%" cy="34%" r="56%">
                <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.48" />
                <stop offset="38%" stopColor="#2563EB" stopOpacity="0.25" />
                <stop offset="74%" stopColor="#1D4ED8" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="deskNightMatRefl" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.22" />
                <stop offset="45%" stopColor="#2563EB" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
              </linearGradient>

              <clipPath id="woodTopClip">
                <polygon points={WOOD_TABLE_TOP} />
              </clipPath>
              <clipPath id="slateMatClip">
                <polygon points={DESK_MAT_TOP} />
              </clipPath>

              <filter id="deskMatAoBlur" x="-10%" y="-10%" width="120%" height="120%">
                <feGaussianBlur stdDeviation="2.5" />
              </filter>
              <filter id="deskMatCastBlur" x="-15%" y="-25%" width="130%" height="160%">
                <feGaussianBlur stdDeviation="7.5" />
              </filter>
              <filter id="deskCastShadowBlur" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="9" />
              </filter>
              <filter id="deskAoTightBlur" x="-25%" y="-25%" width="150%" height="150%">
                <feGaussianBlur stdDeviation="3.2" />
              </filter>
              <filter id="deskAoPinBlur" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="1.4" />
              </filter>
              <filter id="deskScreenLuma" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="4" />
              </filter>
              <filter id="deskSteamBlur" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="1.4" />
              </filter>
            </defs>

            {/* Matte Architectural Ash/Oak Tabletop + Wall Horizon Crease + 3D Front Bevel */}
            <g className="desk-wood-table" pointerEvents="none">
              <line
                x1="0"
                y1="65.5"
                x2="920"
                y2="65.5"
                stroke={isNightMode ? 'rgba(0,0,0,0.65)' : 'rgba(92,70,48,0.28)'}
                strokeWidth="1.5"
              />

              <polygon
                points={WOOD_TABLE_TOP}
                fill={isNightMode ? 'url(#woodAshNightGrad)' : 'url(#woodAshDayGrad)'}
              />

              <g clipPath="url(#woodTopClip)">
                <rect x="0" y="66" width="920" height="380" fill="url(#woodAshGrainPattern)" />
                <rect x="0" y="66" width="920" height="380" fill="url(#woodDirectionalLight)" />
                <line
                  x1="0"
                  y1="176"
                  x2="920"
                  y2="176"
                  stroke={isNightMode ? 'rgba(0,0,0,0.26)' : 'rgba(72,50,28,0.09)'}
                  strokeWidth="1"
                />
                <line
                  x1="0"
                  y1="306"
                  x2="920"
                  y2="306"
                  stroke={isNightMode ? 'rgba(0,0,0,0.28)' : 'rgba(72,50,28,0.1)'}
                  strokeWidth="1"
                />
                <rect x="0" y="66" width="920" height="22" fill="url(#woodWallCreaseGrad)" />
              </g>

              <polygon points={WOOD_TABLE_BEVEL_TOP} fill="url(#woodBevelTopGrad)" />
              <polygon points={WOOD_TABLE_FRONT_FACE} fill="url(#woodFrontFaceGrad)" />
              <polygon points={WOOD_TABLE_UNDER_SHADOW} fill="url(#woodUnderShadowGrad)" />
            </g>

            {/* Formula 1 Ferrari-Inspired Carbon-Fiber & Monza Extended Desk Mat */}
            <g className="desk-mat" pointerEvents="none">
              <polygon
                points={DESK_MAT_CAST_SHADOW}
                fill={isNightMode ? 'rgba(0, 0, 0, 0.72)' : 'rgba(20, 14, 8, 0.34)'}
                filter="url(#deskMatCastBlur)"
              />
              <polygon
                points={DESK_MAT_AO_PERIMETER}
                fill={isNightMode ? 'rgba(0, 0, 0, 0.88)' : 'rgba(15, 10, 6, 0.48)'}
                filter="url(#deskMatAoBlur)"
              />
              <polygon points={DESK_MAT_BEVEL_BOTTOM} className="desk-mat-bevel-edge" />
              <polygon points={DESK_MAT_TOP} fill="url(#f1MatBaseGrad)" className="desk-mat-rim" />

              <g clipPath="url(#slateMatClip)">
                {/* Subtle Autodromo Nazionale Monza Circuit Trace on Left Wing */}
                <path
                  d="M114,296 L166,184 Q173,174 185,180 L236,204 L249,188 L296,172 Q308,170 310,183 L301,226 L278,248 L272,279 L216,328 L168,366 Q142,382 124,368 Q106,352 114,296 Z"
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.16)"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
                {/* Monza telemetry sector label & coordinates printed matte */}
                <text
                  x="90"
                  y="406"
                  fontSize="7.2"
                  fontWeight="700"
                  fontFamily="ui-monospace, Consolas, monospace"
                  letterSpacing="1.6"
                  fill="rgba(148, 163, 184, 0.28)"
                >
                  AUTODROMO DI MONZA · 5.793 KM
                </text>

                {/* Dynamic Sweeping Rosso Corsa (#DC0000) Ferrari Slash & Pinstripe across Right Wing */}
                <polygon
                  points="574,104 636,104 786,432 724,432"
                  fill="rgba(220, 0, 0, 0.72)"
                />
                <polygon
                  points="647,104 653,104 803,432 797,432"
                  fill="rgba(220, 0, 0, 0.56)"
                />

                {/* Subtle Ferrari / Scuderia watermark typography top-right */}
                <text
                  x="788"
                  y="128"
                  textAnchor="end"
                  fontSize="6.8"
                  fontWeight="700"
                  fontFamily="ui-monospace, Consolas, monospace"
                  letterSpacing="1.4"
                  fill="rgba(226, 232, 240, 0.28)"
                >
                  SCUDERIA WORKSPACE · F1-75
                </text>

                {/* Crisp 3-Band Italian Tricolore Corner Ribbon (Bottom-Right) */}
                <g transform="translate(808, 392) skewX(-24)">
                  <rect x="0" y="0" width="9" height="22" fill="rgba(0, 146, 70, 0.88)" />
                  <rect x="9" y="0" width="9" height="22" fill="rgba(244, 245, 240, 0.9)" />
                  <rect x="18" y="0" width="9" height="22" fill="rgba(206, 43, 55, 0.9)" />
                </g>

                {/* Carbon-Fiber 2x2 Twill Weave OVER graphics so artwork appears dyed into woven cloth */}
                <rect x="54" y="104" width="812" height="330" fill="url(#f1CarbonTwill)" />
              </g>

              {/* Double Overlock Stitched Seam with subtle Rosso Corsa thread accent */}
              <polygon
                points={DESK_MAT_STITCH}
                className="desk-mat-hairline"
                strokeDasharray="4 3"
              />
              <polygon
                points={DESK_MAT_STITCH}
                fill="none"
                stroke="rgba(220, 0, 0, 0.26)"
                strokeWidth="0.7"
                strokeDasharray="4 10"
              />
            </g>

            {/* Real-World Grounded USB-C Power/Data Cable anchored from Laptop back-left cleanly over back desk edge */}
            <g className="desk-usb-cable" clipPath="url(#woodTopClip)" pointerEvents="none">
              <path
                d="M366,174 C332,175 294,158 272,126 C252,96 238,76 226,64"
                fill="none"
                stroke="rgba(2, 6, 23, 0.65)"
                strokeWidth="5.2"
                strokeLinecap="round"
                transform="translate(2, 3)"
                filter="url(#deskAoPinBlur)"
              />
              <path
                d="M366,174 C332,175 294,158 272,126 C252,96 238,76 226,64"
                fill="none"
                stroke="url(#usbCordGrad)"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              {/* Matte aluminum USB-C connector plug sleeve */}
              <rect
                x="356"
                y="171.2"
                width="12"
                height="5.4"
                rx="1.2"
                fill="#334155"
                stroke="#64748b"
                strokeWidth="0.6"
              />
            </g>

            {/* 2 AM Ship Mode: Soft Blue Screen Reflection Cast onto F1 Carbon Mat */}
            {isNightMode && (
              <g pointerEvents="none">
                <polygon
                  points="355,152 565,152 620,308 300,308"
                  fill="url(#deskNightMatRefl)"
                />
                <ellipse
                  cx="460"
                  cy="272"
                  rx="242"
                  ry="142"
                  fill="url(#deskNightScreenSpill)"
                />
              </g>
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

            {/* Subtle global top-left key light / studio shadow harmonization overlay */}
            <rect
              x="0"
              y="66"
              width="920"
              height="409"
              fill="url(#studioHarmonyLight)"
              pointerEvents="none"
            />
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
