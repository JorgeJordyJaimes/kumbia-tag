# Backlog de Producto: KumbiaTag

> **Propósito:** Conservar las recomendaciones de producto que no forman parte del cierre de una versión, con su alcance, esfuerzo, riesgos y estado de implementación.  
> **Responde a:** ¿Qué mejoras quedan pendientes? ¿Cuáles ya se implementaron? ¿Qué falta antes de retomarlas?  
> **Fuente principal de:** Backlog priorizado de producto y registro de implementación de cada recomendación.  
> **No contiene (ver):** Hitos y estado general → [roadmap.md](./roadmap.md); Decisiones técnicas → [03-arquitectura/decisiones.md](../03-arquitectura/decisiones.md); Deuda y riesgos → [problemas-conocidos.md](./problemas-conocidos.md).  
> **Depende de:** [roadmap.md](./roadmap.md), [03-arquitectura/decisiones.md](../03-arquitectura/decisiones.md).  
> **Entregar a otra IA para:** Retomar una recomendación concreta sin redefinir su alcance ni repetir análisis ya hechos.  
> **Estado:** VIGENTE · **Última revisión:** 2026-12-09 · **Describe la versión:** v0.9.0 + jerarquía de género (sin publicar)

---

## 1. 📊 Estado del Backlog

Leyenda: `[x]` implementado · `[ ]` pendiente · `[-]` descartado o diferido.

| # | Recomendación | Esfuerzo | Estado |
| :-: | :--- | :--- | :--- |
| **1** | Reverb de sala para vinilos históricos (convolución Web Audio) | Medio | `[-]` Descartado por el propietario (2026-12-06) |
| **2** | Control de pitch / velocidad fina | Bajo-medio | `[-]` Descartado por el propietario (2026-12-06) |
| **3** | Refinamiento de filtros facetados (décadas y sellos) | Medio | `[x]` Implementado (`bce3683`) |
| **4** | Instalador NSIS en español + detección de hardware | Medio-alto | `[ ]` Diferido hasta el cierre de la app |
| **5** | Motor de letras nativo (Rust) — fase 1: parsing | Alto | `[x]` Fase 1 implementada (`726313b`) |
| **5b** | Motor de letras - fase 2: render canvas/WebGL | Alto | `[-]` No justificada en EQ-D01 (RN-D-0002) ni en EQ-L01 (RN-L-0004); reevaluar solo en un equipo nivel A real si E17 falla |
| **6** | Red neuronal de audio para afinidad y búsqueda de cantantes (modelo opcional) | Alto | `[ ]` Pendiente · solo viabilidad evaluada; no aprobada |
| **7** | Paquete de imágenes precargadas para géneros, sellos, grupos y vocalistas | Medio-alto | `[ ]` Pendiente · recomendación híbrida definida (2026-12-09) |

**Resultado actual:** 2 de 7 recomendaciones implementadas (la 5 en su fase nativa de parsing). Las recomendaciones 1 y 2 quedaron descartadas por el propietario el 2026-12-06; la 4 sigue diferida para el cierre, la 6 continúa como investigación pendiente y la 7 queda registrada con una recomendación de arquitectura.

---

## 2. 🗂️ Recomendaciones

### [x] 3. 🔎 Refinamiento de filtros facetados (décadas y sellos)

- **Estado:** `IMPLEMENTADO` el 2026-11-27 (`bce3683`).
- **Qué es:** filtros combinables por década o rango de años y por sello discográfico, con conteos, además de los filtros actuales de género y formato.
- **Cómo se hizo:** facetas derivadas de `year` y `publisher`; multiselección representada por un selector por faceta; conteos contextuales calculados sobre las otras dos facetas; estado persistido en `explorerSession`; botón **Limpiar**; integración con la agrupación y la tabla virtualizada.
- **Por qué:** con 6.800+ pistas, encontrar “cumbia de los 70 del sello X” a mano es lento.
- **Riesgos:** metadatos vacíos que caen en “Sin especificar”, costo de cálculo en 50.000 pistas y complejidad visual si se añaden demasiados controles.
- **Esfuerzo:** medio.
- **Implementación:** `src/features/explorer/facets.ts`, `facets.test.ts`, `sessionState.ts` y `ExplorerView.tsx`. Ver `DEC-033`.

---

### [-] 1. 🎛️ Reverb de sala para vinilos históricos (convolución Web Audio)

