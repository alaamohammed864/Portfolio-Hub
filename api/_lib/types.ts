export const ALLOWED_CATEGORIES = [
  'محاكاة هندسية',
  'تعليم',
  'أداة',
  'لعبة',
  'موقع',
  'تجريبي',
  'أخرى',
] as const;

export type ProjectCategory = (typeof ALLOWED_CATEGORIES)[number];

export const VISUAL_MOTIFS = [
  'refinery-pid',
  'pump-machinery',
  'medical-anatomy',
  'cad-fea-mesh',
  'automotive-diag',
  'reactor-pid',
  'chem-orbital',
  'tactical-globe',
  'stadium-3d',
  'crane-lifting',
  'hse-ptw-matrix',
  'plc-scada-twin',
  'neural-quant',
  'id-card-studio',
  'edu-android',
  'hand-particles',
  'code-architecture',
] as const;

export type VisualMotif = (typeof VISUAL_MOTIFS)[number];

export interface VisualSpec {
  motif: VisualMotif;
  accentHex: string;
  secondaryHex: string;
  modules: string[];
  seed: number;
}

export interface LlmSummary {
  title: string;
  purpose: string;
  usage: string;
  benefits: string;
  features: string[];
  tech: string[];
  category: ProjectCategory;
  status: string;
  visualSpec?: VisualSpec;
}

export interface ProjectRecord {
  id: string;
  slug: string;
  source: 'github' | 'manual' | 'hybrid';
  title: string;
  purpose: string;
  usage: string;
  benefits: string;
  features: string[];
  tech: string[];
  category: ProjectCategory | '';
  status: string;
  language: string;
  stars: number;
  pushedAt: string | null;
  repoUrl: string;
  liveUrl: string;
  vercelProjectUrl?: string;
  imageUrl?: string;
  visualSpec?: VisualSpec;
  summarizedAt: string | null;
  tags?: string[];
}

export interface ManualProjectEntry {
  title: string;
  purpose: string;
  category: string;
  live: string;
  repo: string;
  tags: string[];
  imageUrl?: string;
  language?: string;
  usage?: string;
  benefits?: string;
  features?: string[];
  pushedAt?: string;
}

export interface ProjectsPayload {
  updated: string;
  pendingCount: number;
  projects: ProjectRecord[];
}

export interface SyncRunResult {
  ok: boolean;
  updated: string;
  totalGithubRepos: number;
  vercelLinkedCount: number;
  summarizedNow: number;
  reusedFromCache: number;
  pendingCount: number;
  coversGeneratedNow?: number;
  coversPendingCount?: number;
  errors: string[];
}
