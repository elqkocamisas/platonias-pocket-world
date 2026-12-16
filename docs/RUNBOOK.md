# Runbook operativo

## Secretos y variables

Todas las variables del proveedor son de servidor. Ninguna debe llevar el prefijo `VITE_` ni
aparecer en código de cliente.

| Variable | Uso | Dónde vive |
|---|---|---|
| `LLM_API_KEY` | Autenticación con el proveedor | Secretos del servidor |
| `LLM_BASE_URL` | Endpoint compatible con OpenAI | Entorno del servidor |
| `LLM_MODEL` | Modelo principal | Entorno del servidor |
| `LLM_MODELS` | Lista de hasta 3 modelos para rotación | Entorno del servidor |
| `LLM_TIMEOUT_MS` | Tiempo máximo por llamada | Entorno del servidor |
| `LLM_DAILY_REQUESTS` | Cuota diaria de peticiones | Entorno del servidor |
| `LLM_DAILY_CHARS` | Cuota diaria de caracteres de entrada | Entorno del servidor |

La clave de servicio de Supabase (`service_role`) no se usa en el navegador. El borrado completo
de la cuenta Auth sigue pendiente de decisión (D4 en `docs/DECISIONES.md`).

## Puesta en marcha

1. Aplicar la migración `supabase/migrations/20261216233000_llm_gateway.sql` desde Lovable o el
   entorno que gestione la base. No editar `supabase/migrations/` a mano.
2. Comprobar que existen las tablas `llm_document_consent` y `llm_daily_usage`, la función
   `consume_llm_quota` y las políticas de lectura y borrado propias.
3. Configurar los secretos del proveedor en el servidor.
4. Abrir `/account` y revisar el panel de diagnóstico: proveedor configurado, esquema listo y
   límites efectivos.
5. Probar una fuente con consentimiento y ejecutar `/semantics`. Si algo falla, la app debe seguir
   usando el motor local.

Si el esquema no está listo, el diagnóstico muestra `schemaMissing` y las rutas devuelven
`servicio-no-configurado`; no se debe interpretar como un fallo del modelo.

## Límites gratuitos comprobados el 2026-12-16

| Servicio | Límite | Fuente |
|---|---|---|
| Supabase Edge Functions | 150 s de pared, 150 s de inactividad, 2 s de CPU, 256 MB; 500.000 invocaciones incluidas en Free | https://supabase.com/docs/guides/functions/limits y https://supabase.com/pricing |
| Lovable Cloud | 20 Cloud credits/mes en Free, oferta temporal; el backend consume Run credits | https://docs.lovable.dev/features/cloud y https://docs.lovable.dev/introduction/credits-and-usage |
| OpenRouter `:free` | 20 peticiones/minuto y 50/día con menos de 10 créditos; 1.000/día desde 10 créditos | https://openrouter.ai/docs/api-reference/limits |

Estos números cambian. Hay que volver a comprobarlos antes de prometer coste cero.

## Capacidad con los valores por defecto

Valores por defecto: **30 peticiones/día** y **120.000 caracteres de entrada/día**. Cada llamada
acepta como máximo 12.000 caracteres de fuente.

Fórmula aproximada para un documento:

```text
tramos   = ceil(caracteres / 9.000)
llamadas = tramos + 1        # conceptos de todos los tramos + preguntas del primero
```

| Documento | Caracteres aprox. | Tramos | Llamadas | Documentos/día por peticiones | Documentos/día por caracteres |
|---|---:|---:|---:|---:|---:|
| 10 páginas | 15.000 | 2 | 3 | 10 | 8 |
| 50 páginas | 75.000 | 9 | 10 | 3 | 1,6 |
| 60 páginas | 90.000 | 10 | 11 | 2,7 | 1,3 |

En la práctica, un documento de 60 páginas consume la cuota de caracteres de casi un día. La
estimación exacta aparece en `/semantics` antes de confirmar. El tope local persistente evita
gastar llamadas antes de recibir el rechazo del servidor.

## Fallos y recuperación

- **`servicio-no-configurado`**: falta la migración o la RPC. Revisar el diagnóstico y aplicar la
  migración.
- **`proveedor-ausente`**: faltan secretos o el modelo no está disponible. Revisar variables y
  reiniciar el servidor.
- **`cuota-proveedor`**: esperar `Retry-After` o cambiar de modelo en `LLM_MODELS`.
- **`cuota-diaria`**: la cola se pausa; se reanuda al día siguiente o al ampliar los límites.
- **Sin conexión**: la app cae al motor local. No se pierde el corpus.

## Evaluación

`npm run eval` requiere `LLM_API_KEY`, `LLM_BASE_URL` y `LLM_MODEL` (o `LLM_MODELS`) en el
servidor. Escribe `docs/evals/resultados-YYYY-MM-DD.json`. Sin ese archivo no se puede afirmar
evidencia de nivel 4.
