# APK de la Academia privada

El APK es el **cliente Android de la academia privada**. No es una app nativa independiente ni una
copia del backend: al abrirse carga el despliegue gestionado en
`https://platonias-pocket-world.lovable.app/academia`. La autenticación, el progreso y el corpus
local son los mismos que en la web; fuentes, diálogos, podcast y PWA clásica siguen disponibles en
segundo plano.

```
APK (Capacitor) ──> Academia privada (PaaS) ──> Supabase (cuenta y progreso)
                         │
                         └──> IndexedDB (fuentes locales del navegador)
```

El propósito del APK es dar acceso directo a las áreas del producto y a la cuenta:

- **Academia privada**: cursos, lecciones, progreso y certificado del tutorado.
- **Fuentes**: subir y gestionar el corpus personal.
- **Diálogos**: conversar con las fuentes y guardar el diálogo en la cuenta.
- **Podcast**: resumir los diálogos guardados con IA y escucharlos.
- **Tutor**: la cuenta administradora ve el progreso de cada tutorado en `/admin`.

El mapa, el laboratorio y las funciones antiguas siguen en la PWA clásica.

## Descargar e instalar

1. Abre la pestaña **Actions** del repositorio y entra en **Android APK**.
2. Descarga el APK adjunto al release o el artefacto más reciente de **Android APK**.
3. Descomprime el ZIP y abre el `.apk` en el teléfono.
4. Android pedirá permitir la instalación desde esa fuente. El APK está firmado y es instalable.

Los tags `v*` publican el APK como asset del **GitHub Release**, que es la vía recomendada para
compartirlo.

## Ejecutar el workflow

- **Manual**: `Actions > Android APK > Run workflow`. Se puede cambiar la URL del SaaS y el
  `versionName`.
- **Tag**: crear y subir un tag `v1.0.0` publica un release con el APK.
- **Pull request**: los cambios en `android/`, `capacitor.config.ts`, los assets o el propio
  workflow compilan el APK como comprobación.

El workflow ejecuta:

1. `bun install --frozen-lockfile`
2. `bun run build`
3. `bun run android:assets`
4. `bunx cap sync android`
5. `./gradlew assembleRelease`
6. verificación de firma y subida del artefacto

## Build local

Requisitos: Node 24, Bun, Java 21, Android SDK con `platforms;android-37.0` y
`build-tools;37.0.0`.

```sh
bun install
bun run build
bun run android:assets
bunx cap sync android
cd android
./gradlew assembleRelease
```

El APK queda en `android/app/build/outputs/apk/release/app-release.apk`.

Los atajos equivalentes son `bun run android:apk` (debug) y `bun run android:release` (release).

Para apuntar a un entorno local:

```sh
CAPACITOR_SERVER_URL=http://10.0.2.2:8080 bun run android:sync
```

En un dispositivo físico usa la IP de tu máquina. Para HTTP local hay que permitir cleartext en el
manifest; el workflow de producción siempre usa HTTPS.

## Firma

Sin secretos, el workflow firma con la clave de debug: el APK se instala, pero no sirve para
publicar en Google Play ni para actualizar una instalación firmada con otra clave. Para firma de
release, crea un keystore y añade estos secretos al repositorio:

| Secreto                     | Contenido                            |
| --------------------------- | ------------------------------------ |
| `ANDROID_KEYSTORE_BASE64`   | keystore `.jks` codificado en base64 |
| `ANDROID_KEYSTORE_PASSWORD` | contraseña del keystore              |
| `ANDROID_KEY_ALIAS`         | alias de la clave                    |
| `ANDROID_KEY_PASSWORD`      | contraseña de la clave               |

No subas el keystore ni sus contraseñas al repositorio. El workflow borra el keystore temporal al
terminar.

Para actualizar una instalación existente, sube `versionCode`. El workflow usa el número de
ejecución; para builds locales pasa `-PappVersionCode=N`. El `versionName` por defecto es
`1.0.<run>` y se puede fijar con el input `version_name` o con un tag.

## Configuración nativa

- `capacitor.config.ts`: `appId` `com.platonias.lagrange`, `appName` `Academia Lagrange`,
  `webDir` `.output/public` y `server.url` remoto en `/academia`.
- `android/`: proyecto Gradle versionado. `appId` y `namespace` deben coincidir; cambiarlos
  obliga a regenerar el proyecto y pierde la continuidad de actualizaciones.
- `src/lib/native.ts`: barra de estado oscura, splash y botón atrás de Android.
- `src/lib/pwa.ts`: el service worker no se registra dentro del APK para que el WebView reciba
  siempre la última versión desplegada. Si no hay red, Capacitor muestra `offline.html`.

## Límites conocidos

- El APK necesita conexión para cargar el SaaS y autenticarse. Sin red se muestra la página de
  sin conexión; el corpus local sigue en IndexedDB, pero la interfaz remota no se sirve desde el
  APK.
- El acceso con correo y contraseña funciona dentro del WebView. Google OAuth puede abrir el
  navegador del sistema y no devolver la sesión al APK; si ocurre, entra con correo y contraseña.
- El corpus pertenece al origen del SaaS. Si cambias `CAPACITOR_SERVER_URL`, el WebView usa otro
  origen y no verá las fuentes guardadas en el anterior.
