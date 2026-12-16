# Auditoría final — Sistema Lagrange

**Fecha:** 2026-12-16  
**Commit auditado:** `5e01ce9` (`feat(semantica): procesa fuentes por tramos y ancla la mayéutica al texto`)  
**Modo:** auditoría independiente de solo lectura. No se ha modificado código, datos, migraciones, secretos ni configuración.  
**Alcance:** repositorio local y pruebas ejecutadas en este entorno. No se ha llamado a un proveedor real ni se ha probado en dispositivo.

## Veredicto

# NO-GO

No se cumplen las condiciones de GO:

- Hay puntos bloqueantes con estado 🟡 o ❌: **1.2, 1.3, 2.6, 3.4, 3.7, 4.1, 4.2, 5.1, 9.3 y 10.3**.
- **9.3 no tiene nivel 4**: no hay ninguna ejecución con proveedor real.
- **5.1** no cae al motor heurístico local cuando el proveedor falla; devuelve un `incorrect` genérico.
- **4.2** no valida la cita como subcadena literal: normaliza tildes, mayúsculas, espacios y guiones.
- El SQL de consentimiento y cuota (`docs/llm-gateway.sql`) no está aplicado; sin él, la pasarela no puede funcionar en remoto.

## Método y evidencia ejecutada

Comandos ejecutados:

```text
npx vitest run          → 16 archivos, 101 tests, 0 fallos
npx tsc --noEmit        → exit 0
npm run build           → exit 0
npm run lint            → 450 problemas (444 errores Prettier, 6 avisos), preexistentes
npx eslint <módulos semánticos nuevos> → exit 0
```

Lectura directa de los módulos, rutas, pruebas y documentación citados.  
No se ha verificado nada que dependa de Supabase remoto, proveedor real, teléfono o publicación: esos puntos quedan como **no verificables** o **pendientes de Alberto**.

Criterio de puntuación usado en este informe: ✅ = 1, 🟡 = 0,5, ❌/❔ = 0.

---

## 1. Preservación (sin regresiones)

| Punto | Estado | Nivel | Evidencia |
|---|---:|---:|---|
| 1.1 ⛔ Rutas existentes, RAG y `lagrange.ts` conservan comportamiento | ✅ | 3 | `git diff --name-only 47126d5..HEAD -- src/lib/rag.ts src/lib/lagrange.ts src/routes/index.tsx src/routes/map.tsx src/routes/lab.tsx` está vacío. `src/test/rag.test.ts` cubre normalize, chunk, retrieve, `composeMaieutic` y citas; la suite completa pasa. |
| 1.2 ⛔ Auth de Google, RLS y tablas previas sin alterar; migraciones aditivas | ✅ | 2 | `git diff --name-only 47126d5..HEAD -- src/integrations/supabase src/routes/auth.tsx src/lib/auth-context.ts supabase` está vacío; `drizzle/migrations/` no cambia. `docs/llm-gateway.sql` solo crea tablas, políticas y función nuevas. No hay migración aplicada ni prueba de RLS remota. |
| 1.3 ⛔ IndexedDB versionada y aditiva; documentos y chunks previos legibles | ✅ | 2 | `src/lib/rag-store.ts` conserva `DB_NAME = "lagrange-corpus"` y `DB_VERSION = 1`; `src/lib/academy-store.ts` conserva `lagrange-academy` v1. La fase B crea otra base: `src/lib/semantics/store.ts`, `DB_NAME = "lagrange-semantics"`, `SEMANTICS_DB_VERSION = 1`. Los tests usan el fallback en memoria de jsdom, no IndexedDB real. |
| 1.4 La navegación solo añadió entradas nuevas | ✅ | 2 | `src/components/site-shell.tsx` no cambia en `git diff 47126d5..HEAD`. Solo se añade el CTA de `src/routes/sources.tsx` hacia `/semantics`; `/semantics` no está en la barra superior. |

