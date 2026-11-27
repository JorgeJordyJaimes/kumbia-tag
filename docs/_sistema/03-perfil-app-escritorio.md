# 03 · Perfil: Aplicación de Escritorio

> **Aplica a:** aplicaciones instalables en el equipo del usuario (Tauri, Electron, .NET, Qt…), con archivos locales, ventanas nativas y distribución como ejecutable. Ejemplo actual: **KumbiaTag** (Windows).
> **Depende de:** `00-INSTRUCCION-MAESTRA.md`, `01-estandares-transversales.md`, `02-catalogo-de-documentos.md`.
> Este perfil dice **qué documentar**; no impone tecnologías.

---

## 1. Conjunto documental

| Documento | Oblig. | Notas específicas del perfil |
| :--- | :---: | :--- |
| D00, D01, D10, D11, D12 | O | — |
| D13 `dominio.md` | C → **O si hay invariantes del dominio** (p. ej. fidelidad al soporte físico en KumbiaTag) | §3.1 |
| D20 `requisitos.md` | O | §3.2 |
| D21 `flujos-de-usuario.md` | O | Incluir atajos de teclado y acciones masivas. |
| D30 `arquitectura.md` | O | §3.3 |
| D31 `modelo-de-datos.md` | O | §3.4 (incluye formatos de archivo y mapeo de etiquetas). |
| D32 `interfaces.md` | O | Contrato entre interfaz y núcleo nativo (comandos, eventos). |
| D33 `decisiones.md` | O | — |
| D40 `sistema-visual.md`, D41 `pantallas.md` | O | §3.5 |
| D50 `instalacion-y-entorno.md` | O | §3.6 |
| D51 `despliegue.md` | O | Empaquetado, instaladores, firma, actualizaciones (§3.7). |
| D60 `pruebas.md` | O | — |
| D61 `rendimiento.md` | **O** si hay colecciones grandes o equipos modestos | §3.8 |
| D62 `seguridad-y-datos.md` | O si la app **modifica archivos del usuario** | §3.9 |
| D70–D73 | O | — |
| `formatos-soportados.md` (propio) | O | §4.1 |
| `catalogacion-y-metodologia.md` (propio) | C | Si el proyecto implica una metodología de datos del dominio (§4.2). |
| `perfiles-de-hardware.md` (propio) | C | Si el comportamiento visual/rendimiento se adapta al equipo (§4.3). |

Ubicación de los propios: `formatos-soportados.md` y `perfiles-de-hardware.md` en `03-arquitectura/`; `catalogacion-y-metodologia.md` en `01-proyecto/`.

---

## 2. Preguntas de descubrimiento (lo que no se deduce del código)

Haz una sola ronda numerada:

1. ¿Qué sistemas operativos son objetivo oficial y cuáles se descartan conscientemente? (Una app solo-Windows es una **decisión**, se registra.)
2. ¿Cuál es la escala **real** de datos del usuario (p. ej. número de archivos) y cuál es el objetivo de capacidad máximo?
3. ¿Qué equipos reales se usan (ficha de hardware) y cuál es el más limitado?
4. ¿Los datos del usuario son irrecuperables? ¿Hay política de respaldo antes de escribir?
5. ¿Hay invariantes del dominio que el software nunca debe violar?
6. ¿Se distribuirá a terceros o es de uso personal? (Afecta firma, instalador, actualizaciones, licencias.)
7. ¿Conviven varios equipos con la misma biblioteca de datos (portabilidad, rutas, índices)?
8. ¿Hay objetivos de accesibilidad o idiomas?
9. ¿Qué funciones se retiraron deliberadamente y por qué?

---

## 3. Contenido específico por documento

### 3.1. `dominio.md`
- Invariantes `INV-NNN` con campo protegido y cómo se verifica (prueba o revisión).
- Convenciones de dominio con **definición única**: p. ej. en KumbiaTag, qué campo es "Grupo" y cuál "Cantante"; nombres visibles vs. nombres técnicos.
- Casos difíciles reales (homónimos, alias, excepciones) con ejemplos.
- Fuentes y bibliografía del conocimiento experto.

### 3.2. `requisitos.md`
- RNF obligatorios del perfil: capacidad (escala real y objetivo), fluidez de interfaz (FPS/latencia de entrada en escenarios definidos), tiempo de arranque, consumo de memoria, **comportamiento sin disco/recurso disponible**, soporte offline, tiempos de operaciones masivas por tipo de almacenamiento.
- Operaciones **masivas**: selección, edición por lote, renombrado, análisis en segundo plano — con criterios de aceptación de cancelación, progreso y conservación de resultados parciales.
- Operaciones **destructivas** o que modifican archivos del usuario: confirmación, vista previa (simulación), deshacer, comportamiento ante fallo parcial.
- Atajos de teclado como tabla `Atajo | Contexto | Acción | RF`.