- **Estado:** `DESCARTADO` por el propietario el 2026-12-06. No se implementará; se conserva la descripción como registro histórico.
- **Qué es:** añadir una reverberación opcional que simule el espacio donde se grabó o se escuchó el vinilo: sala pequeña, sala grande, iglesia o club.
- **Cómo se haría:** cargar respuestas de impulso (IR) en WAV/OGG desde recursos de la app o desde un archivo del usuario; insertar un `ConvolverNode` en la cadena `fuente → preGanancia → convolver → mezcla húmeda/seca → master`; añadir mezcla, pre-delay, decaimiento y bypass; presets y persistencia por perfil. No se escribe nada en el audio.
- **Por qué:** muchas transferencias de vinilo suenan secas; la reverb devuelve ambiencia sin reexportar archivos.
- **Riesgos:** costo de CPU de la convolución, latencia, problemas de fase y licencias de las IR. No conviene para uso DJ, donde la señal seca es preferible.
- **Esfuerzo:** medio. Antes de implementarlo mediría el costo real con el test de rendimiento.

---

### [-] 2. 🎚️ Control de pitch / velocidad fina

- **Estado:** `DESCARTADO` por el propietario el 2026-12-06. No se implementará; se conserva la descripción como registro histórico.
- **Qué es:** corregir transferencias de 45 RPM mal digitalizadas, o discrepancias 33/45, ajustando la velocidad de reproducción en un rango fino.
- **Cómo se haría:** control de `playbackRate` con pasos de 0,1 %, botón de reset, indicación del porcentaje y del RPM equivalente; opción de conservar el tono (phase vocoder) o de arrastrar el pitch como un tocadiscos; persistencia del ajuste por pista en la base local, nunca en las etiquetas; recalcular o marcar BPM/Key como “ajustados”.
- **Por qué:** arregla la reproducción sin reescribir la fonoteca ni duplicar archivos.
- **Riesgos:** desincroniza la letra y los timestamps, el BPM mostrado deja de ser el real y el resampling puede degradar el sonido. La preservación de tono es bastante más cara que el simple cambio de velocidad.
- **Esfuerzo:** bajo-medio. Es el “quick win” más claro del roadmap.

---

### [ ] 4. 📦 Instalador NSIS en español + detección de hardware

- **Qué es:** asistente de instalación para Windows con bienvenida, ruta, detección de CPU/RAM, selección del perfil `FULL`/`REDUCED`/`MIN`, accesos directos, desinstalador y guía para SmartScreen.
- **Cómo se haría:** plantilla NSIS MUI2 en español; script NSIS/PowerShell para leer núcleos y memoria; escribir una configuración inicial que la app lee en el primer arranque; instalación por usuario para evitar UAC; sin firma de código, según `DEC-019`; documentar la advertencia de “editor desconocido”.
- **Por qué:** distribuir a amigos sin fricción y arrancar con el perfil correcto desde el primer inicio.
- **Riesgos:** detección heterogénea de hardware, antivirus/SmartScreen, actualizaciones y ausencia de firma. Por eso está diferido hasta que consideres la app “terminada”.
- **Esfuerzo:** medio-alto.

---

### [x] 5. ⚙️ Motor de letras nativo — fase 1: parsing en Rust

- **Estado:** `FASE 1 IMPLEMENTADA` el 2026-11-27 (`726313b`). **El render del visualizador no cambió:** sigue siendo DOM + CSS con las mismas animaciones y el mismo aspecto.
- **Qué se hizo:** parser LRC nativo en Rust (`domain/lyrics.rs`) con la misma semántica que `parseLrc`; comando `parse_lyrics`; IPC tipado (`ipc.lyrics.parse`); uso en la carga de letras, en la búsqueda online y al guardar letras sincronizadas; respaldo automático al parser TypeScript si el IPC no está disponible.
- **Qué falta para la fase 2:** mover el render a canvas/WebGL o a un motor WASM. **No se hará sin medición:** solo si el escenario de karaoke (`E17`) no alcanza los umbrales después de probar las reducciones baratas del fondo Aurora.
- **Resultado de la medición (RN-D-0002, 2026-11-27):** `E17` en EQ-D01 (nivel C), perfil `full`, 3 minutos: **240 FPS, p95 4,2 ms, 0 tareas largas, heap 62,9 MB**. El visualizador ya satura el monitor de 240 Hz. **La fase 2 no está justificada en este equipo** (`DEC-035`).
- **Resultado de la medición (RN-L-0004, 2026-11-27):** `E17` en EQ-L01 (laptop, nivel B, Radeon 610M), perfil `full`, 3 minutos: **60 FPS enchufada / 59 FPS a batería**, p95 **17,1 / 17,3 ms**, 0 tareas largas y heap **44,2 / 65,4 MB**. Satura el refresco de 60 Hz de la pantalla en ambas condiciones. **La fase 2 tampoco está justificada en la laptop**; el límite que quedaba abierto (nivel A/B) queda cubierto para nivel B. `E3` sí incumplió (**45 FPS enchufada / 28 FPS a batería**), pero el A/B demostró que no depende de los efectos visuales: se registra como defecto propio (`P-L-05`/`P-L-06`), no como motivo de fase 2.
- **Riesgos de la fase 2:** duplicar el parser, costo de IPC, perder el estilo y las animaciones actuales y complejidad alta. La fase 1 evita ese riesgo porque conserva el render actual.
- **Esfuerzo de la fase 2:** alto.
- **Implementación:** `src-tauri/src/domain/lyrics.rs`, `src-tauri/src/commands/lyrics.rs`, `src/services/lyricsService.ts`, `src/lib/ipc.ts` y `src/stores/usePlayerStore.ts`. Ver `DEC-034`.

