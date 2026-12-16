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

**Estado:** pendiente de decisión de Alberto. El Sprint 2 implementa el borrado de datos locales y de las filas propias de consentimiento y cuota; el borrado de la cuenta de Auth solo se propone como diseño, sin ejecutarlo.

**Diseño propuesto:** una función de servidor con `service_role` o una Edge Function autenticada que, tras verificar la sesión, borre las filas propias de `llm_document_consent` y `llm_daily_usage` y llame a `auth.admin.deleteUser`. La clave de servicio nunca debe llegar al navegador. No se implementa en el Sprint 2.

## D5 — `fake-indexeddb` como dependencia solo de pruebas

**Decisión:** se añade `fake-indexeddb` `^6.2.9` como `devDependency` para probar el IndexedDB real de las tres bases locales.

**Motivo:** jsdom no implementa IndexedDB. Sin esta dependencia, las pruebas de persistencia, reapertura y borrado en cascada volverían a simular el almacenamiento y no demostrarían el comportamiento real. No hay alternativa equivalente ya instalada.

**Alcance:** solo se importa desde `src/test/persistence.test.ts`; no entra en el bundle de producción. La justificación queda registrada aquí y en el lockfile.

## D6 — Tope diario local persistente

**Decisión:** además de la cuota del servidor, el cliente guarda en `lagrange-semantics` la clave `daily-calls:YYYY-MM-DD` con las llamadas realizadas. La cola recibe `dailyUsed` y persiste cada llamada con `setMeta` antes de continuar.

**Consecuencia:** cerrar y reabrir la app no reinicia el tope local. La cuota del servidor sigue siendo la fuente autoritativa; el tope local evita gastar llamadas antes de recibir un rechazo del servidor.

**Implementación:** `src/lib/semantics/queue.ts`, `src/lib/semantics/runner.ts`, `src/lib/semantics/store.ts`. Test de persistencia en `src/test/persistence.test.ts`.

## D7 — Seccionado en Web Worker con respaldo síncrono

**Decisión:** el seccionado de documentos largos se ejecuta en un Web Worker cuando el navegador
lo permite. Si el Worker no existe, falla o tarda más de 8 segundos, se usa la misma función de
seccionado en el hilo principal. El resultado es idéntico y no se pierde texto.

**Consecuencia:** la interfaz no se bloquea al abrir un documento largo. La ruta `/semantics`
muestra el estado de preparación y no permite ejecutar la semántica hasta que los tramos están
listos. La prueba automatizada cubre el respaldo; el Worker real se comprueba en el recorrido de
dispositivo.

**Implementación:** `src/lib/semantics/sectioner.worker.ts`, `src/lib/semantics/sectioner-client.ts`,
`src/routes/semantics.tsx`, `src/test/sectioner-client.test.ts`.

## D8 — Versión y commit visibles en el build

**Decisión:** `scripts/build.mjs` inyecta `VITE_BUILD_VERSION` desde `package.json` y
`VITE_BUILD_COMMIT` desde `git rev-parse --short HEAD`. `/account` los muestra. Fuera de un clon de
git, el commit aparece como `sin-git`.

**Consecuencia:** se puede identificar la build desplegada sin abrir la consola. No se expone
ninguna credencial: solo la versión y el hash corto.

**Implementación:** `scripts/build.mjs`, `src/lib/build-info.ts`, `src/routes/_authenticated/account.tsx`.

## D9 — Privacidad y términos como borradores

**Decisión:** `/privacidad` y `/terminos` existen y son accesibles desde el pie, pero se marcan
visiblemente como borradores pendientes de revisión humana. No se presentan como textos legales
definitivos.

**Consecuencia:** la interfaz informa del tratamiento de datos sin prometer una cobertura legal que
Alberto todavía no ha validado. La revisión humana es un bloqueo del dictamen final.

**Implementación:** `src/routes/privacidad.tsx`, `src/routes/terminos.tsx`,
`src/components/site-shell.tsx`.
