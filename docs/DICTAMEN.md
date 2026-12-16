# Dictamen provisional

**Fecha:** 2026-12-16
**Veredicto:** **NO-GO provisional para producción.** El sistema está en condiciones de pasar a
revisión técnica y de ejecutar las pruebas que faltan, pero todavía no de declararse cerrado.

## Lo que sí está demostrado

- Pasarela LLM con sesión, consentimiento por documento y cuota atómica.
- Migración aditiva preparada, con políticas propias de lectura y borrado.
- Diagnóstico visible cuando faltan tablas, función o políticas.
- Motor local como respaldo; un fallo del proveedor no bloquea el estudio.
- Semántica por tramos, citas verificadas, cola reanudable y borrado en cascada.
- Banco de evals con 3 temarios, 30 casos y umbrales explícitos.
- Arnés de evals probado con proveedor falso; el comando real falla de forma visible si faltan
  secretos.
- Ruta `/admin/evals` protegida con la comprobación de administrador existente.
- Seccionado en Web Worker con respaldo síncrono, reintento en `/semantics`, movimiento reducido,
  versión y commit visibles en `/account`.
- Borradores de `/privacidad` y `/terminos`, marcados como pendientes de revisión humana.

## Evidencia automatizada

- `npx vitest run`: **27 archivos, 143 tests, 0 fallos**.
- `npx tsc --noEmit`: 0 errores.
- `npm run build`: correcto.

## Bloqueos para cambiar a GO

1. Aplicar la migración en Supabase y verificar el borrado real contra RLS.
2. Configurar un proveedor real y archivar `docs/evals/resultados-YYYY-MM-DD.json` cumpliendo los
   tres umbrales.
3. Validación humana de los temarios, conceptos y casos por parte de Alberto.
4. Ejecutar el recorrido PWA en iPhone y Android y, si se entrega, el APK.
5. Revisión humana de privacidad y términos.
6. Decisión e implementación del borrado completo de la cuenta Auth (D4).

## Lectura honesta de los niveles

| Nivel | Estado |
|---|---|
| 1. Diseño | Hecho |
| 2. Implementado | Hecho |
| 3. Probado con proveedor falso y tests | Hecho |
| 4. Proveedor real y dispositivo | **Pendiente** |

Mientras el nivel 4 no exista, cualquier afirmación de “listo para producción” es prematura.
