# Glosario Canónico de Términos: KumbiaTag

> **Propósito:** Definir de manera unívoca los términos fonográficos, musicológicos, técnicos y de software utilizados en KumbiaTag.  
> **Responde a:** ¿Qué significa exactamente cada concepto del dominio? ¿Cómo se distingue un Grupo de un Cantante? ¿Qué es un Lado Físico o una clave Camelot?  
> **Fuente principal de:** Definiciones conceptuales canónicas de entidades, roles de interpretación, soportes físicos y métricas para DJs.  
> **No contiene (ver):** Invariantes de dominio → [01-proyecto/dominio.md](./dominio.md); Mapeo técnico de tags → [03-arquitectura/modelo-de-datos.md](../03-arquitectura/modelo-de-datos.md).  
> **Depende de:** Ninguno.  
> **Entregar a otra IA para:** Cualquier tarea que requiera comprender el vocabulario de la cumbia peruana, fonografía o arquitectura técnica de KumbiaTag.  
> **Estado:** VIGENTE · **Última revisión:** 2026-11-21 · **Describe la versión:** v0.10.0

---

## 1. 💽 Soportes Físicos y Fonografía

| Término | Definición Canónica | Ámbito / Ejemplo |
| :--- | :--- | :--- |
| **Single (45 RPM)** | Disco de vinilo de 7 pulgadas que gira a 45 revoluciones por minuto. Contiene exclusivamente dos obras: Lado A y Lado B. | Soporte primario de la cumbia peruana (1968–1985). |
| **LP (Long Play / 33 RPM)** | Disco de vinilo de 12 pulgadas que gira a 33⅓ RPM, conteniendo típicamente de 10 a 14 pistas divididas en Lado A y Lado B. | Formato de álbum de larga duración. |
| **EP (Extended Play)** | Disco de vinilo de 7 o 10 pulgadas con 4 pistas (2 por lado), intermedio entre el single y el LP. | Formato promocional o recopilatorio breve. |
| **Casete (Cassette)** | Cinta magnética de audio encapsulada con reproducción por caras (Lado A y Lado B). | Masivo en la chicha proletaria (1980–1995). |
| **CD (Disco Compacto)** | Soporte óptico digital con numeración corrida de pistas (1 a N) sin división por lados físicos. | Formato digital físico predominante (1990–2010). |
| **Lado Físico** | Cara del soporte fonográfico material. Solo admite los valores `A` o `B` en vinilos y casetes; es vacío en CD. | Metadato particular de pista. |
| **Galleta Central** | Etiqueta circular de papel prensada en el centro del vinilo donde constan el sello, catálogo, título y autorías impresas. | Fuente primaria de verdad documental. |
| **Número de Catálogo** | Código alfanumérico oficial asignado por la disquera a la edición física (ej. `LPS-2001`, `VIR-1024`, `009`). | Identificador comercial del álbum o single. |
| **Número de Matriz** | Código técnico grabado o estampado en el surco de escape (*run-out*) del vinilo durante el prensaje. | Distinto de catálogo; identifica la laca madre. |
| **Sello Discográfico** | Empresa editorial e industrial responsable del prensaje y distribución (ej. Infopesa, Horóscopo, Virrey, Sono Radio, IEMPSA). | Campo `publisher`. |

---

## 2. 🎤 Roles de Interpretación y Creación

| Término | Definición Canónica | Mapeo en KumbiaTag |
| :--- | :--- | :--- |
| **Grupo / Agrupación** | Conjunto orquestal o banda instrumental que ejecuta la obra (ej. *Los Destellos*, *Los Mirlos*, *El Grupo Celeste*). | Campo `artist` / `GRUPO_INTERPRETE`. |
| **Cantante Solista / Vocalista Líder** | Persona que interpreta la voz lírica principal. Crucial cuando un vocalista célebre grabó con múltiples orquestas. Si es instrumental, toma el valor estricto `Instrumental`. | Campo `album_artist` / `VOZ`. |
| **Compositor Real** | Nombre legal y biográfico completo de la persona que compuso la música o letra (ej. *Enrique Delgado Montes*). | Campo `composer` / `COMPOSITOR_REAL`. |
| **Crédito de Soporte** | Nombre artístico, iniciales o seudónimo tal como aparece impreso en la galleta física (ej. *E. Delgado*, *V. Casahuamán*). | Campo TXXX `CREDITO_SOPORTE`. |
| **Director Musical / Conductor** | Responsable de los arreglos y dirección en estudio (ej. *Pitín Sánchez*, *Tito Chicoma*). | Campo `conductor`. |

---

## 3. 🪗 Géneros y Formas Musicales de la Cumbia