## 2. Bucle pedagógico local

| Punto | Estado | Nivel | Evidencia |
|---|---:|---:|---|
| 2.1 ⛔ Conceptos, pregunta con cita, evaluación con veredicto, puntuación y razonamiento | ✅ | 3 | `src/lib/academy/concepts.ts:extractConcepts`, `questions.ts:buildQuestion`, `evaluate.ts:evaluateAnswer`. Tests: `src/test/academy-domain.test.ts` — «extrae conceptos…», «construye una pregunta con cita textual…», «marca como correcta…», «marca como parcial…», «marca como incorrecta…». |
| 2.2 ⛔ Pistas progresivas que nunca revelan la respuesta | ✅ | 3 | `src/lib/academy/hints.ts:buildHints`, `findHintLeaks`, `assertHintsDoNotRevealAnswer`. Test explícito: `academy-domain.test.ts` — «genera tres pistas progresivas sin revelar la respuesta» y «detecta explícitamente una pista que contiene un término de la respuesta». |
| 2.3 Repregunta y explicación tras N fallos | ✅ | 3 | `src/lib/academy/reprompt.ts:shouldExplain` con `EXPLANATION_AFTER_FAILURES = 3`, `buildReprompt`, `buildExplanation`; `src/routes/study.tsx:canExplain`. Test: `academy-domain.test.ts` — «construye una repregunta y una explicación tras los fallos». |
| 2.4 Perfil de lagunas y SM-2 con tests de intervalos | ✅ | 3 | `src/lib/academy/sm2.ts:scheduleReview`, `isDue`, `qualityFromEvaluation`; `src/lib/academy/gaps.ts:updateGapProfile`, `rankGaps`. Tests: `academy-domain.test.ts` — «programa repasos crecientes con calidad alta», «reinicia el intervalo…», «actualiza y prioriza el perfil de lagunas». |
| 2.5 `/study` y `/progress` con estados vacío, cargando y error | ✅ | 2 | `src/routes/study.tsx` tiene `busy`, bloque de error con «Reintentar», estado «No hay conceptos todavía»; `src/routes/progress.tsx` tiene `busy`, error con «Reintentar», «Todavía no hay fuentes» y sesiones vacías. No hay tests de componente para esos estados. |
| 2.6 ⛔ Funciona sin conexión con documentos reales | 🟡 | 2 | `public/sw.js` cachea shell y navegaciones; `src/lib/rag-store.ts` guarda el corpus en IndexedDB; `src/test/pwa.test.ts` solo valida manifiesto, iconos, offline.html y presencia del SW. No hay prueba offline con un documento real ni en dispositivo. |

## 3. Pasarela LLM

