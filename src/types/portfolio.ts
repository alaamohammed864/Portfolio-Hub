export const PROJECT_CATEGORIES = [
  'محاكاة هندسية',
  'تعليم',
  'أداة',
  'لعبة',
  'موقع',
  'تجريبي',
  'أخرى',
] as const;

export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];
export type UiLanguage = 'ar' | 'en';

export type VisualMotif =
  | 'refinery-pid'
  | 'pump-machinery'
  | 'medical-anatomy'
  | 'cad-fea-mesh'
  | 'automotive-diag'
  | 'reactor-pid'
  | 'chem-orbital'
  | 'tactical-globe'
  | 'stadium-3d'
  | 'crane-lifting'
  | 'hse-ptw-matrix'
  | 'plc-scada-twin'
  | 'neural-quant'
  | 'id-card-studio'
  | 'edu-android'
  | 'hand-particles'
  | 'code-architecture';

export interface VisualSpec {
  motif: VisualMotif;
  accentHex: string;
  secondaryHex: string;
  modules: string[];
  seed: number;
}

export interface PortfolioProject {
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

export interface ProjectsApiResponse {
  updated: string;
  pendingCount: number;
  source: 'blob' | 'local' | 'seed';
  projects: PortfolioProject[];
}

export type LiveFilterMode = 'all' | 'live' | 'repo-only';
export type SortMode = 'featured' | 'newest' | 'alpha' | 'stars';

export interface FilterCriteria {
  query: string;
  category: string;
  language: string;
  liveMode: LiveFilterMode;
  sortMode: SortMode;
}

export interface PortfolioStats {
  totalProjects: number;
  totalRepos: number;
  uniqueLanguages: number;
  liveCount: number;
  lastUpdatedIso: string;
}
