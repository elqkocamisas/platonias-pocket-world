import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { runLlmGateway } from "./llm/gateway-core";
import { CONSENT_VERSION, type LlmGatewayRequest } from "./llm/types";
import type {
  AuditEvent,
  AuditQueueItem,
  AuditReview,
  PlatformBootstrap,
  PlatformConcept,
  PlatformExpediente,
  PlatformJob,
  PlatformMember,
  PlatformQuestion,
  PlatformRole,
  PlatformSection,
  PlatformStudyQuestion,
  PlatformSource,
  PlatformTenantAdmin,
  SourceStatus,
  TenantSummary,
  UploadTicket,
} from "./platform/types";

const MAX_SOURCE_BYTES = 20 * 1024 * 1024;
const MAX_SECTIONS = 60;
const MAX_SECTION_CHARS = 12_000;
const MAX_TOTAL_CHARS = 1_200_000;
const ALLOWED_MIME = new Set([
  "application/pdf",
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/json",
  "text/html",
]);

type Row = Record<string, unknown>;

function db(supabase: SupabaseClient<Database>): SupabaseClient {
  return supabase as unknown as SupabaseClient;
}

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function number(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function record(value: unknown): Row {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Row) : {};
}

function parseUuid(value: unknown, label: string): string {
  if (
    typeof value !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  ) {
    throw new Error(`${label} inválido.`);
  }
  return value;
}

function optionalUuid(value: unknown): string | undefined {
  return value === undefined || value === null || value === ""
    ? undefined
    : parseUuid(value, "Centro");
}

function parseSha(value: unknown): string {
  if (typeof value !== "string" || !/^[0-9a-f]{64}$/i.test(value)) {
    throw new Error("La huella de la fuente no es válida.");
  }
  return value.toLowerCase();
}

function parseName(value: unknown, max = 240): string {
  if (typeof value !== "string") throw new Error("Falta el nombre.");
  const clean = value.trim().replace(/\s+/g, " ");
  if (clean.length < 1 || clean.length > max) throw new Error("El nombre no es válido.");
  return clean;
}

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

async function isAdmin(supabase: SupabaseClient<Database>, userId: string): Promise<boolean> {
  const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error) throw new Error("No se pudo comprobar el rol de administración.");
  return data === true;
}

async function assertAdmin(supabase: SupabaseClient<Database>, userId: string): Promise<void> {
  if (!(await isAdmin(supabase, userId))) throw new Error("No tienes permisos de administración.");
}

async function schemaStatus(supabase: SupabaseClient<Database>): Promise<{
  ready: boolean;
  missing: string[];
}> {
  const { data, error } = await db(supabase).rpc("platform_schema_status");
  if (error || !data) {
    return { ready: false, missing: ["función platform_schema_status"] };
  }
  const status = record(data);
  const labels: Record<string, string> = {
    tenants: "tabla tenants",
    tenant_members: "tabla tenant_members",
    source_documents: "tabla source_documents",
    source_sections: "tabla source_sections",
    analysis_jobs: "tabla analysis_jobs",
    analysis_concepts: "tabla analysis_concepts",
    analysis_questions: "tabla analysis_questions",
    audit_reviews: "tabla audit_reviews",
    audit_events: "tabla audit_events",
    storage_bucket: "bucket sources",
  };
  const missing = Object.entries(labels)
    .filter(([key]) => status[key] !== true)
    .map(([, label]) => label);
  return { ready: missing.length === 0, missing };
}

async function listTenants(supabase: SupabaseClient<Database>): Promise<TenantSummary[]> {
  const { data, error } = await db(supabase)
    .from("tenants")
    .select("id, name, slug")
    .order("name", { ascending: true })
    .limit(200);
  if (error) throw new Error("No se pudieron cargar los centros.");
  return (data ?? []).map((row: Row) => ({
    id: text(row["id"]),
    name: text(row["name"]),
    slug: text(row["slug"]),
  }));
}

type Access = {
  isAdmin: boolean;
  role: PlatformRole | null;
  tenant: TenantSummary | null;
  tenants: TenantSummary[];
};

async function resolveAccess(
  supabase: SupabaseClient<Database>,
  userId: string,
  requestedTenantId?: string,
): Promise<Access> {
  const admin = await isAdmin(supabase, userId);
  const tenants = await listTenants(supabase);
  if (admin) {
    const tenant =
      (requestedTenantId ? tenants.find((item) => item.id === requestedTenantId) : undefined) ??
      tenants[0] ??
      null;
    return { isAdmin: true, role: "admin", tenant, tenants };
  }

  const { data, error } = await db(supabase)
    .from("tenant_members")
    .select("tenant_id, role")
    .eq("user_id", userId)
    .limit(1)
    .maybeSingle();
  if (error) throw new Error("No se pudo cargar tu centro.");
  if (!data) return { isAdmin: false, role: null, tenant: null, tenants: [] };

  const row = record(data);
  const tenantId = text(row["tenant_id"]);
  const role = text(row["role"]) === "tutor" ? "tutor" : "student";
  const tenant = tenants.find((item) => item.id === tenantId) ?? null;
  return { isAdmin: false, role, tenant, tenants: tenant ? [tenant] : [] };
}

