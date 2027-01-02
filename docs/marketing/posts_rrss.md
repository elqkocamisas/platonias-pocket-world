# 10 posts RRSS · Lagrange Academia

**Uso:** adaptar tono y longitud a LinkedIn, X o Instagram. Mantener la prueba y el CTA.
**Regla:** no añadir métricas, clientes, premios ni comparativas numéricas que no estén en el repo.

---

## 1. “Tu material no es un prompt”

- **Gancho:** Tu material no es un prompt. Es la base de tu estudio.
- **Beneficio:** subes tus fuentes y el estudio recupera pasajes de ellas, no de una caja negra.
- **Prueba:** corpus local en IndexedDB y recuperación BM25 en `src/lib/rag-store.ts` y
  `src/lib/rag.ts`; panel de fuentes en `src/components/learning/rag-sources-panel.tsx`.
- **CTA:** Sube una fuente y haz la primera pregunta.
- **Formato:** LinkedIn texto + captura del panel RAG; X hilo de 4 tuits.

## 2. “La IA no te da la clase”

- **Gancho:** La IA no te da la clase. Te pregunta, te cita y te hace pensar.
- **Beneficio:** el estudio mayéutico convierte la conversación en preguntas críticas con evidencia.
- **Prueba:** `composeCriticalDialogue` en `src/lib/rag.ts`; citas desplegables en
  `src/routes/aprender/estudio.tsx`.
- **CTA:** Haz un intercambio y abre la cita que sostiene la respuesta.
- **Formato:** Instagram carrusel “pregunta → cita → nueva pregunta”.

## 3. “Enseña la cita o no cuenta”

- **Gancho:** Enseña la cita o no cuenta.
- **Beneficio:** cada respuesta puede rastrearse al pasaje exacto del material.
- **Prueba:** `extractQuote` en `src/lib/rag.ts`; hoja de evidencia en
  `src/components/workspace/evidence-sheet.tsx`; citas en Tutor y Estudio.
- **CTA:** Pide una demo y abre una cita delante de ti.
- **Formato:** LinkedIn vídeo corto de 20 s abriendo la hoja de evidencia.

## 4. “40 preguntas después”

- **Gancho:** 40 intercambios después, no un resumen: un examen.
- **Beneficio:** el estudio se convierte en evaluación y repaso; las falladas vuelven.
- **Prueba:** examen de 40 preguntas y repaso espaciado en `src/lib/learning/store.ts`; rutas
  `/aprender/examen` y `/aprender/repaso`.
- **CTA:** Recorre los 40 intercambios y mira tu informe.
- **Formato:** X hilo con captura del progreso n/40; Instagram story con encuesta.

## 5. “El mismo motor, otra exigencia”

- **Gancho:** El mismo motor RAG que usa tu biblioteca evalúa tu academia.
- **Beneficio:** la lección se fundamenta en el pasaje y la respuesta debe conectar con él.
- **Prueba:** `src/lib/academia/rag.ts`; evaluación con fundamentación en
  `src/lib/academia/progress.ts`; rutas `src/routes/_authenticated/academia/`.
- **CTA:** Entra en un curso y responde con una idea del texto.
- **Formato:** LinkedIn carrusel “Biblioteca → Academia”.

## 6. “Privacidad no es un checkbox”

- **Gancho:** Privacidad no es un checkbox al final del formulario.
- **Beneficio:** el corpus local se queda en el navegador; la IA generativa se diseñó con
  consentimiento por documento y cuota.
- **Prueba:** `src/lib/rag-store.ts`; consentimiento y cuota en
  `supabase/migrations/20261216233000_llm_gateway.sql`; pasarela en `src/lib/llm/gateway-core.ts`.
- **CTA:** Pregunta cómo se trata tu material antes de subirlo.
- **Formato:** LinkedIn texto + diagrama simple “dispositivo / centro / IA”.

## 7. “El centro no pierde el control”

- **Gancho:** La IA puede ayudar. El centro sigue decidiendo qué se publica.
- **Beneficio:** cola de auditoría, aprobación y eventos; con la capa PaaS activa, solo lo aprobado
  entra en el estudio.
- **Prueba:** `audit_reviews` y `audit_events` en `supabase/paas/schema.sql`; cola en
  `src/components/platform/admin-platform.tsx`; consola en `src/components/master/master-panels.tsx`.
- **CTA:** Pide una demo de la consola de auditoría.
- **Formato:** LinkedIn carrusel para dirección académica.

## 8. “Instala y estudia sin Cuenta Maestra”

- **Gancho:** Instala la app, crea tu cuenta y estudia. Sin Cuenta Maestra.
- **Beneficio:** la app de estudio es un recorrido independiente; la PaaS es la consola de rectoría.
- **Prueba:** `src/routes/instalar.tsx`; `public/manifest.webmanifest`; `capacitor.config.ts`;
  separación en `docs/RECORRIDOS.md`.
- **CTA:** Abre `/instalar` y elige PWA o APK.
- **Formato:** Instagram Reel de instalación en iPhone/Android; X con enlace.

## 9. “Del PDF al mapa”

- **Gancho:** Del PDF al mapa conceptual, con citas en el camino.
- **Beneficio:** el material se extrae, se indexa y puede explorarse como conceptos y relaciones
  consultables.
- **Prueba:** formatos en `src/lib/rag-files.ts`; mapa en `src/routes/semantics.tsx` y
  `src/components/semantics/concept-map.tsx`; verificación de citas en
  `src/lib/semantics/citations.ts`.
- **CTA:** Sube un texto y abre el mapa de conceptos.
- **Formato:** Instagram carrusel “PDF → fragmentos → mapa”.

## 10. “No es solo un LMS, no es otro chatbot”

- **Gancho:** No es solo un LMS. No es otro chatbot. Es un circuito de estudio con evidencia.
- **Beneficio:** une biblioteca, RAG, examen, academia y gobierno institucional en una sola
  arquitectura.
- **Prueba:** rutas `/sources`, `/aprender`, `/academia`, `/paas`, `/admin`; jerarquía descrita en
  `AGENTS.md` y `docs/RECORRIDOS.md`.
- **CTA:** Descubre el recorrido completo en la demo.
- **Formato:** LinkedIn post de posicionamiento; X hilo con las 5 piezas.

---

## Notas de adaptación

- **LinkedIn:** abrir con el gancho, añadir 2–3 líneas de contexto y cerrar con una pregunta.
- **X:** convertir el gancho en primer tuit y la prueba en el segundo; el CTA va al final.
- **Instagram:** usar el gancho como texto de portada y la prueba como captura o carrusel.
- **No publicar** capturas con datos reales de alumnos, correos o centros.
- **No afirmar** “producción certificada”, “cero alucinaciones”, “100 % privado” ni “certificado
  oficial”: los límites están en `docs/marketing/dossier_rrss.md`.
