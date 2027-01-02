import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  Activity,
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  Building2,
  Check,
  Copy,
  Database,
  Download,
  ExternalLink,
  Globe2,
  GraduationCap,
  Headphones,
  LayoutDashboard,
  LibraryBig,
  MessageSquare,
  Network,
  ShieldCheck,
  Smartphone,
  UsersRound,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { AdminAcademy } from "@/components/admin-academy";
import { AdminDialogues } from "@/components/admin-dialogues";
import { AdminDisciplines } from "@/components/admin-disciplines";
import { AdminQuestions } from "@/components/admin-questions";
import { AdminUsers } from "@/components/admin-users";
import { MasterCard, MasterPageHeader } from "@/components/master/master-shell";
import { DiagnosticPanel } from "@/components/llm/diagnostic-panel";
import { PlatformAdminCenters, PlatformAuditQueue } from "@/components/platform/admin-platform";
import {
  PlatformSourceList,
  SOURCE_FILTERS,
  type SourceFilter,
} from "@/components/platform/platform-source-list";
import { EmptyState, ErrorState, LoadingState } from "@/components/workspace/state-panel";
import { adminListAcademyProgress } from "@/lib/academia/state.functions";
import { ACADEMY_CATALOG, ACADEMY_TRACKS } from "@/lib/academia/catalog";
import { APP_INSTALL_PATH, APP_RELEASE_URL, appInstallUrl } from "@/lib/app-distribution";
import { BUILD_INFO } from "@/lib/build-info";
import { formatDate, formatNumber } from "@/lib/format";
import { useLlmHealth } from "@/lib/llm/hooks";
import { listAuditQueue, listPlatformTenants } from "@/lib/platform.functions";
import { usePlatform } from "@/lib/platform/use-platform";
import { useRagCorpus } from "@/lib/rag-store";

const ROLE_LABEL = {
  admin: "Administrador",
  tutor: "Tutor",
  student: "Alumno",
} as const;

const primaryLink =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 font-sans text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90";
const secondaryLink =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-4 py-2.5 font-sans text-sm font-semibold text-foreground transition-colors hover:border-gold/40 hover:text-gold";

