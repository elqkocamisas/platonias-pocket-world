# Prompt para Claude · Dossier de marketing y RRSS de Lagrange Academia

> Copia y pega este prompt completo en Claude. Si Claude no tiene acceso al repositorio, adjunta
> los archivos citados o pide acceso antes de escribir. No inventes el producto.

---

## 0. Rol y misión

Actúa como **estratega de producto y marketing B2B/B2C para edtech**, con criterio de copywriter y
de analista de producto. Tu misión es producir dos documentos Markdown:

1. `docs/marketing/dossier_rrss.md` — dossier breve, persuasivo y trazable.
2. `docs/marketing/posts_rrss.md` — 10 posts listos para adaptar a LinkedIn, X e Instagram.

El producto es **Lagrange Academia**, una academia digital instalable (PWA/APK) para PAU, cursos y
oposiciones, con dos vertientes independientes y complementarias: **app de estudio** y **PaaS de
rectoría**. El dossier debe ofrecer la funcionalidad total de ambas vertientes, no reducirlas a un
chat ni a un panel de administración.

## 1. Contexto del producto

Lagrange Academia es una academia digital con identidad Supabase, corpus propio, recuperación RAG,
estudio mayéutico, examen, repaso, academia con certificado, mapa conceptual, podcast y una capa PaaS
multi-centro con auditoría y consola maestra.

La propuesta no es “otro chatbot de IA”. Es un circuito trazable:

**Biblioteca → RAG → Aprender → Academia → PaaS**

La app enseña. La PaaS gobierna. El alumno puede estudiar sin Cuenta Maestra; el centro conserva la
rectoría sobre contenido, permisos, auditoría y distribución.

## 2. Regla de evidencia

- Usa **solo** capacidades verificables en el repositorio.
- Cada afirmación del dossier y de los posts debe tener una prueba: archivo, ruta o documento.
- Si no puedes verificar algo, elimínalo o márcalo como **“no verificable”**. No lo presentes como
  hecho.
- No inventes métricas, clientes, usuarios, premios, inversores, precios, cuotas de mercado,
  testimonios, logos, casos de éxito ni resultados de aprendizaje.
- No uses cifras que no estén en el repositorio. Las cifras permitidas son las que aparecen en el
  código o en la documentación: 40 intercambios, 40 preguntas, 3 módulos por curso, 3 itinerarios,
  6 disciplinas, 12 documentos máximo, 20 MB por archivo, 600.000 caracteres por documento, etc.
- Si el repositorio y la documentación se contradicen, prioriza el código y `docs/DICTAMEN.md`.
  Deja la contradicción en el apartado de límites; no la resuelvas inventando.
- No modifiques código, configuración, migraciones, rutas ni tests. Solo escribes los dos documentos
  Markdown indicados.

## 3. Las dos vertientes: no negociable

### 3.1 App de estudio

Debe aparecer con toda su funcionalidad, no solo el RAG:

- **Inicio `/`**: siguiente paso, accesos a Biblioteca, Aprender y Academia, progreso y actividad.
- **Biblioteca `/sources`**: subida de fuentes, corpus local, documentos activos, número de pasajes,
  activación/desactivación por documento, enlaces a mapa y academia.
- **Aprender `/aprender`**: estudio mayéutico, examen, repaso y progreso.
- **Estudio `/aprender/estudio`**: preguntas críticas con citas, panel RAG, fuentes activas,
  interruptor RAG/general, citas desplegables y hoja de evidencia.
- **Examen `/aprender/examen`**: 40 preguntas generadas a partir de 40 intercambios, tres opciones,
  explicación y resultado.
- **Repaso `/aprender/repaso`**: repetición espaciada, cajas, preguntas falladas o dudosas y
  dominio por concepto.
- **Academia `/academia`**: catálogo privado, tres itinerarios (PAU, cursos, oposiciones), seis
  disciplinas, cursos de tres módulos, lectura, ejercicio, rúbrica, nota, progreso y certificado.
