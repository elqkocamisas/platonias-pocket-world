# Checklist de cierre — A1, A2 y A3

**Fecha:** 2026-12-16
**Rama:** `a3-ux` (incluye `a1-pasarela-migracion` y `a2-evals`)
**Estado:** Bloque A implementado y probado a nivel 3. Nivel 4 pendiente de proveedor real,
migración aplicada y dispositivo.

## A1 — Pasarela y migración

- [x] Migración aditiva `20261216233000_llm_gateway.sql`.
- [x] Motivo `servicio-no-configurado` y diagnóstico de esquema.
- [x] Consentimiento por documento con aviso de proveedor y política.
- [x] Pruebas de migración, secretos y gateway.
- [x] Cola semántica pausada si el servicio no está configurado.
- [ ] Migración aplicada en Supabase (Lovable/Alberto).

## A2 — Evals

- [x] 3 temarios sintéticos de 50 páginas equivalentes.
- [x] 10 conceptos esperados por temario.
- [x] 30 casos: paráfrasis, parcial, error típico, inyección, vacío y cita inventada.
- [x] Casos marcados como borrador pendiente de validación humana.
- [x] Arnés con proveedor falso.
- [x] Comando real `npm run eval`.
- [x] Resultado en `docs/evals/resultados-FECHA.json` cuando hay proveedor.
- [x] Ruta `/admin/evals` protegida.
- [x] Umbrales en `docs/EVALS.md`.
- [ ] Validación humana de temarios y casos (Alberto).
- [ ] Ejecución real y JSON archivado (Alberto).

## A3 — UX, entrega y documentación

- [x] Versión y commit visibles en `/account`.
- [x] `scripts/build.mjs` inyecta versión y commit.
- [x] Seccionado en Web Worker con respaldo síncrono.
- [x] Estado de preparación y reintento en `/semantics`.
- [x] `prefers-reduced-motion`.
- [x] Tests de estados del diagnóstico y del respaldo.
- [x] `/privacidad` y `/terminos` como BORRADOR.
- [x] DECISIONES, RUNBOOK, RECORRIDO-PRUEBA, ESTADO y DICTAMEN.
- [ ] Recorrido PWA en iPhone y Android.
- [ ] APK probado, si se entrega.
- [ ] Revisión legal y borrado completo de cuenta Auth.

## Verificación

- [x] `npx vitest run`: 27 archivos, 143 tests, 0 fallos.
- [x] `npx tsc --noEmit`: 0 errores.
- [x] `npm run build`: correcto.
- [x] `npm run eval` falla de forma visible sin secretos.
- [ ] `npm run eval` con proveedor real y umbrales cumplidos.

## Integración

- [x] `main` intacta; sin force-push.
- [x] Ramas A1, A2 y A3 pusheadas.
- [ ] PR creadas: el entorno devuelve 403 al crear PR; quedan los enlaces manuales.
- [ ] Sincronización y despliegue verificados en Lovable.

## Resultado

**Bloque A cerrado a nivel 3.** El dictamen sigue siendo NO-GO provisional hasta completar nivel 4,
aplicar la migración, validar los casos y revisar legalmente la entrega.