export function MasterAccessPanel() {
  const platform = usePlatform();
  const role = platform.isAdmin ? "admin" : platform.role;

  const views = [
    { label: "Inicio", detail: "Entrada del alumno", to: "/", Icon: BookOpen },
    { label: "Biblioteca", detail: "Fuentes y corpus", to: "/sources", Icon: LibraryBig },
    { label: "Aprender", detail: "Estudio y examen", to: "/aprender", Icon: BookOpenCheck },
    { label: "Academia", detail: "Cursos y certificados", to: "/academia", Icon: GraduationCap },
    { label: "Tutor", detail: "Diálogo con fuentes", to: "/dialogues", Icon: MessageSquare },
    { label: "Mapa", detail: "Conceptos y citas", to: "/semantics", Icon: Network },
    { label: "Podcast", detail: "Episodios de estudio", to: "/podcast", Icon: Headphones },
  ];

  return (
    <div className="space-y-6">
      <MasterPageHeader
        title="Puente a la app"
        description="La PaaS y la app son recorridos independientes. Desde aquí abres las vistas de estudio con tu sesión de rectoría; la app conserva su propia navegación y su propia cuenta."
      />

      <section className="rounded-2xl border border-line bg-surface p-5">
        <h2 className="font-serif text-xl text-foreground">Contexto activo</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-line bg-background p-4">
            <p className="font-sans text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Centro
            </p>
            <p className="mt-1 font-serif text-lg text-foreground">
              {platform.tenant?.name ?? "Todos los centros"}
            </p>
          </div>
          <div className="rounded-xl border border-line bg-background p-4">
            <p className="font-sans text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Rol
            </p>
            <p className="mt-1 font-serif text-lg text-foreground">
              {role ? ROLE_LABEL[role] : "Sin rol"}
            </p>
          </div>
        </div>

        {platform.tenants.length > 0 ? (
          <label className="mt-4 block font-sans text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
            Cambiar centro de trabajo
            <select
              value={platform.tenant?.id ?? ""}
              onChange={(event) => platform.setTenantId(event.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-line bg-background px-3 font-sans text-sm font-semibold text-foreground"
            >
              {platform.tenants.map((tenant) => (
                <option key={tenant.id} value={tenant.id}>
                  {tenant.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </section>

      <section aria-labelledby="vertical-views-title">
        <h2 id="vertical-views-title" className="font-serif text-xl text-foreground">
          Vistas disponibles
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {views.map(({ label, detail, to, Icon }) => (
            <Link
              key={to}
              to={to as never}
              className="flex min-h-24 items-start justify-between gap-3 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-gold/40 hover:bg-accent/40"
            >
              <span className="min-w-0">
                <Icon className="h-5 w-5 text-gold" aria-hidden="true" />
                <span className="mt-4 block font-serif text-xl text-foreground">{label}</span>
                <span className="mt-0.5 block font-sans text-xs font-semibold text-muted-foreground">
                  {detail}
                </span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>

      <p className="rounded-xl border border-gold/25 bg-gold/5 p-4 font-sans text-xs text-gold">
        Estas vistas usan tus permisos de administración. Para comprobar la experiencia real de un
        alumno o un tutor, entra con una cuenta de ese perfil.
      </p>
    </div>
  );
}

export function MasterOverviewPanel() {
  const platform = usePlatform();
  const health = useLlmHealth();
  const fetchTenants = useServerFn(listPlatformTenants);
  const fetchQueue = useServerFn(listAuditQueue);
  const fetchProgress = useServerFn(adminListAcademyProgress);

  const tenants = useQuery({ queryKey: ["platform-admin-tenants"], queryFn: () => fetchTenants() });
  const queue = useQuery({ queryKey: ["platform-audit-queue"], queryFn: () => fetchQueue() });
  const progress = useQuery({
    queryKey: ["admin-academy-progress"],
    queryFn: () => fetchProgress(),
  });

  const tenantList = tenants.data ?? [];
  const totalSources = tenantList.reduce((sum, tenant) => sum + tenant.sourceCount, 0);
  const totalPending = tenantList.reduce((sum, tenant) => sum + tenant.pendingCount, 0);
  const learners = progress.data ?? [];
  const activeLearners = learners.filter((item) => item.courses.length > 0).length;
  const completedCourses = learners.reduce((sum, item) => sum + item.completedCourses, 0);

  return (
    <div className="space-y-6">
      <MasterPageHeader
        title="Panel global"
        description="Salud del sistema, centros, uso y alertas en una sola vista."
      />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <MasterCard title="Centros" value={tenantList.length} Icon={Building2} />
        <MasterCard title="Fuentes" value={formatNumber(totalSources)} Icon={LibraryBig} />
        <MasterCard
          title="Por revisar"
          value={formatNumber(totalPending)}
          detail={totalPending > 0 ? "Hay contenido pendiente de auditoría." : "Sin pendientes."}
          Icon={ShieldCheck}
        />
        <MasterCard title="Tutorados" value={learners.length} Icon={UsersRound} />
        <MasterCard
          title="Con actividad"
          value={activeLearners}
          detail={`${completedCourses} cursos completados`}
          Icon={Activity}
        />
        <MasterCard
          title="Servicio de IA"
          value={
            health.isLoading
              ? "Comprobando"
              : health.isError
                ? "Sin conexión"
                : health.data?.providerConfigured
                  ? "Disponible"
                  : "No disponible"
          }
          Icon={Database}
        />
      </section>

      {platform.missing.length > 0 ? (
        <p className="rounded-xl border border-gold/25 bg-gold/5 p-4 font-sans text-xs text-gold">
          Hay datos de centro pendientes de preparar. La app sigue funcionando con el contenido
          local.
        </p>
      ) : null}

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gold/25 bg-gold/5 p-4">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 font-sans text-[10px] font-bold uppercase tracking-[0.18em] text-gold">
            <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
            Distribución
          </p>
          <p className="mt-1 font-sans text-sm text-muted-foreground">
            La app y el APK se publican desde la PaaS. La Cuenta Maestra controla el canal; el
            alumno instala y estudia por su cuenta.
          </p>
        </div>
        <Link to="/admin" search={{ seccion: "distribucion" }} className={primaryLink}>
          Abrir distribución
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>

      <section>
        <div className="flex items-end justify-between gap-3">
          <h2 className="font-serif text-xl text-foreground">Centros</h2>
          <Link to="/admin" search={{ seccion: "centros" }} className={secondaryLink}>
            Gestionar
          </Link>
        </div>
        {tenants.isLoading ? (
          <LoadingState className="mt-3" label="Cargando centros…" rows={2} />
        ) : tenants.error ? (
          <ErrorState
            compact
            className="mt-3"
            title="No se pudieron cargar los centros"
            description={tenants.error.message}
            onRetry={() => void tenants.refetch()}
          />
        ) : tenantList.length === 0 ? (
          <EmptyState
            compact
            className="mt-3"
            icon={Building2}
            title="Todavía no hay centros"
            description="Crea el primero desde Centros y roles."
            action={
              <Link to="/admin" search={{ seccion: "centros" }} className={primaryLink}>
                Crear centro
              </Link>
            }
          />
        ) : (
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {tenantList.map((tenant) => (
              <li key={tenant.id} className="rounded-2xl border border-line bg-surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-serif text-lg text-foreground">{tenant.name}</p>
                    <p className="font-sans text-[11px] font-semibold text-muted-foreground">
                      {tenant.memberCount} personas · {tenant.sourceCount} fuentes
                    </p>
                  </div>
                  <span className="rounded-full border border-line px-2.5 py-1 font-sans text-[10px] font-bold text-muted-foreground">
                    {tenant.pendingCount} por revisar
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-line bg-surface p-5">
        <h2 className="font-serif text-xl text-foreground">Alertas</h2>
        <ul className="mt-3 space-y-2 font-sans text-sm text-muted-foreground">
          <li>
            {queue.isLoading
              ? "Comprobando la cola de revisión…"
              : (queue.data?.length ?? 0) > 0
                ? `${queue.data?.length} elementos esperan revisión.`
                : "No hay contenido pendiente de revisión."}
          </li>
          <li>
            {health.isError
              ? "No se pudo comprobar el servicio de IA."
              : health.data?.providerConfigured
                ? "El servicio de IA está disponible."
                : "El servicio de IA no está configurado."}
          </li>
        </ul>
      </section>
    </div>
  );
}

export function MasterCentersPanel() {
  return (
    <div className="space-y-6">
      <MasterPageHeader
        title="Centros y roles"
        description="Altas, asignaciones y permisos de cada centro."
      />
      <PlatformAdminCenters />
      <details className="rounded-2xl border border-line bg-surface">
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2 px-4 font-serif text-xl text-foreground">
          <UsersRound className="h-4 w-4 text-gold" aria-hidden="true" />
          Permisos de tutor
        </summary>
        <div className="border-t border-line p-4">
          <AdminUsers />
        </div>
      </details>
    </div>
  );
}

export function MasterAuditPanel() {
  return (
    <div className="space-y-6">
      <MasterPageHeader
        title="Auditoría de contenido"
        description="Revisa, aprueba o rechaza las fuentes que esperan validación."
      />
      <PlatformAuditQueue />
    </div>
  );
}

export function MasterObservatoryPanel() {
  const fetchProgress = useServerFn(adminListAcademyProgress);
  const [query, setQuery] = useState("");
  const progress = useQuery({
    queryKey: ["admin-academy-progress"],
    queryFn: () => fetchProgress(),
  });

  const rows = progress.data ?? [];
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter(
      (row) => row.name.toLowerCase().includes(term) || row.email.toLowerCase().includes(term),
    );
  }, [query, rows]);

  const active = rows.filter((row) => row.courses.length > 0).length;
  const completed = rows.reduce((sum, row) => sum + row.completedCourses, 0);
  const courseCount = rows.reduce((sum, row) => sum + row.courses.length, 0);
  const average =
    courseCount === 0
      ? 0
      : Math.round(
          rows.reduce(
            (sum, row) =>
              sum + row.courses.reduce((courseSum, course) => courseSum + course.averageScore, 0),
            0,
          ) / courseCount,
        );

  return (
    <div className="space-y-6">
      <MasterPageHeader
        title="Observatorio de aprendizaje"
        description="Actividad, dominio y evolución de los tutorados."
      />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MasterCard title="Tutorados" value={rows.length} Icon={UsersRound} />
        <MasterCard title="Con actividad" value={active} Icon={Activity} />
        <MasterCard title="Cursos cerrados" value={completed} Icon={GraduationCap} />
        <MasterCard title="Media global" value={`${average}%`} Icon={BookOpenCheck} />
      </section>

      <label className="block font-sans text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
        Buscar tutorado
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Nombre o correo"
          className="mt-1 min-h-11 w-full rounded-xl border border-line bg-background px-3 font-sans text-sm text-foreground outline-none focus:border-gold/50"
        />
      </label>

      {progress.isLoading ? (
        <LoadingState label="Cargando actividad…" rows={3} />
      ) : progress.error ? (
        <ErrorState
          title="No se pudo cargar la actividad"
          description={progress.error.message}
          onRetry={() => void progress.refetch()}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          compact
          icon={Activity}
          title="Sin actividad que mostrar"
          description="Cuando los tutorados abran sus cursos aparecerán aquí."
        />
      ) : (
        <ul className="space-y-3">
          {filtered.map((row) => (
            <li key={row.userId} className="rounded-2xl border border-line bg-surface p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-serif text-lg text-foreground">
                    {row.name || "Sin nombre"}
                  </p>
                  <p className="truncate font-sans text-[11px] font-semibold text-muted-foreground">
                    {row.email}
                  </p>
                </div>
                <p className="font-sans text-[11px] font-semibold text-muted-foreground">
                  Última actividad: {row.lastActivity ? formatDate(row.lastActivity) : "Sin datos"}
                </p>
              </div>
              {row.courses.length === 0 ? (
                <p className="mt-3 rounded-xl border border-line bg-background p-3 font-sans text-xs text-muted-foreground">
                  Todavía no ha abierto ningún curso.
                </p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {row.courses.map((course) => (
                    <li key={course.id}>
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="min-w-0 truncate font-serif text-base text-foreground">
                          {course.title}
                        </span>
                        <span className="shrink-0 font-sans text-[11px] font-semibold text-muted-foreground">
                          {course.completed}/{course.total} · {course.percent}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
                        <div
                          className={`h-full rounded-full ${
                            course.completedAll ? "bg-emerald-500" : "bg-gold"
                          }`}
                          style={{ width: `${course.percent}%` }}
                        />
                      </div>
                      <p className="mt-1 font-sans text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                        Media {course.averageScore}/100 · Nivel {course.level}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function MasterCorpusPanel() {
  const platform = usePlatform();
  const corpus = useRagCorpus();
  const [filter, setFilter] = useState<SourceFilter>("all");

  return (
    <div className="space-y-6">
      <MasterPageHeader
        title="Corpus y RAG"
        description="Fuentes, fragmentos, citas y estado de preparación del centro activo."
        action={
          <Link to="/sources" className={secondaryLink}>
            Abrir biblioteca
          </Link>
        }
      />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MasterCard title="Fuentes locales" value={corpus.documents.length} Icon={LibraryBig} />
        <MasterCard title="Pasajes" value={formatNumber(corpus.stats.chunks)} Icon={Database} />
        <MasterCard title="Centro" value={platform.tenant?.name ?? "Sin centro"} Icon={Building2} />
        <MasterCard
          title="Preparación"
          value={platform.ready ? "Disponible" : "Pendiente"}
          Icon={ShieldCheck}
        />
      </section>

      <section className="rounded-2xl border border-line bg-surface p-4">
        <h2 className="font-serif text-xl text-foreground">Fuentes del centro</h2>
        <div
          role="group"
          aria-label="Filtrar fuentes por estado"
          className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {SOURCE_FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={filter === item.id}
              onClick={() => setFilter(item.id)}
              className={`min-h-11 shrink-0 rounded-full border px-4 py-2 font-sans text-xs font-bold transition-colors ${
                filter === item.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-line bg-surface text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="mt-3">
          <PlatformSourceList compact filter={filter} onClearFilter={() => setFilter("all")} />
        </div>
      </section>

      <p className="rounded-xl border border-line bg-surface p-4 font-sans text-xs text-muted-foreground">
        El índice y las citas se preparan automáticamente al subir una fuente. Esta consola solo
        muestra el estado; no cambia el contenido ni los permisos.
      </p>
    </div>
  );
}

export function MasterCoursesPanel() {
  return (
    <div className="space-y-6">
      <MasterPageHeader
        title="Cursos y certificados"
        description="Catálogo publicado, asignación de cursos y progreso de los tutorados."
        action={
          <Link to="/academia" className={secondaryLink}>
            Ver academia
          </Link>
        }
      />

      <section className="rounded-2xl border border-line bg-surface p-4">
        <h2 className="font-serif text-xl text-foreground">Catálogo publicado</h2>
        <ul className="mt-3 grid gap-3 md:grid-cols-2">
          {ACADEMY_CATALOG.slice(0, 6).map((course) => (
            <li key={course.id} className="rounded-xl border border-line bg-background p-3">
              <p className="font-serif text-base text-foreground">{course.title}</p>
              <p className="mt-1 font-sans text-[11px] font-semibold text-muted-foreground">
                {ACADEMY_TRACKS.find((track) => track.id === course.track)?.label ?? "Curso"} ·{" "}
                {course.lessons.length} módulos · {course.minutes} min
              </p>
              <span className="mt-2 inline-flex rounded-full border border-emerald-500/30 bg-emerald-500/5 px-2.5 py-1 font-sans text-[10px] font-bold text-emerald-600">
                Publicado
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="font-serif text-xl text-foreground">Progreso y asignación</h2>
        <AdminAcademy />
      </section>
    </div>
  );
}

const DISTRIBUTION_STEPS = [
  [
    "01",
    "La Cuenta Maestra publica",
    "La PaaS es el punto de entrada y el canal oficial de la app.",
  ],
  ["02", "El alumno instala", "PWA o APK; no necesita Cuenta Maestra para instalar ni estudiar."],
  [
    "03",
    "La app crea su recorrido",
    "Biblioteca, RAG local, estudio, examen y academia con cuenta propia.",
  ],
  [
    "04",
    "La PaaS conserva la rectoría",
    "Auditoría, corpus y observatorio reciben solo lo que la app sincroniza.",
  ],
] as const;

export function MasterDistributionPanel() {
  const [copied, setCopied] = useState(false);
  const [installUrl, setInstallUrl] = useState(APP_INSTALL_PATH);

  useEffect(() => {
    setInstallUrl(appInstallUrl(window.location.origin));
  }, []);

  const copyInstallUrl = async () => {
    try {
      await navigator.clipboard.writeText(installUrl);
      setCopied(true);
      toast.success("Enlace de instalación copiado.");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("No se pudo copiar el enlace. Selecciónalo manualmente.");
    }
  };

  return (
    <div className="space-y-6">
      <MasterPageHeader
        title="Distribución de la app"
        description="La app y el APK salen de la PaaS. La Cuenta Maestra controla el canal y la versión; el alumno instala y estudia con su propia cuenta."
        action={
          <Link to="/" className={secondaryLink}>
            Abrir app
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MasterCard
          title="Versión de build"
          value={BUILD_INFO.version}
          detail="Artefacto web actual"
          Icon={Smartphone}
        />
        <MasterCard
          title="Canales"
          value="PWA + APK"
          detail="Instalador público y GitHub Releases"
          Icon={Globe2}
        />
        <MasterCard
          title="Cuenta de estudio"
          value="Independiente"
          detail="No requiere Cuenta Maestra"
          Icon={ShieldCheck}
        />
        <MasterCard
          title="Rectoría"
          value="Cuenta Maestra"
          detail="Publica, audita y observa"
          Icon={LayoutDashboard}
        />
      </section>

      <section className="grid gap-4 md:grid-cols-3" aria-label="Canales de distribución">
        <article className="flex flex-col rounded-2xl border border-line bg-surface p-5">
          <Globe2 className="h-5 w-5 text-gold" aria-hidden="true" />
          <h2 className="mt-3 font-serif text-xl text-foreground">PWA instalable</h2>
          <p className="mt-1 flex-1 font-sans text-sm leading-relaxed text-muted-foreground">
            iPhone, iPad, Android y escritorio. El instalador público abre la misma app que publica
            la PaaS.
          </p>
          <Link to="/instalar" className={secondaryLink + " mt-4 w-full"}>
            Abrir instalador
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </article>

        <article className="flex flex-col rounded-2xl border border-line bg-surface p-5">
          <Download className="h-5 w-5 text-gold" aria-hidden="true" />
          <h2 className="mt-3 font-serif text-xl text-foreground">APK Android</h2>
          <p className="mt-1 flex-1 font-sans text-sm leading-relaxed text-muted-foreground">
            Cliente Capacitor de la academia. La release publica el APK firmado en GitHub Releases.
          </p>
          <a
            href={APP_RELEASE_URL}
            target="_blank"
            rel="noreferrer"
            className={secondaryLink + " mt-4 w-full"}
          >
            Descargar APK
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </article>

        <article className="flex flex-col rounded-2xl border border-gold/25 bg-gold/5 p-5">
          <LayoutDashboard className="h-5 w-5 text-gold" aria-hidden="true" />
          <h2 className="mt-3 font-serif text-xl text-foreground">Abrir la app</h2>
          <p className="mt-1 flex-1 font-sans text-sm leading-relaxed text-muted-foreground">
            Comprueba el recorrido real del alumno. La app conserva su propia navegación y su propia
            cuenta.
          </p>
          <Link to="/" className={primaryLink + " mt-4 w-full"}>
            Abrir app
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </article>
      </section>

      <section
        className="rounded-2xl border border-line bg-surface p-5"
        aria-labelledby="enlace-title"
      >
        <h2 id="enlace-title" className="font-serif text-xl text-foreground">
          Enlace de distribución
        </h2>
        <p className="mt-1 font-sans text-sm text-muted-foreground">
          Comparte este enlace con alumnos y tutores. Es público, pero la app sigue siendo
          independiente de la PaaS.
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            readOnly
            value={installUrl}
            aria-label="Enlace de instalación de la app"
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-background px-3 font-mono text-xs text-foreground"
          />
          <button
            type="button"
            onClick={() => void copyInstallUrl()}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-background px-4 font-sans text-sm font-bold text-foreground transition-colors hover:border-gold/40 hover:text-gold"
          >
            {copied ? (
              <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4 text-gold" aria-hidden="true" />
            )}
            {copied ? "Copiado" : "Copiar"}
          </button>
        </div>
      </section>

      <section
        className="rounded-2xl border border-line bg-surface p-5"
        aria-labelledby="circuito-title"
      >
        <h2 id="circuito-title" className="font-serif text-xl text-foreground">
          Circuito de soberanía
        </h2>
        <ol className="mt-4 grid gap-3 md:grid-cols-2">
          {DISTRIBUTION_STEPS.map(([number, title, detail]) => (
            <li key={number} className="flex gap-3 rounded-xl border border-line bg-background p-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-gold/10 font-mono text-[10px] font-bold text-gold">
                {number}
              </span>
              <span className="min-w-0">
                <span className="block font-sans text-sm font-bold text-foreground">{title}</span>
                <span className="mt-0.5 block font-sans text-xs leading-relaxed text-muted-foreground">
                  {detail}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <p className="rounded-xl border border-gold/25 bg-gold/5 p-4 font-sans text-xs leading-relaxed text-gold">
        La app no pide Cuenta Maestra. La Cuenta Maestra no entra al recorrido del alumno: publica
        la app, audita el corpus y observa el progreso agregado desde la PaaS.
      </p>
    </div>
  );
}

export function MasterSettingsPanel() {
  const corpus = useRagCorpus();

  return (
    <div className="space-y-6">
      <MasterPageHeader
        title="Configuración"
        description="Estado de la IA, claves gestionadas e integraciones. Ninguna clave se muestra en el navegador."
        action={
          <Link to="/admin/evals" className={secondaryLink}>
            Banco de evals
          </Link>
        }
      />

      <DiagnosticPanel documents={corpus.documents} />

      <details className="rounded-2xl border border-line bg-surface">
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2 px-4 font-serif text-xl text-foreground">
          <BookOpenCheck className="h-4 w-4 text-gold" aria-hidden="true" />
          Preguntas y disciplinas
        </summary>
        <div className="space-y-6 border-t border-line p-4">
          <AdminQuestions />
          <AdminDisciplines />
        </div>
      </details>

      <details className="rounded-2xl border border-line bg-surface">
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2 px-4 font-serif text-xl text-foreground">
          <MessageSquare className="h-4 w-4 text-gold" aria-hidden="true" />
          Diálogos guardados
        </summary>
        <div className="border-t border-line p-4">
          <AdminDialogues />
        </div>
      </details>
    </div>
  );
}
