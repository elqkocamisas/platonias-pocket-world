# Evals del Sistema Lagrange

**Estado:** banco y arnés en borrador. Los temarios, conceptos y casos están marcados
`borrador-pendiente-validacion-humana`; no son etiquetas definitivas.

## Qué hay

- 3 temarios sintéticos originales, de 50 páginas equivalentes cada uno.
- 10 conceptos esperados por temario (30 en total).
- 30 casos: paráfrasis correcta, parcial, error típico, inyección, respuesta vacía y cita inventada.
- Arnés con proveedor falso en `src/test/evals.test.ts`.
- Arnés real en `scripts/evals.ts`, invocado con `npm run eval`.
- Ruta protegida por el control de administrador existente: `/admin/evals`.

## Umbrales

| Métrica | Umbral |
|---|---:|
| Concordancia de veredicto | ≥ 80 % |
| Citas inventadas | 0 |
| Paráfrasis correctas aceptadas | ≥ 90 % |

Un resultado solo se considera aprobado si cumple los tres umbrales.

## Ejecución real

El comando lee únicamente variables de servidor:

```bash
LLM_API_KEY=... LLM_BASE_URL=... LLM_MODEL=... npm run eval
```

También admite `LLM_MODELS` para rotación. No se debe poner ninguna de estas variables en
código de cliente ni en archivos versionados.

El resultado se escribe en `docs/evals/resultados-YYYY-MM-DD.json` y conserva el estado
`borrador-pendiente-validacion-humana`. La validación humana de los casos y de las listas de
conceptos corresponde a Alberto.

## Criterio de honestidad

- Nivel 3: arnés probado con proveedor falso y pruebas automatizadas.
- Nivel 4: solo se alcanza cuando `npm run eval` se ejecuta con un proveedor real y el JSON
  queda archivado. Mientras no exista ese archivo, 9.3 sigue pendiente.
