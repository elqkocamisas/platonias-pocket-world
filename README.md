# Platonias Pocket World

Créame una app de iPhone y Android para la página web de platonias.lovable.app presente en este usuario

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://platonias-pocket-world.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/03ba36c6-81f5-437b-9602-9b8c7f0a76ac).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Android APK

El APK es un contenedor Capacitor de la PWA desplegada. Se compila y publica desde el workflow **Android APK** de GitHub Actions, o en local con Java 21 y Android SDK 37:

```sh
bun install
bun run android:release
```

El resultado queda en `android/app/build/outputs/apk/release/app-release.apk`. Consulta [docs/android-apk.md](docs/android-apk.md) para instalación, firma, secretos y publicación de releases.
