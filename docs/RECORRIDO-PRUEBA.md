# Recorrido de prueba: PWA y APK

Este documento separa lo comprobado de lo que sigue pendiente. No se debe marcar una casilla de
dispositivo sin haberla ejecutado en un dispositivo real.

## Antes de empezar

- Build de producción: `npm run build`.
- Anotar la versión y el commit que aparecen en `/account`.
- Tener una fuente de prueba y una cuenta con permisos de administración.
- Para el recorrido con IA, tener proveedor real y migración aplicada. Sin eso, probar solo el
  modo local.

## PWA en iPhone

1. Abrir la URL de producción en Safari.
2. Tocar **Compartir** → **Añadir a la pantalla de inicio**.
3. Abrir el icono instalado y comprobar que se abre a pantalla completa.
4. Entrar en **Fuentes**, subir un texto y comprobar que aparece en la lista.
5. Poner el dispositivo en modo avión y abrir **Estudio**; el material ya cargado debe seguir
   disponible.
6. Volver a conectar, abrir **Cuenta** y comprobar versión y commit.
7. Activar **Reducir movimiento** en Ajustes de accesibilidad y verificar que las transiciones no
   se animan.

## PWA en Android

1. Abrir la URL en Chrome.
2. Usar el aviso de instalación o el menú **Instalar aplicación**.
3. Repetir los pasos 3–7 del recorrido de iPhone.
4. Comprobar que el icono aparece en la pantalla de inicio y que no abre una pestaña normal.

## APK

El APK es una vía alternativa, no la entrega principal.

```bash
npm run android:apk
```

Instalar el APK en un dispositivo o emulador y repetir el recorrido funcional. Requiere Android
Studio y SDK configurados. **Estado actual: no ejecutado en esta rama.** No afirmar que funciona
hasta tener la evidencia.

## Recorrido funcional mínimo

| Paso | Qué mirar | Estado |
|---|---|---|
| Subir fuente | Texto, caracteres y fragmentos | Pendiente de dispositivo |
| Consentimiento | Se puede revocar y el modo local sigue | Pendiente de dispositivo |
| Semántica | Tramos, progreso, pausa y reanudación | Probado con proveedor falso |
| Mayéutica | Pregunta anclada y cita verificada | Probado con proveedor falso |
| Evals | `/admin/evals` solo para administrador | Probado en tests |
| Borrado | Fuente, semántica y datos de IA | Probado con IndexedDB real |
| Instalación | Icono y modo standalone | Pendiente de dispositivo |
| Accesibilidad | Movimiento reducido | Implementado, pendiente de dispositivo |

## Evidencia que hay que archivar

- Captura de `/account` con versión y commit.
- Captura del icono instalado en iPhone y Android.
- Resultado de `npm run eval` con proveedor real.
- Nota con modelo, fecha y límites usados.
