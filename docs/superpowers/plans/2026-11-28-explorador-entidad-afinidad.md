# Explorador por Entidad y Afinidad Musical — Plan de Implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hacer que las pestañas y estadísticas del Explorador hablen de la entidad activa (cantante, grupo, álbum, género, año o sello) y añadir una afinidad musical genérica, sin tocar el panel derecho.

**Architecture:** Se introduce `ExplorerEntity` (`kind`, `key`, `tracks` filtrados, `allTracks` sin facetas). Las estadísticas usan `tracks`; la afinidad construye perfiles de la biblioteca completa y compara entidades del mismo tipo. El panel derecho conserva su comportamiento actual.

**Tech Stack:** React 18, TypeScript, Zustand, Vitest, Tailwind, Tauri.

**Spec:** `docs/superpowers/specs/2026-11-28-explorador-entidad-afinidad-diseno.md`

> **Estado:** EJECUTADO en `main` · 2026-11-28

## Global Constraints

- No añadir dependencias nuevas.
- No añadir escrituras nuevas a `localStorage`; las estadísticas se derivan de `trackStats`.
- Los metadatos multivalor se separan con `;` mediante `splitMultiValue`.
- El panel derecho no cambia: mismo top de canciones, mismo título y mismo icono.
- La afinidad usa `allTracks` y la biblioteca completa; no se limita a las facetas.
- Los factores sin datos se descartan y los pesos se renormalizan.
- Comparaciones de afinidad en minúsculas y sin diacríticos; la UI muestra el texto original.
- Verificación por tarea: `npm run build`, `npm test`; al final `cargo check` y `cargo test`.
- Conventional Commits en español y push inmediato a `main`.

## Review Focus

- **Filtro de género con afinidad:** no debe colapsar todos los perfiles a `{Género: n}`; se resuelve usando la biblioteca completa y `allTracks`. Test en Task 2.
- **Datos ausentes (año/BPM/sello/género):** no debe producir `NaN`, ni 0 punitivo, ni 0.5 neutral; se descarta el factor. Test en Task 2.
- **Mayúsculas y acentos:** “Los Shapis” y “los shapis” deben comparar igual en afinidad. Test en Task 2.
- **Entidad sin reproducciones o con una pista:** estadísticas vacías y afinidad vacía, sin errores. Test en Task 2/4.
- **Panel derecho:** debe seguir mostrando el top de canciones con el título actual; ninguna tarea debe añadir selector. Revisión en Task 6.

---

### Task 1: Etiquetas y dimensiones de entidad

**Files:**
- Modify: `src/features/explorer/grouping.ts`
- Modify: `src/features/explorer/libraryStats.ts`
- Test: `src/features/explorer/grouping.test.ts`
- Test: `src/features/explorer/libraryStats.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export interface ExplorerEntityLabels {
    contentTab: "Discografía" | "Contenido" | "Producciones";
    singular: string;
    plural: string;
  }
  export function getEntityLabels(kind: GroupByField): ExplorerEntityLabels;
  export function getEntityDimensions(kind: GroupByField): StatDimension[];
  ```

- [ ] **Step 1: Write failing tests**

In `grouping.test.ts`:
```ts
it("etiqueta la pestaña de contenido según la entidad", () => {
  expect(getEntityLabels("album_artist").contentTab).toBe("Discografía");
  expect(getEntityLabels("artist").contentTab).toBe("Discografía");
  expect(getEntityLabels("album").contentTab).toBe("Contenido");
  expect(getEntityLabels("genre").contentTab).toBe("Producciones");
  expect(getEntityLabels("year").contentTab).toBe("Producciones");
  expect(getEntityLabels("publisher").contentTab).toBe("Producciones");
});
```

In `libraryStats.test.ts`:
```ts
it("oculta la dimensión que representa el filtro actual", () => {
  expect(getEntityDimensions("album_artist")).not.toContain("singer");
  expect(getEntityDimensions("artist")).not.toContain("group");
  expect(getEntityDimensions("genre")).not.toContain("genre");
  expect(getEntityDimensions("year")).not.toContain("year");
  expect(getEntityDimensions("publisher")).not.toContain("publisher");
  expect(getEntityDimensions("album")).toEqual([
    "genre", "singer", "group", "year", "publisher",
  ]);
});
```

