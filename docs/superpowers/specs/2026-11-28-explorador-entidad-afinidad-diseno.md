# Explorador por Entidad, Afinidad Musical y Estadísticas Dinámicas

> **Fecha:** 2026-11-28  
> **Estado:** APROBADO · pendiente de implementación  
> **Alcance:** pestañas del Explorador, estadísticas y afinidad entre entidades. El panel derecho queda fuera de alcance y se mantiene como está.

## 1. Intención

Hoy el Explorador asume que el filtro activo siempre es un cantante o un grupo. Cuando se navega por álbum, género, año o sello:

- “Voces Similares” no encuentra un perfil válido.
- Las estadísticas de biblioteca cuentan toda la colección, no la entidad seleccionada.

El objetivo es que el filtro activo defina una **entidad** —cantante, grupo, álbum, género, año o sello— y que las subpestañas y las estadísticas hablen de esa entidad. “Versiones” sigue siendo global porque siempre se refiere a la canción que suena. **El panel derecho no se modifica.**

## 2. Objetivos

1. Un modelo único de **entidad activa** para todos los filtros.
2. Las cuatro subpestañas siempre presentes y con etiquetas coherentes.
3. Estadísticas filtradas a la entidad, ocultando la dimensión redundante.
4. “Afinidad Musical” que compare entidades del mismo tipo.
5. Mantener el panel derecho actual sin cambios.
6. Afinidad de álbumes basada en la **distribución de géneros**, no solo en la presencia de un género.

## 3. No objetivos

- Cambiar el conteo de reproducciones existente.
- Añadir una base de datos nueva o migrar `trackStats`.
- Filtros por rango de fechas.
- Rediseñar la barra lateral izquierda o los retratos.
- Un modo “toda la biblioteca” dentro de Estadísticas (se puede añadir después).

## 4. Restricciones

- React 18 + Zustand + Tauri; sin dependencias nuevas.
- `trackStats` ya está persistido en `localStorage`; las estadísticas se derivan de ahí.
- Los metadatos pueden tener varios valores separados por `;`.
- La biblioteca real ronda 6.900 pistas; la afinidad debe ser O(n) en perfiles y O(k) en comparación, no O(n²) por render.
- El render del karaoke y la tabla no deben recibir re-renders nuevos por `currentTime`.
- La estética actual se conserva; solo se añaden controles y etiquetas.

## 5. Enfoques considerados

### A. Adaptación mínima
Ocultar “Voces Similares” cuando no sea artista/grupo y filtrar estadísticas. Menos código, pero las pestañas desaparecen y la interfaz sigue siendo incoherente para álbum/género/sello.

### B. Entidad activa + afinidad universal (elegida)
`activeEntity` con `kind`, `key` y `tracks`. Las cuatro pestañas se adaptan; “Afinidad Musical” compara entidades del mismo tipo y las estadísticas se filtran a la entidad. Más refactor, pero un solo modelo mental.

### C. Panel global con selector de alcance
Mantener las pestañas y añadir “Biblioteca / Entidad actual”. No resuelve la incoherencia de las pestañas y añade otro control.

**Decisión:** B.

## 6. Diseño

### 6.1. Entidad activa

```ts
type ExplorerEntityKind = GroupByField; // album_artist | artist | album | genre | year | publisher

interface ExplorerEntity {
  kind: ExplorerEntityKind;
  key: string;
  /** Pistas que pasan las facetas activas; alimentan estadísticas y contenido. */
  tracks: AudioMetadata[];
  /** Todas las pistas de la entidad, sin facetas de género/década/sello; alimentan la afinidad. */
  allTracks: AudioMetadata[];
  count: number;
  totalPlays: number;
}
```

- Se construye con `getTrackGroupValues(track, groupBy)`, que ya separa `;`.
- La entidad se elige entre los grupos filtrados, pero `allTracks` se resuelve contra `explorerTracks` sin facetas. Así un álbum mantiene su distribución real de géneros aunque el usuario tenga activo el filtro “Cumbia”.
- `activeArtist` se sustituye por `activeEntity` en el Explorador.
- `isArtistEntity = kind === "album_artist" || kind === "artist"`.

Etiquetas:

| `kind` | Pestaña de contenido |
|---|---|
| `album_artist` | Discografía |
| `artist` | Discografía |
| `album` | Contenido |
| `genre` | Producciones |
| `year` | Producciones |
| `publisher` | Producciones |

Las cuatro subpestañas se mantienen: **Discografía/Contenido/Producciones**, **Afinidad Musical**, **Estadísticas**, **Versiones**.

### 6.2. Estadísticas dinámicas

