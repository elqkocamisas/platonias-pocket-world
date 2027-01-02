# Recorridos: app de estudio y PaaS

Lagrange tiene dos recorridos independientes y complementarios por soberanía:

- **App de estudio:** PWA o APK. La instala el alumno o el tutor, crea su propia cuenta y estudia
  con su biblioteca, su RAG local y su academia. No necesita Cuenta Maestra.
- **PaaS:** consola de rectoría de la Cuenta Maestra. Gobierna centros, roles, corpus, auditoría,
  observatorio y distribución. No es el recorrido de estudio.

El punto de entrada de la SaaS es la **Cuenta Maestra** en `/paas`. El canal oficial de publicación
de la app y el APK es la sección **Distribución** de la consola. El instalador público `/instalar`
es la puerta de descarga del mismo artefacto; la app sigue siendo independiente una vez instalada.

## Mapa de recorridos

```mermaid
flowchart TB
  subgraph SAAS["SaaS · dos recorridos"]
    direction TB

    subgraph PAAS["PaaS · rectoría de la Cuenta Maestra"]
      direction TB
      P["Portal PaaS<br/>/paas"]
      C["Consola<br/>/admin"]
      G["Centros y roles"]
      A["Auditoría de contenido"]
      O["Observatorio"]
      K["Corpus y RAG"]
      D["Distribución<br/>PWA + APK"]
    end

    subgraph APP["App de estudio · recorrido independiente"]
      direction TB
      I["Instalación<br/>/instalar"]
      U["Cuenta de estudio<br/>alumno o tutor"]
      B["Biblioteca<br/>/sources"]
      R["RAG local<br/>IndexedDB + BM25"]
      S["Aprender<br/>/aprender"]
      AC["Academia<br/>/academia"]
      Q["Repaso y progreso"]
    end
  end

  M["Cuenta Maestra<br/>sampayo@gmail.com"] --> P
  P --> C
  C --> G
  C --> A
  C --> O
  C --> K
  C --> D
  D -->|"publica la app"| I
  I --> U
  U --> B
  B --> R
  R --> S
  S --> AC
  AC --> Q
  A -->|"aprueba"| K
  K -.->|"contenido auditado"| R
  Q -.->|"progreso agregado"| O
  P -->|"abrir app"| U
```

Archivo editable: [`docs/diagrams/recorridos-app-paas.mmd`](diagrams/recorridos-app-paas.mmd).

## Secuencia de distribución

```mermaid
sequenceDiagram
  autonumber
  actor M as Cuenta Maestra
  participant P as Portal PaaS /paas
  participant C as Consola /admin
  participant D as Distribución
  participant G as GitHub Releases
  actor U as Alumno/Tutor
  participant A as App / (PWA/APK)
  participant R as RAG local
  participant S as Supabase

  M->>P: Entra con Cuenta Maestra
  P->>C: Abre la consola
  M->>C: Prepara centros y corpus
  M->>C: Audita fuentes
  M->>D: Publica PWA y APK
  D->>G: Release
  U->>G: Descarga APK o instala PWA
  U->>A: Crea cuenta de estudio
  A->>R: Sube fuentes y estudia
  R-->>A: Respuestas con citas
  A-->>S: Sincroniza progreso
  S-->>C: Observatorio agregado

  Note over A,R: La app no necesita Cuenta Maestra
  Note over C,D: La PaaS conserva la rectoría
```

Archivo editable:
[`docs/diagrams/secuencia-distribucion-app.mmd`](diagrams/secuencia-distribucion-app.mmd).

## Fronteras de cada recorrido

| Recorrido      | Entrada            | Identidad                          | Navegación                                                                           | Responsabilidad                 |
| -------------- | ------------------ | ---------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------- |
| App de estudio | `/` y `/instalar`  | Cuenta de estudio (alumno o tutor) | Inicio, Biblioteca, Aprender, Academia, Cuenta                                       | Estudiar con fuentes y progreso |
| PaaS           | `/paas` y `/admin` | Cuenta Maestra o administración    | Panel, Centros, Auditoría, Observatorio, Corpus, Cursos, Distribución, Configuración | Gobernar, auditar y publicar    |

La app no muestra los módulos de gobierno. La PaaS no muestra el recorrido de estudio como menú
principal; solo lo abre desde **Puente a la app** para comprobar la experiencia.

## Puente de soberanía

1. La Cuenta Maestra entra en `/paas`.
2. Abre la consola y prepara centros, corpus y auditoría.
3. Publica la PWA y el APK desde `Distribución`.
4. El alumno instala, crea su cuenta y estudia.
5. La app sincroniza el progreso; la PaaS lo observa de forma agregada.

La app conserva su corpus local en IndexedDB. La PaaS conserva la rectoría sobre el contenido
auditado, los centros y la distribución. Ningún recorrido sustituye al otro.

## Reglas de UX

- La marca de la app se lee **lagrange · Academia**.
- La marca de la consola se lee **lagrange · PaaS · Cuenta Maestra**.
- El menú de la app nunca incluye módulos de gobierno como entradas principales.
- La consola no replica la barra de navegación de la app.
- El cambio de recorrido es explícito: **Abrir app** en la PaaS y **PaaS · Cuenta Maestra** en la
  app.
- El instalador público explica que la app nace en la PaaS, pero se usa sin Cuenta Maestra.

## Rutas

| Ruta                          | Recorrido | Función                                |
| ----------------------------- | --------- | -------------------------------------- |
| `/`                           | App       | Inicio de estudio                      |
| `/sources`                    | App       | Biblioteca y corpus local              |
| `/aprender`                   | App       | Estudio, examen, repaso y progreso     |
| `/academia`                   | App       | Cursos y certificados                  |
| `/account`                    | App       | Cuenta, seguridad y datos              |
| `/instalar`                   | App       | Instalación pública de PWA y APK       |
| `/paas`                       | PaaS      | Portal de entrada de la Cuenta Maestra |
| `/admin?seccion=panel`        | PaaS      | Panel global                           |
| `/admin?seccion=distribucion` | PaaS      | Publicación de PWA y APK               |
| `/admin?seccion=auditoria`    | PaaS      | Auditoría del corpus                   |
| `/admin?seccion=observatorio` | PaaS      | Progreso agregado                      |
