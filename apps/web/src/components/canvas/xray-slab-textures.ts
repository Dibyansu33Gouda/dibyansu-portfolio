import * as THREE from 'three';
import type {
  ArchitectureLayerId,
  ArchitectureLayerSpec,
  ArchitectureSystemSpec,
} from '@/data/architecture-xray';

const TEX_W = 1024;
const TEX_H = 640;

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawGridBackground(ctx: CanvasRenderingContext2D, accentHex: string) {
  const bg = ctx.createLinearGradient(0, 0, TEX_W, TEX_H);
  bg.addColorStop(0, '#0a0f1a');
  bg.addColorStop(0.55, '#070b14');
  bg.addColorStop(1, '#0c1220');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  // Subtle radial studio highlight
  const glow = ctx.createRadialGradient(TEX_W * 0.25, TEX_H * 0.2, 20, TEX_W * 0.25, TEX_H * 0.2, 540);
  glow.addColorStop(0, `${accentHex}24`);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  // Architectural hairline grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 48; x < TEX_W; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, TEX_H);
    ctx.stroke();
  }
  for (let y = 48; y < TEX_H; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(TEX_W, y);
    ctx.stroke();
  }

  // Outer perimeter frame
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.16)';
  ctx.lineWidth = 2;
  roundRect(ctx, 22, 22, TEX_W - 44, TEX_H - 44, 28);
  ctx.stroke();
}