- **Tutor `/dialogues`**: diálogo con citas y guardado en la cuenta.
- **Mapa `/semantics`**: conceptos, relaciones y citas verificadas; usa IA opcional con
  consentimiento y fallback.
- **Podcast `/podcast`**: diálogos guardados convertidos en episodios; resumen con IA o fallback
  local y reproducción con voz del navegador.
- **Cuenta `/account`**: perfil, seguridad, diálogos guardados, consentimiento y borrado de datos.
- **Instalación `/instalar`**: PWA en iPhone, Android y escritorio; APK desde la release.
- **RAG local**: IndexedDB por cuenta, BM25, tokenización en español, chunking, citas y extracción
  de PDF, TXT, MD, CSV, JSON, HTML y XML. Límites: 12 documentos, 20 MB por archivo y 600.000
  caracteres por documento.
- **Distribución**: manifiesto PWA, service worker solo en build de producción y cliente Android
  Capacitor. El APK carga el despliegue remoto y requiere red.
- **Identidad**: cuenta de estudio con correo o Google. No necesita Cuenta Maestra para instalar ni
  estudiar.

### 3.2 PaaS de rectoría

Debe aparecer con toda su funcionalidad, no solo como “panel de admin”:

- **Portal `/paas`**: entrada de la Cuenta Maestra.
- **Consola `/admin`**: nueve entradas: Puente a la app, Panel global, Centros y roles, Auditoría de
  contenido, Observatorio de aprendizaje, Corpus y RAG, Cursos y certificados, Distribución de la
  app y Configuración.
- **Centros y roles**: creación de centros, miembros, roles `student` y `tutor`, asignación y
  retirada de acceso, código de centro.
- **Auditoría de contenido**: cola de fuentes, estados `pending_audit`, `approved`, `rejected`,
  `reanalysis`, decisión con motivo, eventos de auditoría y expediente de la fuente.
- **Corpus y RAG**: fuentes del centro, pasajes, estado de preparación, filtros y enlace a la
  biblioteca.
- **Observatorio**: tutorados, actividad, cursos cerrados, media global, progreso por curso y
  última actividad.
- **Cursos y certificados**: catálogo publicado, progreso de tutorados, asignación y reinicio de
  recorridos.
- **Distribución**: publicación de la PWA y el APK, versión de build, enlace al instalador y
  descarga desde GitHub Releases.
- **Multi-tenant**: `tenants`, `tenant_members`, `source_documents`, `source_sections`,
  `analysis_jobs`, `analysis_concepts`, `analysis_questions`, `audit_reviews`, `audit_events`.
- **RLS**: aislamiento por centro y propietario; administrador global con visión completa; bucket
  privado `sources` con límite de 20 MB y MIME types permitidos.
- **Flujo de contenido**: subida → análisis → conceptos y preguntas → `pending_audit` → aprobación
  → publicación. Solo lo aprobado entra en `/study` cuando la capa PaaS está activa.
- **Identidad**: Cuenta Maestra o administración. El rol `tutor` existe en `tenant_members`, pero el
  panel de progreso de Academia se protege hoy con rol `admin`.

### 3.3 Matriz App vs PaaS

Incluye en el dossier una tabla obligatoria:

| Capacidad    | App de estudio                      | PaaS de rectoría                        |
| ------------ | ----------------------------------- | --------------------------------------- |
| Para quién   | Alumno, docente que estudia         | Dirección, coordinación, Cuenta Maestra |
| Identidad    | Cuenta de estudio                   | Cuenta Maestra o administración         |
| Corpus       | IndexedDB local por cuenta          | Bucket privado por centro + RLS         |
| Estudio      | Mayéutica, examen, repaso, academia | Observatorio y progreso agregado        |
| Contenido    | Fuentes propias del alumno          | Auditoría, aprobación y publicación     |
| Distribución | PWA/APK sin Cuenta Maestra          | Publica PWA/APK desde Distribución      |
| Límite       | No es app nativa offline            | Schema PaaS pendiente de aplicar        |

Adapta la tabla, pero no elimines la comparación: es la prueba de que la oferta cubre las dos
vertientes.

