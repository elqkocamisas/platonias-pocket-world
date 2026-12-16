# Estado del proyecto

Última actualización: 2026-12-16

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

- Aplicar el SQL aditivo de `docs/llm-gateway.sql` tras confirmación.
- Configurar secretos reales del proveedor.
- Probar con proveedor real y en dispositivo; sin eso no hay evidencia nivel 4.
- Fase C.

### Decisiones

- Consentimiento verificado en servidor mediante `public.llm_document_consent`; el cliente no es la única barrera.
- Cuota por defecto: 30 peticiones/día y 120.000 caracteres/día, por debajo del límite gratuito de OpenRouter de 50 peticiones/día con menos de 10 créditos.
- No se usa la pasarela de IA de Lovable.
- La app sigue funcionando sin LLM: todo fallo vuelve al motor local por elemento.
- No se ha modificado RAG, `lagrange.ts`, Auth, RLS existente ni tablas de Supabase.
- No se ha creado ninguna migración en `supabase/migrations/`; Lovable gestiona esa carpeta.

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

- Sprint 2: IndexedDB real, borrado en cascada, `/progress` semántico y prueba offline.
- Sprint 3: migración de pasarela, errores de servicio no configurado y aviso de proveedor.
- Sprint 4: banco de evals y umbrales.
- Sprint 5: versión visible, worker, accesibilidad, privacidad, RUNBOOK y RECORRIDO-PRUEBA.