| Término | Definición Estilística e Histórica | Representantes Emblemáticos |
| :--- | :--- | :--- |
| **Cumbia Costeña / Psicodélica** | Nacida en Lima (1968). Combina guitarra eléctrica con wah-wah y fuzz, percusión afrocubana y melodías criollas/costeñas. | *Los Destellos*, *Los Diablos Rojos*, *Los Ecos*. |
| **Cumbia Amazónica** | Nacida en la selva peruana (1970). Ritmos hipnóticos influenciados por el carimbó brasileño, la cumbia colombiana y el surf rock. | *Juaneco y su Combo*, *Los Mirlos*, *Los Wembler's*. |
| **Cumbia Andina / Chicha** | Nacida en Lima por migración andina (1975). Fusión del huayno con la guitarra eléctrica pentatónica y letras proletarias vivenciales. | *Chacalón y La Nueva Crema*, *Los Shapis*, *Grupo Celeste*. |
| **Cumbia Norteña / Orquestal** | Nacida en Piura, Chiclayo y Trujillo (1980). Gran sección de vientos (trompetas, trombones), timbales y temáticas románticas. | *Armonía 10*, *Agua Marina*, *Grupo 5*. |
| **Tecnocumbia / Sanjuanera** | Auge (1995–2005). Sintetizadores, bajo sintetizado, cajas de ritmo y guitarra sanjuanera de compás acelerado. | *Rossy War*, *Euforia*, *Corazón Serrano*. |
| **Mosaico (Popurrí)** | Pista continua que enlaza fragmentos sucesivos de varias canciones sin interrupción de audio. | Checkbox booleano `ES_MOSAICO`. |
| **Género principal / complementario** | Jerarquía dentro del campo multivalor `genre`. El **primer** género de la lista separada por `;` es el principal; los siguientes son complementarios, influencias o fusiones. | El Explorador usa esa jerarquía en el **directorio de la izquierda** al filtrar por género: una sección global reúne todas las canciones con el género en cualquier posición y, debajo, se clasifican las entidades por género principal y complementario. |

---

## 4. 🎛️ Métricas para DJs y Procesamiento Digital de Señales (DSP)

| Término | Definición Técnica | Relevancia en KumbiaTag |
| :--- | :--- | :--- |
| **BPM (Beats Per Minute)** | Tempo o velocidad rítmica de la canción medido en pulsos por minuto. | Importado de VirtualDJ/Mixed In Key o editado a mano. El motor DSP interno se retiró en v0.9.0. |
| **Rueda de Camelot (Camelot Key)** | Sistema de notación armónica estricto de 24 casillas (`1A` a `12A` para tonos menores, `1B` a `12B` para tonos mayores). Reemplaza la notación clásica (`Am`, `C`). | Identificación visual con paleta cromática oficial de Camelot en la tabla y reproductor. |
| **Flujo Espectral (Spectral Flux)** | Medida de la tasa de cambio local en el espectro de magnitud del audio, utilizada por algoritmos DSP para detectar transitorios rítmicos (*onsets*). | Concepto histórico del analizador de BPM retirado en v0.9.0; la app ya no calcula tempo. |
| **Filtro Biquad (Biquad Filter)** | Filtro digital de segundo orden con respuesta de fase mínima (IIR). | Empleado en cascada de 20 bandas en el ecualizador Web Audio. |
| **Preamp (Preamplificación)** | Atenuación o amplificación lineal en decibeles aplicada a la señal antes de ingresar a los filtros de ecualización para prevenir saturación (*clipping*). | Control deslizante en `EqualizerModal`. |

---

## 5. 💻 Arquitectura de Software y Experiencia de Usuario (UI/UX)

| Término | Definición Técnica en KumbiaTag |
| :--- | :--- |
| **Obsidian Glass** | Lenguaje visual canónico de KumbiaTag. Inspirado en consolas analógicas de estudio con lienzo `#050505`, tarjetas `#0B0F12` y bordes de precisión táctil. |
| **Doble Bisel (Double-Bezel)** | Técnica de renderizado CSS que combina un borde exterior sutil con sombras y fondos interiores oscuros para simular hardware maquinado. |
| **Virtualización de Filas** | Técnica mediante `@tanstack/react-virtual` donde solo se crean en el DOM las filas de la tabla visibles en la ventana, manteniendo memoria plana a 60 FPS en colecciones de más de 50.000 pistas. |
| **Tokio Runtime** | Entorno asíncrono en Rust dedicado a operaciones de E/S no bloqueantes (escaneo recursivo, lectura de cabeceras, streaming). |
| **Rayon ThreadPool** | Motor de paralelismo en Rust que distribuye el procesamiento matemático intensivo (DSP, FFT de audio) en todos los núcleos lógicos del procesador. |

---

## 6. Actualizar cuando

- Se incorpore un nuevo soporte fonográfico físico (ej. MiniDisc, Bobina Abierta).
- Se agregue un nuevo rol de persona (ej. Ingeniero de Mezcla, Masterizador).
- Se adopte un nuevo sistema armónico o métrica técnica en el analizador de DJs.