| Punto | Estado | Nivel | Evidencia |
|---|---:|---:|---|
| 3.1 ⛔ Función de servidor con sesión, validación y tamaños | ✅ | 3 | `src/lib/llm-gateway.functions.ts:llmGateway` usa `.middleware([requireSupabaseAuth])`; `src/lib/llm/limits.ts:validateGatewayRequest` limita fuente a 12.000, respuesta a 6.000 y foco a 300. Test: `src/test/llm-gateway.test.ts` — «degrada sin sesión sin llamar al proveedor», «valida los límites de fuente y respuesta». |
| 3.2 Límite de tasa por usuario con tabla aditiva y RLS propia | 🟡 | 2 | `docs/llm-gateway.sql` define `public.llm_daily_usage`, `public.consume_llm_quota` y política `llm_daily_usage_select_own`. No está en `supabase/migrations/`, no está aplicado y no hay test contra SQL real. `src/lib/llm/usage.server.ts:consumeDailyQuota` depende de la RPC. |
| 3.3 Tiempos acotados, JSON estructurado, sin contenido en logs | ✅ | 3 | `src/lib/llm/provider.server.ts:requestModel` usa `AbortController` y `timeoutMs`; `src/lib/llm/schemas.ts:validateTaskData` valida JSON por tarea; `src/lib/llm/gateway-core.ts:log` solo emite códigos, modelo, latencia y longitudes. Test: `llm-gateway.test.ts` — «devuelve el resultado válido y no registra contenido del usuario». El timeout no tiene test específico. |
| 3.4 ⛔ Ninguna clave en cliente ni repositorio | ✅ | 2 | `.env` solo contiene claves públicas de Supabase (`SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_*`); `LLM_API_KEY` solo se lee en `src/lib/llm/provider.server.ts:readProviderConfig`; `SUPABASE_SERVICE_ROLE_KEY` solo en `src/integrations/supabase/client.server.ts`. No hay patrón de clave privada en cliente. No se ha hecho escaneo de historial completo. |
| 3.5 Rotación de modelos y errores visibles | ✅ | 3 | `provider.server.ts:callProvider` rota hasta 3 modelos ante 429/modelo retirado; `src/lib/llm/errors.ts:LLM_ERROR_REASONS` define los motivos; tests `llm-provider.test.ts` — «rota de modelo ante 429», «rota de modelo retirado»; `llm-gateway.test.ts` — 429, red, cuota, inválida. Un fallo de la RPC de cuota se mapea a `proveedor-ausente`, no a `cuota-diaria` (`gateway-core.ts:78-88`). |
| 3.6 Puerto `LlmProvider`, proveedor falso, reintento y circuito | 🟡 | 3 | Existen `src/lib/llm/provider.ts`, `fake-provider.ts`, `retry.ts:withRetry` y `circuit-breaker.ts:CircuitBreakerProvider`, con tests en `llm-client.test.ts`. Pero `grep` demuestra que `withRetry` y `CircuitBreakerProvider` no se usan en producción: `/study` y `/semantics` instancian `HttpLlmProvider` directamente. |
| 3.7 ⛔ Consentimiento por documento, opt-in, revocable, también para ya importados | 🟡 | 3 | `src/lib/llm/consent.ts`, `consent.server.ts`, `consent-panel.tsx` y `gateway-core.ts` implementan opt-in/revocación por `documentId`; `llm-gateway.test.ts` — «no envía nada sin consentimiento del documento» y «aísla el consentimiento por documento». El SQL que crea la tabla no está aplicado, así que no es verificable en remoto. |
| 3.8 Insignia de motor y panel de diagnóstico | ✅ | 2 | `src/components/llm/engine-badge.tsx` muestra «Modo local / IA semántica», motivo y acción; `src/components/llm/diagnostic-panel.tsx` muestra conexión, sesión, servidor, proveedor y cuota; se monta en `src/routes/_authenticated/account.tsx`. Sin test de UI. |

## 4. Semántica por LLM

