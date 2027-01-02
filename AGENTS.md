<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Reglas del proyecto

- La app es un **SaaS** desplegado como servicio gestionado (PaaS) en Lovable. Cada cuenta tiene su propio espacio de fuentes y diálogos.
- La navegación principal se lee como app de estudio: **Inicio** `/`, **Biblioteca** `/sources`, **Aprender** `/aprender` y **Academia** `/academia`. Tutor `/dialogues` y Mapa `/semantics` viven en el grupo secundario. **Cuenta** `/account`, **Podcast** `/podcast`, **Portal PaaS** `/paas` y **PaaS · Cuenta Maestra** `/admin` quedan en el pie del menú o en la paleta de búsqueda. La academia exige sesión; el rol `admin` actúa como tutor y ve el progreso de los tutorados en `/admin`. La PWA original se conserva en `/clasico` y sus rutas `/map`, `/lab`, `/study`, `/progress` y `/semantics` siguen activas. `/inicio` redirige a `/`.
- El APK es el cliente Android de la academia privada, no una app nativa independiente ni una copia del backend. Carga el despliegue remoto en `/academia` y deja fuentes, diálogos, podcast y PWA clásica en segundo plano.
- El service worker solo se registra en build de producción. Dentro del APK no se registra: el WebView debe recibir siempre la última versión desplegada.

## Roles y acceso

- La **Cuenta Maestra** es siempre `sampayo@gmail.com` (`MASTER_EMAIL` en `src/lib/roles.ts`). Se reconoce por el correo de la sesión y entra directamente, sin inscripción.
- Los demás usuarios adoptan un rol de plataforma: `admin`, `tutor` o `student`. La UI muestra la etiqueta y descripción del rol en la cuenta, el menú lateral y el menú móvil; el rol `student` es el único que necesita matrícula en un itinerario.
- `/instalar` es público: permite instalar la PWA o descargar el APK sin cuenta y sin Cuenta Maestra. Enlaza desde el pie de la app, el menú lateral, el menú móvil, la pantalla de acceso y el portal `/paas`; la publicación oficial vive en `/admin?seccion=distribucion`.
- La autorización real sigue viviendo en Supabase y en las server functions; el correo de la Cuenta Maestra solo añade la entrada de UI y debe tener su rol de administrador en la base de datos para ejecutar acciones de administración.

## Dos recorridos: app y PaaS

La app de estudio y la PaaS son recorridos independientes y complementarios por soberanía. No comparten menú principal ni compiten por la misma entrada.

- **App de estudio:** `/` y `/instalar`. Se instala como PWA o APK, crea una cuenta de estudio y usa Biblioteca, RAG local, Aprender, Academia y Cuenta. No necesita Cuenta Maestra.
- **PaaS:** `/paas` y `/admin`. La Cuenta Maestra es el punto de entrada de la SaaS. Gobierna centros, roles, corpus, auditoría, observatorio y distribución.
- **Puente:** `/admin?seccion=distribucion`. La app y el APK se publican desde la PaaS. `/instalar` es la puerta pública de descarga del mismo artefacto.
- **Cambio de recorrido:** la app enlaza a `PaaS · Cuenta Maestra` solo para administración; la PaaS enlaza a `Abrir app` y su sección `Puente a la app`.
- **Marca:** la app se lee `lagrange · Academia`; la consola se lee `lagrange · PaaS · Cuenta Maestra`.
- Diagramas y criterios UX: `docs/RECORRIDOS.md`, `docs/diagrams/recorridos-app-paas.mmd` y `docs/diagrams/secuencia-distribucion-app.mmd`.

## Arquitectura RAG local

El circuito local de fuentes —extracción, fragmentación, índice, recuperación y composición— sigue ocurriendo en el navegador. Cuando la capa PaaS está aprovisionada, la fuente también se guarda en el centro y se analiza automáticamente en servidor; si no lo está, la biblioteca funciona solo en local.

