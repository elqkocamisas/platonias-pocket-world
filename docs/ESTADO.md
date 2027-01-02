# Estado del proyecto

Última actualización: 2026-12-16 · versión 2.0.0

## Reestructuración SaaS — fuentes, academia, diálogos y podcast

La app usa como frontend principal el **minimalista** de la segunda PWA y conserva la PWA original
completa, sin eliminar rutas ni funciones:

- Navegación principal: **Fuentes** (`/sources`), **Academia** (`/academia`), **Diálogos**
  (`/dialogues`), **Podcast** (`/podcast`) y **Cuenta** (`/account`); portada en `/`.
- La PWA original está en `/clasico`: Sistema, Mapa, Laboratorio, Estudio, Progreso y Semántica.
- Las rutas `/map`, `/lab`, `/study`, `/progress` y `/semantics` siguen activas.
- `/academia` es privada: exige sesión y ofrece catálogo, matrícula, tres módulos por curso,
  progreso y certificado.
- Los módulos pueden fundamentar el diálogo guiado en las fuentes subidas: recuperación BM25 local,
  citas visibles y evaluación que exige conectar con el pasaje.
- El estudio mayéutico muestra un panel RAG con las fuentes activas, su número de pasajes, el
  interruptor RAG/general, la subida de nuevas fuentes y todas las citas de cada turno.
- Las rutas de academia usan `AcademyShell`, una cáscara mínima sin navegación global; `/admin`
  usa `MasterShell`, la consola vertical de la PaaS.
- Dos recorridos independientes: la app de estudio (`/`, `/sources`, `/aprender`, `/academia`) se
  instala como PWA o APK y no necesita Cuenta Maestra; la PaaS (`/paas`, `/admin`) es la consola de
  rectoría. La app y el APK se publican desde `/admin?seccion=distribucion` y `/instalar` es la
  puerta pública de descarga.
- `/admin` incluye «Progreso de tutorados»: el tutor ve avance, media, cursos cerrados y última
  actividad; puede asignar cursos y reiniciar recorridos.
- `/inicio` redirige a `/`.
- Los diálogos se pueden guardar en la cuenta desde `/dialogues`.
- `/account` reúne perfil, área preferida, seguridad, diálogos guardados y borrado de datos.
- `/podcast` convierte los diálogos guardados en episodios resumidos por IA. El resumen se cachea
  en `localStorage` por cuenta y se puede escuchar con `speechSynthesis`. Si no hay proveedor de IA,
  se genera un resumen local extractivo.
- El APK es el cliente Android de la academia privada y abre `/academia`; el resto del SaaS queda en segundo plano.
- La academia sincroniza el progreso en una fila reservada de `saved_dialogues`; la evaluación es
  determinista y el certificado se emite al cerrar los tres módulos.

> **Corrección de estado (A1–A3).** Las secciones que siguen conservan el histórico de los sprints.
> El estado vigente es el de este bloque; donde haya contradicción, manda este bloque.

## Estado vigente al cerrar A3

### Hecho

- Migración aditiva `supabase/migrations/20261216233000_llm_gateway.sql`, con tablas, RPC y
  políticas propias de lectura y borrado. **Preparada, no aplicada todavía.**
- Diagnóstico de esquema y error visible `servicio-no-configurado`.
- Banco de evals: 3 temarios sintéticos de 50 páginas equivalentes, 10 conceptos por temario,
  30 casos y umbrales documentados en `docs/EVALS.md`.
- Arnés de evals con proveedor falso y comando real `npm run eval`, que falla de forma visible si
  faltan secretos.
- Ruta `/admin/evals` protegida con la comprobación de administrador existente.
- Seccionado en Web Worker con respaldo síncrono y reintento en `/semantics`.
- Versión y commit visibles en `/account`.
- Movimiento reducido respetado en CSS.
- Borradores de `/privacidad` y `/terminos`, enlazados desde el pie.
- Documentos `docs/DECISIONES.md`, `docs/RUNBOOK.md`, `docs/RECORRIDO-PRUEBA.md` y
  `docs/DICTAMEN.md`.

### Evidencia