function mapSource(row: Row): PlatformSource {
  return {
    id: text(row["id"]),
    tenantId: text(row["tenant_id"]),
    ownerId: text(row["owner_id"]),
    name: text(row["name"]),
    mimeType: text(row["mime_type"], "application/octet-stream"),
    sizeBytes: number(row["size_bytes"]),
    sha256: text(row["sha256"]),
    status: text(row["status"], "uploading") as SourceStatus,
    charCount: number(row["char_count"]),
    errorMessage: typeof row["error_message"] === "string" ? row["error_message"] : null,
    publishedAt: typeof row["published_at"] === "string" ? row["published_at"] : null,
    createdAt: text(row["created_at"]),
    updatedAt: text(row["updated_at"]),
  };
}

function mapSection(row: Row): PlatformSection {
  return {
    id: text(row["id"]),
    documentId: text(row["document_id"]),
    sectionIndex: number(row["section_index"]),
    heading: typeof row["heading"] === "string" ? row["heading"] : null,
    text: text(row["text"]),
    charCount: number(row["char_count"]),
    hash: text(row["hash"]),
  };
}

function mapConcept(row: Row): PlatformConcept {
  return {
    id: text(row["id"]),
    sectionId: text(row["section_id"]),
    label: text(row["label"]),
    definition: text(row["definition"]),
    keywords: Array.isArray(row["keywords"])
      ? row["keywords"].filter((item): item is string => typeof item === "string")
      : [],
    importance: number(row["importance"], 1) as 1 | 2 | 3,
    citation: text(row["citation"]),
  };
}

function mapQuestion(row: Row): PlatformQuestion {
  return {
    id: text(row["id"]),
    sectionId: text(row["section_id"]),
    conceptId: typeof row["concept_id"] === "string" ? row["concept_id"] : null,
    prompt: text(row["prompt"]),
    answer: text(row["answer"]),
    citation: text(row["citation"]),
  };
}

function mapJob(row: Row): PlatformJob {
  return {
    id: text(row["id"]),
    documentId: text(row["document_id"]),
    sectionId: text(row["section_id"]),
    kind: text(row["kind"]) === "questions" ? "questions" : "concepts",
    status: text(row["status"], "queued") as PlatformJob["status"],
    attempts: number(row["attempts"]),
    lastError: typeof row["last_error"] === "string" ? row["last_error"] : null,
    model: typeof row["model"] === "string" ? row["model"] : null,
    promptVersion: typeof row["prompt_version"] === "string" ? row["prompt_version"] : null,
  };
}

function mapReview(row: Row): AuditReview {
  return {
    id: text(row["id"]),
    documentId: text(row["document_id"]),
    reviewerId: text(row["reviewer_id"]),
    decision: text(row["decision"]) as AuditReview["decision"],
    notes: typeof row["notes"] === "string" ? row["notes"] : null,
    createdAt: text(row["created_at"]),
  };
}

function mapEvent(row: Row): AuditEvent {
  return {
    id: text(row["id"]),
    action: text(row["action"]),
    actorId: typeof row["actor_id"] === "string" ? row["actor_id"] : null,
    metadata: Object.fromEntries(
      Object.entries(record(row["metadata"])).filter(([, value]) => {
        return value === null || ["string", "number", "boolean"].includes(typeof value);
      }),
    ) as Record<string, string | number | boolean | null>,
    createdAt: text(row["created_at"]),
  };
}

async function loadSource(supabase: SupabaseClient<Database>, documentId: string): Promise<Row> {
  const { data, error } = await db(supabase)
    .from("source_documents")
    .select("*")
    .eq("id", documentId)
    .maybeSingle();
  if (error || !data) throw new Error("No se pudo cargar la fuente.");
  return record(data);
}

async function finalizeDocument(
  supabase: SupabaseClient<Database>,
  documentId: string,
): Promise<{ done: boolean; status: SourceStatus }> {
  const { data, error } = await db(supabase)
    .from("analysis_jobs")
    .select("status")
    .eq("document_id", documentId);
  if (error) throw new Error("No se pudo comprobar el análisis.");

  const statuses = (data ?? []).map((row: Row) => text(row["status"]));
  const hasQueued = statuses.includes("queued");
  const hasRunning = statuses.includes("running");
  if (hasQueued || hasRunning) {
    await db(supabase)
      .from("source_documents")
      .update({ status: "analyzing", error_message: null })
      .eq("id", documentId);
    return { done: !hasQueued, status: "analyzing" };
  }

  const failed = statuses.filter((status) => status === "failed").length;
  if (failed > 0) {
    const message = `${failed} tramo${failed === 1 ? "" : "s"} sin analizar. Reintenta el análisis.`;
    await db(supabase)
      .from("source_documents")
      .update({ status: "failed", error_message: message })
      .eq("id", documentId);
    return { done: true, status: "failed" };
  }

  await db(supabase)
    .from("source_documents")
    .update({ status: "pending_audit", error_message: null })
    .eq("id", documentId);
  return { done: true, status: "pending_audit" };
}