- [ ] **Step 2: Run tests and verify failure**

Run: `npm test -- grouping libraryStats`
Expected: FAIL because `getEntityLabels` / `getEntityDimensions` do not exist.

- [ ] **Step 3: Implement**

In `grouping.ts`, add `ExplorerEntityLabels`, `getEntityLabels` and the mapping from Task 1. In `libraryStats.ts`, add `getEntityDimensions` using the hidden-dimension rule.

- [ ] **Step 4: Run tests and verify pass**

Run: `npm test -- grouping libraryStats`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/explorer/grouping.ts src/features/explorer/grouping.test.ts src/features/explorer/libraryStats.ts src/features/explorer/libraryStats.test.ts
git commit -m "feat(explorador): etiquetas y dimensiones por entidad"
```

---

### Task 2: Servicio genérico de afinidad

**Files:**
- Create: `src/features/explorer/entityAffinity.ts`
- Create: `src/features/explorer/entityAffinity.test.ts`

**Interfaces:**
- Consumes: `getTrackGroupValues(track, kind)` from `grouping.ts`; `splitMultiValue` from `lib/multiValue.ts`.
- Produces:
  ```ts
  export interface EntityAffinityResult {
    key: string;            // display key
    normalizedKey: string;
    score: number;          // 0-100
    trackCount: number;
    sharedGenres: string[];
    sharedPublishers: string[];
    sharedArtists: string[];
  }
  export function normalizeAffinityKey(value: string): string;
  export function buildEntityProfiles(
    tracks: AudioMetadata[],
    kind: GroupByField
  ): EntityProfile[];
  export function calculateEntityAffinity(
    kind: GroupByField,
    targetKey: string,
    allTracks: AudioMetadata[],
    targetTracks?: AudioMetadata[],
    limit?: number
  ): EntityAffinityResult[];
  ```

- [ ] **Step 1: Write failing tests**

Create `entityAffinity.test.ts` with fixtures:

```ts
const album = (path: string, genre: string, singer: string, publisher: string, year: number, bpm: number): AudioMetadata => ...
```

Required tests:

1. `"ordena álbumes por distribución de géneros"`:
   - Target A: 8× `Cumbia Costeña`, 2× `Chicha`, singer `Oscar`, publisher `Infopesa`, year 1980, BPM 100.
   - B: 7× `Cumbia Costeña`, 3× `Chicha`, singer `Oscar`, publisher `Infopesa`, year 1981, BPM 101.
   - C: 1× `Cumbia Costeña`, 9× `Chicha`, singer `Otro`, publisher `Otra`, year 1990, BPM 140.
   - `calculateEntityAffinity("album", "A", tracks, targetTracks, 8)[0].key === "B"`; B score > C score.
2. `"suma el cantante compartido"`: B with same singer ranks above D with same genre distribution but different singer.
3. `"no compara álbumes con cantantes"`: `buildEntityProfiles(tracks, "album")` only returns album keys.
4. `"descarta factores ausentes y no produce NaN"`: an album without year/BPM still returns finite scores.
5. `"normaliza mayúsculas y acentos"`: `normalizeAffinityKey("Los Shapis") === normalizeAffinityKey("los shápis")`.
6. `"respeta el límite y excluye la entidad objetivo"`: length <= limit; no target key.

- [ ] **Step 2: Run tests and verify failure**

Run: `npm test -- entityAffinity`
Expected: FAIL because the module does not exist.

- [ ] **Step 3: Implement `entityAffinity.ts`**

Implement:
- `normalizeAffinityKey`: trim, lower-case, NFD, remove diacritics.
- `EntityProfile` with normalized sets, `genreCounts`, years, bpms, `displayKey`.
- `buildEntityProfiles`: group `allTracks` with `getTrackGroupValues`; skip empty keys; build sets/counts; normalize.
- `cosine` over genre count maps.
- `jaccard` over sets; unavailable if union empty.
- `proximity` for era (`/10`) and BPM (`/30`) using valid ranges.
- Weight table from the spec; drop unavailable factors and renormalize weights; score 0 if none.
- `calculateEntityAffinity`: target profile from `targetTracks` or the matching group; compare all candidates of the same kind; exclude target; sort score desc, trackCount desc, key; limit.

- [ ] **Step 4: Run tests and verify pass**

Run: `npm test -- entityAffinity`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/explorer/entityAffinity.ts src/features/explorer/entityAffinity.test.ts
git commit -m "feat(explorador): servicio generico de afinidad musical"
```