- `src/lib/rag.ts` — núcleo puro: normalización, tokenizador en español, fragmentación, índice BM25, recuperación, citas y composición de preguntas.
- `src/lib/rag-files.ts` — extracción de PDF, texto, Markdown, CSV, HTML y JSON.
- `src/lib/rag-store.ts` — persistencia en IndexedDB por cuenta (`lagrange-corpus-<user>`), base v1 con almacén `documents`.
- `src/routes/sources.tsx` — página `/sources`: subida, lista, activación/eliminación y vaciado del corpus.
- `src/components/learning/rag-sources-panel.tsx` — panel reutilizable de fuentes RAG: activa/desactiva documentos, muestra pasajes y permite subir más sin salir de Estudio o Tutor.
- `src/routes/aprender/estudio.tsx` — el estudio mayéutico usa las fuentes activas, muestra el estado del RAG y despliega todas las citas de cada turno.
- `src/routes/dialogues.tsx` — página `/dialogues`: cada turno recupera pasajes de las fuentes activas, los cita y permite guardar el diálogo en la cuenta.
- `src/routes/podcast.tsx` — página `/podcast`: lista los diálogos guardados, pide a la IA un resumen con formato de episodio y permite escucharlo con la voz del navegador. Si el proveedor no está disponible, genera un resumen local extractivo. El resumen se cachea en `localStorage` por cuenta y diálogo.
- `src/lib/podcast.ts` — transcripción del diálogo, esquema del resumen, caché local y guion de audio.
- `src/routes/index.tsx` — portada minimalista del frontend nuevo.
- `src/routes/_authenticated/academia/` — catálogo y detalle privado de cursos.
- `src/routes/_authenticated/academia/` — catálogo, detalle, lección, progreso y certificado.
- `src/lib/academia/` — catálogo, evaluación, estado, sincronización, hooks y API del tutor.
- `src/components/admin-academy.tsx` — panel de progreso de cada tutorado.
- `src/routes/clasico.tsx` — PWA original completa: Sistema, Mapa, Laboratorio, Estudio, Progreso y Semántica.
- `src/routes/inicio.tsx` — redirección compatible a `/`.

Los diálogos guardados viven en Supabase y se listan en `/account`, junto al perfil, la seguridad y el borrado de datos. Las fuentes locales permanecen en el navegador; las fuentes PaaS viven en el bucket privado `sources` del centro. La navegación global vive en `src/components/workspace-nav.tsx`: cuatro entradas primarias (Inicio, Biblioteca, Aprender, Academia), grupo secundario de servicios (Tutor, Mapa, Podcast) y cuenta/Cuenta Maestra en el pie del menú y el menú de usuario; `WorkspaceBottomNav` replica las cuatro entradas en móvil. La academia usa `AcademyShell`; `/admin` usa una consola propia y no comparte el menú normal. La academia guarda matrícula y progreso en una fila reservada de `saved_dialogues` (`philosophy_id = "__academia__"`), con caché local y certificado al completar los tres módulos. El tutor la lee con RLS de administrador; no se usa la clave de servicio. Los módulos pueden fundamentarse en el corpus local subido: `src/lib/academia/rag.ts` recupera pasajes, la UI los cita y `evaluateLesson` exige conectar la respuesta con el pasaje cuando el RAG está activo. El catálogo visible usa tres itinerarios (PAU, cursos y oposiciones) y disciplinas (`DISCIPLINAS`); la tabla histórica `philosophies` y la columna `philosophy_id` se conservan porque Lovable gestiona el esquema.

## Flujo de aprendizaje del alumno

La ruta principal del alumno es `/aprender`, con cuatro pasos visibles: Estudio, Examen, Repaso y Progreso. La navegación global sigue en `src/components/workspace-nav.tsx`; "Aprender" sustituye a "Estudiar" en la barra principal, pero `/study` se conserva como práctica avanzada.

