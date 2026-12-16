# Auditoría final — Sistema Lagrange (A1–A3)

**Fecha:** 2026-12-16
**Rama auditada:** `a3-ux` (incluye A1 y A2)
**Modo:** revisión de solo lectura sobre el árbol de trabajo y ejecución de la suite. No se ha
llamado a un proveedor real, no se ha aplicado la migración en Supabase y no se ha probado en
dispositivo.

## Veredicto

# NO-GO provisional para producción

El sistema ya no está en el punto de partida: la pasarela, la semántica, los evals y la entrega
tienen implementación y pruebas de nivel 3. Pero siguen abiertos los bloqueos que impiden un GO:

- La migración existe, pero **no está aplicada** en Supabase.
- No hay ejecución real de evals con proveedor y el archivo `docs/evals/resultados-FECHA.json`
  todavía no existe.
- Los temarios, conceptos y casos están en **borrador pendiente de validación humana**.
- No hay recorrido en iPhone/Android ni APK probado.
- Privacidad y términos son borradores; el borrado completo de la cuenta Auth sigue pendiente.
- La versión publicada en Lovable no se ha comparado con el commit del repositorio.

## Evidencia ejecutada

```text
npx vitest run       → 27 archivos, 143 tests, 0 fallos
npx tsc --noEmit     → exit 0
npm run build        → exit 0
npm run eval         → falla de forma visible sin LLM_API_KEY/LLM_BASE_URL/LLM_MODEL
```

La suite incluye pruebas de citas, fallback, persistencia real con IndexedDB, borrado, worker con
respaldo, catálogo de evals y estados del diagnóstico. No sustituye una prueba con proveedor real
ni en dispositivo.

## Checklist por secciones

Leyenda: ✅ cumple; 🟡 parcial; ❌ no cumple; ❔ no verificable. El nivel 4 exige proveedor real o
dispositivo.

### 1. Preservación

| Punto | Estado | Nivel | Evidencia |
|---|---:|---:|---|
| 1.1 Rutas, RAG y `lagrange.ts` sin regresión | ✅ | 3 | Suite completa; no se reescribieron rutas existentes. |
| 1.2 Auth, RLS y tablas previas; migraciones aditivas | ✅ | 2 | Migración nueva y aditiva; no aplicada. |
| 1.3 IndexedDB versionada y aditiva | ✅ | 3 | Pruebas de reapertura y borrado con IndexedDB real. |
| 1.4 Navegación solo añade entradas | ✅ | 2 | Se añaden `/admin/evals`, `/privacidad` y `/terminos`. |

### 2. Bucle pedagógico local

| Punto | Estado | Nivel | Evidencia |
|---|---:|---:|---|
| 2.1 Concepto, pregunta, veredicto y razonamiento | ✅ | 3 | Tests de academia y semántica. |
| 2.2 Pistas sin revelar respuesta | ✅ | 3 | Tests de fugas. |
| 2.3 Repregunta y explicación tras fallos | ✅ | 3 | Tests de repregunta. |
| 2.4 Lagunas y SM-2 | ✅ | 3 | Tests de intervalos y priorización. |
| 2.5 Estados vacío, cargando y error | 🟡 | 3 | `/semantics` tiene reintento; los estados de academia no tienen prueba de componente propia. |
| 2.6 Offline con documentos reales | 🟡 | 2 | Probado con documento sintético; falta dispositivo. |

### 3. Pasarela LLM

| Punto | Estado | Nivel | Evidencia |
|---|---:|---:|---|
| 3.1 Función de servidor con sesión y límites | ✅ | 3 | `llm-gateway.functions.ts`, tests de límites. |
| 3.2 Cuota atómica con tabla y RLS | 🟡 | 2 | Migración preparada; no aplicada. |
| 3.3 Timeout, JSON y logs sin contenido | ✅ | 3 | Tests de gateway y provider. |
| 3.4 Sin claves privadas en cliente | 🟡 | 3 | Escaneo estático; no se auditó todo el historial. |
| 3.5 Rotación y errores visibles | ✅ | 3 | Tests de 429, modelo retirado y `servicio-no-configurado`. |
| 3.6 Reintento y cortacircuitos en producción | ✅ | 3 | Fábrica usada por `/study` y `/semantics`. |
| 3.7 Consentimiento por documento, opt-in y revocable | 🟡 | 3 | Código y tests; falta RLS remota. |
| 3.8 Insignia y diagnóstico | ✅ | 3 | Panel y pruebas de estados. |

### 4. Semántica por LLM

| Punto | Estado | Nivel | Evidencia |
|---|---:|---:|---|
| 4.1 Prompts versionados y defensa contra inyección | ✅ | 3 | Prompts v1 y casos de inyección en evals. |
| 4.2 Cita literal del texto enviado | 🟡 | 3 | Se acepta normalización por decisión D1; no es subcadena estricta. |
| 4.3 Tramos de 8.000–10.000 y fusión | ✅ | 3 | Tests de seccionado y merge. |
| 4.4 Cola reanudable, tope y cancelación | ✅ | 3 | Tests de cola y persistencia. |
| 4.5 Estudio incremental y preguntas bajo demanda | ✅ | 3 | Plan de trabajos y botón por tramo. |
| 4.6 Calidad, duplicados y no fuga | ✅ | 3 | Filtros y tests. |
| 4.7 Evaluación con respaldo heurístico | ✅ | 3 | Fallback probado con proveedor caído. |
| 4.8 Sin embeddings ni dependencias nuevas | ✅ | 2 | Similitud léxica; sin dependencias nuevas. |