---

### Task 3: Entidad activa y etiquetas de pestañas

**Files:**
- Modify: `src/features/explorer/ExplorerView.tsx`
- Test: build only

**Interfaces:**
- Consumes: `getEntityLabels` from Task 1; `getTrackGroupValues`.
- Produces: `activeEntity` with `kind`, `key`, `tracks`, `allTracks`, `count`, `totalPlays`.

- [ ] **Step 1: Rename the active group**

Replace `artistGroups` with `entityGroups`; replace `activeArtist` with `activeEntity`. Update `activeEntity` construction:
```ts
const activeEntity = useMemo(() => {
  const entity = /* selected or first entityGroups item */;
  if (!entity) return null;
  return {
    kind: groupBy,
    key: entity.key,
    tracks: entity.tracks,
    allTracks: allTracksByKey.get(entity.key) ?? entity.tracks,
    count: entity.count,
    totalPlays: entity.totalPlays,
  };
}, [entityGroups, selectedArtistKey, groupBy, allTracksByKey]);
```
Build `allTracksByKey` from `explorerTracks` and `getTrackGroupValues` with `useMemo`.

- [ ] **Step 2: Update tab labels**

Use `getEntityLabels(groupBy).contentTab` for the first tab and `Afinidad Musical` for the second. Keep internal tab ids `disco`, `similares`, `metricas`, `versiones`.

- [ ] **Step 3: Keep right panel untouched**

`topTracksForArtist` may read `activeEntity.tracks`, but do not change its title, selector, icon or JSX layout.

- [ ] **Step 4: Run build**

Run: `npm run build`
Expected: 0 TypeScript errors.

- [ ] **Step 5: Commit**

```bash
git add src/features/explorer/ExplorerView.tsx
git commit -m "refactor(explorador): entidad activa y pestañas dinamicas"
```

---

### Task 4: Estadísticas filtradas por entidad

**Files:**
- Modify: `src/features/explorer/ExplorerView.tsx`
- Test: `src/features/explorer/libraryStats.test.ts` already covers helpers.

**Interfaces:**
- Consumes: `getEntityDimensions` (Task 1), `buildCategoryStats`, `getLibraryTotals`.

- [ ] **Step 1: Add dimension state guard**

`statDimension` must be valid for `activeEntity.kind`:
```ts
const dimensions = getEntityDimensions(activeEntity.kind);
const effectiveDimension = dimensions.includes(statDimension) ? statDimension : dimensions[0];
```
Use `effectiveDimension` in `buildCategoryStats` and the dimension buttons.

- [ ] **Step 2: Scope stats and totals**

Replace `explorerTracks` with `activeEntity.tracks` in `categoryStats`, `libraryTotals`, `visibleCategoryStats` and `maxCategoryValue`. Use `libraryTotals.plays` for the “Total Reproducciones” card instead of `getArtistPlayCount`.

- [ ] **Step 3: Update titles**

Stats panel title: `Estadísticas de ${activeEntity.key}`. Subtitle: `Basado en tus reproducciones de ${getEntityLabels(activeEntity.kind).singular.toLowerCase()}`. Keep `Top Canciones` title dynamic with the entity key.

- [ ] **Step 4: Run build and tests**