function drawHeaderStrip(
  ctx: CanvasRenderingContext2D,
  layerNum: string,
  title: string,
  badgeText: string,
  badgeColor: string,
) {
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  roundRect(ctx, 44, 44, TEX_W - 88, 66, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.font = '600 22px "SF Mono", Consolas, monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(`LAYER ${layerNum}`, 68, 84);

  ctx.fillStyle = 'rgba(148, 163, 184, 0.4)';
  ctx.fillRect(204, 62, 1.5, 30);

  ctx.font = '700 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(title, 224, 85);

  // Right status pill
  ctx.font = '600 20px "SF Mono", Consolas, monospace';
  const tw = ctx.measureText(badgeText).width;
  const pillW = tw + 46;
  const pillX = TEX_W - 64 - pillW;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  roundRect(ctx, pillX, 56, pillW, 42, 21);
  ctx.fill();
  ctx.strokeStyle = `${badgeColor}88`;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = badgeColor;
  ctx.beginPath();
  ctx.arc(pillX + 20, 77, 5.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(badgeText, pillX + 34, 84);
}

/** Official FastAPI icon (#009688 circle + lightning bolt) */
function drawFastApiIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  const s = size / 24;
  ctx.scale(s, s);

  ctx.fillStyle = '#009688';
  ctx.beginPath();
  ctx.arc(12, 12, 11.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  const bolt = new Path2D('M13.2 4.4 L6.4 13.6 H11.4 L10.2 19.6 L17.6 10.4 H12.4 Z');
  ctx.fill(bolt);
  ctx.restore();
}

/** Official Groq geometric emblem (#F55036) */
function drawGroqIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  const s = size / 24;
  ctx.scale(s, s);

  ctx.fillStyle = '#F55036';
  ctx.beginPath();
  ctx.roundRect(1, 1, 22, 22, 6);
  ctx.fill();

  // Stylized geometric G / hexagon core
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const gPath = new Path2D('M16.5 9.2 A5.5 5.5 0 1 0 17.2 13.8 H12.4 V11.4 H17.5');
  ctx.stroke(gPath);
  ctx.restore();
}

/** Official Vercel triangle emblem */
function drawVercelIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  const s = size / 24;
  ctx.scale(s, s);

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(12, 12, 11.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  const tri = new Path2D('M12 5.2 L19.4 17.8 H4.6 Z');
  ctx.fill(tri);
  ctx.restore();
}

/** Neon Postgres / pgvector geometric N-bolt emblem (#00E599) */
function drawNeonIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  const s = size / 24;
  ctx.scale(s, s);

  ctx.fillStyle = '#0b1915';
  ctx.beginPath();
  ctx.roundRect(1.5, 1.5, 21, 21, 5.5);
  ctx.fill();
  ctx.strokeStyle = '#00E599';
  ctx.lineWidth = 1.7;
  ctx.stroke();

  ctx.strokeStyle = '#00E599';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const nPath = new Path2D('M7 17 V7 L15 16 V7');
  ctx.stroke(nPath);
  ctx.fillStyle = '#00E599';
  ctx.beginPath();
  ctx.arc(17.2, 16.6, 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Redis stacked isometric layers emblem (#DC382D) */
function drawRedisIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  const s = size / 24;
  ctx.scale(s, s);

  ctx.fillStyle = '#1d0d10';
  ctx.beginPath();
  ctx.roundRect(1.5, 1.5, 21, 21, 5.5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(220, 56, 45, 0.55)';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Three stacked isometric diamonds
  const layers: Array<[number, string]> = [
    [14.2, '#991b1b'],
    [10.8, '#dc2626'],
    [7.4, '#ef4444'],
  ];
  for (const [topY, color] of layers) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(12, topY - 2.6);
    ctx.lineTo(18.6, topY + 0.6);
    ctx.lineTo(12, topY + 3.8);
    ctx.lineTo(5.4, topY + 0.6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawClientLayer(
  ctx: CanvasRenderingContext2D,
  system: ArchitectureSystemSpec,
  layer: ArchitectureLayerSpec,
) {
  const isCareer = system.id === 'career-compass-ai';
  drawGridBackground(ctx, '#2997ff');
  drawHeaderStrip(ctx, layer.layerNumber, system.name, 'Live UI', '#30d158');

  // Left Miniature App Frame
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  roundRect(ctx, 48, 134, 438, 444, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Window traffic dots
  const dotColors = ['#64748b', '#94a3b8', '#cbd5e1'];
  dotColors.forEach((c, idx) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(80 + idx * 20, 166, 5.5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.font = '600 18px "SF Mono", Consolas, monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(isCareer ? 'app/page.tsx · Next.js 15' : 'SpotlightModal.tsx · Next.js 16', 152, 172);

  if (isCareer) {
    // Target role chip
    ctx.fillStyle = 'rgba(41, 151, 255, 0.16)';
    roundRect(ctx, 72, 202, 230, 42, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(41, 151, 255, 0.5)';
    ctx.stroke();
    ctx.font = '600 19px -apple-system, sans-serif';
    ctx.fillStyle = '#93c5fd';
    ctx.fillText('Applied AI Engineer', 90, 230);

    // Resume input block
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    roundRect(ctx, 72, 262, 390, 198, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.stroke();

    ctx.font = '500 18px "SF Mono", Consolas, monospace';
    ctx.fillStyle = '#64748b';
    ctx.fillText('RESUME CONTEXT', 92, 294);
    const lines = [
      '• Python 3.12, FastAPI, Pydantic V2',
      '• Groq Llama 3.3 70B inference',
      '• Next.js App Router + Postgres',
    ];
    ctx.font = '500 19px -apple-system, sans-serif';
    ctx.fillStyle = '#e2e8f0';
    lines.forEach((line, idx) => {
      ctx.fillText(line, 92, 336 + idx * 38);
    });

    // Generate CTA
    ctx.fillStyle = '#2997ff';
    roundRect(ctx, 72, 486, 390, 62, 14);
    ctx.fill();
    ctx.font = '700 21px -apple-system, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Generate Roadmap  →', 142, 524);
  } else {
    // Spotlight Search input bar
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    roundRect(ctx, 72, 202, 390, 56, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(41, 151, 255, 0.55)';
    ctx.stroke();
    ctx.font = '500 20px -apple-system, sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('Ask about CareerCompass AI...', 92, 237);

    // Grounded AI turn bubble
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    roundRect(ctx, 72, 278, 390, 210, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.stroke();

    ctx.font = '600 17px "SF Mono", Consolas, monospace';
    ctx.fillStyle = '#4ade80';
    ctx.fillText('● GROUNDED HYBRID RRF', 92, 312);
    ctx.font = '500 19px -apple-system, sans-serif';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('CareerCompass AI validates', 92, 354);
    ctx.fillText('roadmaps with Pydantic V2', 92, 386);
    ctx.fillText('at 380ms P95 on Groq.', 92, 418);

    // Citation pills
    ctx.fillStyle = 'rgba(41, 151, 255, 0.16)';
    roundRect(ctx, 92, 438, 178, 32, 16);
    ctx.fill();
    ctx.font = '600 15px "SF Mono", Consolas, monospace';
    ctx.fillStyle = '#93c5fd';
    ctx.fillText('CareerCompass →', 106, 459);

    ctx.fillStyle = 'rgba(48, 209, 88, 0.16)';
    roundRect(ctx, 282, 438, 156, 32, 16);
    ctx.fill();
    ctx.fillStyle = '#86efac';
    ctx.fillText('Groq Note →', 298, 459);

    ctx.font = '600 17px "SF Mono", Consolas, monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('BotID Verified · /api/chat', 74, 534);
  }

  // Right Output / Preview Frame
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  roundRect(ctx, 512, 134, 464, 444, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.stroke();

  ctx.font = '600 18px "SF Mono", Consolas, monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(isCareer ? 'STREAMING ROADMAP PREVIEW' : 'RAG PIPELINE TELEMETRY', 540, 176);

  const cards = isCareer
    ? [
        ['Phase 1 · Schema & Core', '1w', '#30d158', 0.92],
        ['Phase 2 · FastAPI + Neon', '2w', '#2997ff', 0.74],
        ['Phase 3 · Vercel + Render', '1w', '#cbd5e1', 0.56],
      ]
    : [
        ['Vector Search (pgvector)', '1536d', '#30d158', 0.88],
        ['Full-Text GIN Index', 'RRF', '#2997ff', 0.76],
        ['Groq / Gemini Router', '380ms', '#cbd5e1', 0.68],
      ];

  cards.forEach(([label, metric, color, fill], idx) => {
    const cy = 208 + idx * 116;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    roundRect(ctx, 540, cy, 408, 92, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.stroke();

    ctx.font = '600 21px -apple-system, sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(label as string, 560, cy + 36);

    ctx.font = '700 18px "SF Mono", Consolas, monospace';
    ctx.fillStyle = color as string;
    ctx.fillText(metric as string, 864, cy + 36);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    roundRect(ctx, 560, cy + 56, 368, 12, 6);
    ctx.fill();
    ctx.fillStyle = color as string;
    roundRect(ctx, 560, cy + 56, 368 * (fill as number), 12, 6);
    ctx.fill();
  });
}

function drawApiLayer(
  ctx: CanvasRenderingContext2D,
  system: ArchitectureSystemSpec,
  layer: ArchitectureLayerSpec,
) {
  const isCareer = system.id === 'career-compass-ai';
  drawGridBackground(ctx, '#009688');
  drawHeaderStrip(ctx, layer.layerNumber, 'API & Validation Layer', layer.telemetryBadge, '#00c4b4');

  // Brand emblem card
  ctx.fillStyle = 'rgba(0, 150, 136, 0.12)';
  roundRect(ctx, 48, 146, 320, 198, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 150, 136, 0.48)';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawFastApiIcon(ctx, 118, 214, 78);

  ctx.font = '700 34px -apple-system, sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('FastAPI', 176, 214);
  ctx.font = '600 20px "SF Mono", Consolas, monospace';
  ctx.fillStyle = '#5eead4';
  ctx.fillText('Pydantic V2', 176, 248);
  ctx.font = '500 18px "SF Mono", Consolas, monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(isCareer ? 'extra = "forbid"' : 'HMAC-SHA256 + Zod', 74, 314);

  // Route Trace Box
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  roundRect(ctx, 396, 146, 580, 198, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.stroke();

  ctx.font = '700 25px "SF Mono", Consolas, monospace';
  ctx.fillStyle = '#2dd4bf';
  ctx.fillText(
    isCareer ? 'POST /api/roadmap · Pydantic V2' : 'POST /api/chat · HMAC + Pydantic V2',
    428,
    206,
  );

  // Glowing horizontal route pipeline nodes
  ctx.strokeStyle = '#009688';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(454, 280);
  ctx.lineTo(920, 280);
  ctx.stroke();

  const routeNodes = isCareer
    ? ['CORS Guard', 'Schema Check', 'Model JSON']
    : ['HMAC Verify', 'Redis Limit', 'Sanitize'];
  routeNodes.forEach((lbl, idx) => {
    const nx = 454 + idx * 233;
    ctx.fillStyle = '#0d1522';
    ctx.beginPath();
    ctx.arc(nx, 280, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5eead4';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.font = '600 18px "SF Mono", Consolas, monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(lbl, nx - 44, 320);
  });

  // Bottom contract preview
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  roundRect(ctx, 48, 372, 928, 206, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.stroke();

  ctx.font = '500 20px "SF Mono", Consolas, monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(
    isCareer
      ? 'class RoadmapRequest(BaseModel):  model_config = ConfigDict(extra="forbid")'
      : 'signInternalServiceRequest(secret, "POST", "/api/v1/chat", payload, ts)',
    78,
    430,
  );
  ctx.fillStyle = '#5eead4';
  ctx.fillText(
    isCareer
      ? '→ Validated JSON contract · Explicit Vercel-to-Render CORS allowlist'
      : '→ Verified signature · Upstash sliding-window rate guard · Zero raw PII',
    78,
    482,
  );
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(`→ Latency budget: ${layer.telemetryBadge}`, 78, 534);
}

function drawInferenceLayer(
  ctx: CanvasRenderingContext2D,
  system: ArchitectureSystemSpec,
  layer: ArchitectureLayerSpec,
) {
  const isCareer = system.id === 'career-compass-ai';
  drawGridBackground(ctx, '#F55036');
  drawHeaderStrip(ctx, layer.layerNumber, 'AI Inference / Model Layer', layer.telemetryBadge, '#F55036');

  // Official Groq emblem card
  ctx.fillStyle = 'rgba(245, 80, 54, 0.11)';
  roundRect(ctx, 48, 146, 360, 224, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 80, 54, 0.52)';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawGroqIcon(ctx, 122, 224, 82);

  ctx.font = '700 36px -apple-system, sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('Groq', 184, 220);
  ctx.font = '600 20px "SF Mono", Consolas, monospace';
  ctx.fillStyle = '#fda4af';
  ctx.fillText(isCareer ? 'Llama 3.3 70B' : 'Groq + Gemini', 184, 254);

  ctx.fillStyle = 'rgba(245, 80, 54, 0.18)';
  roundRect(ctx, 74, 294, 308, 48, 12);
  ctx.fill();
  ctx.font = '700 20px "SF Mono", Consolas, monospace';
  ctx.fillStyle = '#fecaca';
  ctx.fillText(isCareer ? '380ms P95 · JSON Mode' : '1536d Embed + Failover', 94, 325);

  // Token Stream Visualizer Panel
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  roundRect(ctx, 434, 146, 542, 224, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.stroke();

  ctx.font = '600 18px "SF Mono", Consolas, monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('TOKEN GENERATION STREAM', 464, 188);

  const barHeights = [46, 84, 62, 108, 72, 118, 92, 64, 102, 76, 54, 88];
  barHeights.forEach((h, idx) => {
    const bx = 466 + idx * 40;
    const by = 332 - h;
    ctx.fillStyle = idx % 3 === 0 ? '#F55036' : idx % 2 === 0 ? '#fb923c' : '#e2e8f0';
    roundRect(ctx, bx, by, 22, h, 8);
    ctx.fill();
  });

  // Model pipeline summary footer
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  roundRect(ctx, 48, 396, 928, 182, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.stroke();

  ctx.font = '600 22px -apple-system, sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(layer.techStack, 78, 448);
  ctx.font = '500 19px "SF Mono", Consolas, monospace';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(
    isCareer
      ? 'model="llama-3.3-70b-versatile" · response_format={"type": "json_object"}'
      : 'gemini-embedding-001 (1536d) → Groq Primary → Gemini → Edge Lexical',
    78,
    498,
  );
  ctx.fillStyle = '#fda4af';
  ctx.fillText(`Telemetry: ${layer.telemetryBadge}`, 78, 544);
}

function drawDataLayer(
  ctx: CanvasRenderingContext2D,
  system: ArchitectureSystemSpec,
  layer: ArchitectureLayerSpec,
) {
  const isCareer = system.id === 'career-compass-ai';
  drawGridBackground(ctx, '#00E599');
  drawHeaderStrip(ctx, layer.layerNumber, 'Data & Persistence Layer', layer.telemetryBadge, '#00E599');

  // Circuit traces connecting the 3 infra cards
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(206, 265);
  ctx.lineTo(512, 265);
  ctx.lineTo(818, 265);
  ctx.moveTo(206, 385);
  ctx.lineTo(206, 446);
  ctx.lineTo(818, 446);
  ctx.lineTo(818, 385);
  ctx.moveTo(512, 385);
  ctx.lineTo(512, 446);
  ctx.stroke();

  const cards: Array<{
    x: number;
    title: string;
    sub: string;
    accent: string;
    drawIcon: (c: CanvasRenderingContext2D, cx: number, cy: number, s: number) => void;
  }> = [
    {
      x: 56,
      title: 'Vercel',
      sub: isCareer ? 'Edge UI + BFF' : 'Edge Runtime',
      accent: '#ffffff',
      drawIcon: drawVercelIcon,
    },
    {
      x: 362,
      title: 'Neon Postgres',
      sub: isCareer ? 'Telemetry + SQL' : 'pgvector HNSW',
      accent: '#00E599',
      drawIcon: drawNeonIcon,
    },
    {
      x: 668,
      title: 'Redis',
      sub: isCareer ? 'Cache + Limits' : 'Rate + Cache',
      accent: '#ef4444',
      drawIcon: drawRedisIcon,
    },
  ];

  for (const card of cards) {
    ctx.fillStyle = 'rgba(12, 17, 29, 0.92)';
    roundRect(ctx, card.x, 152, 298, 236, 22);
    ctx.fill();
    ctx.strokeStyle = `${card.accent}66`;
    ctx.lineWidth = 2;
    ctx.stroke();

    card.drawIcon(ctx, card.x + 149, 224, 78);

    ctx.font = '700 25px -apple-system, sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.fillText(card.title, card.x + 149, 304);

    ctx.font = '600 18px "SF Mono", Consolas, monospace';
    ctx.fillStyle = card.accent;
    ctx.fillText(card.sub, card.x + 149, 344);
    ctx.textAlign = 'left';

    // Circuit via dot
    ctx.fillStyle = card.accent;
    ctx.beginPath();
    ctx.arc(card.x + 149, 446, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bottom storage specification bar
  ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
  roundRect(ctx, 56, 474, 910, 102, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 229, 153, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.font = '600 20px "SF Mono", Consolas, monospace';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(
    isCareer
      ? 'Deterministic Role Baselines · Stateless Roadmap Contracts · Redis Telemetry'
      : 'Hybrid RRF: HNSW Cosine + GIN tsvector · 33+ Chunks · portfolio_rag_ro',
    86,
    534,
  );
}

export function createSlabSurfaceTexture(
  system: ArchitectureSystemSpec,
  layer: ArchitectureLayerSpec,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = TEX_W;
  canvas.height = TEX_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const map: Record<ArchitectureLayerId, () => void> = {
    client: () => drawClientLayer(ctx, system, layer),
    api: () => drawApiLayer(ctx, system, layer),
    inference: () => drawInferenceLayer(ctx, system, layer),
    data: () => drawDataLayer(ctx, system, layer),
  };

  map[layer.id]();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}