| Punto | Estado | Nivel | Evidencia |
|---|---:|---:|---|
| 4.1 ⛔ Prompts versionados y defensa contra inyección | ✅ | 2 | `src/lib/semantics/prompts/v1.ts` define `SEMANTIC_PROMPT_VERSION = "semantics-v1"` y `SEMANTIC_SAFETY_RULES` con bloques `<documento>`, `<concepto>` y `<respuesta>` como datos no confiables; `src/lib/llm/prompts.ts:buildPrompt` los usa. No hay test que intente una inyección real. |
| 4.2 ⛔ Cada cita es subcadena literal del texto enviado | 🟡 | 3 | `src/lib/semantics/citations.ts:normalizeCitationText` elimina tildes, mayúsculas, guiones y normaliza espacios; `isVerifiedCitation` compara texto normalizado. `src/test/semantics-citations.test.ts` acepta «BIEN-ESTAR y poder» contra «Bien-estar y poder». Es verificación semántica, no subcadena literal estricta. |
| 4.3 Conceptualización por tramos de 8.000–10.000, nunca >12.000, fusión y esquema | ✅ | 3 | `src/lib/semantics/types.ts` fija `SECTION_MIN_CHARS = 8_000`, `SECTION_MAX_CHARS = 10_000`; `sectioner.ts:sectionizeDocument` reconstruye desde chunks y corta por encabezado, página y frase; `merge.ts:mergeConcepts`; `graph.ts:buildTopicGraph`. Test: `semantics-sectioner.test.ts` con 60 páginas; todas ≤10.000 y las intermedias ≥8.000. |
| 4.4 Cola reanudable: concurrencia 1, backoff, Retry-After, tope, pausa, estimación y cancelación | 🟡 | 3 | `src/lib/semantics/queue.ts:runSemanticQueue` implementa serie, `dailyCap`, `retryAfterMs`, `PAUSE_CODES`, cancelación y `semanticProgress`; `estimateSemanticRun` calcula llamadas. Tests: `semantics-queue.test.ts` — serie (`maxActive = 1`), Retry-After, cuota, tope, cancelación. El tope es por ejecución, no persistente; los tests usan memoria de jsdom, no IndexedDB real. |
| 4.5 Estudio incremental; preguntas solo del primer tramo (3–5); resto en segundo plano | 🟡 | 3 | `planSemanticJobs` solo añade un trabajo `questions` para `sections[0]`; `runner.ts:158-161` usa `FIRST_SECTION_CONCEPTS = 5`; `/semantics` ofrece «Generar preguntas de este tramo» bajo demanda. No hay generación en segundo plano automática para el resto: es bajo demanda. Test: `semantics-queue.test.ts` — «planifica conceptos por sección y preguntas solo del primer tramo». |
| 4.6 Filtro de calidad; preguntas y repreguntas no revelan la respuesta | 🟡 | 2 | `quality.ts:questionLeaksAnswer` y `isAcceptableQuestion` filtran enunciado/cita; test `semantics-quality.test.ts`. No hay comprobación de duplicados entre preguntas, aunque `docs/ESTADO.md` afirma «sin duplicados evidentes». `evaluate.ts:buildSemanticReprompt` inserta el razonamiento del modelo sin comprobar que no contenga la respuesta; no hay test de fuga en repreguntas. |
| 4.7 Evaluación semántica con paráfrasis, respaldo heurístico y repregunta concreta | 🟡 | 3 | `evaluate.ts:evaluateSemanticAnswer` acepta veredicto del modelo con cita verificada; `semantics-runner.test.ts` — «acepta una evaluación con cita verificada». El fallback solo se invoca si la cita no se verifica (`evaluate.ts:90-98`); si el proveedor falla, devuelve `incorrect` genérico (`59-67`). `adapter.ts:toStudyQuestion` deja `referenceTerms: []`, por lo que el fallback heurístico no puede evaluar bien una pregunta semántica. |
| 4.8 Sin embeddings ni dependencias nuevas sin decisión escrita | ✅ | 2 | `git diff --name-only 47126d5..HEAD -- package.json bun.lock` vacío; `merge.ts` usa similitud léxica; `semantics-merge.test.ts` — «mide similitud léxica sin embeddings»; `docs/ESTADO.md` lo declara como decisión. |

## 5. Resiliencia

| Punto | Estado | Nivel | Evidencia |
|---|---:|---:|---|
| 5.1 ⛔ Un fallo del LLM nunca aborta la sesión; cae al motor local por elemento y muestra el motivo | 🟡 | 3 | `study.tsx:245-258` calcula `local` y lo pasa a `evaluateSemanticAnswer`, pero `evaluate.ts:59-67` no usa el fallback en fallo de proveedor; devuelve `verdict: "incorrect"`, `score: 0`, «El evaluador semántico no está disponible». Además `adapter.ts:16` deja `referenceTerms` vacío. La sesión no aborta, pero no cae al motor heurístico correcto. |
| 5.2 Tests de 429, caída, cierre y reanudación, y documento de ≥50 páginas | 🟡 | 3 | `llm-gateway.test.ts` cubre 429 y red; `semantics-queue.test.ts` cubre Retry-After, cuota, tope y cancelación; `semantics-runner.test.ts` cubre reanudación dentro del mismo almacén; `semantics-sectioner.test.ts` usa 60 páginas. No hay simulación de cierre/reapertura real de IndexedDB. El test titulado «cuota diaria y falta de consentimiento» solo ejecuta `cuota-diaria`. |
| 5.3 Nunca queda una sesión sin preguntas si hay respaldo posible | ✅ | 2 | `study.tsx:134-146` combina preguntas semánticas y `academy.questions`; `academy/content.ts:deriveAcademyContent` genera preguntas locales desde los chunks. No hay test específico de este respaldo. |

