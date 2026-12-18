# Academia online: SaaS servido como PaaS

La Academia Lagrange es el vertical de formación de la app. Se sirve como SaaS multiinquilino
sobre una plataforma gestionada (PaaS): Lovable construye y publica el frontend, Supabase aporta
identidad y persistencia, y no hay servidores que mantener.

## Modelo SaaS

- **Inquilino:** cada usuario autenticado de Supabase. No hay academias separadas por organización
  en esta versión; el aislamiento es por `user_id`.
- **Identidad:** correo o Google mediante Supabase Auth. Las rutas de lección, progreso y
  certificado están dentro de `_authenticated`.
- **Contenido:** los cursos se construyen a partir de las filosofías y preguntas publicadas en
  `philosophies` y `oracle_questions`. Si la consulta falla, se usa el catálogo estático de
  `src/lib/academia/catalog.ts`.
- **Persistencia:** el estado de inscripción, los módulos cerrados y las notas viven en
  `user_metadata.academy` de Supabase Auth. Es la misma cuenta la que puede leer y escribir su
  estado; no se usa la clave de servicio desde el navegador.
- **Caché local:** se guarda una copia en `localStorage` por usuario para arrancar sin esperar a la
  red. Al iniciar sesión se fusionan la copia local y la remota; gana el módulo con fecha más
  reciente.
- **Certificado:** se emite en el cliente cuando los tres módulos están cerrados. Incluye nombre,
  curso, fecha, media y código `LGR-<curso>-<usuario>`.

## Flujo de entrada / salida

| Paso        | Entrada                                 | Proceso                                             | Salida                                    |
| ----------- | --------------------------------------- | --------------------------------------------------- | ----------------------------------------- |
| Descubrir   | Visita `/academia`                      | Se cargan cursos y módulos                          | Catálogo con nivel, duración y resultados |
| Inscribirse | Usuario autenticado pulsa «Inscribirme» | `enrollInCourse` crea la matrícula y sincroniza     | Curso abierto en el primer módulo         |
| Leer        | Abre `/academia/:courseId/:lessonId`    | Se muestra lectura, pregunta y criterios            | Material del módulo                       |
| Responder   | Escribe una respuesta                   | `evaluateLesson` calcula palabras, criterios y nota | Feedback, nota y módulos pendientes       |
| Continuar   | Pulsa «Siguiente módulo»                | `courseProgress` busca el primer módulo sin cerrar  | Siguiente lección o certificado           |
| Certificar  | Completa los tres módulos               | Se comprueba la matrícula y se genera el código     | Certificado imprimible                    |
| Borrar      | «Borrar mis datos» en `/account`        | Se vacía el estado local y `user_metadata.academy`  | Academia reiniciada                       |

La evaluación es determinista y funciona sin proveedor de IA: exige una longitud mínima y comprueba
que la respuesta conecte los criterios del módulo. El feedback nombra los criterios que faltan. Esto
evita cuotas, latencia y respuestas inventadas en el flujo principal.

## Rutas

| Ruta                              | Acceso      | Función                                |
| --------------------------------- | ----------- | -------------------------------------- |
| `/academia`                       | Público     | Catálogo y presentación de la academia |
| `/academia/:courseId`             | Público     | Itinerario, resultados y matrícula     |
| `/academia/:courseId/:lessonId`   | Autenticado | Lectura, ejercicio y feedback          |
| `/academia/progreso`              | Autenticado | Cursos, avance, media y certificados   |
| `/academia/certificado/:courseId` | Autenticado | Certificado imprimible                 |

## Estructura de código

- `src/lib/academia/catalog.ts`: construcción del catálogo y búsqueda de cursos/lecciones.
- `src/lib/academia/progress.ts`: estado, matrícula, evaluación, progreso, fusión y certificado.
- `src/lib/academia/sync.ts`: lectura/escritura local y remota.
- `src/lib/academia/use-academy.ts`: estado reactivo y acciones de la academia.
- `src/lib/academia/use-academy-catalog.ts`: catálogo con contenido publicado y respaldo estático.
- `src/routes/academia/`: catálogo y detalle público.
- `src/routes/_authenticated/academia/`: lección, progreso y certificado.

## PaaS y despliegue

La app se publica desde Lovable con build de TanStack Start y Nitro. Para un despliegue Node
equivalente:

```sh
npm ci
NITRO_PRESET=node-server npm run build
node --env-file=.env .output/server/index.mjs
```

Variables necesarias:

- `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY`: cliente público.
- `LOVABLE_API_KEY`: solo en servidor, para el gateway de IA. Nunca en código de navegador.

No hay migraciones nuevas en esta entrega: Lovable sigue siendo el propietario de
`supabase/migrations/` y `drizzle/`. Cuando el volumen de datos lo exija, el estado puede migrarse
a tablas propias sin cambiar las rutas ni la experiencia:

```text
academy_courses
academy_modules
academy_lessons
academy_enrollments
academy_lesson_progress
academy_certificates
```

Cada tabla debe llevar `user_id` y políticas RLS de `select/insert/update/delete` limitadas a
`auth.uid() = user_id`. La interfaz `AcademyState` y las funciones de `progress.ts` están separadas
de la sincronización para permitir ese cambio sin reescribir las pantallas.

## Límites conocidos

- `user_metadata` es adecuado para un MVP de progreso, no para analítica de cohortes ni contenido
  autorado por instructores.
- El certificado es una constancia de la app, no una credencial académica oficial.
- La evaluación por criterios es deliberadamente simple; una evaluación con IA puede añadirse
  después como capa opcional, manteniendo la nota determinista como referencia.
