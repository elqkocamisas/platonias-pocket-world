# Decisiones de arquitectura

Este documento registra las decisiones que condicionan la implementación. Se actualiza al cerrar cada sprint.

## D1 — Citas: verificación tolerante, almacenamiento literal

**Decisión:** la verificación de una cita sigue siendo tolerante a diferencias de formato: espacios repetidos, guiones de fin de línea, mayúsculas y tildes. Pero lo que se almacena y se muestra es siempre el fragmento original de la fuente, localizado mediante un mapa de desplazamientos entre el texto normalizado y el texto original. El texto devuelto por el modelo nunca se guarda como cita.

**Consecuencia:** una cita alterada en su contenido se descarta. Una cita que solo difiere en formato se acepta, pero se sustituye por el fragmento original. La comparación respeta fronteras de palabra para no aceptar una palabra dentro de otra. Si el fragmento aparece varias veces, se usa la primera aparición.

**Implementación:** `src/lib/semantics/citations.ts` (`locateCitation`, `isVerifiedCitation`, `citationChunk`). Los tests cubren formato, alteración, fronteras y texto repetido.

## D2 — Fallback: el motor heurístico es el respaldo real

**Decisión:** cualquier fallo del proveedor, respuesta inválida, veredicto inválido o cita no verificada cae a la evaluación heurística local. El fallback no puede devolver un `incorrect` genérico si existe una evaluación local disponible. Las preguntas semánticas deben conservar términos de referencia para que el evaluador heurístico pueda puntuarlas.

**Consecuencia:** una paráfrasis correcta sigue siendo `correct` aunque el proveedor esté caído o devuelva JSON inválido. La sesión nunca se aborta por un fallo del LLM.

**Implementación:** `src/lib/semantics/evaluate.ts`, `src/lib/semantics/adapter.ts`, `src/routes/study.tsx`. Tests de regresión en `src/test/semantics-runner.test.ts` y `src/test/semantics-quality.test.ts`.

## D3 — Límites configurables y capacidad documentada

**Decisión:** la cuota diaria y el tope por ejecución son configurables. La cuota diaria se lee de `LLM_DAILY_REQUESTS` y `LLM_DAILY_CHARS` en el servidor; el tope por ejecución se pasa a la cola desde `llmHealth` (`dailyRequestLimit`). La capacidad real se calcula con el número de tramos y llamadas por documento largo y se documenta frente a los límites gratuitos.

**Consecuencia:** no se fija un número mágico en el cliente. El panel de diagnóstico muestra los límites efectivos. La estimación de un documento se obtiene con `estimateSemanticRun` antes de empezar.

**Implementación:** `src/lib/llm/usage.server.ts`, `src/lib/llm-gateway.functions.ts`, `src/lib/semantics/queue.ts`, `src/routes/semantics.tsx`. La capacidad y los límites gratuitos se documentan en `docs/RUNBOOK.md` durante el Sprint 5.

## D4 — Borrado de cuenta

**Estado:** pendiente de decisión de Alberto. El Sprint 2 implementa el borrado de datos locales y de las filas propias de consentimiento y cuota; el borrado de la cuenta de Auth solo se propondrá como diseño, sin ejecutarlo.