- Alcance: `activeEntity.tracks`.
- Dimensiones: `genre`, `singer`, `group`, `year`, `publisher`.
- Totales canónicos: la suma de `trackStats` sobre `activeEntity.tracks`. La cabecera, el directorio y las tarjetas usan la misma cifra; `getArtistPlayCount` deja de usarse para mostrar reproducciones.
- Se oculta la dimensión que representa el filtro actual:
  - cantante → oculta `singer`
  - grupo → oculta `group`
  - género → oculta `genre`
  - año → oculta `year`
  - sello → oculta `publisher`
  - álbum → no oculta ninguna (el álbum no es una dimensión)
- Si la dimensión activa queda oculta, se elige la primera disponible.
- `buildCategoryStats(activeEntity.tracks, trackStats, dimension)` y `getLibraryTotals(activeEntity.tracks, trackStats)`.
- El título pasa a “Estadísticas de {key}” y el subtítulo indica el tipo de entidad.
- Las tres tarjetas superiores usan el mismo alcance; “Total Reproducciones” sale de `getLibraryTotals`, no de `getArtistPlayCount`.
- La tabla “Top Canciones” usa `activeEntity.tracks` y su título es dinámico.

### 6.3. Afinidad Musical

Se sustituye `similarityService.ts` por un servicio genérico `entityAffinity.ts`.

#### Perfil de entidad

Para cada entidad del mismo `kind` se construye un perfil a partir de **toda la biblioteca** (`explorerTracks`), no de las pistas filtradas. La entidad objetivo usa `activeEntity.allTracks` para conservar su distribución real de géneros. El pool de candidatos ignora la búsqueda del directorio y las facetas: un filtro por “Cumbia” no debe convertir todos los álbumes en `{Cumbia: n}`.

```ts
interface EntityProfile {
  kind: ExplorerEntityKind;
  key: string;              // clave canónica, normalizada para comparar
  displayKey: string;       // texto original para la UI
  trackCount: number;
  genreCounts: Map<string, number>; // distribución, no solo presencia
  singers: Set<string>;
  groups: Set<string>;
  publishers: Set<string>;
  albums: Set<string>;
  years: number[];
  bpms: number[];
}
```

- Los conjuntos y las claves de género se construyen con `splitMultiValue` y se normalizan con `normalizeAffinityKey` (minúsculas, sin diacríticos). La UI sigue mostrando el texto original.
- `genreCounts` cuenta cuántas pistas de la entidad tienen cada género. Una pista con `Cumbia; Chicha` suma **1 a cada género**; no se reparte 1/n. El coseno usa los conteos crudos; no se divide por `trackCount` porque eso no altera el coseno y ocultaría la decisión real.
- `years` y `bpms` se usan para promedios, con los mismos límites de validez del servicio actual: año 1900–2100 y BPM 40–220.

#### Comparación

- **Distribución de géneros:** similitud coseno entre los vectores de conteos. Un álbum con 8/10 cumbia costeña se parece más a otro con 7/10 que a uno con 1/10.
- **Artistas/cantantes/grupos/sellos/álbumes:** Jaccard entre conjuntos normalizados.
- **Época:** `1 - min(1, |promedioA - promedioB| / 10)`.
- **BPM:** `1 - min(1, |promedioA - promedioB| / 30)`.
- Puntuación final 0–100 con pesos por tipo.
- **Datos ausentes:** si un factor no existe en una o ambas entidades, se descarta ese factor y se renormalizan los pesos restantes. No se usa 0.5 neutral ni 0 punitivo. Si no queda ningún factor, la puntuación es 0 y el candidato se omite.

Pesos propuestos:

| Tipo | Géneros | Cantantes | Grupos | Sello | Época | BPM | Álbumes |
|---|---:|---:|---:|---:|---:|---:|---:|
| Álbum | 40 | 20 | 10 | 15 | 10 | 5 | — |
| Cantante / Grupo | 35 | 10 | 10 | 20 | 15 | 5 | 5 |
| Género | 20 | 25 | 10 | 20 | 15 | 10 | — |
| Año | 40 | 25 | 10 | 15 | — | 10 | — |
| Sello | 35 | 25 | 10 | — | 20 | 10 | — |

- Se excluye la entidad objetivo.
- Se descartan candidatos con puntuación 0.
- Orden: puntuación descendente, pistas descendente, nombre.
- Límite 8.
- El cálculo se hace una vez por cambio de entidad o de biblioteca, con `useMemo`; no se recalcula por pestaña ni por fotograma. El badge de la pestaña sigue mostrando el número de afines.

#### UI

- Título dinámico: “Álbumes afines a {álbum}”, “Cantantes afines a {cantante}”, etc.
- Cada tarjeta muestra nombre, porcentaje, géneros/sellos/artistas compartidos y número de pistas.
- Estado vacío: “No hay suficientes datos para calcular afinidad”.

