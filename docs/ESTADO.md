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
- Fases B y C.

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
