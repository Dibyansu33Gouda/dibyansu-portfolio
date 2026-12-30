export type DeskItemId =
  | 'laptop'
  | 'notebook'
  | 'f1-car'
  | 'mug'
  | 'headphones';

export type DeskModeId =
  | 'daylight'
  | 'night-ship'
  | 'dsa-grind'
  | 'race-weekend';

export interface DeskItemSpec {
  id: DeskItemId;
  label: string;
  title: string;
  description: string;
  tag: string;
  /** Percentage position [left, top] inside desktop stage for telemetry tooltip */
  tooltipAnchor: {
    leftPct: number;
    topPct: number;
    align: 'left' | 'right';
  };
}

export interface DeskModeSpec {
  id: DeskModeId;
  label: string;
  caption: string;
}

export const DESK_ITEMS: readonly DeskItemSpec[] = [
  {
    id: 'laptop',
    label: 'Laptop',
    title: 'D:\\ Workspace',
    description:
      'Python 3.12, FastAPI & Groq Llama 3.3. Currently shipping Hybrid RAG pipelines.',
    tag: 'VS Code + PowerShell',
    tooltipAnchor: { leftPct: 60, topPct: 10, align: 'left' },
  },
  {
    id: 'notebook',
    label: 'Open Notebook & Pen',
    title: 'Striver A2Z Grind',
    description:
      '27+ Python DSA commits. Solving problems from scratch before touching shortcuts.',
    tag: 'Trees · Linked Lists',
    tooltipAnchor: { leftPct: 48, topPct: 68, align: 'left' },
  },
  {
    id: 'f1-car',
    label: 'Mini F1 Car Model',
    title: 'Off the Clock',
    description:
      'Formula 1 telemetry & race strategy nerd. Where my obsession with millisecond latency comes from.',
    tag: 'F1 Telemetry',
    tooltipAnchor: { leftPct: 67, topPct: 26, align: 'right' },
  },
  {
    id: 'mug',
    label: 'Chai / Coffee Mug',
    title: 'Berhampur HQ · Live IST',
    description:
      'NIST University (3rd Sem CSE). Open for AI & Backend internships.',
    tag: 'IST Fuel',
    tooltipAnchor: { leftPct: 68, topPct: 62, align: 'right' },
  },
  {
    id: 'headphones',
    label: 'Headphones',
    title: 'Focus Mode',
    description:
      'Deep-work sessions, late-night debugging, and shipping before deadlines.',
    tag: 'Deep Work',
    tooltipAnchor: { leftPct: 4, topPct: 16, align: 'left' },
  },
] as const;

export const DESK_MODES: readonly DeskModeSpec[] = [
  {
    id: 'daylight',
    label: 'Daylight Build',
    caption: 'Architectural daylight blueprint · Laptop active',
  },
  {
    id: 'night-ship',
    label: '2 AM Ship Mode',
    caption: 'Obsidian night shift · Ambient screen glow',
  },
  {
    id: 'dsa-grind',
    label: 'DSA Grind',
    caption: 'Spotlights Laptop + Striver A2Z Notebook',
  },
  {
    id: 'race-weekend',
    label: 'Race Weekend',
    caption: 'F1 Telemetry & Focus Headphones active',
  },
] as const;