## 6. Privacidad

| Punto | Estado | Nivel | Evidencia |
|---|---:|---:|---|
| 6.1 ⛔ Ningún texto sin sesión y consentimiento del documento | ✅ | 3 | Solo hay dos llamadas de producción: `src/routes/study.tsx` y `src/routes/semantics.tsx`, ambas con `HttpLlmProvider` sobre `llmGateway`. `llm-gateway.functions.ts` exige `requireSupabaseAuth`; `gateway-core.ts:56-76` comprueba consentimiento antes de llamar al proveedor. Tests: «degrada sin sesión sin llamar al proveedor» y «no envía nada sin consentimiento del documento». Matiz: el cliente puede enviar el texto a **tu** servidor antes de que la pasarela lo rechace; no llega al proveedor. |
| 6.2 Los documentos permanecen en el dispositivo por defecto | ✅ | 2 | `src/lib/rag-store.ts` guarda el corpus en IndexedDB; `src/routes/sources.tsx` y `src/components/source-uploader.tsx` no suben documentos. La única salida es la sección enviada a la pasarela tras consentimiento. |
| 6.3 El aviso menciona qué se envía, a quién y posible uso en planes gratuitos | 🟡 | 2 | `src/lib/llm/consent.ts:CONSENT_COPY` menciona el documento, las respuestas, el servidor de Lagrange, «proveedor configurado» y el riesgo de planes gratuitos. No nombra al proveedor concreto ni incluye enlace a su política. |
| 6.4 Textos legales/privacidad pendientes de revisión humana; borrado de datos | ❌ | 0 | No hay página de privacidad/términos ni marca de revisión humana. `account.tsx` solo permite borrar diálogos; `clearDocuments` vacía el corpus; `src/lib/semantics/store.ts:deleteDocumentSemantics` existe pero no se llama desde `rag-store.remove` ni desde la UI. No hay borrado de cuenta. |

## 7. Coste cero

| Punto | Estado | Nivel | Evidencia |
|---|---:|---:|---|
| 7.1 Límites de Lovable Cloud, Supabase y proveedor con fecha y enlace oficial | ✅ | 1 | `docs/ESTADO.md:54-61` documenta límites de Supabase Edge Functions, Lovable Cloud y OpenRouter con enlaces oficiales y fecha 2026-12-16. |
| 7.2 Sin dependencias de pago; estimación frente a límites | ✅ | 1 | `package.json` no añade dependencias en la fase B; `docs/ESTADO.md:36-37` fija 30 peticiones/120.000 caracteres al día frente a 50/día de OpenRouter; `docs/ESTADO.md:73` advierte que Lovable Cloud no garantiza coste cero absoluto. |

## 8. UX y accesibilidad

