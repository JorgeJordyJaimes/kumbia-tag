# Política de Seguridad, Integridad de Archivos y Privacidad

> **Propósito:** Definir los protocolos de modificación de archivos de audio, manejo de errores de disco, resiliencia ante desconexiones y privacidad de datos en KumbiaTag.  
> **Responde a:** ¿Cómo se garantiza que una pista de audio no se corrompa al editar etiquetas? ¿Qué sucede si se desconecta un disco duro durante la sesión? ¿Viaja algún dato a la nube?  
> **Fuente principal de:** Protocolo de escritura física de metadatos, manejo de errores de E/S y política de privacidad local.  
> **No contiene (ver):** Mapeo técnico de tags → [03-arquitectura/modelo-de-datos.md](../03-arquitectura/modelo-de-datos.md); Resiliencia ante códecs dañados → [03-arquitectura/formatos-soportados.md](../03-arquitectura/formatos-soportados.md).  
> **Depende de:** [02-requisitos/requisitos.md](../02-requisitos/requisitos.md).  
> **Entregar a otra IA para:** Auditar la seguridad de operaciones de guardado, implementar mecanismos de respaldo o revisar el manejo de errores de disco.  
> **Estado:** VIGENTE · **Última revisión:** 2026-11-21 · **Describe la versión:** v0.7.0

---

## 1. 🛡️ Política de Escritura Física en Disco

KumbiaTag procesa colecciones fonográficas que pueden alcanzar varios terabytes de tamaño:

1. **Modificación Directa In-Situ (In-Place Tagging):**
   - Las etiquetas de metadatos se escriben directamente en el contenedor del archivo de audio utilizando las librerías nativas probadas en Rust (`id3`, `metaflac`, `mp4ameta`) y el adaptador ASF/WMA propio.
   - **Justificación:** No se generan archivos de respaldo automáticos (`.bak`) de todo el archivo de audio. Duplicar colecciones de más de 30.000 pistas FLAC saturaría de inmediato el almacenamiento del usuario y multiplicaría la E/S en discos USB mecánicos.
   - **Sin respaldo automático:** la aplicación no copia el archivo original antes de escribir. El propietario conserva la responsabilidad de mantener un respaldo de su fonoteca antes de operaciones masivas (energía, limpieza MIK o pegado de etiquetas).
2. **Preservación Íntegra de la Señal de Audio:**
   - Los adaptadores nativos modifican exclusivamente los bloques o átomos de cabecera de metadatos. El flujo de audio comprimido o PCM permanece intocado a nivel binario.
3. **Aislamiento por Archivo (no transacción multiarchivo):**
   - La escritura se ejecuta pista por pista. Si falla el archivo 15 de un lote de 100, los archivos 1 al 14 conservan sus metadatos ya guardados, el 15 se reporta con su error y los archivos 16 al 100 continúan procesándose.
   - **Alcance exacto:** existe aislamiento y reporte por archivo, pero **no** una transacción atómica de sistema de archivos que abarque todo el lote ni un *rollback* global. Un corte de energía durante la escritura de una pista puede dejar ese archivo incompleto; los demás no se revierten.
4. **Verificación Previa y Reporte:**
   - Antes de escribir se valida que la ruta sea un archivo regular, que la extensión pertenezca a la allowlist y que el archivo exista (`validate_audio_file_path`). Las pistas sin cambios no se tocan.
   - El lote se ordena por carpeta contenedora para maximizar la localidad física. En Windows se retira el atributo de solo lectura para permitir la escritura.
   - Cada fallo se devuelve en `BatchOperationReport` con la ruta y el mensaje, y la barra de progreso informa `actual / total`. La interfaz no presenta un lote como exitoso si hubo errores.

---

## 2. 🔌 Manejo de Unidades Externas y Desconexión

Muchos usuarios operan con discos duros externos conectados por USB:

1. **Detección Automática de Estado:**
   - El backend monitoriza la accesibilidad de la ruta de la biblioteca. Si la unidad se desconecta o deja de responder, se emite el evento `library-drive-status`.
