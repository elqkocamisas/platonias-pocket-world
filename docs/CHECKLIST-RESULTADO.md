# Checklist de cierre — Sprints 1 y 2

**Fecha:** 2026-12-16  
**Estado:** publicado en `main` (`bc86bff`)

## Núcleo semántico y fiabilidad — Sprint 1

- [x] Citas verificadas contra el texto original.
- [x] Fallback heurístico ante proveedor caído, JSON inválido o cita no verificable.
- [x] Fábrica `createLlmProvider` con reintentos y cortacircuitos.
- [x] Repreguntas sin filtrar la respuesta y deduplicación de preguntas.
- [x] Neutralización de delimitadores en fuente, foco y respuesta.
- [x] Verificación: tests, `tsc`, build y ESLint focalizado.

## Persistencia y borrado — Sprint 2

- [x] IndexedDB real para corpus, academia y semántica.
- [x] Tope diario persistente entre sesiones.
- [x] Borrado en cascada de semántica al eliminar una fuente.
- [x] Borrado local y remoto desde «Borrar mis datos».
- [x] Preguntas semánticas integradas en `/progress`.
- [x] Prueba de arranque y estudio offline con documento sintético.
- [x] Verificación: 21 archivos, 125 tests, `tsc` y build.

## Integración

- [x] `main` local fusionada por fast-forward hasta `bc86bff`.
- [x] `origin/main` actualizado: `5e01ce9..bc86bff`.
- [x] PR #1 marcado como fusionado por GitHub.
- [x] Sin force-push ni reescritura de historia.

## Pendiente

- [ ] Aplicar las políticas SQL de borrado de `docs/llm-gateway.sql`.
- [ ] Verificar la sincronización y el despliegue en Lovable.
- [ ] Implementar el borrado completo de la cuenta Auth si se aprueba.
- [ ] Trackear `docs/AUDITORIA-FINAL.md`.
- [ ] Rotar o revocar el PAT compartido.

## Resultado

**S1 y S2 completados y publicados en `main`. 125 tests, `tsc` y build en verde. Quedan 5 pendientes externos o de seguimiento.**