async function resetJobs(supabase: SupabaseClient<Database>, documentId: string): Promise<number> {
  await db(supabase).from("analysis_questions").delete().eq("document_id", documentId);
  await db(supabase).from("analysis_concepts").delete().eq("document_id", documentId);
  await db(supabase).from("analysis_jobs").delete().eq("document_id", documentId);

  const { data, error } = await db(supabase)
    .from("source_sections")
    .select("id, tenant_id, section_index")
    .eq("document_id", documentId)
    .order("section_index", { ascending: true });
  if (error) throw new Error("No se pudieron cargar los tramos de la fuente.");
  const sections = (data ?? []).map(record);
  if (sections.length === 0) throw new Error("La fuente no tiene tramos para analizar.");

  const rows: Row[] = [];
  for (const section of sections) {
    rows.push({
      document_id: documentId,
      tenant_id: text(section["tenant_id"]),
      section_id: text(section["id"]),
      kind: "concepts",
    });
    if (number(section["section_index"]) === 0) {
      rows.push({
        document_id: documentId,
        tenant_id: text(section["tenant_id"]),
        section_id: text(section["id"]),
        kind: "questions",
      });
    }
  }

  const { error: insertError } = await db(supabase).from("analysis_jobs").insert(rows);
  if (insertError) throw new Error("No se pudo preparar el análisis.");
  return rows.length;
}

async function runPlatformLlm(
  supabase: SupabaseClient<Database>,
  userId: string,
  request: LlmGatewayRequest,
) {
  const [{ callProvider, providerStatus }, { consumeDailyQuota }, { hasDocumentConsent }] =
    await Promise.all([
      import("./llm/provider.server"),
      import("./llm/usage.server"),
      import("./llm/consent.server"),
    ]);

  const status = providerStatus();
  const provider = status.configured ? { complete: callProvider } : null;
  return runLlmGateway(request, {
    session: { userId },
    provider,
    hasConsent: (input) => hasDocumentConsent(supabase, input),
    consumeQuota: (input) => consumeDailyQuota(supabase, input),
    logger: (event) => {
      console.info("[platform-llm]", event);
    },
  });
}

export const getPlatformBootstrap = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown): { tenantId?: string } => {
    const input = record(data);
    const tenantId = optionalUuid(input["tenantId"]);
    return tenantId ? { tenantId } : {};
  })
  .handler(async ({ context, data }): Promise<PlatformBootstrap> => {
    setResponseHeader("Cache-Control", "no-store");
    const schema = await schemaStatus(context.supabase);
    if (!schema.ready) {
      return {
        ready: false,
        missing: schema.missing,
        isAdmin: false,
        role: null,
        tenant: null,
        tenants: [],
        error: "La plataforma PaaS aún no está aprovisionada.",
      };
    }
    const access = await resolveAccess(context.supabase, context.userId, data.tenantId);
    return {
      ready: true,
      missing: [],
      isAdmin: access.isAdmin,
      role: access.role,
      tenant: access.tenant,
      tenants: access.tenants,
    };
  });

export const listPlatformSources = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown): { tenantId?: string } => {
    const input = record(data);
    const tenantId = optionalUuid(input["tenantId"]);
    return tenantId ? { tenantId } : {};
  })
  .handler(async ({ context, data }): Promise<PlatformSource[]> => {
    setResponseHeader("Cache-Control", "no-store");
    const access = await resolveAccess(context.supabase, context.userId, data.tenantId);
    if (!access.tenant) return [];
    const { data: rows, error } = await db(context.supabase)
      .from("source_documents")
      .select("*")
      .eq("tenant_id", access.tenant.id)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error("No se pudieron cargar las fuentes del centro.");
    return (rows ?? []).map((row: Row) => mapSource(row));
  });

export const createSourceUpload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (
      data: unknown,
    ): {
      tenantId?: string;
      name: string;
      mimeType: string;
      sizeBytes: number;
      sha256: string;
    } => {
      const input = record(data);
      const name = parseName(input["name"]);
      const mimeType = text(input["mimeType"], "application/octet-stream");
      const sizeBytes = number(input["sizeBytes"]);
      if (sizeBytes < 1 || sizeBytes > MAX_SOURCE_BYTES)
        throw new Error("El archivo no tiene un tamaño válido.");
      if (!ALLOWED_MIME.has(mimeType)) throw new Error("El formato del archivo no está admitido.");
      const tenantId = optionalUuid(input["tenantId"]);
      return {
        ...(tenantId ? { tenantId } : {}),
        name,
        mimeType,
        sizeBytes,
        sha256: parseSha(input["sha256"]),
      };
    },
  )
  .handler(async ({ context, data }): Promise<UploadTicket> => {
    setResponseHeader("Cache-Control", "no-store");
    const access = await resolveAccess(context.supabase, context.userId, data.tenantId);
    if (!access.tenant) throw new Error("Tu cuenta no está asignada a ningún centro.");

    const { data: existing } = await db(context.supabase)
      .from("source_documents")
      .select("*")
      .eq("tenant_id", access.tenant.id)
      .eq("sha256", data.sha256)
      .maybeSingle();
    if (existing) {
      const existingRow = record(existing);
      const source = mapSource(existingRow);
      if (
        source.status === "uploading" ||
        source.status === "failed" ||
        source.status === "rejected"
      ) {
        const storagePath = text(existingRow["storage_path"]);
        const { data: signed } = await db(context.supabase)
          .storage.from("sources")
          .createSignedUploadUrl(storagePath);
        if (signed) {
          return {
            documentId: source.id,
            path: text(signed["path"], storagePath),
            token: text(signed["token"]),
            duplicate: true,
            status: source.status,
          };
        }
      }
      return { documentId: source.id, path: "", token: "", duplicate: true, status: source.status };
    }

    const documentId = crypto.randomUUID();
    const path = `${access.tenant.id}/${context.userId}/${documentId}/original`;
    const { error } = await db(context.supabase).from("source_documents").insert({
      id: documentId,
      tenant_id: access.tenant.id,
      owner_id: context.userId,
      name: data.name,
      mime_type: data.mimeType,
      size_bytes: data.sizeBytes,
      sha256: data.sha256,
      storage_path: path,
      status: "uploading",
    });
    if (error) throw new Error("No se pudo registrar la fuente en el centro.");

    const { data: signed, error: storageError } = await db(context.supabase)
      .storage.from("sources")
      .createSignedUploadUrl(path);
    if (storageError || !signed) {
      await db(context.supabase)
        .from("source_documents")
        .update({ status: "failed", error_message: "No se pudo preparar la subida." })
        .eq("id", documentId);
      throw new Error("No se pudo preparar el almacenamiento de la fuente.");
    }

    return {
      documentId,
      path: text(signed["path"], path),
      token: text(signed["token"]),
      duplicate: false,
      status: "uploading",
    };
  });

