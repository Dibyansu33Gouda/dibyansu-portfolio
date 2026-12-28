export type ViewId =
  | 'home'
  | 'projects'
  | 'certifications'
  | 'skills'
  | 'dsa'
  | 'notes'
  | 'contact';

export type AccentPaletteId = 'blue' | 'cobalt' | 'teal' | 'rose' | 'amber';
export type ThemeMode = 'light' | 'dark';

export interface ProjectItem {
  slug: string;
  name: string;
  cat: string;
  status: string;
  tag: string;
  summary: string;
  stack: string[];
  logs: string[];
  sourceUrl: string | null;
  demoUrl: string | null;
  views: number;
  featuredOrder?: number;
}

export interface CertificationItem {
  slug: string;
  name: string;
  cat: string;
  issuer: string;
  description: string;
  thumbPath: string;
  assetPath: string;
  blobUrl?: string | null;
  sortOrder?: number;
}

export interface SkillItem {
  slug: string;
  name: string;
  category: string;
  groupLabel: string;
  levelPct: number;
  cadenceTag: string | null;
  description: string;
  sortOrder?: number;
}

export interface FieldNoteItem {
  slug: string;
  tag: string;
  readTime: string;
  title: string;
  teaser: string;
  body: string;
  code: string;
  codeLang?: string;
}

export interface DsaCommitItem {
  sha: string;
  commitDate: string;
  name: string;
  topic: string;
  complexity: string;
  url: string;
}

export interface DsaSnapshotDto {
  sourceRepo: string;
  roadmap: string;
  solved: number;
  currentStreak: number;
  longestStreak: number;
  totalCommits: number;
  profiles: Record<string, string>;
  topics: string[];
}

export interface MilestoneItem {
  slug: string;
  tag: string;
  title: string;
  description: string;
  footerLabel: string;
  tone: string;
}

export interface PortfolioOverviewPayload {
  source: 'database' | 'seed';
  cacheHit: boolean;
  data: {
    profile: {
      name: string;
      role: string;
      location: string;
      email: string;
      github: string;
      leetcode: string;
      takeUForward: string;
      dsaRepo: string;
      availability: string;
    };
    projects: ProjectItem[];
    certifications: CertificationItem[];
    skills: SkillItem[];
    notes: FieldNoteItem[];
    milestones: MilestoneItem[];
    dsa: {
      snapshot: DsaSnapshotDto;
      commits: DsaCommitItem[];
    };
    meta: {
      beam_stages: readonly (readonly [string, string, string])[];
      const_info: readonly (readonly [string, string])[];
      bigo_details: readonly (readonly [string, string, string])[];
      mail_presets: Record<string, readonly [string, string]>;
      faqs: readonly { q: string; a: string }[];
    };
  };
}

export interface ChatCitation {
  chunk_key: string;
  source_type: string;
  source_slug: string;
  title: string;
  score: number;
}

export interface ChatApiResult {
  answer: string;
  provider: string;
  model: string;
  rag_mode: string;
  citations: ChatCitation[];
  redirect_target: string | null;
  failover_used?: boolean;
  latency_ms?: number;
}

export interface QuickLookTarget {
  title: string;
  desc: string;
  thumb: string;
  href: string;
}
