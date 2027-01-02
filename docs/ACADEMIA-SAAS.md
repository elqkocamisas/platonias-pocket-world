# Academia privada: SaaS servido como PaaS

La Academia multidisciplinar es una academia privada con tutor. Se sirve como SaaS multiinquilino sobre una
plataforma gestionada (PaaS): Lovable construye y publica el frontend, Supabase aporta identidad y
persistencia, y no hay servidores que mantener. El APK abre directamente `/academia`; las demás
herramientas siguen disponibles en segundo plano.

La app de estudio y la PaaS son dos recorridos independientes y complementarios. La app se instala
como PWA o APK, usa una cuenta de estudio y no necesita Cuenta Maestra. La PaaS es la consola de
rectoría de la Cuenta Maestra en `/paas` y `/admin`; desde `Distribución` publica la app y el APK.
El instalador público `/instalar` descarga el mismo artefacto. Ver
[`RECORRIDOS.md`](RECORRIDOS.md) para el mapa completo.

## Modelo SaaS privado

- **Inquilino:** cada usuario autenticado de Supabase. El acceso al catálogo, las lecciones, el
  progreso y el certificado exige sesión; no hay catálogo público.
- **Tutor:** la cuenta con rol `admin` actúa como tutor. Ve el progreso de todos los tutorados,
  puede asignar cursos y reiniciar recorridos desde `/admin` → «Progreso de tutorados».
- **Tutorado:** cuenta normal. Solo ve su propio progreso y sus certificados.
- **Identidad:** correo o Google mediante Supabase Auth. Todas las rutas de academia están dentro de
  `_authenticated`.
- **Itinerarios:** el catálogo combina tres recorridos —PAU, cursos y oposiciones— con seis
  disciplinas transversales. Cada curso tiene tres módulos y certificado.
- **Contenido:** los cursos se construyen a partir de las disciplinas y preguntas publicadas en
  la tabla histórica `philosophies` y `oracle_questions`. Si la consulta falla, se usa el catálogo estático de
  `src/lib/academia/catalog.ts`.
- **Persistencia:** inscripción, módulos cerrados y notas se guardan en una fila reservada de
  `saved_dialogues` (`philosophy_id = "__academia__"`). Así el tutor puede leer el progreso con las
  políticas RLS existentes, sin añadir tablas ni usar la clave de servicio.
- **Caché local:** se guarda una copia en `localStorage` por usuario para arrancar sin esperar a la
  red. Al iniciar sesión se fusionan la copia local y la remota; gana el módulo con fecha más
  reciente.
- **Certificado:** se emite en el cliente cuando los tres módulos están cerrados. Incluye nombre,
  curso, fecha, media y código `LGR-<curso>-<usuario>`.

## Navegación y UI

La navegación global vive en `WorkspaceNav`: la marca ocupa la primera fila, el menú de secciones
queda debajo y un submenú contextual divide cada área (Cursos, Biblioteca, Tutor y Mi espacio). En
móvil las filas se desplazan en horizontal, sin barra inferior fija.

Las rutas de academia usan `AcademyShell`, que añade el menú compartido y un enlace de vuelta. El
panel de administración (`/admin`) conserva `SiteShell` porque el tutor necesita la vista completa
de usuarios, progreso y contenido.

## RAG en los módulos

La academia no obliga a usar fuentes, pero cuando hay corpus activo cada módulo puede fundamentarse
en él:

1. El módulo construye una consulta con su título, enfoque, pregunta y criterios.
2. `retrieveLessonContext` recupera pasajes con el mismo índice BM25 local que usan Fuentes y
   Diálogos.
3. El panel de la lección muestra los pasajes y sus citas; la pregunta del ejercicio incorpora la
   cita principal.
4. `evaluateLesson` añade una capa de fundamentación: si el RAG está activo, la respuesta debe
   conectar con al menos un término del pasaje recuperado. La nota reparte 30 % longitud, 50 %
   criterios y 20 % fundamentación.
5. Todo ocurre en el navegador. Las fuentes siguen en IndexedDB y no se envían a Supabase.

El tutorado puede desactivar la fundamentación y responder en general. Si no hay fuentes, el módulo
funciona como antes.

## Flujo de entrada / salida