| Punto | Estado | Nivel | Evidencia |
|---|---:|---:|---|
| 8.1 Estados vacío, cargando y error con acción en pantallas nuevas | 🟡 | 2 | `/semantics` tiene carga, vacío y `error`, pero el error no ofrece reintento; el error de `useSemanticData` no se expone. `/study` y `/progress` sí tienen error con «Reintentar». |
| 8.2 Teclado, etiquetas, color no único, reducir movimiento | 🟡 | 2 | `study-card.tsx` usa `label htmlFor`, `textarea` y botones nativos; `hint-list.tsx` y `feedback-panel.tsx` usan `aria-live`/`aria-label`; los estados tienen texto además de color. No hay ninguna regla `prefers-reduced-motion` ni `motion-reduce` en el código. |
| 8.3 Móvil y documentos largos sin bloquear la interfaz | 🟡 | 2 | Las pantallas usan Tailwind responsive. `src/routes/semantics.tsx` llama a `sectionizeDocument` dentro de `useMemo` en el hilo principal; no hay worker ni paginación. No hay prueba en móvil ni con un documento real de muchas páginas. |

## 9. Evals

| Punto | Estado | Nivel | Evidencia |
|---|---:|---:|---|
| 9.1 Banco con ≥30 casos y 3 documentos largos; ruta protegida por admin | ❌ | 0 | No existe ruta `/evals` ni banco de casos. `src/routes` solo contiene las rutas de la app; `src/routes/_authenticated/admin.tsx` protege administración, pero no hay evaluación. |
| 9.2 Umbrales declarados: ≥80 % concordancia, 0 citas inventadas, ≥90 % paráfrasis | ❌ | 0 | No hay documento de umbrales ni runner de evals. `docs/ESTADO.md` no declara esos números. |
| 9.3 ⛔ Resultados con proveedor real | ❌ | 0 | No hay `LLM_API_KEY`, `LLM_BASE_URL` ni `LLM_MODEL` en el entorno; `docs/ESTADO.md` dice «Nivel 4: no realizado». No hay resultados reales. |
| 9.4 Casos del agente marcados pendientes de validación humana | ❌ | 0 | No hay casos de eval; por tanto no hay etiquetas «pendiente de validación humana» ni etiquetas definitivas de Alberto. |

## 10. Entrega

| Punto | Estado | Nivel | Evidencia |
|---|---:|---:|---|
| 10.1 Versión del build visible en Ajustes o Cuenta | ❌ | 0 | `src/routes/_authenticated/account.tsx` no muestra versión; `package.json` no tiene campo `version`. |
| 10.2 Versión publicada coincide con la última del repositorio | ❔ | 0 | No verificable desde el código. Pendiente de Alberto. |
| 10.3 ⛔ Capacitor intacto, APK carga web remota y riesgos documentados | 🟡 | 2 | `capacitor.config.ts` conserva `server.url = https://platonias-pocket-world.lovable.app`, `webDir = .output/public`; `git diff 82efac7..HEAD -- capacitor.config.ts android docs/android-apk.md src/lib/native.ts` está vacío. `docs/android-apk.md` documenta límites de conexión y origen IndexedDB. No se ha generado ni probado el APK. |

## 11. Documentación y coherencia

| Punto | Estado | Nivel | Evidencia |
|---|---:|---:|---|
| 11.1 Existen DECISIONES, RUNBOOK, RECORRIDO-PRUEBA, ESTADO y DICTAMEN | ❌ | 0 | `docs/` solo contiene `ESTADO.md`, `android-apk.md` y `llm-gateway.sql`. Faltan `DECISIONES`, `RUNBOOK`, `RECORRIDO-PRUEBA` y `DICTAMEN`. |
| 11.2 Lo que dicen los documentos coincide con el código | 🟡 | 2 | Coinciden seccionado, cola, prompts, citas normalizadas y no dependencias. Discrepancias: `docs/ESTADO.md` afirma «respaldo heurístico por respuesta» (no ocurre en fallo de proveedor), «100 % de citas literales» (se normalizan), «sin duplicados evidentes» (no hay filtro de duplicados) y «reanudación tras reabrir» (no probada con IndexedDB real). |

---

## Puntuación por sección