### 3.3. `arquitectura.md`
- Diagrama de **procesos** (interfaz, proceso nativo, hilos/pools) y modelo de **concurrencia** con la política real por tipo de tarea (E/S, cómputo, interfaz), **verificada contra el código**.
- Puente interfaz ↔ núcleo: lista de comandos y eventos (detalle en `interfaces.md`), tamaño de lotes, frecuencia de eventos.
- **Índices y cachés persistentes:** ubicación, formato, versión de esquema, identificación de volúmenes, invalidación, recuperación ante corrupción, portabilidad entre equipos.
- Gestión de **unidades externas o desconectadas** y modo solo lectura.
- Árbol de código real y reglas de dependencia entre capas con su verificación.

### 3.4. `modelo-de-datos.md`
- **Contrato de metadatos/entidades:** campos, tipos, nombre visible y nombre técnico.
- **Mapeo por formato de archivo** (tabla `Campo | Formato A | Formato B | …` con la etiqueta/átomo/marco exacto) y **desviaciones deliberadas** de la semántica estándar (se registran como decisión).
- Conceptos de dominio sin campo (→ `PEND`).
- Esquema de configuración local y del índice, con versionado.

### 3.5. `sistema-visual.md` / `pantallas.md`
- Aplicar completo D40/D41. Añadir: **modos de densidad** y tamaños mínimos de ventana; comportamiento con **escalado de pantalla** (p. ej. 125 %); niveles de efectos visuales (completo/reducido/mínimo) con qué efectos activa cada uno; tabla de estados de fila/celda; menús contextuales; atajos; microcopy de operaciones masivas.
- **Regla de rendimiento visual**: lista de efectos costosos (desenfoque, sombras múltiples, degradados repetidos) y dónde se permiten.

### 3.6. `instalacion-y-entorno.md`
- Toolchain nativa completa (compiladores, SDKs del SO, runtimes del motor web), con versión y verificación.
- Iconos/recursos requeridos y cómo regenerarlos.
- Modos: desarrollo, previsualización solo-interfaz, compilación de producción, **compilación con instrumentación/telemetría** (indicando si el perfil de compilación es de producción o de depuración, porque afecta a las mediciones).
- Ubicación de datos de usuario, índices y configuración en cada SO.

### 3.7. `despliegue.md`
- Generación de instalador/portable, firma de código, requisitos de tiempo de ejecución, actualización y **migración de datos locales entre versiones**, desinstalación (qué deja), crash reports/logs.

### 3.8. `rendimiento.md`
- Aplicar completo D61. Añadir **dos dominios independientes** y medirlos por separado: *E/S* (escaneo, guardado, tipo de disco, bus, energía) y *render/CPU/GPU* (scroll, selección, búsqueda, reproducción). Registrar qué escenarios pertenecen a cada dominio.
- Ficha de cada equipo, plan de energía y condición enchufado/batería.
- Instrumentación: cómo activarla, qué exporta, panel de depuración y experimentos de aislamiento.
- Conjunto de datos **real** como referencia principal; los sintéticos se etiquetan como tales y no se presentan como la biblioteca del usuario.
- Mediciones comparables: mismo commit o diferencia declarada.

### 3.9. `seguridad-y-datos.md`
- **Política de escritura sobre archivos del usuario:** respaldo previo, escritura atómica, simulación, deshacer, comportamiento ante archivo bloqueado o error parcial, qué se garantiza y qué no.
- Datos locales (índices, caché, configuración) y su tratamiento; privacidad (todo local / qué sale a la red).

---

## 4. Documentos propios del perfil

### 4.1. `formatos-soportados.md`
- **Matriz** `Formato/extensión | Lectura | Escritura | Metadatos | Imagen incrustada | Duración/propiedades | Adaptador/biblioteca | Limitaciones | Probado con`. Una fila por cada extensión que la aplicación acepta; si se acepta sin adaptador de escritura, se declara.
- Reglas de detección, manejo de archivos corruptos o no soportados, límites de tamaño.
- **Calidad:** ninguna extensión del código ausente de la matriz; ninguna fila sin evidencia de prueba.

### 4.2. `catalogacion-y-metodologia.md` (cuando exista metodología de dominio)
- Estructura de carpetas canónica, nomenclatura de archivos y de pistas, plantillas de renombrado con resultado de ejemplo, normalización de nombres y géneros, criterios de investigación y fuentes, **protocolo para agentes de IA** que catalogan (auditoría previa, desambiguación, validación transaccional).
- Distinguir terminología con precisión (p. ej. número de catálogo vs. número de matriz) y apuntar `PEND` si el modelo de datos aún no puede representarla.
- Apoyarse en `dominio.md` e `glosario.md`; no duplicarlos.

### 4.3. `perfiles-de-hardware.md`
- Para cada perfil de equipo: ficha técnica, cuellos de botella conocidos, nivel de efectos recomendado, límites de hilos, observaciones térmicas/energéticas.
- **Criterios de selección de perfil** (qué señales se usan, con qué umbrales y **dónde se calcula**: instalador vs. ejecución) y su **validación contra los equipos reales** (qué perfil le toca a cada uno).
- Si hay una decisión de dónde se calibra (instalador o ejecución), debe constar como `DEC` y el código debe coincidir.

---

## 5. Riesgos de documentación típicos de este perfil