2. **Paso a Modo Solo Lectura:**
   - La interfaz muestra un banner superior de advertencia: `⚠️ Modo Lectura: Unidad externa desconectada o inaccesible`.
   - Se bloquean las operaciones de guardado físico para evitar excepciones de E/S en cascada o escrituras parciales corruptas.
3. **Restauración Transparente:**
   - Al volver a conectar la unidad, el banner se descarta y la biblioteca recupera sus permisos de escritura sin necesidad de reiniciar la aplicación.

---

## 3. 🔒 Privacidad Absoluta y Tratamiento de Datos

1. **Operación 100% Local por Defecto:**
   - KumbiaTag no envía telemetría ni datos de la fonoteca a servidores externos. Todo el escaneo, indexación, análisis DSP y reproducción ocurren en la máquina del usuario.
   - La única excepción es la **búsqueda opcional de letras en LRCLIB** (`https://lrclib.net`), que el usuario activa manualmente y que solo transmite título/artista/duración de la pista consultada. Si no se usa, la aplicación funciona completamente offline.
2. **Cero Telemetría Externa:**
   - Las métricas de rendimiento y diagnósticos se almacenan exclusivamente en la memoria local de la aplicación o en archivos explícitos dentro de la carpeta `docs/` del repositorio.

---

## 4. 🛡️ Blindaje de Seguridad IPC y Límites de Entrada (Auditoría de Seguridad)

A raíz de la auditoría de seguridad del codebase, se formalizaron las siguientes barreras defensivas:

1. **Validación Estricta de Extensiones y Rutas de Audio (`infrastructure/fs/security.rs`):**
   - Validación centralizada en Rust de todas las rutas recibidas vía comandos IPC (`read_audio_file`, `read_track_cover`, `read_tracks_metadata`, `save_tracks_metadata`).
   - Se rechazan terminantemente archivos no regulares, rutas con bytes nulos (`\0`) y extensiones que no pertenezcan al conjunto canónico de audio (`.mp3`, `.flac`, `.m4a`, `.mp4`, `.aac`, `.wav`, `.wave`, `.wma`, `.asf`, `.aiff`, `.aif`), impidiendo la lectura o alteración arbitraria de archivos del sistema, credenciales o claves privadas.
2. **Prevención de Traversal y Renombrado Atómico Seguro (`validate_safe_rename`):**
   - Validación nativa e independiente antes de tocar disco. Se exige que el archivo de destino resida exactamente en el mismo directorio contenedor del archivo origen, bloqueando cualquier intento de Directory Traversal (`../`), movimiento cross-directory o colisión/sobreescritura no autorizada.
3. **Límites de Carga en Memoria (Defensa contra DoS / OOM):**
   - `read_audio_file`: límite estricto de 350 MB para lecturas binarias en memoria y respuesta cruda (`tauri::ipc::Response`), sin arreglo JSON intermedio.
   - `decode_image_data`: límite de 25 MB para cadenas base64 de carátulas (~18 MB binario decodificado).
   - `cover_thumbnail_base64`: tope de 16 MB de bytes de carátula, límite estricto de 8192 px por lado y 128 MB de asignación del decodificador; además solo se decodifican 2 miniaturas a la vez. Los adaptadores ID3/FLAC/MP4 rechazan la carátula antes de codificarla en base64, por lo que `read_track_cover` también queda acotado.
   - `parse_virtualdj_database`: validación de extensión `.xml`, verificación de archivo regular y tope de 250 MB de tamaño.
4. **Content Security Policy Estricta (`tauri.conf.json`):**
   - Configuración restrictiva de CSP que confina la ejecución de scripts al origen empaquetado (`'self'`), habilita la reproducción de audio/imágenes locales mediante el protocolo de activos seguro (`asset:`, `https://asset.localhost`), limita las conexiones salientes exclusivamente a la API pública de letras (`https://lrclib.net`) y declara `object-src`, `base-uri`, `frame-ancestors` y `form-action` en `'none'`. `connect-src` ya no incluye `asset:`: solo los elementos de imagen/audio pueden usar el protocolo local.