---

### [ ] 6. 🧠 Red neuronal de audio para afinidad y búsqueda de cantantes (modelo opcional)

- **Estado:** `PENDIENTE` desde el 2026-11-29. **Solo se evaluó la viabilidad; no está aprobada, no está en el roadmap y no se ha iniciado.**
- **Qué es:** analizar el audio real para encontrar similitudes que los metadatos no ven (timbre, color vocal, tonalidad, melodía y otras características acústicas), y ofrecer un top-k de posibles cantantes a partir de un fragmento de voz.
- **Viabilidad evaluada:** no es una sola red. La recomendación es **dos codificadores** (música/timbre y voz/cantante) más **features armónicas** (chroma/tonalidad y melodía), fusionados con pesos. El codificador de voz sirve tanto para similitud de color vocal como para identificación de cantante. Empezar con modelos **preentrenados congelados** y añadir después una cabeza/proyección pequeña con aprendizaje contrastivo; no entrenar desde cero.
- **Identificación de cantante:** es un problema **open-set con galería**, no un clasificador cerrado de N artistas. Se enrolan varios fragmentos por cantante, se calculan centroides y se devuelve top-k con similitud calibrada; si no supera un umbral, la app debe decir “no estoy seguro”. El modelo no necesita “conocer” al cantante por nombre.
- **Integración prevista:** componente opcional y descargable (modelo + runtime ONNX) con embeddings calculados localmente; almacén de vectores separado del índice JSON actual; comando Rust con progreso/cancelación; un factor `audio_similarity` en `entityAffinity.ts`; UI en el Explorador y el Reproductor. La app normal (reproducir, etiquetar, explorar metadatos) no debe volverse más pesada ni más lenta: el análisis por lote es lo único costoso y corre en segundo plano.
- **Qué no se debe hacer:** fijar en código pares de canciones “parecidas”. Las afinidades dependen de la biblioteca y del oyente; el modelo no contiene la biblioteca. Si se quiere un catálogo compartido, es un alcance aparte con derechos y privacidad de por medio.
- **Stems:** la separación vocal puede mejorar el análisis de voz, pero guardar todos los stems es inviable por disco. Está pendiente verificar si Mixed in Key 12 PRO separa stems y si su formato sirve; no se ha probado.
- **Riesgos:** calidad en cumbia peruana, vinilo, en vivo, medleys y grupos con varias voces; análisis de 6 900 pistas durante horas o días en CPU; tamaño de los modelos; licencias; falsa confianza; grupo vs. voz líder.
- **Esfuerzo:** alto.
- **Próximo paso:** experimento offline con 300–500 pistas, sin tocar la app, comparando modelos ligeros (p. ej. PANNs + ECAPA + chroma) y midiendo similitud y top-k de cantante con pistas apartadas. Solo si el resultado convence se escribe el diseño y se integra.

---

### [ ] 7. 🖼️ Paquete de imágenes precargadas para géneros, sellos, grupos y vocalistas

- **Estado:** `PENDIENTE` desde el 2026-12-09 · **Alcance decidido el 2026-12-11 por el propietario:** fase 1 con los **202 sellos + top 100 artistas** (vocalistas/grupos unificados por nº de pistas); las imágenes las **aporta el propietario**. **Lotes integrados:** 56/202 sellos precargados y visibles en el Explorador (ver `DEC-061`); faltan 146 sellos y todo el lote de vocalistas y grupos.
- **Qué es:** que la app muestre una imagen propia para **géneros** (81), **sellos** (202), **vocalistas/cantantes** (329) y **grupos** (575) sin que el usuario tenga que subir una foto por entidad. Hoy el Explorador resuelve retrato del artista → carátula del disco → iniciales (`artistPortrait.ts`), y las imágenes personalizadas viven en `AppData/artists/` como WebP de 512 px.
- **Recomendación (híbrido, no “todo dentro del instalador” ni “todo remoto”):**
  1. **Empaquetado en el instalador:** un lote base pequeño y estable con los 81 géneros, los 202 sellos y los grupos/vocalistas más frecuentes (por ejemplo los 100–150 primeros). A 256–512 px WebP ocupa unos 5–8 MB y garantiza que la app se vea completa desde el primer arranque, sin red.
  2. **Repositorio versionado para el resto:** un `art-pack` remoto (GitHub Releases o hosting estático) con manifiesto JSON (`key`, `type`, `file`, `sha256`, `size`, `source`, `license`, `version`) y paquetes separados por tipo. La app descarga lo que falte en segundo plano o con un botón **Actualizar imágenes**, verifica el hash y escribe de forma atómica en `AppData/art-pack/<tipo>/`.
  3. **Respaldo siempre disponible:** usuario → pack → carátula → iniciales. Sin red, la app sigue igual que hoy.