export const completeSourceUpload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (
      data: unknown,
    ): {
      documentId: string;
      sections: Array<{ index: number; heading?: string; text: string; hash: string }>;
      charCount: number;
    } => {
      const input = record(data);
      const documentId = parseUuid(input["documentId"], "Fuente");
      if (
        !Array.isArray(input["sections"]) ||
        input["sections"].length === 0 ||
        input["sections"].length > MAX_SECTIONS
      ) {
        throw new Error("La fuente no tiene tramos válidos.");
      }
      let total = 0;
      const sections = input["sections"].map((value, index) => {
        const section = record(value);
        const content = text(section["text"]).trim();
        if (content.length < 1 || content.length > MAX_SECTION_CHARS) {
          throw new Error(`El tramo ${index + 1} no tiene un tamaño válido.`);
        }
        total += content.length;
        return {
          index: number(section["index"], index),
          ...(typeof section["heading"] === "string" && section["heading"].trim()
            ? { heading: section["heading"].trim().slice(0, 240) }
            : {}),
          text: content,
          hash: text(section["hash"]),
        };
      });
      if (total > MAX_TOTAL_CHARS)
        throw new Error("La fuente es demasiado grande para analizarla.");
      return { documentId, sections, charCount: Math.max(0, number(input["charCount"], total)) };
    },
  )
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "no-store");
    const sourceRow = await loadSource(context.supabase, data.documentId);
    const source = mapSource(sourceRow);
    const admin = await isAdmin(context.supabase, context.userId);
    if (source.ownerId !== context.userId && !admin) {
      throw new Error("No puedes completar una fuente de otro usuario.");
    }
    if (
      !admin &&
      source.status !== "uploading" &&
      source.status !== "failed" &&
      source.status !== "rejected"
    ) {
      throw new Error("La fuente ya está en revisión o publicada. No puedes reemplazarla.");
    }

    await db(context.supabase).from("source_sections").delete().eq("document_id", source.id);
    await db(context.supabase).from("analysis_jobs").delete().eq("document_id", source.id);

    const sectionRows = data.sections.map((section) => ({
      document_id: source.id,
      tenant_id: source.tenantId,
      section_index: section.index,
      heading: section.heading ?? null,
      text: section.text,
      char_count: section.text.length,
      hash: section.hash || String(section.text.length),
    }));
    const { data: inserted, error: sectionError } = await db(context.supabase)
      .from("source_sections")
      .insert(sectionRows)
      .select("id, section_index");
    if (sectionError || !inserted)
      throw new Error("No se pudieron guardar los tramos de la fuente.");

    const rows = inserted.map(record);
    const jobs: Row[] = [];
    for (const section of rows) {
      jobs.push({
        document_id: source.id,
        tenant_id: source.tenantId,
        section_id: text(section["id"]),
        kind: "concepts",
      });
      if (number(section["section_index"]) === 0) {
        jobs.push({
          document_id: source.id,
          tenant_id: source.tenantId,
          section_id: text(section["id"]),
          kind: "questions",
        });
      }
    }
    const { error: jobError } = await db(context.supabase).from("analysis_jobs").insert(jobs);
    if (jobError) throw new Error("No se pudo preparar el análisis automático.");

    const { grantDocumentConsent } = await import("./llm/consent.server");
    await grantDocumentConsent(context.supabase, {
      userId: context.userId,
      documentId: source.id,
      consentVersion: CONSENT_VERSION,
    });

    await db(context.supabase)
      .from("source_documents")
      .update({ status: "queued", char_count: data.charCount, error_message: null })
      .eq("id", source.id);

    return { ok: true, jobs: jobs.length };
  });