- `src/lib/learning/` — estado local-first, generación del examen, informe del tutor y hook de React. Usa IndexedDB (`lagrange-learning`) y mantiene el progreso en el dispositivo.
- `src/routes/aprender/` — hub, estudio mayéutico, examen de 40 preguntas, repaso espaciado y progreso.
- `src/components/learning/` — pestañas y tarjeta de progreso n/40.
- El estudio usa el RAG local existente (`src/lib/rag.ts` y `rag-store.ts`): cada turno recupera pasajes de las fuentes subidas y cita el material.
- A los 40 intercambios se genera un test de 40 preguntas con 3 opciones. Las falladas pasan a repaso; los aciertos actualizan `concept_mastery`; el informe se calcula con datos reales.
- El contrato SQL aditivo para sincronizar con Supabase está en `supabase/paas/student-flow.sql`; usa `tenant_id` (equivalente al `academy_id` del prompt) y RLS por alumno/centro. Lovable debe aplicarlo.
- Diagramas: `docs/diagrams/flujo-io-alumno.mmd` y `docs/diagrams/arquitectura-paas-rag.mmd`.

## Capa PaaS multi-centro

La app puede funcionar como plataforma de un ministerio: un administrador global único, varios centros (tenants) y tutores por centro. El contrato de datos está en `supabase/paas/schema.sql`; no es una migración automática y Lovable debe aplicarlo antes de activar la UI PaaS.

- Tablas: `tenants`, `tenant_members`, `source_documents`, `source_sections`, `analysis_jobs`, `analysis_concepts`, `analysis_questions`, `audit_reviews` y `audit_events`.
- Bucket privado `sources` con ruta `<tenant>/<owner>/<document>/original` y RLS por tenant/propietario.
- RLS: cada centro solo ve sus fuentes; el administrador global ve todos; solo el administrador puede aprobar o rechazar. El trigger `source_documents_protect_audit` impide que un propietario se autopublique.
- Flujo automático: subida → `source_sections` → cola `analysis_jobs` (conceptos por tramo y preguntas del primer tramo) → IA de Lovable → `pending_audit` → revisión superior → `approved`.
- El contenido aprobado se incorpora a `/study` como preguntas auditadas; el resto no se publica.
- La cuenta global de administrador es única (índice parcial cuando el estado de partida lo permite). Los tutores de centro se asignan en `tenant_members`, no con el rol global.
- Código: `src/lib/platform.functions.ts` (server functions), `src/lib/platform/upload.ts` (subida + reanudación), `src/lib/platform/use-platform.tsx` (contexto y tenant activo), `src/components/platform/` (expedientes, centros y auditoría).
- Fallback: si `platform_schema_status()` falta o está incompleto, `PlatformSourceList` muestra el modo local y no se envían archivos.

## APK Android

El APK es un cliente Capacitor de la academia privada. `capacitor.config.ts` fija `server.url` en `https://platonias-pocket-world.lovable.app/academia` (se puede sobrescribir con `CAPACITOR_SERVER_URL`), `appName` en `Academia Lagrange` (override `CAPACITOR_APP_NAME`), `webDir` en `.output/public` y `errorPath` en `offline.html`.

- `src/lib/native.ts` configura barra de estado, splash y botón atrás solo cuando `Capacitor.isNativePlatform()` es verdadero.
- `src/lib/pwa.ts` omite el service worker en el shell nativo para evitar servir una versión vieja.
- `assets/` contiene las fuentes del icono y del splash. `bun run android:assets` regenera los recursos.
- `.github/workflows/android-apk.yml` compila la web, sincroniza Capacitor, firma y publica el APK.
- El APK requiere red para cargar el SaaS y autenticarse. El corpus local sigue en IndexedDB, ligado al origen remoto.

Los detalles de instalación, firma y publicación están en `docs/android-apk.md`. La arquitectura de
la academia, su flujo de entrada/salida y el despliegue PaaS están en `docs/ACADEMIA-SAAS.md`.

## App Windows (Electron)

La app de Windows es un contenedor Electron de la misma release web. No duplica el backend ni el RAG: carga `https://platonias-pocket-world.lovable.app/` y conserva la sesión, el corpus y los datos en Supabase/IndexedDB del origen remoto.

