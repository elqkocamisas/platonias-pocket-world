# Dossier RRSS · Lagrange Academia

**Base:** repositorio `platonias-pocket-world` · **Fecha:** 2026-12-16 · **Uso:** marketing B2B/B2C
**Regla:** solo capacidades verificables en el repositorio. Las hipótesis y límites se marcan.

## 1. Resumen ejecutivo

Lagrange Academia es una academia digital instalable (PWA/APK) para PAU, cursos y oposiciones.
Convierte las fuentes del alumno o del centro en un corpus consultable, lo usa para preguntar con
citas, generar un examen de 40 preguntas, repasar y visualizar conceptos. La Academia añade cursos,
evaluación determinista y certificado; la capa PaaS añade centros, roles, auditoría, observatorio y
consola maestra. Su diferencia no es “otro chat de IA”: es un circuito trazable
**Biblioteca → RAG → Aprender → Academia** con control institucional. El producto está en estado de
MVP avanzado con base técnica y pruebas automatizadas; **no se presenta como producción certificada**
(ver límites y `docs/DICTAMEN.md`).

## 2. Problema y oportunidad

La IA educativa actual suele resolver la pregunta inmediata, pero deja tres huecos: el alumno no
aprende a sostener una idea, el docente no ve de dónde sale la respuesta y el centro no puede auditar
el contenido. Además, muchas herramientas son cajas opacas: el material sale del dispositivo y no
hay forma de comprobar la cita.

La oportunidad está en unir tres cosas que el repositorio ya separa y conecta: **estudio activo**,
**evidencia del material** y **gobierno institucional**. Lagrange no promete sustituir al docente;
convierte su material en preguntas, citas y señales de progreso.

## 3. Públicos objetivo y dolor principal

| Público                               | Dolor principal                                                                             | Recorrido en el producto                                          | Evidencia                                                                 |
| ------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Alumno de PAU, curso u oposición      | Demasiado material y respuestas genéricas; no sabe si está aprendiendo o solo leyendo       | Biblioteca → Estudio mayéutico → Examen de 40 → Repaso → Progreso | `src/routes/aprender/`, `src/lib/learning/`                               |
| Docente o tutor de centro             | No ve el avance real ni puede asignar o reiniciar recorridos con facilidad                  | Academia, progreso de tutorados y observatorio                    | `src/lib/academia/state.functions.ts`, `src/components/admin-academy.tsx` |
| Coordinación o dirección de academia  | Necesita controlar contenido, permisos y publicación sin depender de múltiples herramientas | Centros, roles, corpus, auditoría y distribución                  | `supabase/paas/schema.sql`, `src/components/master/`                      |
| Cuenta Maestra / administrador global | Necesita una consola única de rectoría y trazabilidad                                       | `/paas` y `/admin`                                                | `src/routes/paas.tsx`, `src/routes/_authenticated/admin.tsx`              |

**Matiz necesario:** el rol `tutor` existe en `tenant_members` y en la capa PaaS, pero el panel de
progreso de la Academia se protege hoy con rol `admin` (`assertAdmin` en
`src/lib/academia/state.functions.ts`). No vender “tutor de centro con panel propio” hasta ampliar
ese permiso.

## 4. Propuesta de valor en 5 pilares

1. **Estudio activo, no chat pasivo.** El alumno recibe preguntas críticas, un examen de 40 y un plan
   de repaso. Evidencia: `composeCriticalDialogue` en `src/lib/rag.ts`, `/aprender/estudio` y
   `src/lib/learning/store.ts`. El núcleo mayéutico usa plantillas y pasajes; no depende de un LLM.
2. **Fuentes propias con trazabilidad.** Cada respuesta puede abrir la cita exacta. Evidencia:
   IndexedDB y BM25 en `src/lib/rag-store.ts` y `src/lib/rag.ts`; extracción de PDF, TXT, MD, CSV,
   JSON, HTML y XML en `src/lib/rag-files.ts`; hoja de evidencia en
   `src/components/workspace/evidence-sheet.tsx`. En local el corpus no se sube; en PaaS vive en un
   bucket privado.
3. **Academia con evaluación y certificado.** Cursos breves con lectura, ejercicio, criterios, nota y
   constancia imprimible. Evidencia: `src/lib/academia/catalog.ts`, evaluación determinista en
   `src/lib/academia/progress.ts` y ruta de certificado en
   `src/routes/_authenticated/academia/certificado/`. El certificado no es oficial.
4. **Gobierno institucional y auditoría.** Centros, roles, RLS, cola de revisión y eventos; solo lo
   aprobado entra en `/study`. Evidencia: `supabase/paas/schema.sql`, trigger
   `source_documents_protect_audit`, `src/components/platform/admin-platform.tsx` y
   `src/components/master/`. El schema PaaS es un contrato que Lovable debe aplicar.
