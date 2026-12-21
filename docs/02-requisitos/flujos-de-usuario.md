# Flujos de Usuario, Casos de Uso y Atajos de Teclado

> **Propósito:** Describir la interacción del usuario con KumbiaTag, los casos de uso principales (`UC-NNN`) y la matriz de atajos de teclado y acciones masivas.  
> **Responde a:** ¿Cómo se ejecutan las tareas clave paso a paso? ¿Cuáles son los atajos de teclado disponibles? ¿Cómo se comportan las operaciones masivas y las ventanas de confirmación?  
> **Fuente principal de:** Matriz de atajos de teclado, flujos de trabajo paso a paso y casos de uso del usuario.  
> **No contiene (ver):** Especificación de requisitos → [02-requisitos/requisitos.md](./requisitos.md); Diseño visual de pantallas → [04-diseno/pantallas.md](../04-diseno/pantallas.md).  
> **Depende de:** [02-requisitos/requisitos.md](./requisitos.md).  
> **Entregar a otra IA para:** Diseñar interfaces, flujos interactivos, pruebas E2E o implementar nuevos modos de navegación por teclado.  
> **Estado:** VIGENTE · **Última revisión:** 2026-11-22 · **Describe la versión:** v0.10.0

---

## 1. ⌨️ Matriz Canónica de Atajos de Teclado

| Atajo | Contexto | Acción | Requisito |
| :--- | :--- | :--- | :--- |
| **`Espacio`** | Global (fuera de inputs de texto) | Alternar Reproducir / Pausar (*Play/Pause*). | `RF-013` |
| **`Ctrl+F`** | Pestaña [ Editor ] | Enfocar y seleccionar el cajón de búsqueda global. | `RF-003` |
| **`Ctrl+O`** | Pestaña [ Editor ] | Abrir diálogo nativo del sistema para examinar carpeta. | `RF-001` |
| **`Ctrl+A`** | Pestaña [ Editor ] | Seleccionar todas las pistas visibles (filtradas). | `RF-005` |
| **`Esc`** | Pestaña [ Editor ] | Deseleccionar todas las pistas activas. | `RF-005` |
| **`Esc`** | Ventanas Modales | Cerrar modal activo (VirtualDJ, EQ, Discrepancias, Renamer). | Transversal |
| **`Ctrl+S`** | Inspector de Metadatos | Guardar cambios pendientes en disco. | `RF-006` |
| **`Shift + Clic`** | Tabla de Pistas | Selección continua de rango de canciones. | `RF-002` |
| **`Ctrl + Clic`** | Tabla de Pistas | Selección discontinua de canciones individuales. | `RF-002` |
| **`Doble Clic`** | Fila en Tabla de Pistas | Iniciar reproducción inmediata del tema seleccionado. | `RF-013` |
| **`Doble Clic / Clic Derecho`** | Faders del Ecualizador AIMP | Restablecer banda instantáneamente a $0.0\text{ dB}$. | `RF-012` |
| **`Ctrl+Shift+P`** | Global | Abrir/cerrar el panel de telemetría y experimentos A/B (`PerfDebugPanel`). | `RNF-001` |
| **`Ctrl+Z`** | Karaoke · Modo Grabación al Vuelo | Deshacer la última marca de tiempo capturada. | `RF-020` |

---

## 2. 🚀 Casos de Uso Principales (`UC-NNN`)

### `UC-001`: Carga y Navegación de Biblioteca de Audio
1. **Al abrir la app**, si hay una biblioteca usada anteriormente, se carga automáticamente desde esa ruta: el usuario no vuelve a elegir carpeta en cada arranque.
2. Si esa ruta ya no existe (unidad desconectada o carpeta movida), aparece un aviso *«Biblioteca no encontrada»* con la ruta afectada y un botón **Elegir carpeta**; la sesión continúa vacía hasta que el usuario la cargue.
3. El usuario puede cambiar de biblioteca en cualquier momento con el botón de carpeta (`FolderOpen`) o `Ctrl+O` para seleccionar un directorio local (`D:\Musica`).
4. Alternativamente, hace clic sobre la barra de ruta para escribir o pegar directamente la dirección y presionar `Enter`.
5. El backend escanea recursivamente emitiendo paquetes de pistas y estadísticas de carpetas en tiempo real.
6. La tabla de pistas virtualizada renderiza las canciones a medida que llegan sin bloquear el scroll ni la navegación.