- `npx vitest run`: **32 archivos, 178 tests, 0 fallos**.
- `npx tsc --noEmit`: 0 errores.
- `npm run build`: correcto.
- **Nivel 3** en pasarela, semántica, evals, worker, borrado y accesibilidad automatizada.
- **Nivel 4** pendiente: proveedor real, migración aplicada y dispositivo.

### Pendiente

- Aplicar la migración en Supabase y verificar RLS.
- Configurar secretos y archivar un `resultados-YYYY-MM-DD.json` real.
- Validación humana de temarios, conceptos y casos por Alberto.
- Recorrido PWA en iPhone y Android; APK solo si se entrega.
- Revisión humana de privacidad y términos.
- Decisión e implementación del borrado completo de la cuenta Auth (D4).
- Bloques B y C del plan.

## Fase A — Pasarela LLM segura

### Hecho

- Contrato compartido y errores visibles en `src/lib/llm/`.
- Validación manual de fuente (≤ 12.000 caracteres), respuesta (≤ 6.000), documento y versión de consentimiento.
- Proveedor HTTP compatible con OpenAI, solo en servidor:
  - `LLM_API_KEY`
  - `LLM_BASE_URL`
  - `LLM_MODEL`
  - `LLM_MODELS`
  - `LLM_TIMEOUT_MS` opcional.
- Rotación de hasta 3 modelos ante `429` o modelo retirado; `Retry-After` acotado a 60 s.
- Gateway con sesión obligatoria, consentimiento por documento y cuota diaria atómica.
- Códigos: `sin-sesion`, `sesion-caducada`, `sin-conexion`, `cuota-proveedor`, `cuota-diaria`, `respuesta-invalida`, `proveedor-ausente`, `sin-consentimiento` y `solicitud-invalida`.
- Cliente con puerto `LlmProvider`, proveedor falso, HTTP, reintento con backoff, circuito de corte y respaldo local.
- Insignia de motor en `/study`.
- Panel de diagnóstico y consentimiento por documento en `/account`.
- Sesión consultada directamente con Supabase en los componentes nuevos, sin depender del `AuthContext` existente.
- Logs del gateway solo con código, estado, modelo, latencia y longitudes; sin texto ni respuestas.

### Pendiente

- Aplicar la migración aditiva `supabase/migrations/20261216233000_llm_gateway.sql` tras confirmación.
- Configurar secretos reales del proveedor.
- Probar con proveedor real y en dispositivo; sin eso no hay evidencia nivel 4.
- Fase C.

### Decisiones

- Consentimiento verificado en servidor mediante `public.llm_document_consent`; el cliente no es la única barrera.
- Cuota por defecto: 30 peticiones/día y 120.000 caracteres/día, por debajo del límite gratuito de OpenRouter de 50 peticiones/día con menos de 10 créditos.
- No se usa la pasarela de IA de Lovable.
- La app sigue funcionando sin LLM: todo fallo vuelve al motor local por elemento.
- No se ha modificado RAG, `lagrange.ts`, Auth, RLS existente ni tablas de Supabase.
- Se creó una migración aditiva en `supabase/migrations/20261216233000_llm_gateway.sql`; Lovable sigue gestionando la aplicación de esa carpeta.

### Evidencia

- **Nivel 2, implementado:** módulos, funciones de servidor, UI y documentación.
- **Nivel 3, probado con proveedor falso:** 31 tests nuevos; 78 tests en total.
- **Nivel 4, proveedor real o dispositivo:** no realizado.
- Build de producción correcto.
- `tsc --noEmit` correcto.
- ESLint focalizado de módulos nuevos y `/study` correcto; `/account` conserva 20 avisos Prettier preexistentes que no se han reformateado para no tocar lo existente.
- No se ha ejecutado el SQL ni se ha llamado a un proveedor real.

### Límites verificados (2026-12-16)

- Supabase Edge Functions: 150 s de wall clock en Free, 150 s de idle timeout, 2 s de CPU, 256 MB y 500.000 invocaciones incluidas en Free.
  - https://supabase.com/docs/guides/functions/limits
  - https://supabase.com/pricing
- Lovable Cloud: plan Free con 20 Cloud credits/mes, oferta temporal; el backend consume Run credits. El hosting es gratuito.
  - https://docs.lovable.dev/features/cloud
  - https://docs.lovable.dev/introduction/credits-and-usage
