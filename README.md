# Lagrange Academia

Academia multidisciplinar para preparar la PAU, seguir cursos y organizar oposiciones. Incluye
fuentes propias, diálogos guiados y podcast. Es un SaaS gestionado (PaaS) y cada cuenta tiene su
propio espacio. La app se despliega como servicio gestionado (PaaS) y cada cuenta tiene su
propio espacio.

**Live app**: https://platonias-pocket-world.lovable.app

## Producto

El frontend principal organiza el estudio en tres itinerarios: **PAU**, **Cursos** y **Oposiciones**.

- **Inicio** (`/`): portada con itinerarios, cursos destacados y acceso a Biblioteca, Tutor y Podcast.
- **Fuentes** (`/sources`): extracción, fragmentación e índice BM25 en el navegador.
- **Academia privada** (`/academia`): cursos con lectura, ejercicio evaluado, progreso, certificado y
  panel del tutor para seguir a cada tutorado.
- **Diálogos** (`/dialogues`): conversación con citas de las fuentes y guardado en la cuenta.
- **Podcast** (`/podcast`): resúmenes de los diálogos guardados generados con IA, con ideas clave,
  pregunta final y reproducción por voz del navegador.
- **Cuenta** (`/account`): perfil, área preferida, diálogos guardados, seguridad y borrado de
  datos.

La PWA original se conserva completa en **`/clasico`**: Sistema, Mapa, Laboratorio, Estudio,
Progreso y Semántica. Sus rutas (`/map`, `/lab`, `/study`, `/progress`, `/semantics`) siguen activas
y no se han eliminado. `/inicio` redirige al inicio minimalista. La navegación principal muestra las
cinco áreas nuevas; el enlace **PWA clásica** está en el pie.

## SaaS y APK

- Web: React + TanStack Start + Supabase, desplegada en Lovable.
- Cuenta: autenticación con correo o Google, perfil, diálogos guardados y seguridad en Supabase.
- Academia: catálogo privado, matrícula por cuenta, progreso visible para el tutor y certificado
  imprimible. Cada módulo puede fundamentar el diálogo guiado en pasajes de las fuentes subidas (RAG
  local, con citas y evaluación de fundamentación). El tutor (rol admin) ve el avance de cada
  tutorado en `/admin` → «Progreso de tutorados».
- Fuentes: corpus local en IndexedDB, separado por cuenta; no se suben al servidor.
- Podcast: el resumen se genera con la IA y se cachea en el navegador por cuenta y diálogo. Si el proveedor no está disponible, se usa un resumen local extractivo.
- APK: cliente Android de la academia privada; abre `/academia` y deja el resto del SaaS en
  segundo plano.
- Dos recorridos: la **app de estudio** (`/`, `/sources`, `/aprender`, `/academia`) se instala y se
  usa sin Cuenta Maestra; la **PaaS** (`/paas`, `/admin`) es la consola de rectoría de la Cuenta
  Maestra. La app y el APK se publican desde `/admin?seccion=distribucion` y el instalador público
  `/instalar` descarga el mismo artefacto. Ver [docs/RECORRIDOS.md](docs/RECORRIDOS.md).

Consulta [docs/ACADEMIA-SAAS.md](docs/ACADEMIA-SAAS.md) para la arquitectura de la academia y
[docs/android-apk.md](docs/android-apk.md) para instalación, firma y publicación.

## Desarrollo

```sh
npm i
npm run dev
```

Verificación:

```sh
npx vitest run
npx tsc --noEmit
npm run build
```

## Android

```sh
bun run android:release
```

El resultado queda en `android/app/build/outputs/apk/release/app-release.apk`.