5. **Sanitización de Inyección de Fórmulas CSV (CWE-1236):**
   - En la exportación a hoja de cálculo (`escapeCsvField`), se neutralizan los caracteres de inicio que disparan ejecución de fórmulas en Microsoft Excel o Google Sheets (`=`, `+`, `-`, `@`, `\t`, `\r`) anteponiendo un apóstrofe escapador.
6. **Salvaguarda de Límites de Canales en Decodificador DSP (`decoder.rs`):**
   - La decodificación mono acota dinámicamente el conteo de canales leyendo `buf.spec().channels.count().min(channels).max(1)`, eliminando cualquier panic por desbordamiento de búfer ante archivos de audio corruptos o maliciosamente alterados.
7. **Ingesta Remota de Letras Acotada y Ligada a la Pista (`lyricsService.ts`, `usePlayerStore.ts`):**
   - La descarga de LRCLIB usa un `AbortController` con 15 s de timeout, valida `Content-Type: application/json`, corta el cuerpo a 2 MB durante la lectura del stream y rechaza letras de más de 64 KB.
   - La respuesta se aplica y se guarda solo si la pista activa sigue siendo la misma que originó la consulta (`isSamePath`); cambiar de pista aborta la petición y descarta el resultado.
   - Si la pista ya tiene letra local, se pide confirmación antes de reemplazarla. El guardado revalida la pista después del parseo asíncrono y rechaza el destino si no coincide.
8. **Escaneo por Lotes sin Metadatos Pesados (`commands/library.rs`):**
   - Antes de emitir el lote y de insertarlo en el índice se limpian `lyrics` y `cover_base64` en una sola pasada; `has_lyrics` y `has_cover` se conservan para que la UI sepa que existen. El índice y el evento IPC dejan de duplicar letras y carátulas embebidas.
9. **Restauración del Atributo de Solo Lectura (`app/batch_tagger.rs`):**
   - Si el archivo estaba marcado como solo lectura, se retira temporalmente para escribir y se restaura el atributo original después, incluso si la escritura falla.
10. **Sin Borrado de Carátulas de Carpeta:**
   - Al quitar la portada incrustada solo se elimina el arte del tag. La app ya no borra `cover.jpg`, `folder.jpg`, `cover.png` ni `folder.png` del directorio, porque pueden pertenecer a otros álbumes o al usuario.
11. **Allowlist de Raíces de Biblioteca (`infrastructure/fs/allowlist.rs`):**
   - `scan_directory` y `load_library_stream` registran la raíz canónica. Las lecturas de audio/carátulas, guardados de tags, renombrados y análisis DSP exigen que la ruta resuelta quede dentro de una raíz registrada; si no, se rechazan antes de tocar disco.
12. **Alcance `asset` Restringido a la Biblioteca:**
   - El protocolo de activos arranca sin scope estático. Al cargar una carpeta se amplía exclusivamente esa raíz con `allow_directory`; ya no se expone `**` ni `C:`–`H:` a la webview.
13. **Validación del Índice (`app/library_index.rs`):**
   - Tope de 256 MB al deserializar, rechazo de rutas relativas absolutas o con `..`, guardado serializado con mutex (el temporal es fijo) y fallback a un directorio temporal del usuario si `LOCALAPPDATA` no está disponible.
14. **Análisis DSP Acotado (`infrastructure/dsp`, `commands/dsp.rs`):**
   - La ventana máxima es de 180 s incluso en modo `full`, con un tope absoluto de 12 millones de frames; `sample_rate` se acota a 8–384 kHz y los canales a 1–8. Solo puede ejecutarse una tanda de análisis a la vez (semáforo de 1) y el canal de progreso es acotado (64), aplicando contrapresión al productor.
15. **Portapapeles de Etiquetas Acotado (`tag-clipboard/clipboardLimits.ts`):**
   - Máximo 500 pistas y 64 MB de carátulas/letras al copiar, al respaldar el destino para Deshacer y al construir el pegado. Si se supera, se avisa y no se envía el lote por IPC.

---

## 5. Actualizar cuando

- Se agregue un sistema de respaldo o papelera antes de operaciones destructivas.
- Se implemente sincronización opcional con servicios remotos o bases de datos institucionales.
- Se modifiquen las librerías nativas de manipulación de cabeceras.