- OpenRouter modelos `:free`: 20 peticiones/minuto y 50/día con menos de 10 créditos comprados; 1.000/día desde 10 créditos.
  - https://openrouter.ai/docs/api-reference/limits

### Cómo comprobar

```bash
npx tsc --noEmit
npx vitest run
npm run build
```

### Nota de coste

Lovable Cloud no garantiza coste cero absoluto: la subvención Free es de 20 Cloud credits/mes y es temporal. Si se exige cero absoluto, hay que revisar el alojamiento antes de continuar.

## Fase B — Semántica por LLM sobre documentos largos

### Hecho

- Seccionado desde los chunks existentes, sin modificar el corpus:
  - reconstrucción con eliminación de solapamientos;
  - tramos de 8.000 a 10.000 caracteres;
  - cortes en encabezados, saltos de página y finales de frase.
- Citas verificadas por normalización de espacios, guiones, mayúsculas y tildes; se almacena el fragmento original localizado en la fuente.
- Todo concepto, pregunta, evaluación y explicación con cita no verificada se descarta.
- Fusión de conceptos duplicados por etiqueta normalizada y similitud léxica, sin embeddings.
- Esquema de temas y prerrequisitos construido solo con etiquetas.
- Prompts versionados en `src/lib/semantics/prompts/v1.ts`, con delimitadores y defensa contra inyección.
- Almacén local aditivo `lagrange-semantics` v1:
  - secciones, conceptos, preguntas, trabajos y metadatos;
  - no se ha tocado `lagrange-corpus` ni `lagrange-academy`.
- Cola reanudable:
  - concurrencia 1;
  - backoff y `Retry-After`;
  - tope diario;
  - pausa por cuota, consentimiento o proveedor ausente;
  - reanudación manual; la reapertura real de IndexedDB se prueba en el Sprint 2.
- Preguntas del primer tramo para 3–5 conceptos; el resto se genera bajo demanda desde `/semantics`.
- Filtro de calidad: cita verificada, enunciado sin la respuesta, longitud mínima y sin duplicados evidentes.
- Evaluación semántica con veredicto, razonamiento y cita; cualquier fallo del proveedor cae al evaluador heurístico local.
- Repregunta y explicación semántica; si falla el LLM, se usa el texto local.
- Ruta nueva `/semantics` con:
  - estimación de llamadas y duración;
  - confirmación antes de empezar;
  - progreso por tramo;
  - pausa/cancelación;
  - conceptos, temas y preguntas.
- Enlace desde `/sources`.
- `/study` incorpora preguntas semánticas de forma aditiva y mantiene las locales como respaldo.

### Pendiente

- Aplicar el SQL de Fase A; sin él no se puede verificar consentimiento ni cuota en servidor.
- Configurar proveedor real.
- Probar el flujo completo con proveedor real y en dispositivo.
- Validar la calidad de las preguntas y citas con documentos reales; la evidencia actual es nivel 3.
- Fase C.

### Decisiones

- No se ha añadido ninguna migración de Supabase para la Fase B.
- No se han añadido dependencias nuevas.
- No se ha cambiado la lógica de academia ni `academy-store.ts`; solo se añadieron campos opcionales de cita y motor a `AnswerEvaluation`.
- El seccionado reconstruye el texto desde los chunks porque el corpus no guarda el texto completo.
- La generación de preguntas del resto de tramos es explícita y bajo demanda para no gastar cuota.

### Evidencia

- **Nivel 2, implementado:** módulos, cola, ruta, integración en Estudio y documentación.
- **Nivel 3, probado con proveedor falso:** 23 tests nuevos; **101 tests en total**.
- **Nivel 4, proveedor real o dispositivo:** no realizado.
- `tsc --noEmit` correcto.
- `npm run build` correcto.
- ESLint focalizado correcto.
- Documento sintético de 60 páginas seccionado en tramos de 8.000–10.000 caracteres.
- Las citas almacenadas son fragmentos originales de la fuente; las inventadas se descartan y las diferencias solo de formato se mapean al original.
- Probados 429 con `Retry-After`, caída de red, pausa por cuota, tope diario, cancelación y reanudación.