Run: `npm run build && npm test -- libraryStats`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/explorer/ExplorerView.tsx
git commit -m "feat(explorador): estadisticas filtradas por entidad"
```

---

### Task 5: Pestaña Afinidad Musical

**Files:**
- Modify: `src/features/explorer/ExplorerView.tsx`
- Delete: `src/features/explorer/similarityService.ts`
- Delete: `src/features/explorer/similarityService.test.ts`

**Interfaces:**
- Consumes: `calculateEntityAffinity` from Task 2.
- Produces: `affinityResults` in the tab.

- [ ] **Step 1: Replace the calculation**

```ts
const affinityResults = useMemo(() => {
  if (!activeEntity) return [];
  return calculateEntityAffinity(
    activeEntity.kind,
    activeEntity.key,
    explorerTracks,
    activeEntity.allTracks,
    8
  );
}, [activeEntity, explorerTracks]);
```

- [ ] **Step 2: Update the tab header**

Title: `Afinidad Musical`. Subtitle: `{getEntityLabels(activeEntity.kind).plural} afines a {activeEntity.key}`. Explain that the score combines distribución de géneros, artistas, sello, época y BPM.

- [ ] **Step 3: Update cards and empty state**

Use `result.key` for the name, `result.score`, `result.trackCount`, `result.sharedGenres`, `result.sharedPublishers`, `result.sharedArtists`. Empty state: `No hay suficientes datos para calcular afinidad.`

“Ver” action:
1. `clearFacetFilters()`.
2. `setArtistSearchQuery("")`.
3. `setSelectedArtistKey(result.key)`.
4. `setActiveArtistTab("disco")`.
5. `setSelectedReleaseId(null)`.

- [ ] **Step 4: Remove the old service**

Delete `similarityService.ts` and its test. Confirm no imports remain.

- [ ] **Step 5: Run build and tests**

Run: `npm run build && npm test`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/features/explorer/ExplorerView.tsx src/features/explorer/similarityService.ts src/features/explorer/similarityService.test.ts
git commit -m "feat(explorador): afinidad musical entre entidades"
```

---

### Task 6: Documentación, pruebas y verificación final

**Files:**
- Modify: `docs/04-diseno/pantallas.md`
- Modify: `docs/03-arquitectura/decisiones.md`
- Modify: `docs/07-gestion/changelog.md`
- Modify: `docs/06-calidad/pruebas.md`
- Modify: `docs/superpowers/specs/2026-11-28-explorador-entidad-afinidad-diseno.md`
- Modify: `docs/superpowers/plans/2026-11-28-explorador-entidad-afinidad.md`

- [ ] **Step 1: Update docs**

- `pantallas.md`: pestañas dinámicas, estadísticas por entidad, afinidad musical, panel derecho sin cambios.
- `decisiones.md`: `DEC-040` con el modelo de entidad y la afinidad.
- `changelog.md`: bloque `[Unreleased]`.
- `pruebas.md`: nuevo conteo y `entityAffinity`.
- Spec: estado `APROBADO · IMPLEMENTADO`.
- Plan: marcar tareas completadas.

- [ ] **Step 2: Run full verification**

Run:
```bash
npm run build
npm test
cargo check --manifest-path src-tauri/Cargo.toml
cargo test --manifest-path src-tauri/Cargo.toml
```
Expected: 0 errors; tests pass.

- [ ] **Step 3: Check links and whitespace**

Run the existing docs link checker and `git diff --check`.
Expected: 0 broken links, no whitespace errors.

- [ ] **Step 4: Commit and push**

```bash
git add docs
git commit -m "docs(explorador): documentar entidad activa y afinidad musical"
git push origin main
```

---

## Self-Review

- **Spec coverage:** entity model (Task 3), dynamic tabs (Task 3), scoped stats (Task 4), generic affinity with album genre distribution (Task 2/5), right panel unchanged (Task 3/6), tests (Tasks 1/2/4), docs (Task 6).
- **Step scan:** each task has failing test → implementation → pass → commit. Component-only tasks use build/verification because no React test harness exists.
- **Type consistency:** `ExplorerEntity`, `EntityAffinityResult`, `getEntityLabels`, `getEntityDimensions`, `calculateEntityAffinity` names are consistent across tasks.
- **Review Focus:** genre-filter collapse, missing factors, normalization, empty entities, right panel unchanged are pinned to tests or explicit review steps.
- **Proportion:** plan stays at signatures, assertions and decisions; no full component transcript.
