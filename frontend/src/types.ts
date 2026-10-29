export type Ban = { reason: string; startedAt?: string; until?: string };
export type User = {
  id: string;
  name: string;
  email?: string;
  bio: string;
  contacts: string;
  role?: string;
  githubLogin?: string;
  githubLinked?: boolean;
  demoGitHub?: boolean;
  createdAt?: string;
  blocked?: boolean;
  ban?: Ban;
};
export type Project = {
  id: string;
  sellerId: string;
  title: string;
  tagline: string;
  description: string;
  price: number;
  category: string;
  stage: string;
  stack: string[];
  languages: Record<string, number>;
  assets: string[];
  screenshots: string[];
  cover: string;
  demoUrl?: string;
  license: string;
  dependencies: string;
  rightsConfirmed: boolean;
  source: string;
  repository?: string;
  privateRepository: boolean;
  commitSha?: string;
  status: string;
  review: string;
  reviewReason?: string;
  featured: boolean;
  views: number;
  auditScore?: number;
  auditAt?: string;
  auditSummary: string;
  codeUpdatedAt: string;
  createdAt: string;
  updatedAt: string;
  seller: User;
};
export type Report = {
  mode: string;
  score: number;
  confidence: string;
  coverage: string;
  date: string;
  commitSha?: string;
  facts: string[];
  strengths: string[];
  risks: string[];
  recommendations: string[];
  effort: string;
  valuation: { low?: number; high?: number; explanation: string };
  profitability: string;
  monetization: string[];
  ai?: {
    status?: "completed" | "partial" | "unavailable";
    provider?: string;
    model?: string;
    findings?: CodeFinding[];
    summaries?: string[];
    errors?: string[];
    completedBatches?: number;
    totalBatches?: number;
    reviewedFiles?: number;
    reviewedCharacters?: number;
    eligibleFiles?: number;
    excludedFiles?: number;
    truncatedFiles?: number;
    redactedLines?: number;
    reviewedPaths?: string[];
    reviewedRanges?: string[];
    snapshotSha256?: string;
    rejectedFindings?: number;
    summary?: string;
    recommendations?: string[];
    assumptions?: string[];
    error?: string;
  };
};
export type CodeFinding = {
  severity: "critical" | "high" | "medium" | "low" | "info";
  category: string;
  title: string;
  path: string;
  startLine: number;
  endLine: number;
  evidence: string;
  explanation: string;
  impact: string;
  recommendation: string;
  confidence: "high" | "medium" | "low";
  effort: string;
};
export type Audit = {
  id: string;
  projectId: string;
  status: string;
  createdAt: string;
  completedAt?: string;
  error?: string;
  result?: Report;
};
export type Notification = {
  id: string;
  text: string;
  link: string;
  read: boolean;
  createdAt: string;
};
export type Chat = {
  id: string;
  buyerId: string;
  sellerId: string;
  projectId?: string;
  support: boolean;
  subject: string;
  status: string;
  updatedAt: string;
  other: User;
  project?: { id: string; title: string; price: number; cover: string };
  last?: string;
  unread: number;
  blocked: boolean;
};
export type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  offer?: number;
  accepted: boolean;
  createdAt: string;
  readAt?: string;
};
export type Session = {
  user: User | null;
  csrf: string;
  demo: boolean;
  githubConfigured: boolean;
  aiConfigured: boolean;
};
export const money = (n: number) =>
  new Intl.NumberFormat("ru-RU").format(n) + " ₽";
export const date = (s?: string) =>
  s
    ? new Date(s).toLocaleDateString("ru-RU", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";
export const categories = [
  "SaaS",
  "Инструменты",
  "E-commerce",
  "Мобильные приложения",
  "ИИ и ML",
  "Боты",
  "Библиотеки",
];
export const stages = ["Идея", "Прототип", "MVP", "Готовый продукт"];
export const statusLabels: Record<string, string> = {
  selling: "В продаже",
  hidden: "Скрыт",
  sold: "Продан",
  draft: "Черновик",
  pending: "На модерации",
  rejected: "Отклонён",
};
export const languageColors: Record<string, string> = {
  TypeScript: "#315BFF",
  JavaScript: "#e8ba46",
  Python: "#8d73e4",
  CSS: "#cf7cce",
  Vue: "#65bd9c",
  "C#": "#9762d9",
  HTML: "#f18c63",
  SQL: "#76a7c7",
};