| Riesgo | Control |
| :--- | :--- |
| Un mismo campo del dominio con significados distintos en distintos documentos | Glosario único + búsqueda de contradicciones en la verificación |
| Descripción de rendimiento con cifras de escalas no reales | Etiquetar escala real/sintética; enlazar al registro |
| Reglas de concurrencia "exclusivas" que el código incumple | Verificar contra el código; documentar la política real |
| Mediciones con perfil de compilación distinto al declarado | Documentar el perfil del build en cada registro |
| Diseño aprobado distinto del implementado | Sección "estado real vs. decidido" en `sistema-visual.md` |
| Formatos aceptados sin soporte de escritura | `formatos-soportados.md` |
| Rutas y enlaces dependientes de la máquina | Enlaces relativos; ejemplos con rutas genéricas |
| Documento de diseño excluido del control de versiones | Versionarlo |

---

## 6. Combos para entregar a otra IA

| Tarea | Entregar |
| :--- | :--- |
| Optimizar rendimiento | `rendimiento.md` + `arquitectura.md` + `perfiles-de-hardware.md` + `sistema-visual.md` (§ efectos) |
| Migrar de estilo visual | `sistema-visual.md` + `pantallas.md` + `glosario.md` |
| Añadir un formato o campo | `modelo-de-datos.md` + `formatos-soportados.md` + `arquitectura.md` + `interfaces.md` |
| Reproducir el entorno | `instalacion-y-entorno.md` |
| Auditar la catalogación | `catalogacion-y-metodologia.md` + `dominio.md` + `modelo-de-datos.md` |
| Revisar fiabilidad al escribir archivos | `seguridad-y-datos.md` + `arquitectura.md` + `formatos-soportados.md` |

---

## 7. Aplicación inicial a KumbiaTag (modo EXISTENTE): pendientes conocidos

La auditoría previa identificó estos puntos. El agente los abre como `PEND` en `problemas-conocidos.md` y los **resuelve con el propietario antes de reescribir**:

| ID | Hallazgo | Documentos afectados |
| :--- | :--- | :--- |
| PEND-001 | Mapeo de `artist` / `album_artist` invertido en dos lugares (Explorador y búsqueda) frente al resto (Grupo = `artist`, Cantante = `album_artist`) | manual de proyecto, lineamientos |
| PEND-002 | Paleta de formatos: 8 formatos con color (lineamientos) vs. 4 con color y el resto neutro (diseño) | lineamientos, diseño |
| PEND-003 | Tamaño de carátulas: 600–1400 px / máx. 1000×1000 / "2048 sin pérdidas" | catalogación, arquitectura, diseño |
| PEND-004 | Posición de Catálogo: "debajo de Sello" vs. "lado a lado" | manual de proyecto, lineamientos |
| PEND-005 | ✅ **RESUELTO en v0.5.0 (`DEC-030`)** — Diseño: secciones por pantalla vs. tabla de decisiones aprobadas (carátula compacta, chip de selección, miniatura en consola, avatares con portada, cursor de 3 px) | diseño |
| PEND-006 | Versión de React 18 vs. 19 | diseño, arquitectura |
| PEND-007 | Parámetros DSP (22 050 Hz / audio completo vs. ventana de 60 s a 11 025 Hz; rango de BPM fijo vs. configurable) | arquitectura, bitácora de optimización |
| PEND-008 | Regla "Rayon solo para DSP" vs. uso de Rayon para leer etiquetas | lineamientos, bitácora |
| PEND-009 | Calibración del perfil de efectos: instalador (roadmap) vs. ejecución (gobernador); umbrales no distinguen los equipos reales | roadmap de instalador, bitácora |
| PEND-010 | Escala de referencia: 50 000 pistas (promesa) vs. biblioteca real de ~6 853; procedencia de los resultados "Set L" | manual, manifiesto, lineamientos, resultados |
| PEND-011 | Mediciones comparadas con commits distintos; perfil de compilación de las mediciones | protocolo, resultados |
| PEND-012 | Conceptos sin campo: lado A/B, formato físico, matriz; plantilla de singles usa disco numérico para "Lado" | modelo de datos, catalogación, manifiesto |
| PEND-013 | ✅ **RESUELTO en v0.5.0 (`DEC-029`)** — Formatos aceptados sin adaptador: WAV, OGG, OPUS (WAV/AIFF usan ID3; OGG/OPUS retirados) | arquitectura |
| PEND-014 | ✅ **RESUELTO en v0.5.0 (`DEC-028`)** — Política de respaldo/atomicidad al escribir etiquetas | `06-calidad/seguridad-y-datos.md` |
| PEND-015 | Plataforma objetivo (¿solo Windows?) y versionado del documento de diseño ("no versionar") | requisitos, diseño |
| PEND-016 | ✅ **RESUELTO en v0.5.0 (`DEC-031`)** — Archivos citados no presentes: `karaoke.md`, `catalogo-skills.md`, planes de optimización, `README.md` | varios |

Resultado esperado: cada `PEND` resuelto genera una `DEC-NNN` y se propaga a todos los documentos por orden de dependencia (glosario primero).