export const processPlatformDocument = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown): { documentId: string } => ({
    documentId: parseUuid(record(data)["documentId"], "Fuente"),
  }))
  .handler(
    async ({ context, data }): Promise<{ done: boolean; status: SourceStatus; error?: string }> => {
      setResponseHeader("Cache-Control", "no-store");
      const sourceRow = await loadSource(context.supabase, data.documentId);
      const source = mapSource(sourceRow);
      if (source.ownerId !== context.userId && !(await isAdmin(context.supabase, context.userId))) {
        throw new Error("No puedes procesar una fuente de otro usuario.");
      }

      const { data: queued, error } = await db(context.supabase)
        .from("analysis_jobs")
        .select("*")
        .eq("document_id", source.id)
        .eq("status", "queued")
        .order("section_id", { ascending: true })
        .limit(1)
        .maybeSingle();
      if (error) throw new Error("No se pudo consultar la cola de análisis.");
      if (!queued) return finalizeDocument(context.supabase, source.id);

      const job = record(queued);
      const jobId = text(job["id"]);
      const claimed = await db(context.supabase)
        .from("analysis_jobs")
        .update({
          status: "running",
          attempts: number(job["attempts"]) + 1,
          started_at: new Date().toISOString(),
          last_error: null,
        })
        .eq("id", jobId)
        .eq("status", "queued")
        .select("id")
        .maybeSingle();
      if (!claimed.data) return { done: true, status: "analyzing" };

      const { data: sectionRow } = await db(context.supabase)
        .from("source_sections")
        .select("*")
        .eq("id", text(job["section_id"]))
        .maybeSingle();
      if (!sectionRow) {
        await db(context.supabase)
          .from("analysis_jobs")
          .update({ status: "failed", last_error: "Tramo no encontrado." })
          .eq("id", jobId);
        return { done: false, status: "analyzing" };
      }
      const section = mapSection(record(sectionRow));
      const kind = text(job["kind"]) === "questions" ? "questions" : "concepts";

      let focus: string | undefined;
      let conceptId: string | null = null;
      if (kind === "questions") {
        const { data: conceptRow } = await db(context.supabase)
          .from("analysis_concepts")
          .select("id, label")
          .eq("document_id", source.id)
          .eq("section_id", section.id)
          .order("importance", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (!conceptRow) {
          await db(context.supabase)
            .from("analysis_jobs")
            .update({ status: "failed", last_error: "No hay conceptos para generar preguntas." })
            .eq("id", jobId);
          return finalizeDocument(context.supabase, source.id);
        }
        const concept = record(conceptRow);
        conceptId = text(concept["id"]);
        focus = text(concept["label"]);
      }

      const request: LlmGatewayRequest = {
        task: kind === "questions" ? "question-generation" : "concept-extraction",
        documentId: source.id,
        consentVersion: CONSENT_VERSION,
        source: section.text,
        ...(focus ? { focus } : {}),
      };

      try {
        const { grantDocumentConsent } = await import("./llm/consent.server");
        await grantDocumentConsent(context.supabase, {
          userId: context.userId,
          documentId: source.id,
          consentVersion: CONSENT_VERSION,
        });
      } catch {
        // El gateway devolverá sin-consentimiento si no se pudo registrar.
      }

      const response = await runPlatformLlm(context.supabase, context.userId, request);
      if (!response.ok) {
        await db(context.supabase)
          .from("analysis_jobs")
          .update({
            status: response.error.code === "cuota-diaria" ? "paused" : "failed",
            last_error: response.error.code,
            finished_at: new Date().toISOString(),
          })
          .eq("id", jobId);
        const finalized = await finalizeDocument(context.supabase, source.id);
        return { ...finalized, error: response.error.code };
      }

      const dataRecord = record(response.data);
      if (kind === "concepts") {
        const raw = Array.isArray(dataRecord["concepts"]) ? dataRecord["concepts"] : [];
        const byLabel = new Map<string, Row>();
        for (const item of raw.map(record)) {
          const label = text(item["label"]).trim().slice(0, 120);
          if (!label || !text(item["citation"]).trim() || byLabel.has(label)) continue;
          byLabel.set(label, {
            document_id: source.id,
            tenant_id: source.tenantId,
            section_id: section.id,
            label,
            definition: text(item["definition"]).trim().slice(0, 600),
            keywords: Array.isArray(item["keywords"])
              ? item["keywords"]
                  .filter((keyword): keyword is string => typeof keyword === "string")
                  .slice(0, 8)
              : [],
            importance: Math.min(3, Math.max(1, number(item["importance"], 1))),
            citation: text(item["citation"]).trim().slice(0, 600),
          });
        }
        const concepts = [...byLabel.values()];
        if (concepts.length === 0) {
          await db(context.supabase)
            .from("analysis_jobs")
            .update({ status: "failed", last_error: "Sin conceptos válidos." })
            .eq("id", jobId);
          return finalizeDocument(context.supabase, source.id);
        }
        const { error: conceptError } = await db(context.supabase)
          .from("analysis_concepts")
          .upsert(concepts, { onConflict: "document_id,section_id,label" });
        if (conceptError) throw new Error("No se pudieron guardar los conceptos.");
      } else {
        const raw = Array.isArray(dataRecord["questions"]) ? dataRecord["questions"] : [];
        const questions = raw
          .map(record)
          .filter((item) => text(item["prompt"]).trim() && text(item["citation"]).trim())
          .map((item) => ({
            document_id: source.id,
            tenant_id: source.tenantId,
            section_id: section.id,
            concept_id: conceptId,
            prompt: text(item["prompt"]).trim().slice(0, 500),
            answer: text(item["answer"]).trim().slice(0, 600),
            citation: text(item["citation"]).trim().slice(0, 600),
          }));
        if (questions.length === 0) {
          await db(context.supabase)
            .from("analysis_jobs")
            .update({ status: "failed", last_error: "Sin preguntas válidas." })
            .eq("id", jobId);
          return finalizeDocument(context.supabase, source.id);
        }
        await db(context.supabase).from("analysis_questions").delete().eq("section_id", section.id);
        const { error: questionError } = await db(context.supabase)
          .from("analysis_questions")
          .insert(questions);
        if (questionError) throw new Error("No se pudieron guardar las preguntas.");
      }

      await db(context.supabase)
        .from("analysis_jobs")
        .update({
          status: "done",
          model: response.model,
          prompt_version: response.promptVersion,
          finished_at: new Date().toISOString(),
        })
        .eq("id", jobId);

      return finalizeDocument(context.supabase, source.id);
    },
  );

export const failPlatformSource = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown): { documentId: string; message?: string } => {
    const input = record(data);
    const message = input["message"];
    return {
      documentId: parseUuid(input["documentId"], "Fuente"),
      ...(typeof message === "string" ? { message: message.slice(0, 500) } : {}),
    };
  })
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "no-store");
    const source = mapSource(await loadSource(context.supabase, data.documentId));
    const admin = await isAdmin(context.supabase, context.userId);
    if (source.ownerId !== context.userId && !admin) {
      throw new Error("No puedes modificar esta fuente.");
    }
    if (!admin && (source.status === "approved" || source.status === "pending_audit")) {
      throw new Error("La fuente ya está en revisión o publicada.");
    }
    await db(context.supabase)
      .from("source_documents")
      .update({ status: "failed", error_message: data.message ?? "La subida no se completó." })
      .eq("id", source.id);
    return { ok: true };
  });