| Paso        | Entrada                                   | Proceso                                             | Salida                                    |
| ----------- | ----------------------------------------- | --------------------------------------------------- | ----------------------------------------- |
| Entrar      | Abre la APK o `/academia` sin sesión      | Supabase Auth redirige a `/auth`                    | Acceso privado                            |
| Descubrir   | Visita `/academia` con sesión             | Se cargan cursos y módulos                          | Catálogo con nivel, duración y resultados |
| Inscribirse | El tutorado pulsa «Inscribirme»           | `enrollInCourse` crea la matrícula y sincroniza     | Curso abierto en el primer módulo         |
| Leer        | Abre `/academia/:courseId/:lessonId`      | Se muestra lectura, pregunta y criterios            | Material del módulo                       |
| Responder   | Escribe una respuesta                     | `evaluateLesson` calcula palabras, criterios y nota | Feedback, nota y módulos pendientes       |
| Continuar   | Pulsa «Siguiente módulo»                  | `courseProgress` busca el primer módulo sin cerrar  | Siguiente lección o certificado           |
| Certificar  | Completa los tres módulos                 | Se comprueba la matrícula y se genera el código     | Certificado imprimible                    |
| Tutor       | El tutor abre `/admin` → «Progreso»       | `adminListAcademyProgress` lee las filas de todos   | Avance, media, cursos y última actividad  |
| Asignar     | El tutor elige un curso y pulsa «Asignar» | `adminAssignAcademyCourse` inscribe al tutorado     | Curso disponible en su academia           |
| Reiniciar   | El tutor pulsa «Reiniciar»                | `adminResetAcademyProgress` deja el estado vacío    | El tutorado empieza de cero               |
| Borrar      | «Borrar mis datos» en `/account`          | Se vacía el estado local y la fila reservada        | Academia reiniciada                       |

La evaluación es determinista y funciona sin proveedor de IA: exige una longitud mínima y comprueba
que la respuesta conecte los criterios del módulo. El feedback nombra los criterios que faltan. Esto
evita cuotas, latencia y respuestas inventadas en el flujo principal.

## Rutas

| Ruta                              | Acceso      | Función                              |
| --------------------------------- | ----------- | ------------------------------------ |
| `/academia`                       | Autenticado | Catálogo privado de la academia      |
| `/academia/:courseId`             | Autenticado | Itinerario, resultados y matrícula   |
| `/academia/:courseId/:lessonId`   | Autenticado | Lectura, ejercicio y feedback        |
| `/academia/progreso`              | Autenticado | Cursos, avance, media y certificados |
| `/academia/certificado/:courseId` | Autenticado | Certificado imprimible               |

## Estructura de código

- `src/lib/academia/catalog.ts`: construcción del catálogo y búsqueda de cursos/lecciones.
- `src/lib/academia/progress.ts`: estado, matrícula, evaluación, progreso, fusión y certificado.
- `src/lib/academia/sync.ts`: lectura/escritura local y remota.
- `src/lib/academia/state.functions.ts`: API de estado, panel del tutor, asignación y reinicio.
- `src/components/admin-academy.tsx`: panel de progreso de tutorados.
- `src/lib/academia/use-academy.ts`: estado reactivo y acciones de la academia.
- `src/lib/academia/use-academy-catalog.ts`: catálogo con contenido publicado y respaldo estático.
- `src/routes/_authenticated/academia/`: catálogo, detalle, lección, progreso y certificado.

## PaaS y despliegue

La app se publica desde Lovable con build de TanStack Start y Nitro. La Cuenta Maestra usa
`/admin?seccion=distribucion` como consola de publicación: muestra la versión de build, enlaza el
instalador `/instalar`, descarga el APK desde GitHub Releases y comparte el enlace público. Para un
despliegue Node equivalente:

```sh
npm ci
NITRO_PRESET=node-server npm run build
node --env-file=.env .output/server/index.mjs
```

Variables necesarias:

- `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY`: cliente público.
- `LOVABLE_API_KEY`: solo en servidor, para el gateway de IA. Nunca en código de navegador.
- APK: `CAPACITOR_SERVER_URL` (por defecto `/academia`), `CAPACITOR_APP_NAME` y
  `CAPACITOR_APP_ID`.

No hay migraciones nuevas en esta entrega: Lovable sigue siendo el propietario de
`supabase/migrations/` y `drizzle/`. La fila reservada de `saved_dialogues` es una solución de MVP
para no bloquear el flujo mientras el esquema lo gestiona Lovable. Cuando el volumen de datos lo
exija, el estado puede migrarse a tablas propias sin cambiar las rutas ni la experiencia:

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

- La fila reservada de `saved_dialogues` permite leer el progreso con RLS existente, pero mezcla
  progreso y diálogos en la misma tabla. Es aceptable para el MVP; para cohortes grandes conviene
  moverlo a `academy_*`.
- Solo el rol `admin` actúa como tutor. Varios tutores con carteras separadas requieren un rol y una
  tabla de asignaciones propios.
- Un tutor solo puede asignar cursos a tutorados que ya hayan abierto la academia al menos una vez,
  porque la política de inserción de `saved_dialogues` solo permite crear filas propias.
- El certificado es una constancia de la app, no una credencial académica oficial.
- La evaluación por criterios es deliberadamente simple; una evaluación con IA puede añadirse
  después como capa opcional, manteniendo la nota determinista como referencia.
