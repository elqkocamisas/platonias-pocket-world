export type PlatformRole = "admin" | "tutor" | "student";

export type TenantSummary = {
  id: string;
  name: string;
  slug: string;
};

export type PlatformBootstrap = {
  ready: boolean;
  missing: string[];
  isAdmin: boolean;
  role: PlatformRole | null;
  tenant: TenantSummary | null;
  tenants: TenantSummary[];
  error?: string;
};

export type SourceStatus =
  | "uploading"
  | "queued"
  | "analyzing"
  | "pending_audit"
  | "approved"
  | "rejected"
  | "failed"
  | "archived";

export type PlatformSource = {
  id: string;
  tenantId: string;
  ownerId: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  status: SourceStatus;
  charCount: number;
  errorMessage: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PlatformSection = {
  id: string;
  documentId: string;
  sectionIndex: number;
  heading: string | null;
  text: string;
  charCount: number;
  hash: string;
};

export type PlatformConcept = {
  id: string;
  sectionId: string;
  label: string;
  definition: string;
  keywords: string[];
  importance: 1 | 2 | 3;
  citation: string;
};

export type PlatformQuestion = {
  id: string;
  sectionId: string;
  conceptId: string | null;
  prompt: string;
  answer: string;
  citation: string;
};

export type PlatformJob = {
  id: string;
  documentId: string;
  sectionId: string;
  kind: "concepts" | "questions";
  status: "queued" | "running" | "done" | "failed" | "paused" | "cancelled";
  attempts: number;
  lastError: string | null;
  model: string | null;
  promptVersion: string | null;
};

export type AuditReview = {
  id: string;
  documentId: string;
  reviewerId: string;
  decision: "approved" | "rejected" | "reanalysis";
  notes: string | null;
  createdAt: string;
};

export type PlatformMetadata = Record<string, string | number | boolean | null>;

export type AuditEvent = {
  id: string;
  action: string;
  actorId: string | null;
  metadata: PlatformMetadata;
  createdAt: string;
};

export type PlatformExpediente = {
  source: PlatformSource;
  tenantName: string;
  sections: PlatformSection[];
  concepts: PlatformConcept[];
  questions: PlatformQuestion[];
  jobs: PlatformJob[];
  reviews: AuditReview[];
  events: AuditEvent[];
};

export type AuditQueueItem = {
  source: PlatformSource;
  tenantName: string;
  conceptCount: number;
  questionCount: number;
  lastReview: AuditReview | null;
};

export type PlatformTenantAdmin = TenantSummary & {
  memberCount: number;
  sourceCount: number;
  pendingCount: number;
};

export type PlatformMember = {
  tenantId: string;
  userId: string;
  role: "student" | "tutor";
  email: string | null;
  displayName: string | null;
};

export type PlatformStudyQuestion = {
  id: string;
  sourceId: string;
  sourceName: string;
  conceptLabel: string;
  prompt: string;
  answer: string;
  citation: string;
};

export type UploadTicket = {
  documentId: string;
  path: string;
  token: string;
  duplicate: boolean;
  status: SourceStatus;
};