export const retryPlatformSource = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown): { documentId: string } => ({
    documentId: parseUuid(record(data)["documentId"], "Fuente"),
  }))
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "no-store");
    const source = mapSource(await loadSource(context.supabase, data.documentId));
    const admin = await isAdmin(context.supabase, context.userId);
    if (source.ownerId !== context.userId && !admin)
      throw new Error("No puedes reintentar esta fuente.");
    if (source.status === "approved" && !admin)
      throw new Error("Solo el administrador puede reanalizar una fuente aprobada.");

    const jobs = await resetJobs(context.supabase, data.documentId);
    await db(context.supabase)
      .from("source_documents")
      .update({ status: "queued", error_message: null, published_at: null })
      .eq("id", source.id);
    return { ok: true, jobs };
  });

export const getSourceExpediente = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown): { documentId: string } => ({
    documentId: parseUuid(record(data)["documentId"], "Fuente"),
  }))
  .handler(async ({ context, data }): Promise<PlatformExpediente> => {
    setResponseHeader("Cache-Control", "no-store");
    const source = mapSource(await loadSource(context.supabase, data.documentId));
    const [sections, concepts, questions, jobs, reviews, events, tenant] = await Promise.all([
      db(context.supabase)
        .from("source_sections")
        .select("*")
        .eq("document_id", source.id)
        .order("section_index"),
      db(context.supabase).from("analysis_concepts").select("*").eq("document_id", source.id),
      db(context.supabase).from("analysis_questions").select("*").eq("document_id", source.id),
      db(context.supabase).from("analysis_jobs").select("*").eq("document_id", source.id),
      db(context.supabase)
        .from("audit_reviews")
        .select("*")
        .eq("document_id", source.id)
        .order("created_at", { ascending: false }),
      db(context.supabase)
        .from("audit_events")
        .select("*")
        .eq("document_id", source.id)
        .order("created_at", { ascending: false }),
      db(context.supabase).from("tenants").select("name").eq("id", source.tenantId).maybeSingle(),
    ]);
    const errors = [sections, concepts, questions, jobs, reviews, events, tenant]
      .map((result) => result.error)
      .filter(Boolean);
    if (errors.length > 0) throw new Error("No se pudo cargar el expediente completo.");

    return {
      source,
      tenantName: text(record(tenant.data)["name"], "Centro"),
      sections: (sections.data ?? []).map((row: Row) => mapSection(row)),
      concepts: (concepts.data ?? []).map((row: Row) => mapConcept(row)),
      questions: (questions.data ?? []).map((row: Row) => mapQuestion(row)),
      jobs: (jobs.data ?? []).map((row: Row) => mapJob(row)),
      reviews: (reviews.data ?? []).map((row: Row) => mapReview(row)),
      events: (events.data ?? []).map((row: Row) => mapEvent(row)),
    };
  });

