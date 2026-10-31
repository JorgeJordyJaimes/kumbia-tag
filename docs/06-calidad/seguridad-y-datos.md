# Política de Seguridad, Integridad de Archivos y Privacidad

> **Propósito:** Definir los protocolos de modificación de archivos de audio, manejo de errores de disco, resiliencia ante desconexiones y privacidad de datos en KumbiaTag.  
> **Responde a:** ¿Cómo se garantiza que una pista de audio no se corrompa al editar etiquetas? ¿Qué sucede si se desconecta un disco duro durante la sesión? ¿Viaja algún dato a la nube?  
> **Fuente principal de:** Protocolo de escritura física de metadatos, manejo de errores de E/S y política de privacidad local.  
> **No contiene (ver):** Mapeo técnico de tags → [03-arquitectura/modelo-de-datos.md](../03-arquitectura/modelo-de-datos.md); Resiliencia ante códecs dañados → [03-arquitectura/formatos-soportados.md](../03-arquitectura/formatos-soportados.md).  
> **Depende de:** [02-requisitos/requisitos.md](../02-requisitos/requisitos.md).  
> **Entregar a otra IA para:** Auditar la seguridad de operaciones de guardado, implementar mecanismos de respaldo o revisar el manejo de errores de disco.  
> **Estado:** VIGENTE · **Última revisión:** 2026-10-31 · **Describe la versión:** v0.1.0 / commit 600bbca  

---

## 1. 🛡️ Política de Escritura Física en Disco

KumbiaTag procesa colecciones fonográficas que pueden alcanzar varios terabytes de tamaño:

1. **Modificación Directa In-Situ (In-Place Tagging):**
   - Las etiquetas de metadatos se escriben directamente en el contenedor del archivo de audio utilizando las librerías nativas probadas en Rust (`id3`, `metaflac`, `mp4ameta`).
   - **Justificación:** No se generan archivos de respaldo automáticos duplicados (`.bak`) de todo el archivo de audio. Duplicar colecciones de más de 30.000 pistas FLAC saturaría de inmediato el almacenamiento del usuario.
2. **Preservación Íntegra de la Señal de Audio:**
   - Los adaptadores nativos modifican exclusivamente los bloques o átomos de cabecera de metadatos. El flujo de audio comprimido o PCM permanece intocado a nivel binario.
3. **Escritura Atómica por Archivo:**
   - La modificación se ejecuta archivo por archivo de forma transaccional. Si ocurre un fallo en el archivo 15 de un lote de 100, los archivos 1 al 14 quedan intactos y los archivos 16 al 100 continúan procesándose, reportando el error puntual sin corromper el lote.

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

1. **Operación 100% Local (Air-Gapped Ready):**
   - KumbiaTag no realiza peticiones de red ni envía información a servidores externos. Todo el escaneo, indexación, análisis de audio DSP y reproducción ocurren íntegramente en la máquina del usuario.
2. **Cero Telemetría Externa:**
   - Las métricas de rendimiento y diagnósticos se almacenan exclusivamente en la memoria local de la aplicación o en archivos explícitos dentro de la carpeta `docs/` del repositorio.

---

## 4. Actualizar cuando

- Se agregue un sistema de respaldo o papelera antes de operaciones destructivas.
- Se implemente sincronización opcional con servicios remotos o bases de datos institucionales.
- Se modifiquen las librerías nativas de manipulación de cabeceras.