### 5. Resiliencia

| Punto | Estado | Nivel | Evidencia |
|---|---:|---:|---|
| 5.1 Fallo del LLM no aborta y cae al local | ✅ | 3 | Tests de fallback por elemento. |
| 5.2 429, caída, cierre y reanudación | ✅ | 3 | Tests de cola, IndexedDB real y documento sintético. |
| 5.3 Nunca queda sesión sin preguntas | ✅ | 3 | Preguntas locales + semánticas. |

### 6. Privacidad

| Punto | Estado | Nivel | Evidencia |
|---|---:|---:|---|
| 6.1 Sin texto sin sesión y consentimiento | ✅ | 3 | Gateway y tests. |
| 6.2 Documentos en el dispositivo por defecto | ✅ | 2 | IndexedDB; sin subida completa. |
| 6.3 Aviso con proveedor y política | ✅ | 3 | `public-config.ts` y panel de consentimiento. |
| 6.4 Textos legales y borrado de datos | 🟡 | 3 | Borradores `/privacidad` y `/terminos`; borrado Auth pendiente. |

### 7. Coste cero

| Punto | Estado | Nivel | Evidencia |
|---|---:|---:|---|
| 7.1 Límites con fecha y enlace | ✅ | 1 | `docs/RUNBOOK.md`, fecha 2026-12-16. |
| 7.2 Sin dependencias de pago y capacidad estimada | ✅ | 1 | Cálculo en RUNBOOK; sin dependencias nuevas de producción. |

### 8. UX y accesibilidad

| Punto | Estado | Nivel | Evidencia |
|---|---:|---:|---|
| 8.1 Estados con acción y reintento | ✅ | 3 | `/semantics` con reintento; pruebas de diagnóstico. |
| 8.2 Teclado, etiquetas y movimiento reducido | ✅ | 3 | `prefers-reduced-motion` global; controles nativos. |
| 8.3 Móvil y documentos largos sin bloquear | ✅ | 3 | Worker con respaldo y timeout; falta dispositivo. |

### 9. Evals

| Punto | Estado | Nivel | Evidencia |
|---|---:|---:|---|
| 9.1 Banco de 3 documentos y 30 casos; ruta admin | ✅ | 3 | `src/lib/evals/catalog.ts`, `/admin/evals`. |
| 9.2 Umbrales declarados | ✅ | 3 | `docs/EVALS.md`: 80 %, 0 citas inventadas, 90 %. |
| 9.3 Resultados con proveedor real | ❌ | 0 | No hay `LLM_*` ni JSON real. |
| 9.4 Casos marcados como borrador humano | ✅ | 3 | `borrador-pendiente-validacion-humana`. |

### 10. Entrega

| Punto | Estado | Nivel | Evidencia |
|---|---:|---:|---|
| 10.1 Versión del build visible | ✅ | 3 | `/account` muestra versión y commit; build inyecta ambos. |
| 10.2 Versión publicada coincide con repositorio | ❔ | 0 | Pendiente de Lovable/Alberto. |
| 10.3 Capacitor intacto y APK documentado | 🟡 | 2 | Configuración intacta; APK no ejecutado. |

### 11. Documentación

| Punto | Estado | Nivel | Evidencia |
|---|---:|---:|---|
| 11.1 DECISIONES, RUNBOOK, RECORRIDO, ESTADO y DICTAMEN | ✅ | 3 | Documentos presentes y enlazados. |
| 11.2 Coherencia entre documentos y código | ✅ | 3 | Estado corregido; límites y umbrales explícitos. |

## Abiertos por responsable

### Agente

No quedan bloqueos de código del Bloque A. Queda pendiente crear las PR si el entorno concede
permiso; el intento actual devuelve 403.

### Lovable

- Aplicar la migración `20261216233000_llm_gateway.sql`.
- Sincronizar y desplegar las ramas cuando se fusionen.
- Confirmar que la versión publicada coincide con el commit visible en `/account`.

### Alberto

- Configurar `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL` y `LLM_MODELS` como secretos de servidor.
- Ejecutar `npm run eval` y archivar el JSON real.
- Validar temarios, conceptos y casos; fijar etiquetas definitivas.
- Probar PWA en iPhone y Android; decidir si se entrega APK.
- Revisar privacidad, términos y consentimiento.
- Decidir e implementar el borrado completo de la cuenta Auth (D4).

## Siguiente mejor paso

1. Lovable aplica la migración.
2. Alberto configura el proveedor y ejecuta `npm run eval`.
3. Si los umbrales se cumplen, se actualiza `docs/DICTAMEN.md` a GO condicionado.
4. Se completa el recorrido PWA/APK y la revisión legal.
5. Solo entonces se cambia el veredicto a GO.