## 4. Inventario de capacidades y evidencia

Antes de escribir, lee y usa estos archivos. No cites todos en cada frase; úsalos para fundamentar.

### App de estudio

- `src/routes/index.tsx`: inicio, siguiente paso, accesos, progreso y actividad.
- `src/routes/sources.tsx`: biblioteca y corpus local.
- `src/components/learning/rag-sources-panel.tsx`: panel RAG, fuentes activas, pasajes, toggles,
  interruptor RAG/general y subida.
- `src/routes/aprender/estudio.tsx`: estudio mayéutico, citas y panel RAG.
- `src/routes/aprender/examen.tsx`: examen.
- `src/routes/aprender/repaso.tsx`: repaso espaciado.
- `src/routes/aprender/progreso.tsx`: progreso.
- `src/lib/rag.ts`: normalización, tokenización, chunking, índice BM25, recuperación, citas y
  `composeCriticalDialogue`.
- `src/lib/rag-store.ts`: IndexedDB por cuenta y límite de documentos.
- `src/lib/rag-files.ts`: extracción de PDF, TXT, MD, CSV, JSON, HTML y XML; límites de archivo.
- `src/lib/learning/store.ts`: 40 intercambios, examen, repaso, dominio y sesiones.
- `src/lib/academia/catalog.ts`: tres itinerarios, seis disciplinas y cursos de tres módulos.
- `src/lib/academia/progress.ts`: evaluación determinista, rúbrica, nota y certificado.
- `src/lib/academia/rag.ts`: RAG aplicado a lecciones y evaluación.
- `src/routes/_authenticated/academia/`: catálogo, curso, lección, progreso y certificado.
- `src/routes/dialogues.tsx`: tutor con citas y guardado.
- `src/routes/semantics.tsx` y `src/components/semantics/concept-map.tsx`: mapa conceptual.
- `src/lib/semantics/citations.ts`: verificación de citas.
- `src/routes/podcast.tsx` y `src/lib/podcast.ts`: podcast, resumen y voz.
- `src/routes/instalar.tsx`, `public/manifest.webmanifest`, `src/lib/pwa.ts`,
  `capacitor.config.ts`: PWA y APK.
- `src/lib/roles.ts` y `src/lib/public-routes.ts`: roles y rutas públicas.

### PaaS de rectoría

- `supabase/paas/schema.sql`: tablas, RLS, bucket privado, trigger de auditoría y estado del schema.
- `supabase/paas/student-flow.sql`: sesiones, turnos, exámenes, intentos, repaso, dominio, informes
  de tutor y roles de centro.
- `src/lib/platform.functions.ts`: subida, procesamiento, cola de auditoría, decisión, preguntas
  aprobadas, centros y miembros.
- `src/components/platform/admin-platform.tsx`: centros, miembros y cola de auditoría.
- `src/components/master/master-shell.tsx` y `src/components/master/master-panels.tsx`: consola de
  nueve secciones.
- `src/routes/_authenticated/admin.tsx`: acceso restringido a administración.
- `src/routes/study.tsx`: consumo de preguntas aprobadas.
- `src/lib/academia/state.functions.ts`: progreso de academia; el panel exige `admin`.
- `src/lib/llm/`: pasarela, consentimiento, cuota, fallback y validación.
- `supabase/migrations/20261216233000_llm_gateway.sql`: consentimiento y cuota diaria.

### Documentación de límites y estado

- `docs/DICTAMEN.md`: **NO-GO provisional para producción**.
- `docs/AUDITORIA-FINAL.md`: bloqueos, nivel 4 pendiente y límites.
- `docs/ESTADO.md`: estado funcional y pendientes.
- `docs/RECORRIDOS.md`: separación app/PaaS y mapa de recorridos.
- `docs/ACADEMIA-SAAS.md`: academia, certificado, RAG en módulos y límites.
- `docs/RUNBOOK.md`: límites de IA, cuotas y coste.
- `AGENTS.md`: reglas del proyecto y PWA.