| Sección | Cumplidos | Parciales | No cumplidos / no verificables | Puntuación |
|---|---:|---:|---:|---:|
| 1. Preservación | 4 | 0 | 0 | 100 % |
| 2. Bucle pedagógico local | 5 | 1 | 0 | 91,7 % |
| 3. Pasarela LLM | 5 | 3 | 0 | 81,3 % |
| 4. Semántica por LLM | 3 | 5 | 0 | 68,8 % |
| 5. Resiliencia | 1 | 2 | 0 | 66,7 % |
| 6. Privacidad | 2 | 1 | 1 | 62,5 % |
| 7. Coste cero | 2 | 0 | 0 | 100 % |
| 8. UX y accesibilidad | 0 | 3 | 0 | 50 % |
| 9. Evals | 0 | 0 | 4 | 0 % |
| 10. Entrega | 0 | 1 | 2 | 16,7 % |
| 11. Documentación | 0 | 1 | 1 | 25 % |
| **Total** | **22** | **17** | **8** | **64,9 %** |

## Los 10 principales defectos

| # | Defecto | Gravedad | Tamaño | Responsable | Evidencia |
|---:|---|---|---|---|---|
| 1 | La evaluación semántica no usa el fallback heurístico si el proveedor falla; devuelve `incorrect` genérico. Además `toStudyQuestion` deja `referenceTerms` vacío, así que el fallback tampoco puede puntuar bien. | Crítica | M | Agente | `src/lib/semantics/evaluate.ts:59-67`, `src/lib/semantics/adapter.ts:16`, `src/routes/study.tsx:253-257` |
| 2 | No hay resultados con proveedor real; 9.3 queda en nivel 0 y bloquea el GO. | Crítica | L | Alberto (proveedor) + Agente (arnés) | Sin `LLM_*` en entorno; `docs/ESTADO.md` «Nivel 4: no realizado» |
| 3 | La cita no se valida como subcadena literal; se normalizan tildes, mayúsculas, espacios y guiones. | Crítica | S | Agente | `src/lib/semantics/citations.ts:5-18`; test `semantics-citations.test.ts` |
| 4 | El SQL de consentimiento/cuota no está aplicado ni es una migración de `supabase/migrations`; sin él, la RPC falla y la pasarela responde `proveedor-ausente`. | Crítica | M | Alberto (aplicar) + Agente (integrar) | `docs/llm-gateway.sql`, `src/lib/llm/usage.server.ts:consumeDailyQuota`, `gateway-core.ts:78-88` |
| 5 | `withRetry` y `CircuitBreakerProvider` existen y están probados, pero no se usan en producción; `/study` y `/semantics` usan `HttpLlmProvider` directo. | Alta | S | Agente | `src/lib/llm/retry.ts`, `circuit-breaker.ts`, `fallback.ts`; grep sin uso fuera de tests |
| 6 | La repregunta semántica inserta el razonamiento del modelo sin comprobar que no revele la respuesta; no hay filtro de preguntas duplicadas. | Alta | S | Agente | `src/lib/semantics/evaluate.ts:128-135`, `quality.ts:20-28`; tests solo de pregunta |
| 7 | No hay textos legales/privacidad ni borrado completo de datos; `deleteDocumentSemantics` no se llama al eliminar una fuente y no hay borrado de cuenta. | Alta | M | Alberto (legal) + Agente (UI) | `docs/` sin privacidad; `src/routes/_authenticated/account.tsx`; `src/lib/semantics/store.ts:202`; `src/lib/rag-store.ts:remove` |
| 8 | No existe banco de evals de ≥30 casos/3 documentos, ni ruta de evals protegida, ni umbrales declarados. | Alta | L | Agente + Alberto (validación) | `src/routes` sin `/evals`; `docs/ESTADO.md` sin umbrales |
| 9 | El progreso no integra las preguntas semánticas y la semántica queda huérfana al borrar documentos. | Media | M | Agente | `src/routes/progress.tsx` usa `academy.questions`; `deleteDocumentSemantics` sin llamadas |
| 10 | Entrega/UX incompletas: no hay versión visible, `/semantics` no ofrece reintento, no hay `prefers-reduced-motion` y el seccionado bloquea el hilo principal. | Media | M | Agente | `account.tsx` sin versión; `semantics.tsx` sin reintento; grep sin `prefers-reduced-motion`; `sectionizeDocument` en `useMemo` |

