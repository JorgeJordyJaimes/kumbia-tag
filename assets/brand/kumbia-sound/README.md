# Marca · Kumbia Sound

Carpeta canónica de los logos del canal de YouTube y la organización **Kumbia Sound** dentro de KumbiaTag. No debe confundirse con el icono de la aplicación (disco con forma de onda), que vive en `src-tauri/icons/`.

## Archivos

| Archivo | Formato | Uso recomendado |
|---|---|---|
| `kumbia-sound-logo-circular.png` | PNG 1024×983, fondo transparente | Emblema circular del canal (guitarra, trompeta y vinilo). Para avatares, cabeceras y fondos oscuros. |
| `kumbia-sound-logo-circular-hd.png` | PNG 4280×4112, fondo transparente | Versión de alta resolución del emblema circular para impresión o recursos audiovisuales. |
| `kumbia-sound-logo-trans.png` | PNG 1024×724, fondo transparente | Logo institucional con corona, estrellas, vinilo, micrófono y logotipo «KUMBIA SOUND». |
| `kumbia-sound-logo.png` | PNG 1024×724, fondo sólido burdeos | Variante del logo institucional con fondo incorporado. |

## Origen

Copias de los recursos de marca del propietario tomadas de los proyectos hermanos:

- `WEB Kumbia Sound/public/branding/` (`kumbia-sound-logo.png`, `kumbia-sound-logo-trans.png`, `logo-circular.png`).
- `editor-video-kumbia/recursos canal/VECTOR CIRCULAR LOGO KUMBIA SOUND PNG.png` (versión HD del emblema circular).

No se han regenerado ni modificado.

## Dónde se usa en KumbiaTag

- **Exportador Kumbia Sound (`src/features/export/ExportMetadataModal.tsx`):** la cabecera del modal **Exportar Metadatos para Kumbia Sound** muestra `kumbia-sound-logo-circular.png` en un recuadro oscuro para mantener la legibilidad en tema claro y oscuro.
- **Respaldo de portada en el Explorador (`src/features/explorer/CoverArtImage.tsx`):** las tarjetas del carrusel **Producciones Discográficas** usan `kumbia-sound-logo-circular.png` como respaldo temporal cuando una producción no tiene portada incrustada (LP, 45, EP, Cassette o CD), dentro de un disco oscuro. Es un recurso en memoria: nunca se escribe ni incrusta en los archivos de audio, y demás contextos (portada principal, iniciales, iconos `45 RPM`/`💽`) conservan sus respaldos.
- **Documentación:** los archivos quedan disponibles para README, manuales y futuras pantallas de la organización.

Al integrar el logo en código React, importarlo desde esta carpeta (`import logo from "../../../assets/brand/kumbia-sound/..."`) para que Vite lo empaquete; no duplicar el archivo en `src/assets/` salvo que se procese para un formato nuevo.