## 5. Límites y afirmaciones prohibidas

Incluye un apartado específico de límites. No afirmes:

- “Listo para producción”, “producción certificada”, “GO” o “cerrado”. El dictamen es **NO-GO
  provisional**.
- “Cero alucinaciones”, “100 % fiable”, “siempre acierta” o “garantiza el aprendizaje”.
- “100 % privado”, “no se envía nada” u “offline total”. En modo PaaS la fuente vive en servidor; el
  APK requiere red; el service worker solo se registra en producción.
- “Certificado oficial”, “título oficial”, “homologado” o “acreditado”. Es una constancia de la app.
- “Tutor de centro completo” o “panel de tutor para centros” sin matiz. El rol `tutor` existe en la
  capa PaaS, pero el panel de progreso de Academia exige hoy `admin`.
- “Multi-tenant operativo” o “PaaS en producción” sin comprobar que el schema PaaS está aplicado.
- “IA generativa probada con proveedor real” o “evals superados”. El proveedor real y los evals de
  nivel 4 están pendientes.
- “El mejor”, “único”, “revolucionario”, “disruptivo” o “líder”.
- Integraciones con Moodle, Canvas, SSO, pagos, CRM o analítica avanzada que no aparecen en el
  repositorio.
- Clientes, usuarios, premios, inversores, precios, testimonios, logos o casos de éxito.
- Que la app es nativa o totalmente offline.
- Que todas las preguntas de la mayéutica están auditadas. La auditoría es un flujo de la capa PaaS
  sobre fuentes y preguntas; la mayéutica usa plantillas y pasajes recuperados.

**Afirmaciones permitidas y bien formuladas:**

- “El núcleo de estudio y academia no depende de un LLM.”
- “El RAG local se ejecuta en el navegador con IndexedDB y BM25.”
- “En modo PaaS, las fuentes se guardan en un bucket privado con RLS, sujeto a aplicar el schema.”
- “El flujo de auditoría permite aprobar, rechazar o pedir reanálisis; solo lo aprobado entra en
  `/study` cuando la capa PaaS está activa.”
- “El certificado es una constancia de la app, no una credencial oficial.”
- “La app se instala como PWA o APK; el APK requiere red.”
- “El rol `tutor` existe en `tenant_members`; el panel de progreso de Academia exige `admin`.”

## 6. Entregable 1: `docs/marketing/dossier_rrss.md`

Extensión objetivo: **2–3 páginas equivalentes**. Claro, persuasivo, sin relleno. Estructura
obligatoria:

1. **Resumen ejecutivo** (5–7 líneas). Debe nombrar las dos vertientes y el circuito
   Biblioteca → RAG → Aprender → Academia → PaaS.
2. **Problema y oportunidad**. Sin cifras de mercado. Tres huecos: respuestas sin proceso, falta de
   evidencia y pérdida de control institucional.
3. **Públicos objetivo B2B/B2C**. Alumno, docente/tutor, coordinación/dirección y Cuenta Maestra.
   Incluye dolor, recorrido y evidencia.
4. **Qué ofrecemos exactamente**. Dos subapartados: **App de estudio** y **PaaS de rectoría**, con
   toda la funcionalidad listada en el punto 3. Incluye la matriz App vs PaaS.
5. **Propuesta de valor en 5 pilares**. Estudio activo, fuentes con trazabilidad, academia con
   evaluación y certificado, gobierno institucional y distribución sin fricción. Cada pilar con
   beneficio, evidencia y límite.
6. **Ventajas frente al mercado**. Comparativa por categorías, no por productos concretos:
   asistentes IA generalistas, flashcards/repaso, LMS/aulas virtuales y tutores IA de refuerzo.
   Columnas: propuesta de valor, RAG local/privacidad, tutoría mayéutica, contenido auditado,
   mapa + podcast, multi-tenant/RLS + auditoría, consola maestra y cobertura App/PaaS.