- `electron/main.cjs` — ventana, menú en español, estado de ventana, protocolo externo, permisos y navegación segura. La URL se puede sobrescribir con `LAGRANGE_APP_URL`.
- `electron/preload.cjs` — único puente (`window.lagrangeDesktop`) con reintento, apertura externa e información de la app.
- `electron/offline.html` — pantalla de reintento cuando no hay red.
- `electron-builder.yml` — objetivos `nsis` y `portable` para Windows x64; icono en `build/icon.ico`.
- `bun run electron:dev` — abre el contenedor contra la URL de producción.
- `bun run electron:dist:win` — genera `release/electron/*.exe`. En Linux requiere Wine de 64 y 32 bits, Xvfb y `xauth`; el build se ejecuta con `xvfb-run`.
- La release `v2.0.0` publica `Lagrange.Academia-2.0.0-setup.exe`, `Lagrange.Academia-2.0.0-portable.exe` y `SHA256SUMS.txt`; `/instalar` enlaza al instalador y a la versión portable.
- Los ejecutables no están firmados. Windows SmartScreen puede advertir; la integridad se verifica con el archivo de sumas.

## Jerarquía UX y Cuenta Maestra

La interfaz se organiza en cuatro niveles y una capa transversal. El RAG no es una sección de menú: alimenta Aprender, Tutor, Mapa y Podcast desde Biblioteca.

- **Nivel 0:** `lagrange` e Inicio.
- **Nivel 1:** Biblioteca `/sources`, Aprender `/aprender`, Academia `/academia`.
- **Nivel 2:** Fuentes y corpus; Estudio, Examen, Repaso y Progreso; Cursos, lecciones, Progreso y certificado.
- **Nivel 3:** Tutor `/dialogues`, Mapa `/semantics`, Podcast `/podcast`, accesibles desde Aprender y el menú de servicios.
- **Nivel 4:** Cuenta `/account`, Portal PaaS `/paas` y Cuenta Maestra `/admin`.
- **Capa RAG:** fragmentos, índice y citas; no aparece en la navegación normal.

`/paas` es el portal público de entrada de la Cuenta Maestra y separa los dos recorridos. `/admin` es la consola vertical de la PaaS, con layout propio (`src/components/master/master-shell.tsx`) y módulos en `src/components/master/master-panels.tsx`: puente a la app, panel global, centros y roles, auditoría, observatorio, corpus, cursos, distribución de la app y configuración. La sección Distribución publica PWA y APK, muestra la versión de build y comparte el enlace `/instalar`. Reutiliza las server functions y componentes existentes; no añade lógica de negocio ni cambia RLS, Storage, IndexedDB/BM25 o el gateway de IA. Las vistas de alumno/tutor de la consola son vistas previas con los permisos del administrador, no suplantación de sesión.

## Filtro de entrada: cuenta e inscripción

El flujo normal de la app no se abre hasta que la persona tiene sesión y una inscripción en la academia. La única excepción es la Cuenta Maestra (`platform.isAdmin`), que entra directamente.

- `src/components/access/access-gate.tsx` — pantalla de bienvenida, elección de itinerario y carga. Vive en `__root.tsx` y envuelve el `Outlet`.
- `src/lib/access-stage.ts` — regla pura: `loading`, `guest`, `enroll` o `allow`. Se prueba en `src/test/access-gate.test.ts`.
- Sin sesión se muestra la pantalla de cuenta; con sesión pero sin matrícula se muestra el selector PAU / Cursos / Oposiciones. Al elegir un curso se inscribe y abre su ficha.
- `src/routes/auth.tsx` acepta `?modo=signup` para abrir directamente el registro.
- `/auth`, `/reset-password`, `/privacidad`, `/terminos`, `/instalar` y `/paas` quedan fuera del filtro (`src/lib/public-routes.ts`) y usan el shell público mínimo de `site-shell.tsx`, sin menú lateral ni navegación inferior.

## Ramas de despliegue

- `main` es la PWA PaaS: integración con Lovable, consola de Cuenta Maestra y capa de plataforma. No lleva el filtro de entrada por cuenta e inscripción.
- `release` es la release de cuentas de estudio: parte de `main` y añade el filtro de entrada, el flujo del alumno y la academia con matrícula. Se actualiza integrando `main` con merge, sin reescribir historial.
- Los cambios exclusivos de la release de estudio se mantienen en commits pequeños sobre `release`; si un cambio debe llegar a la PWA PaaS, se integra primero en `main` y después se mergea de vuelta.