### 6.4. Panel derecho (fuera de alcance)

Se mantiene exactamente como está: top de canciones del grupo activo, título “Top Más Reproducidas / Del Artista” e icono de gráfico existente. El refactor no añade selector ni cambia su título. Su fuente de datos sigue siendo las pistas del grupo activo, como hoy.

### 6.5. Flujo de datos

```text
tracks estables (finishLoading)
  → filteredTracks (facetas)
    → entityGroups (getTrackGroupValues)
      → activeEntity
        ├── tracks filtrados (estadísticas y contenido)
        └── allTracks sin facetas (perfil de afinidad)
  → perfiles de todos los grupos por kind (biblioteca completa)
      → comparación de afinidad
```

## 7. Archivos afectados

- `src/features/explorer/ExplorerView.tsx`: entidad activa, pestañas y estadísticas. El bloque del panel derecho no se toca salvo el nombre de la variable de la que lee.
- `src/features/explorer/grouping.ts`: etiquetas y helpers de entidad.
- `src/features/explorer/entityAffinity.ts`: nuevo servicio genérico.
- `src/features/explorer/similarityService.ts`: se retira o queda como wrapper temporal.
- `src/features/explorer/libraryStats.ts`: se reutiliza; quizá se añade `getEntityDimensions`.
- `src/features/explorer/libraryStats.test.ts`: pruebas de dimensiones.
- `src/features/explorer/entityAffinity.test.ts`: nuevo.
- `docs/04-diseno/pantallas.md`, `docs/03-arquitectura/decisiones.md`, `docs/07-gestion/changelog.md`, `docs/06-calidad/pruebas.md`.

## 8. Casos límite

- Entidad sin reproducciones: estadísticas vacías.
- Entidad con una sola pista: afinidad puede ser 0; se muestra vacío.
- Géneros/sellos vacíos: no entran en la distribución; el factor se descarta y se renormalizan los pesos.
- Valores múltiples: cada valor suma; una pista con tres géneros suma 1 a cada género.
- Cambio de filtro: se conserva la pestaña si sigue siendo válida; dimensión/métrica inválidas se corrigen.
- Afinidad: se calcula una vez por cambio de entidad o de biblioteca, no por pestaña ni por fotograma.
- Pistas eliminadas: no aparecen en agregados; `trackStats` no se borra.
- Claves: la comparación usa minúsculas y sin diacríticos; la UI conserva el texto original.

## 9. Pruebas

- `entityAffinity.test.ts`:
  - álbum con 8/10 cumbia costeña se parece más a otro con 7/10 que a uno con 1/10;
  - cantante compartido, sello y año influyen;
  - no compara álbumes con cantantes;
  - multivalor;
  - límite y orden.
- `libraryStats.test.ts`:
  - dimensiones ocultas por tipo;
  - estadísticas filtradas a la entidad;
  - totales scoped.
- Pruebas existentes de `grouping`, `facets`, `stanzaUtils`, etc. deben seguir pasando.

## 10. Criterios de aceptación

1. Con filtro de cantante, estadísticas muestran solo sus géneros, grupos, años y sellos; no muestra “Cantantes”.
2. Con filtro de álbum, “Afinidad Musical” muestra álbumes parecidos por distribución de géneros, artistas, sello, época y BPM.
3. Con filtro de género/año/sello, afinidad compara la misma clase de entidad.
4. El panel derecho se mantiene funcionalmente igual: top de canciones y título actual.
5. Ninguna pestaña desaparece.
6. No se añaden escrituras nuevas a `localStorage`; todo se deriva de `trackStats`.
7. Cabecera, directorio y tarjetas muestran la misma cifra de reproducciones para la entidad.
8. La afinidad no se colapsa cuando hay una faceta de género activa: usa `allTracks` y la biblioteca completa.
9. Build, tests y `cargo test` pasan.

## 11. Lo que queda al constructor

- Ajustar los pesos exactos de afinidad después de probar con la biblioteca real.
- Mantener el estilo visual actual y la densidad Laptop/Monitor.
- Si un futuro tipo de entidad necesita otro factor, extender la tabla de pesos sin duplicar el servicio.

### Decisiones tomadas en la revisión

- La afinidad usa la biblioteca completa; las estadísticas usan las pistas filtradas.
- El panel derecho queda fuera de alcance y no se modifica.
- Los factores sin datos se descartan y los pesos se renormalizan.
- La comparación normaliza mayúsculas y diacríticos.
- Cada pista suma 1 a cada género; el coseno usa conteos crudos.
- El cálculo de afinidad se hace por cambio de entidad/biblioteca, no por pestaña.
- La cifra canónica de reproducciones es la suma de `trackStats` sobre las pistas de la entidad.