## Sprint 1 — Fiabilidad del núcleo

### Hecho

- Decisiones D1, D2 y D3 registradas en `docs/DECISIONES.md`.
- D1: `locateCitation` normaliza para comparar, respeta fronteras de palabra y devuelve el fragmento original por mapeo de desplazamientos. El texto del modelo no se guarda como cita.
- D2: `evaluateSemanticAnswer` usa el fallback heurístico en fallo de proveedor, JSON inválido, veredicto inválido y cita no verificada. `toStudyQuestion` rellena `referenceTerms` desde la respuesta y la cita.
- D3: la fábrica `createLlmProvider` compone `HttpLlmProvider` con `withRetry` y `CircuitBreakerProvider`; `/study` y `/semantics` la usan.
- Repreguntas: el razonamiento del modelo se filtra con `questionLeaksAnswer`; si filtra, se usa la repregunta local.
- Preguntas: filtro de duplicados por similitud léxica.
- Inyección: `neutralizeDelimiters` neutraliza `<documento>`, `<concepto>` y `<respuesta>` en fuente, foco y respuesta.

### Evidencia

- **Nivel 3, prueba automatizada:** `npx vitest run` — 18 archivos, 115 tests, 0 fallos.
- `npx tsc --noEmit` correcto.
- `npm run build` correcto.
- `npx eslint` sobre los archivos tocados correcto.
- Tests nuevos: citas originales, fallback con proveedor caído/JSON inválido/cita no verificable, fábrica con reintento y circuito, repregunta sin fuga, duplicados y neutralización de delimitadores.
- **Nivel 4:** pendiente de proveedor real y dispositivo.

### Pendiente

- Sprint 2: completado en esta rama (IndexedDB real, borrado en cascada, `/progress` semántico y prueba offline).
- Sprint 3: migración de pasarela, errores de servicio no configurado y aviso de proveedor.
- Sprint 4: banco de evals y umbrales.
- Sprint 5: completado en A3 (versión visible, worker, accesibilidad, privacidad, RUNBOOK y RECORRIDO-PRUEBA).

## Sprint 2 — Persistencia y borrado

### Hecho

- `fake-indexeddb` `^6.2.9` como `devDependency` solo para tests; justificado en D5.
- Pruebas con IndexedDB real para:
  - apertura de `lagrange-corpus` y `lagrange-academy` v1 con datos previos;
  - persistencia y reapertura de `lagrange-semantics`;
  - tope diario persistente entre ejecuciones (`daily-calls:YYYY-MM-DD`);
  - borrado en cascada de la semántica al eliminar una fuente;
  - arranque offline: recuperar un documento sintético, formular la pregunta y corregirla sin red.
- Tope diario local persistente en la cola semántica, además de la cuota del servidor.
- `removeDocumentWithData` borra la fuente y su semántica; `/sources` borra también el consentimiento del servidor si hay sesión.
- `/account` incorpora **Borrar mis datos**: vacía corpus, academia, semántica y preferencia local, y borra consentimientos y cuota del servidor.
- `/progress` fusiona preguntas locales y semánticas, incluye sus repasos y muestra el contador «Preguntas IA».
- La migración `20261216233000_llm_gateway.sql` añade políticas de borrado propias para consentimiento y cuota. Siguen pendientes de aplicar por Alberto.

### Evidencia

- `npx vitest run` — 21 archivos, **125 tests**, 0 fallos.
- `npx tsc --noEmit` correcto.
- `npm run build` correcto.
- ESLint focalizado correcto en los módulos y tests nuevos. `account.tsx` conserva errores Prettier previos en líneas no tocadas; no se reformateó para no mezclar cambios.
- **Nivel 3** en persistencia, reapertura, tope diario, borrado en cascada y arranque offline con documento sintético.
- **Nivel 4** pendiente de dispositivo y de aplicar el SQL.

### Pendiente

- Aplicar las políticas de borrado del SQL y verificar el borrado real contra Supabase.
- Diseño de borrado completo de la cuenta Auth con `service_role`; no implementado.
- Sprint 3: migración de la pasarela, errores de servicio no configurado y aviso de proveedor.
