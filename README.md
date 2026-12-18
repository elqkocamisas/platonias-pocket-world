# Lagrange Workspace

Espacio de trabajo SaaS para subir fuentes, conversar con ellas y escuchar tus diálogos
resumidos por la IA. La app se despliega como servicio gestionado (PaaS) y cada cuenta tiene su
propio espacio.

**Live app**: https://platonias-pocket-world.lovable.app

## Producto

La app conserva la PWA original y añade el espacio de trabajo nuevo:

- **Inicio** (`/`): Oráculo, mapa de tensiones y acceso al espacio de trabajo.
- **Mapa** (`/map`), **Laboratorio** (`/lab`), **Estudio** (`/study`) y **Progreso** (`/progress`):
  las secciones originales de mayéutica, academia y repaso.
- **Fuentes** (`/sources`): extracción, fragmentación e índice BM25 en el navegador.
- **Diálogos** (`/dialogues`): conversación con citas de las fuentes y guardado en la cuenta.
- **Podcast** (`/podcast`): resúmenes de los diálogos guardados generados con IA, con ideas clave,
  pregunta final y reproducción por voz del navegador.
- **Cuenta** (`/account`): perfil, filosofía preferida, diálogos guardados, seguridad y borrado de
  datos.
- **Portal** (`/inicio`): entrada del frontend nuevo con acceso directo a Fuentes, Diálogos,
  Podcast y Cuenta.

Las rutas antiguas siguen activas; no se han eliminado. El portal nuevo convive con ellas y añade
las cuatro áreas nuevas.

## SaaS y APK

- Web: React + TanStack Start + Supabase, desplegada en Lovable.
- Cuenta: autenticación con correo o Google, perfil, diálogos guardados y seguridad en Supabase.
- Fuentes: corpus local en IndexedDB, separado por cuenta; no se suben al servidor.
- Podcast: el resumen se genera con la IA y se cachea en el navegador por cuenta y diálogo. Si el proveedor no está disponible, se usa un resumen local extractivo.
- APK: cliente Android del mismo SaaS, no una copia independiente.

Consulta [docs/android-apk.md](docs/android-apk.md) para instalación, firma y publicación.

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