5. **Distribución sin fricción y dos recorridos.** El alumno instala la app y crea su cuenta sin
   Cuenta Maestra; la institución conserva una consola separada. Evidencia:
   `public/manifest.webmanifest`, `src/routes/instalar.tsx`, `capacitor.config.ts`,
   `src/lib/public-routes.ts` y `docs/RECORRIDOS.md`. El APK requiere red.

## 5. Ventajas frente al mercado y la competencia

Comparación por **categorías**, no auditoría de cada producto. “Parcial” significa que la categoría
puede cubrir algo parecido, pero no con el mismo circuito de fuentes, citas y auditoría.

| Categoría                   | Propuesta de valor                                         | RAG local / privacidad                          | Tutoría mayéutica                           | Contenido auditado                                | Mapa + podcast                | Multi-tenant / RLS + auditoría             | Consola maestra               |
| --------------------------- | ---------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------- | ------------------------------------------------- | ----------------------------- | ------------------------------------------ | ----------------------------- |
| **Lagrange Academia**       | Estudio trazable con fuentes propias + academia + gobierno | Sí en modo local; PaaS con bucket privado y RLS | Sí, preguntas críticas con citas            | Sí, con capa PaaS activa                          | Sí, `/semantics` y `/podcast` | Sí por diseño; activación sujeta al schema | Sí, `/admin`                  |
| Asistentes IA generalistas  | Respuesta generalista                                      | No nativo; el texto va a la nube del proveedor  | Parcial: chat abierto, sin examen ni repaso | No                                                | Parcial: salidas ad hoc       | No                                         | No                            |
| Apps de flashcards / repaso | Memorización y repaso                                      | No nativo                                       | No; priorizan memorización                  | No                                                | No nativo                     | No                                         | No                            |
| LMS / aulas virtuales       | Gestión de cursos y aulas                                  | Depende del proveedor; RAG local no nativo      | Parcial: foros, tareas y feedback           | Parcial: revisión docente, no pipeline de fuentes | No nativo                     | Sí multi-tenant; RLS no equivalente        | Parcial: panel administrativo |
| Tutores IA de refuerzo      | Ayuda puntual                                              | Normalmente nube                                | Parcial según producto                      | No verificable                                    | No verificable                | No verificable                             | No                            |

**Ventajas defendibles**

1. **Privacidad por diseño local:** el circuito de recuperación y citas vive en el navegador; el
   corpus local está en IndexedDB y no se envía al servidor.
2. **Aprendizaje activo con evidencia:** la pregunta nace de un pasaje y la respuesta puede abrir la
   cita; el examen y el repaso convierten la conversación en práctica.
3. **Control institucional:** centros, miembros, RLS, auditoría de fuentes y eventos; solo lo aprobado
   entra en `/study`.
4. **Mismo motor RAG en Academia:** `src/lib/academia/rag.ts` reutiliza la recuperación para
   fundamentar lecciones y evaluación, sin crear otro silo.
5. **Distribución sin tiendas:** PWA instalable y APK documentado; la app se usa sin Cuenta Maestra.

## 6. Pruebas de producto

Tabla de evidencia: capacidad → archivo o ruta → beneficio verificable.

| Capacidad real                     | Dónde está en el repo                                                                                                  | Qué demuestra                                                              |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Corpus local, formatos y BM25      | `src/lib/rag.ts`, `src/lib/rag-store.ts`, `src/lib/rag-files.ts`                                                       | Recuperación léxica en el dispositivo; PDF, TXT, MD, CSV, JSON, HTML y XML |
| Citas y hoja de evidencia          | `src/lib/rag.ts` (`extractQuote`), `src/components/workspace/evidence-sheet.tsx`                                       | Cada afirmación puede rastrearse al pasaje                                 |
| Estudio mayéutico con panel RAG    | `src/routes/aprender/estudio.tsx`, `src/components/learning/rag-sources-panel.tsx`                                     | Activar fuentes, ver pasajes y desplegar todas las citas del turno         |
| Examen de 40 y repaso              | `src/lib/learning/store.ts`, `src/routes/aprender/examen.tsx`, `repaso.tsx`                                            | El estudio se convierte en evaluación y repaso                             |
| Academia con rúbrica y certificado | `src/lib/academia/progress.ts`, `src/routes/_authenticated/academia/`                                                  | Evaluación determinista y constancia imprimible                            |
| Mapa conceptual y podcast          | `src/routes/semantics.tsx`, `src/components/semantics/concept-map.tsx`, `src/routes/podcast.tsx`, `src/lib/podcast.ts` | Conceptos con citas y resumen de diálogos con voz del navegador            |
| Multi-centro, RLS y auditoría      | `supabase/paas/schema.sql`, `src/lib/platform.functions.ts`, `src/components/platform/admin-platform.tsx`              | Aislamiento por centro, cola de revisión y eventos                         |
| Consola maestra y distribución     | `src/components/master/`, `src/routes/_authenticated/admin.tsx`, `src/routes/instalar.tsx`                             | Centros, auditoría, observatorio, corpus, cursos y publicación PWA/APK     |
| Roles y dos recorridos             | `src/lib/roles.ts`, `src/lib/public-routes.ts`, `docs/RECORRIDOS.md`                                                   | App de estudio sin Cuenta Maestra; PaaS separada                           |