## Siguiente mejor paso

**Agente, primero:** corregir el fallback semántico para que cualquier fallo de proveedor, respuesta inválida o cita no verificada use la evaluación heurística real; rellenar `referenceTerms` en `toStudyQuestion` desde la respuesta/cita; añadir tests de regresión que demuestren que una paráfrasis correcta sigue siendo `correct` cuando el proveedor falla.

**Después:** cambiar la verificación de citas a subcadena literal (o declarar explícitamente que se acepta normalización y ajustar el requisito); conectar `withRetry` y `CircuitBreakerProvider` en las dos rutas; añadir filtro de duplicados y prueba de no fuga en repreguntas.

## Pasos que corresponden a Alberto

1. Aplicar `docs/llm-gateway.sql` en Supabase (o pedir a Lovable que lo aplique) y verificar tablas, RLS y RPC.
2. Configurar `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL` y `LLM_MODELS` como secretos de servidor; nunca en el cliente.
3. Ejecutar el flujo completo con proveedor real y registrar resultados de evals.
4. Probar en dispositivo: PWA offline, corpus real, IndexedDB, APK y carga de la web remota.
5. Publicar el commit y comprobar que la versión publicada coincide con el repositorio.
6. Revisar legalmente el aviso de consentimiento y el uso del contenido en planes gratuitos; decidir el borrado de cuenta.
7. Validar los casos de eval y fijar las etiquetas definitivas y los umbrales.

## Sprints restantes, por camino crítico

### Sprint 1 — Desbloquear la pasarela real

- Aplicar SQL de consentimiento/cuota.
- Configurar proveedor real.
- Verificar `llmHealth` y una llamada real de extremo a extremo.
- **Salida:** 3.2, 3.7 y 9.3 dejan de estar bloqueados.

### Sprint 2 — Corregir el fallback y las citas

- Fallback heurístico en todos los fallos de `evaluateSemanticAnswer`.
- `referenceTerms` en `toStudyQuestion`.
- Verificación literal de citas o decisión escrita de aceptar normalización.
- Tests de paráfrasis correcta con proveedor caído y de cita no literal.

### Sprint 3 — Resiliencia real y persistencia

- Conectar `withRetry` y `CircuitBreakerProvider`.
- Probar IndexedDB real (cierre/reapertura) y limpieza semántica al borrar documentos.
- Integrar preguntas semánticas en `/progress`.

### Sprint 4 — Evals

- Banco de ≥30 casos y 3 documentos largos.
- Ruta protegida por admin.
- Umbrales: ≥80 % concordancia, 0 citas inventadas, ≥90 % paráfrasis aceptadas.
- Ejecución con proveedor real y resultados archivados.

### Sprint 5 — Entrega y cumplimiento

- Versión visible en Cuenta.
- Reintento en `/semantics`, `prefers-reduced-motion`, seccionado sin bloquear.
- Privacidad/términos revisados y borrado completo de datos.
- Completar DECISIONES, RUNBOOK, RECORRIDO-PRUEBA y DICTAMEN.
- Probar APK y PWA en dispositivo.

---

## Limitaciones de esta auditoría

- No se ha accedido a Supabase remoto ni se ha comprobado el estado real de las tablas/RLS.
- No se ha llamado a ningún proveedor de IA real.
- No se ha probado en teléfono ni se ha generado un APK.
- No se ha verificado la versión publicada en Lovable.
- No se ha auditado el historial completo de git ni la configuración de secretos de la plataforma.

Estos puntos no se dan por cumplidos: quedan como **no verificables** o **pendientes de Alberto**.