export const listApprovedStudyQuestions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown): { tenantId?: string } => {
    const input = record(data);
    const tenantId = optionalUuid(input["tenantId"]);
    return tenantId ? { tenantId } : {};
  })
  .handler(async ({ context, data }): Promise<PlatformStudyQuestion[]> => {
    setResponseHeader("Cache-Control", "no-store");
    const access = await resolveAccess(context.supabase, context.userId, data.tenantId);
    if (!access.tenant) return [];
    const { data: sources, error } = await db(context.supabase)
      .from("source_documents")
      .select("id, name")
      .eq("tenant_id", access.tenant.id)
      .eq("status", "approved")
      .order("published_at", { ascending: false })
      .limit(30);
    if (error) throw new Error("No se pudo cargar el contenido aprobado.");
    const sourceRows = (sources ?? []).map(record);
    if (sourceRows.length === 0) return [];
    const ids = sourceRows.map((row) => text(row["id"]));
    const sourceName = new Map(sourceRows.map((row) => [text(row["id"]), text(row["name"])]));
    const [questions, concepts] = await Promise.all([
      db(context.supabase)
        .from("analysis_questions")
        .select("id, document_id, concept_id, prompt, answer, citation")
        .in("document_id", ids)
        .limit(200),
      db(context.supabase)
        .from("analysis_concepts")
        .select("id, label")
        .in("document_id", ids)
        .limit(500),
    ]);
    if (questions.error || concepts.error)
      throw new Error("No se pudo cargar el contenido aprobado.");
    const conceptLabel = new Map<string, string>();
    for (const row of concepts.data ?? []) {
      const item = record(row);
      conceptLabel.set(text(item["id"]), text(item["label"]));
    }
    return (questions.data ?? []).map((row: Row) => {
      const item = record(row);
      const sourceId = text(item["document_id"]);
      return {
        id: text(item["id"]),
        sourceId,
        sourceName: sourceName.get(sourceId) ?? "Fuente aprobada",
        conceptLabel: conceptLabel.get(text(item["concept_id"])) ?? "Concepto",
        prompt: text(item["prompt"]),
        answer: text(item["answer"]),
        citation: text(item["citation"]),
      };
    });
  });

export const listAuditQueue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AuditQueueItem[]> => {
    setResponseHeader("Cache-Control", "no-store");
    await assertAdmin(context.supabase, context.userId);
    const { data, error } = await db(context.supabase)
      .from("source_documents")
      .select("*")
      .in("status", ["pending_audit", "approved", "rejected", "failed"])
      .order("updated_at", { ascending: false })
      .limit(100);
    if (error) throw new Error("No se pudo cargar la cola de auditoría.");
    const sources = (data ?? []).map((row: Row) => mapSource(row));
    if (sources.length === 0) return [];

    const ids = sources.map((source) => source.id);
    const tenantIds = [...new Set(sources.map((source) => source.tenantId))];
    const [concepts, questions, reviews, tenants] = await Promise.all([
      db(context.supabase).from("analysis_concepts").select("document_id").in("document_id", ids),
      db(context.supabase).from("analysis_questions").select("document_id").in("document_id", ids),
      db(context.supabase)
        .from("audit_reviews")
        .select("*")
        .in("document_id", ids)
        .order("created_at", { ascending: false }),
      db(context.supabase).from("tenants").select("id, name").in("id", tenantIds),
    ]);
    const conceptCount = new Map<string, number>();
    for (const row of concepts.data ?? []) {
      const id = text(record(row)["document_id"]);
      conceptCount.set(id, (conceptCount.get(id) ?? 0) + 1);
    }
    const questionCount = new Map<string, number>();
    for (const row of questions.data ?? []) {
      const id = text(record(row)["document_id"]);
      questionCount.set(id, (questionCount.get(id) ?? 0) + 1);
    }
    const lastReview = new Map<string, AuditReview>();
    for (const row of reviews.data ?? []) {
      const review = mapReview(record(row));
      if (!lastReview.has(review.documentId)) lastReview.set(review.documentId, review);
    }
    const tenantName = new Map<string, string>();
    for (const row of tenants.data ?? []) {
      const item = record(row);
      tenantName.set(text(item["id"]), text(item["name"], "Centro"));
    }

    return sources.map((source) => ({
      source,
      tenantName: tenantName.get(source.tenantId) ?? "Centro",
      conceptCount: conceptCount.get(source.id) ?? 0,
      questionCount: questionCount.get(source.id) ?? 0,
      lastReview: lastReview.get(source.id) ?? null,
    }));
  });

export const reviewPlatformSource = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (
      data: unknown,
    ): {
      documentId: string;
      decision: "approved" | "rejected" | "reanalysis";
      notes?: string;
    } => {
      const input = record(data);
      const decision = text(input["decision"]);
      if (!["approved", "rejected", "reanalysis"].includes(decision))
        throw new Error("Decisión no válida.");
      const notes =
        typeof input["notes"] === "string" ? input["notes"].trim().slice(0, 2_000) : undefined;
      return {
        documentId: parseUuid(input["documentId"], "Fuente"),
        decision: decision as "approved" | "rejected" | "reanalysis",
        ...(notes ? { notes } : {}),
      };
    },
  )
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "no-store");
    await assertAdmin(context.supabase, context.userId);
    const source = mapSource(await loadSource(context.supabase, data.documentId));
    if (
      source.status !== "pending_audit" &&
      source.status !== "approved" &&
      source.status !== "rejected"
    ) {
      throw new Error("La fuente todavía no está lista para auditar.");
    }

    if (data.decision === "reanalysis") {
      await resetJobs(context.supabase, source.id);
    }
    const nextStatus = data.decision === "reanalysis" ? "queued" : data.decision;
    await db(context.supabase)
      .from("source_documents")
      .update({
        status: nextStatus,
        published_at: data.decision === "approved" ? new Date().toISOString() : null,
        error_message: null,
      })
      .eq("id", source.id);

    const { error } = await db(context.supabase)
      .from("audit_reviews")
      .insert({
        document_id: source.id,
        tenant_id: source.tenantId,
        reviewer_id: context.userId,
        decision: data.decision,
        notes: data.notes ?? null,
      });
    if (error) throw new Error("No se pudo guardar la revisión.");

    await db(context.supabase)
      .from("audit_events")
      .insert({
        tenant_id: source.tenantId,
        document_id: source.id,
        actor_id: context.userId,
        action: `audit.${data.decision}`,
        metadata: { notes: data.notes ?? null, previous_status: source.status },
      });

    return { ok: true, status: nextStatus as SourceStatus };
  });