> **Persistencia:** la última ruta se recuerda en el perfil del WebView2 (`kumbiatag_last_library_path`). Se guarda al intentar cargar la carpeta y se olvida si la carga falla, para no repetir una ruta rota en el siguiente arranque.

### `UC-002`: Edición Masiva de un Álbum o Producción
1. El usuario filtra por artista o busca el nombre del álbum (`Ctrl+F`).
2. Presiona `Ctrl+A` para seleccionar todas las pistas del álbum o usa `Shift+Clic`.
3. En el panel inspector (columna derecha), los campos con valores dispares muestran `(Varios)`.
4. El usuario escribe el Sello, Año, Catálogo o Género unificado.
5. El botón de guardado refleja: `Guardar n cambios · Ctrl+S`.
6. Al presionar `Ctrl+S`, el backend escribe físicamente las etiquetas en los archivos en disco y muestra el progreso numérico.

### `UC-003`: Catalogación Fonográfica y Exportación Kumbia Sound
1. Con las pistas del álbum cargadas, el usuario selecciona el formato físico en el inspector (`45`, `LP`, `EP`, `CASSETE`, `CD`).
2. La sección colapsable **Avanzadas** despliega de forma dinámica los campos correspondientes a ese soporte (ej. Lado Físico `A`/`B`, Solo en 45, Extraído de LP, Matriz).
3. El usuario completa los datos y abre el modal **Exportar Metadatos** (`FileSpreadsheet`) desde la barra de herramientas.
4. El sistema valida los invariantes del dominio (`INV-001` a `INV-006`) y genera un archivo CSV unificado UTF-8 conforme al RFC 4180 listo para la ingesta de Kumbia Sound.

### `UC-004`: Sincronización Armónica desde VirtualDJ
1. El usuario hace clic en el botón de **VirtualDJ** en la barra de herramientas.
2. Selecciona la ruta del archivo `database.xml` (por defecto en `Documentos\VirtualDJ`).
3. El sistema analiza la base de datos, normaliza las rutas y detecta cuántas canciones de la sesión coinciden.
4. Muestra una barra de progreso con tiempo restante estimado, contador de coincidentes y visor de discrepancias de ruta.
5. Al finalizar, actualiza instantáneamente las columnas de BPM y tonalidad armónica Camelot en la tabla.

### `UC-005`: Ecualización Gráfica en Tiempo Real (AIMP)
1. Durante la reproducción, el usuario presiona el botón **EQ** en la barra inferior o en el reproductor inmersivo.
2. Se despliega la ventana flotante con estética AIMP de 20 bandas y curva spline interactiva.
3. El usuario activa el ecualizador y desliza los faders de frecuencia o selecciona un perfil predefinido (*Cumbia Costeña*, *Realce de Graves*, *Chicha Psicodélica*).
4. El cambio acústico se aplica de inmediato mediante Web Audio API sin chasquidos ni latencia audible.

### `UC-006`: Calibración de Karaoke y Sincronización de Letras
1. El usuario abre la pestaña **Reproductor** y entra al escenario de karaoke.
2. **Flujo principal de esta fonoteca:** el usuario construye la letra y los timestamps manualmente mientras escucha. **Buscar en LRCLIB** es una ayuda opcional que puede no encontrar música poco conocida.
3. Pulsa **Calibrar** para entrar en modo edición: puede fijar cada verso al compás actual, ajustar `-200 ms`, `-50 ms`, `+50 ms`, `+200 ms` o escribir el tiempo exacto `MM:SS.cc`.
4. En **Grabación al Vuelo**, reproduce la canción y marca cada verso con la barra espaciadora; `Ctrl+Z` deshace la última marca.
5. Para separar estrofas, inserta una **línea en blanco** en la letra; se conserva como corte de estrofa (`isStanzaStart`). Si no la insertas, la app agrupará por pausas.
6. Pulsa **Guardar Cambios** para persistir en `USLT`/`SYLT` (MP3), `LYRICS` (FLAC) o `©lyr` (MP4). No se crean archivos `.lrc` externos.

> **Nota:** no existe un corpus externo de `.lrc` para estas grabaciones; la letra y los timestamps son creados por el propietario y se guardan en los metadatos del audio. Ver [`catalogacion-y-metodologia.md`](../01-proyecto/catalogacion-y-metodologia.md) §5.

---

## 3. Actualizar cuando

- Se agreguen nuevos atajos de teclado globales.
- Se implemente un nuevo asistente o flujo de trabajo interactivo.
- Se modifiquen los pasos o diálogos de confirmación en operaciones masivas.