7. **Pruebas de producto**. Tabla capacidad → archivo/ruta → beneficio. Debe incluir app y PaaS.
8. **Mensajes clave para RRSS**. 3 titulares, 3 frases de apoyo y 3 CTAs. Al menos un titular debe
   hablar de la PaaS y otro de las dos vertientes.
9. **Objeciones y respuesta breve**. Privacidad, fiabilidad, coste, implantación, certificado y
   “¿es solo otro chatbot?”.
10. **Riesgos y qué no afirmar**. Lista concreta y breve.
11. **Próximos pasos de marketing**. Tres acciones: demo de trazabilidad, kit de confianza para
    centros y piloto medible.

Incluye un apartado breve **“Qué no es”**: no es un LMS completo, no es un chatbot generalista, no
sustituye al docente, no es un certificado oficial y no es una plataforma certificada para
producción.

## 7. Entregable 2: `docs/marketing/posts_rrss.md`

10 posts. Cada uno con:

- **Gancho** (una frase corta).
- **Beneficio** (1–2 líneas).
- **Prueba** (archivo, ruta o capacidad real).
- **CTA** (una acción concreta).
- **Formato** (LinkedIn, X, Instagram, carrusel, hilo, vídeo corto o texto).

Reparto obligatorio para cubrir las dos vertientes:

- **4 posts B2C, app de estudio**: biblioteca/RAG local, mayéutica con citas, examen/repaso,
  instalación PWA/APK sin Cuenta Maestra.
- **4 posts B2B, PaaS**: auditoría de contenido, centros/roles/RLS, observatorio de aprendizaje,
  distribución PWA/APK desde la consola.
- **2 posts duales**: mismo motor RAG de Biblioteca a Academia; dos recorridos, una plataforma
  (la app enseña, la PaaS gobierna).

Incluye al menos un post sobre mapa conceptual y podcast, y al menos uno sobre “no es solo un LMS ni
otro chatbot”. No repitas el mismo gancho.

## 8. Tono y estilo

- Español de España, claro y directo.
- Persuasive sin hype: hechos, mecanismo, beneficio y prueba.
- Frases cortas. Sin párrafos de más de 4 líneas.
- Sin emojis, sin mayúsculas gritadas y sin signos de exclamación.
- Sin “revolucionario”, “disruptivo”, “sinergia”, “ecosistema” vacío ni jerga de consultoría.
- No uses la paleta de colores del proyecto ni propongas assets visuales. Este encargo es texto y
  estructura; no es un brief de diseño.
- No uses tablas HTML. Usa tablas Markdown simples.
- No incluyas enlaces externos que no estén en el repositorio.
- No cites números de línea: cambian. Cita archivos y rutas.

## 9. Criterios de aceptación

Antes de entregar, comprueba:

- [ ] La app de estudio aparece con toda su funcionalidad: biblioteca, RAG local, estudio, examen,
      repaso, academia, certificado, mapa, podcast, cuenta e instalación.
- [ ] La PaaS aparece con toda su funcionalidad: centros, roles, auditoría, observatorio, corpus,
      cursos, distribución, configuración y consola maestra.
- [ ] Hay una matriz App vs PaaS y una comparativa de competencia con columna de cobertura App/PaaS.
- [ ] Cada afirmación tiene evidencia en el repositorio.
- [ ] No hay métricas, clientes, premios, precios ni testimonios inventados.
- [ ] No se afirma producción, cero alucinaciones, 100 % privacidad, certificado oficial,
      multi-tenant operativo ni IA real probada.
- [ ] El dossier ocupa 2–3 páginas equivalentes.
- [ ] Hay 10 posts con el reparto 4 B2C + 4 B2B + 2 duales.
- [ ] No se ha modificado código, configuración, migraciones ni tests.
- [ ] El resultado está en Markdown y en español.

## 10. Formato de salida

Devuelve primero un plan de 6 líneas y una lista de “claims que no voy a usar”. Después escribe los
dos documentos completos, cada uno en su bloque Markdown, con los nombres de archivo indicados. Si
no puedes leer el repositorio, detente y pide acceso; no inventes el contenido.