- **Por qué híbrido:** lo que no cambia casi nunca (géneros y sellos) viaja en el instalador; lo que crece con la biblioteca (artistas) se actualiza sin reinstalar. Evita un instalador de 40–50 MB que se vuelve a publicar por cada foto nueva, y evita que un usuario sin internet abra la app con todo en iniciales.
- **Tamaños estimados (WebP, calidad de avatar):** géneros ~3 MB · sellos ~8–10 MB · 901 artistas únicos a 256 px ~17 MB, a 512 px ~45 MB. El instalador actual de v0.9.0 pesa 3,84 MiB, así que empaquetar el catálogo completo lo multiplicaría por 10 o más; el lote base lo deja en ~10–12 MB.
- **Derechos (el punto crítico):** las fotos de artistas tienen derechos de autor; empaquetarlas y redistribuirlas en una release pública es el mayor riesgo legal. Fuentes aceptables: imágenes generadas o propias, escaneos con permiso, material de prensa oficial o licencias libres. Los logos de sellos son marcas: usarlos para identificar el sello es uso nominativo razonable, pero conviene registrar `source`/`license` por archivo y no raspar Discogs/Wikipedia sin permiso.
- **Cómo se haría:** servicio `entityImage` o ampliación de `artistPortrait` con resolución por prioridad; manifiesto y descarga con progreso, cancelación y `sha256`; carpeta `art-pack` separada de `artists` para que una actualización nunca pise una foto subida por el usuario; comando Rust para listar/instalar packs; botón en Configuración; precarga del lote base desde `src-tauri/resources` en el primer arranque; invalidación de caché en memoria al terminar la descarga.
- **Riesgos:** derechos de imagen, peso del instalador, nombres con acentos/mayúsculas y variantes (`Cumbia Ritmica` vs `Cumbia Rítmica`), entidades homónimas entre tipos, usuarios sin conexión, actualizaciones y un catálogo que crezca sin control.
- **Esfuerzo:** medio-alto.
- **Próximo paso:** el propietario sigue dejando imágenes en `assets/entity-images/inbox/` (`assets/entity-images/README.md`), con **vocalistas y grupos en carpetas separadas** (`inbox/singers/`, `inbox/groups/`; cada elemento su foto, `DEC-064`). Por cada lote: ejecutar `procesar_imagenes.py`, copiar lo procesado a `src/assets/entity-images/`, regenerar el manifiesto y verificar en la app. La integración ya está hecha: las WebP viajan como activos del frontend (no como `bundle.resources` de Tauri) y se resuelven con prioridad foto del usuario → precargada → carátula → iniciales (`DEC-061`).

---

## 3. 🧪 Registro de Implementación

| Fecha | Recomendación | Commit | Pruebas |
| :--- | :--- | :--- | :--- |
| 2026-11-27 | Filtros facetados por década y sello | `bce3683` | `facets.test.ts` (6 casos) |
| 2026-11-27 | Motor de letras nativo — fase 1 | `726313b` | 7 pruebas Rust del parser LRC |
| 2026-11-27 | Medición E17 (decisión fase 2) | `RN-D-0002` | 240 FPS · p95 4,2 ms · 0 tareas largas · `full` |
| 2026-11-27 | Medición E17 en laptop (decisión fase 2) | `RN-L-0004` | 60/59 FPS · p95 17,1/17,3 ms · 0 tareas largas · `full` |
| 2026-12-06 | Descarte de reverb y pitch | Decisión del propietario | Sin implementación; ver `DEC-050` |
| 2026-11-27 | Estado global | `main` | 14 archivos / 99 casos frontend · 24 Rust |

---

## 4. 🎯 Criterio para retomar una recomendación

1. La recomendación no se retoma por “estar en la lista”: se elige por impacto real o por una medición que la justifique.
2. Si toca el visualizador o el audio, primero se mide con el protocolo de [rendimiento.md](../06-calidad/rendimiento.md).
3. Toda implementación actualiza este backlog, `roadmap.md`, `changelog.md` y, si cambia una regla, `decisiones.md`.
4. Las recomendaciones descartadas se marcan `[-]` con el motivo; no se borran.