## 7. Mensajes clave para RRSS

**3 titulares**

1. “Tu material no es un prompt: es la base de tu estudio.”
2. “La IA no te da la clase. Te pregunta, te cita y te hace pensar.”
3. “De la fuente al examen: un circuito con trazabilidad.”

**3 frases de apoyo**

- “Biblioteca → RAG local → Aprender → Academia: el mismo motor, distinto nivel de exigencia.”
- “Cada respuesta puede abrir la cita exacta que la sostiene.”
- “La app se instala sin Cuenta Maestra; la PaaS conserva la rectoría.”

**3 CTAs**

- “Sube una fuente y haz la primera pregunta.”
- “Pide una demo de la consola de auditoría para tu centro.”
- “Descarga la app y recorre los 40 intercambios hasta el examen.”

## 8. Objeciones y respuesta breve

| Objeción                           | Respuesta breve                                                                                                                                                                                                                                  | Evidencia                                                                                   |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| “¿Enviáis mis documentos a la IA?” | En modo local, el corpus se queda en IndexedDB y el RAG se ejecuta en el navegador. En modo PaaS, la fuente vive en un bucket privado con RLS. La IA generativa exige consentimiento por documento; el gateway registra longitudes, no el texto. | `src/lib/rag-store.ts`, `supabase/paas/schema.sql`, `src/lib/llm/gateway-core.ts`           |
| “¿La IA inventa?”                  | El núcleo de estudio y academia es determinista y con citas; las funciones generativas validan JSON y tienen fallback local. No se promete “cero alucinaciones”: se promete trazabilidad y degradación controlada.                               | `src/lib/academia/progress.ts`, `src/lib/semantics/citations.ts`, `src/lib/llm/fallback.ts` |
| “¿Cuánto cuesta?”                  | El flujo principal no depende de un LLM. Las funciones de IA son opcionales, tienen cuota diaria y consentimiento; el coste real depende del proveedor y del volumen. No vender “coste cero”.                                                    | `supabase/migrations/20261216233000_llm_gateway.sql`, `docs/RUNBOOK.md`                     |
| “¿Es difícil de implantar?”        | La app de estudio se instala como PWA/APK y se usa sin Cuenta Maestra. La PaaS requiere aplicar el contrato SQL y configurar Supabase; no es un despliegue “llave en mano” para cualquier centro.                                                | `src/routes/instalar.tsx`, `supabase/paas/schema.sql`, `docs/ACADEMIA-SAAS.md`              |

## 9. Riesgos y qué no afirmar

- **No afirmar “listo para producción”**: el dictamen del repo es **NO-GO provisional**; faltan
  migración aplicada, proveedor real, evals reales, revisión legal y prueba en dispositivo
  (`docs/DICTAMEN.md`, `docs/AUDITORIA-FINAL.md`).
- **No afirmar “100 % privado”**: el modo PaaS guarda fuentes en servidor; la IA generativa recibe
  texto con consentimiento.
- **No afirmar “cero alucinaciones”**: hay citas verificadas y fallback, pero no una garantía
  absoluta.
- **No afirmar “certificado oficial”**: es una constancia de la app, no una credencial académica.
- **No afirmar “tutor de centro completo”**: el rol `tutor` existe en la capa PaaS, pero el panel de
  progreso de Academia exige hoy `admin`.
- **No afirmar “multi-tenant operativo”** sin comprobar que el schema PaaS está aplicado.
- **No afirmar “IA generativa probada en real”**: el proveedor real y los evals de nivel 4 están
  pendientes.
- **No afirmar “offline total”**: el APK requiere red y el service worker solo se registra en build
  de producción.
- **No usar superlativos legales** (“el mejor”, “único”, “revolucionario”) ni métricas, clientes,
  premios o comparativas numéricas no verificadas.
- **No prometer integraciones** (LMS externo, SSO, pagos, analítica avanzada) que no aparecen en el
  repositorio.

## 10. Siguientes pasos de marketing

1. **Demo de trazabilidad con una fuente sintética:** subir un texto, hacer una pregunta, abrir la
   cita y llegar al examen. Sin datos personales ni métricas inventadas.
2. **Kit de confianza para centros:** one-pager con arquitectura app/PaaS, RLS, consentimiento,
   auditoría y límites conocidos; reutilizar `docs/RECORRIDOS.md` y `docs/ACADEMIA-SAAS.md`.
3. **Piloto medible con un centro:** definir métricas antes de empezar (tiempo hasta la primera cita,
   intercambios hasta el examen, repasos completados) y publicar solo resultados validados.
