# Recorrido de prueba: SaaS, PWA y APK

Este documento separa lo comprobado de lo que sigue pendiente. No se debe marcar una casilla de
dispositivo sin haberla ejecutado en un dispositivo real.

## Antes de empezar

- Build de producción: `npm run build`.
- Anotar la versión y el commit que aparecen en `/account`.
- Tener una fuente de prueba y una cuenta de usuario.
- Para el recorrido con IA, tener proveedor real y migración aplicada. Sin eso, probar solo el
  diálogo local.

## Web SaaS

1. Abrir la URL de producción.
2. Entrar o crear una cuenta.
3. Abrir **Fuentes**, subir un texto y comprobar que aparece en la lista.
4. Abrir **Academia**, comprobar que exige sesión, inscribirse en un curso y abrir el primer módulo.
   Con fuentes subidas, comprobar que el panel RAG muestra pasajes citados, que la pregunta los
   incorpora y que una respuesta sin conectar con el pasaje queda en parcial. Cerrar el módulo y
   comprobar la nota y el siguiente módulo.
5. Abrir **Diálogos**, preguntar sobre el texto y comprobar que la respuesta cita el pasaje.
6. Pulsar **Guardar en mi cuenta** y verificar que el diálogo aparece en `/account`.
7. Abrir **Podcast**, generar un episodio desde un diálogo guardado y comprobar el resumen, las
   ideas clave y la reproducción por voz.
8. Abrir `/academia/progreso`, comprobar el avance y abrir el certificado de un curso completado.
9. Entrar con una cuenta administradora/tutor, abrir `/admin` → «Progreso de tutorados» y comprobar
   que aparece el avance del tutorado, la última actividad y las acciones de asignar y reiniciar.
10. Comprobar que `/inicio` redirige a `/` y que la portada minimalista muestra Fuentes, Academia,
    Diálogos y Podcast.
11. Abrir `/clasico` y comprobar que la PWA original conserva Oráculo, Mapa, Laboratorio, Estudio,
    Progreso y Semántica.
12. Comprobar que `/map`, `/lab`, `/study`, `/progress` y `/semantics` siguen abriendo sus páginas
    originales.
13. Comprobar que la navegación principal muestra Fuentes, Academia, Diálogos, Podcast y Cuenta, y
    que el pie enlaza a la PWA clásica.
14. Abrir **Cuenta**, guardar el perfil y probar el enlace de cambio de contraseña.
15. Activar **Reducir movimiento** en Ajustes de accesibilidad y verificar que las transiciones no
    se animan.

## PWA en iPhone

1. Abrir la URL de producción en Safari.
2. Tocar **Compartir** → **Añadir a la pantalla de inicio**.
3. Abrir el icono instalado y comprobar que se abre a pantalla completa.
4. Repetir el recorrido web de Fuentes, Academia, Diálogos, Podcast y Cuenta.

## PWA en Android

1. Abrir la URL en Chrome.
2. Usar el menú **Instalar aplicación**.
3. Repetir el recorrido de iPhone.
4. Comprobar que el icono aparece en la pantalla de inicio y que no abre una pestaña normal.

## APK

El APK es el cliente Android de la academia privada: abre `/academia` y deja el resto del SaaS en segundo plano.

```bash
npm run android:apk
```

Instalar el APK en un dispositivo o emulador, comprobar que abre la academia privada y repetir el recorrido funcional. Requiere Android
Studio y SDK configurados. **Estado actual: no ejecutado en esta rama.** No afirmar que funciona
hasta tener la evidencia.

## Recorrido funcional mínimo

| Paso           | Qué mirar                                                                       | Estado                                 |
| -------------- | ------------------------------------------------------------------------------- | -------------------------------------- |
| Sesión         | `/sources`, `/academia`, `/dialogues` y `/podcast` piden sesión                 | Pendiente de dispositivo               |
| Subir fuente   | Texto, caracteres y fragmentos                                                  | Pendiente de dispositivo               |
| Academia       | Matrícula, tres módulos, nota, progreso y certificado                           | Probado con tests de dominio           |
| Tutor          | Progreso de cada tutorado, asignación y reinicio                                | Implementado, pendiente de cuenta real |
| Diálogo        | Pregunta anclada y cita verificada                                              | Probado con tests locales              |
| Guardado       | El diálogo aparece en `/account`                                                | Pendiente de proveedor real            |
| Podcast        | Resumen IA, ideas clave y reproducción por voz                                  | Pendiente de proveedor real            |
| Navegación     | Fuentes, Academia, Diálogos, Podcast y Cuenta; PWA clásica en `/clasico`        | Probado en tests                       |
| Rutas antiguas | `/clasico` y `/map`, `/lab`, `/study`, `/progress`, `/semantics` siguen activas | Pendiente de dispositivo               |
| Borrado        | Fuente, academia, datos de IA y resúmenes de podcast                            | Probado con IndexedDB real             |
| APK            | Icono, sesión y carga de la academia privada                                    | Pendiente de dispositivo               |
| Accesibilidad  | Movimiento reducido                                                             | Implementado, pendiente de dispositivo |

## Evidencia que hay que archivar

- Captura de `/account` con versión y commit.
- Captura del icono instalado en iPhone y Android.
- Captura de un diálogo guardado en la cuenta.
- Resultado de `npm run eval` con proveedor real.
- Nota con modelo, fecha y límites usados.