export const listPlatformTenants = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<PlatformTenantAdmin[]> => {
    setResponseHeader("Cache-Control", "no-store");
    await assertAdmin(context.supabase, context.userId);
    const [tenants, members, sources] = await Promise.all([
      listTenants(context.supabase),
      db(context.supabase).from("tenant_members").select("tenant_id").limit(1000),
      db(context.supabase).from("source_documents").select("tenant_id, status").limit(1000),
    ]);
    if (members.error || sources.error) throw new Error("No se pudieron cargar los centros.");
    const memberCount = new Map<string, number>();
    for (const row of members.data ?? []) {
      const id = text(record(row)["tenant_id"]);
      memberCount.set(id, (memberCount.get(id) ?? 0) + 1);
    }
    const sourceCount = new Map<string, number>();
    const pendingCount = new Map<string, number>();
    for (const row of sources.data ?? []) {
      const item = record(row);
      const id = text(item["tenant_id"]);
      sourceCount.set(id, (sourceCount.get(id) ?? 0) + 1);
      if (text(item["status"]) === "pending_audit") {
        pendingCount.set(id, (pendingCount.get(id) ?? 0) + 1);
      }
    }
    return tenants.map((tenant) => ({
      ...tenant,
      memberCount: memberCount.get(tenant.id) ?? 0,
      sourceCount: sourceCount.get(tenant.id) ?? 0,
      pendingCount: pendingCount.get(tenant.id) ?? 0,
    }));
  });

export const createPlatformTenant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown): { name: string } => ({
    name: parseName(record(data)["name"], 80),
  }))
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "no-store");
    await assertAdmin(context.supabase, context.userId);
    const base = slugify(data.name) || "centro";
    let slug = base;
    for (let attempt = 2; attempt < 50; attempt += 1) {
      const { data: existing } = await db(context.supabase)
        .from("tenants")
        .select("id")
        .eq("slug", slug)
        .maybeSingle();
      if (!existing) break;
      slug = `${base}-${attempt}`;
    }
    const { data: created, error } = await db(context.supabase)
      .from("tenants")
      .insert({ name: data.name, slug })
      .select("id, name, slug")
      .single();
    if (error || !created) throw new Error("No se pudo crear el centro.");
    return record(created) as { id: string; name: string; slug: string };
  });

export const listPlatformMembers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<PlatformMember[]> => {
    setResponseHeader("Cache-Control", "no-store");
    await assertAdmin(context.supabase, context.userId);
    const [members, profiles] = await Promise.all([
      db(context.supabase).from("tenant_members").select("tenant_id, user_id, role").limit(1000),
      db(context.supabase).from("profiles").select("id, email, display_name").limit(1000),
    ]);
    if (members.error || profiles.error) throw new Error("No se pudieron cargar los miembros.");
    const byId = new Map<string, Row>();
    for (const row of profiles.data ?? []) {
      const item = record(row);
      byId.set(text(item["id"]), item);
    }
    return (members.data ?? []).map((row: Row) => {
      const item = record(row);
      const profile = byId.get(text(item["user_id"])) ?? {};
      return {
        tenantId: text(item["tenant_id"]),
        userId: text(item["user_id"]),
        role: text(item["role"]) === "tutor" ? "tutor" : "student",
        email: typeof profile["email"] === "string" ? profile["email"] : null,
        displayName: typeof profile["display_name"] === "string" ? profile["display_name"] : null,
      };
    });
  });

export const assignPlatformMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (data: unknown): { tenantId: string; userId: string; role: "student" | "tutor" } => {
      const input = record(data);
      const role = text(input["role"]) === "tutor" ? "tutor" : "student";
      return {
        tenantId: parseUuid(input["tenantId"], "Centro"),
        userId: parseUuid(input["userId"], "Usuario"),
        role,
      };
    },
  )
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "no-store");
    await assertAdmin(context.supabase, context.userId);
    const { error } = await db(context.supabase)
      .from("tenant_members")
      .upsert(
        { tenant_id: data.tenantId, user_id: data.userId, role: data.role },
        { onConflict: "tenant_id,user_id" },
      );
    if (error) throw new Error("No se pudo asignar el usuario al centro.");
    return { ok: true };
  });

export const removePlatformMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown): { tenantId: string; userId: string } => ({
    tenantId: parseUuid(record(data)["tenantId"], "Centro"),
    userId: parseUuid(record(data)["userId"], "Usuario"),
  }))
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "no-store");
    await assertAdmin(context.supabase, context.userId);
    const { error } = await db(context.supabase)
      .from("tenant_members")
      .delete()
      .eq("tenant_id", data.tenantId)
      .eq("user_id", data.userId);
    if (error) throw new Error("No se pudo quitar el acceso al centro.");
    return { ok: true };
  });
