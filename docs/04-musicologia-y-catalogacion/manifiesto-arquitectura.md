# 🪗 KumbiaTag: Manifiesto, Arquitectura y Propósito del Proyecto
> **Software de Escritorio para la Preservación Fonográfica, Etiquetado Masivo y Análisis Armónico de la Música Tropical y Cumbia Peruana (1968–2005 y Contemporáneo)**

---

## 1. 🎯 ¿De Qué Trata KumbiaTag?

**KumbiaTag** no es un etiquetador de archivos de audio genérico ni un reproductor comercial convencional. Es una suite de software de escritorio construida con una misión clara: **rescatar, catalogar, auditar y analizar con rigor musicológico el patrimonio sonoro de la cumbia peruana y la música tropical latinoamericana grabada en soporte físico**.

Durante décadas, la industria musical internacional diseñó software de etiquetado pensando en el álbum digital de rock anglosajón o en archivos de streaming comprimidos sin alma. Esos programas ignoran la realidad de la música tropical:
* **Discos de 45 RPM:** Miles de canciones históricas fundamentales solo existieron como sencillos físicos de vinilo con un Lado A y un Lado B.
* **Músicos de Sesión y Cantantes Cruzados:** Un mismo vocalista emblemático (como Carlos Ramírez Centeno, Chacalón, Claudio Morán o Pedro Macavilca) grababa una semana para *El Grupo Celeste*, otra para *Los Mirlos* y otra para *Los Destellos*, en muchos casos bajo seudónimos para eludir contratos de exclusividad disquera.
* **Álbumes Homónimos con Distintas Bandas:** Un cantante podía publicar LPs con el mismo título en dos sellos diferentes al cambiar de agrupación, confundiendo a los reproductores comerciales que fusionaban indebidamente las canciones.
* **Colecciones Masivas en Discos Duros:** Los investigadores, DJs y coleccionistas administran carpetas gigantescas con decenas de miles de temas en formatos sin pérdida (FLAC 24-bit, WAV) y MP3 320k, donde los programas tradicionales colapsan o se congelan.

KumbiaTag nace para resolver esta deuda histórica: **unir la potencia computacional de Rust con el respeto absoluto por la historia material del disco físico**.

---

## 2. 🌎 Contexto Sociocultural: Las 5 Vertientes de la Cumbia Peruana

KumbiaTag está optimizado para comprender las dinámicas de producción de las cinco vertientes fundamentales de la cumbia en el Perú (1968–2005):

```mermaid
flowchart LR
    V1["1. Costeña & Psicodélica\n(1968–1975)\nFender, Wah-Wah, Fuzz\nLos Destellos, Diablos Rojos"] --> V2["2. Amazónica\n(1970–1980)\nRaíces Selváticas & Surf\nJuaneco, Los Mirlos"]
    V2 --> V3["3. Andina & Chicha\n(1975–1990)\nMigración, Huayno, Proletaria\nChacalón, Shapis, Celeste"]
    V3 --> V4["4. Norteña & Orquestal\n(1980–2000)\nVientos, Metales, Percusión\nArmonía 10, Agua Marina"]
    V4 --> V5["5. Tecnocumbia & Sanjuanera\n(1995–2005)\nSintetizadores, Cajas de Ritmo\nRossy War, Euforia"]
```

1. **Cumbia Costeña y Psicodélica (1968–1975):**
   Génesis del género en Lima y la costa. Enrique Delgado y *Los Destellos* introducen la guitarra eléctrica Fender Stratocaster, acoples de pedal wah-wah, eco de cinta y ritmos afrocubanos, seguidos por *Los Diablos Rojos*, *Los Ecos* y *Manzanita y su Conjunto*. Prensados principalmente por *IEMPSA*, *Sono Radio* e *Infopesa*.
2. **Cumbia Amazónica (1970–1980):**
   La selva peruana (Iquitos, Pucallpa, Moyobamba) aporta un sonido hipnótico con influencias del carimbó brasileño, la cumbia y el surf rock. Destacan *Juaneco y su Combo*, *Los Mirlos* y *Los Wembler's de Iquitos*.
3. **Cumbia Andina y Chicha (1975–1990):**
   La voz de los migrantes andinos en Lima. Fusión de las escalas pentatónicas del huayno con la guitarra eléctrica y letras de orgullo y resistencia proletaria. Íconos inmortales: *Chacalón y La Nueva Crema*, *Los Shapis*, *Grupo Celeste*, *Grupo Maravilla*, *Los Ovnis* y *Pintura Roja*, editados en el legendario sello *Discos Horóscopo*.
4. **Cumbia Norteña y Orquestal (1980–2000):**
   Secciones completas de metales (trompetas, trombones), timbales caribeños y canciones románticas de gran formato. Protagonistas: *Armonía 10*, *Agua Marina*, *Los Titanes*, *El Grupo Néctar* y *Caribeños de Guadalupe*.
5. **Tecnocumbia y Sanjuanera (1995–2005):**
   Revolución digital de sintetizadores, timbaletas electrónicas y danzas multitudinarias, lideradas por *Rossy War*, *Ada y los Apasionados*, *Ruth Karina* y *Euforia*.

---

## 3. 🏛️ Los 5 Pilares Estratégicos de KumbiaTag

Cualquier diseño de interfaz o algoritmo implementado en KumbiaTag debe alinearse con estos cinco pilares:

### Pilar 1: Respeto Estricto a la Realidad Material del Prensaje Físico
La música no es una nube abstracta; fue prensada en acetatos y cintas analógicas. La jerarquía de formatos se respeta en toda la aplicación:
$$\text{LP} \longrightarrow \text{Single (45 RPM)} \longrightarrow \text{EP} \longrightarrow \text{Cassette} \longrightarrow \text{CD}$$
Los temas de un single de 45 RPM pertenecen a dos caras físicas (**Lado A** y **Lado B**). En KumbiaTag, los temas de un mismo single nunca se dispersan ni se tratan como pistas sueltas sin procedencia.

### Pilar 2: Desambiguación Fonográfica (Grupo vs. Cantante)
El sistema reconoce la dualidad de la música tropical:
* **Grupo / Orquesta (`artist`):** La agrupación instrumental titular (ej. *Los Hijos del Sol*, *Grupo Celeste*, *Los Mirlos*).
* **Cantante Solista (`album_artist`):** La voz líder que grabó la sesión (ej. *Carlos Ramírez Centeno*, *Lorenzo Palacios Chacalón*).
Si un cantante tiene álbumes homónimos grabados con orquestas distintas, KumbiaTag los mantiene separados en el Explorador respetando la discografía de cada agrupación.

### Pilar 3: Precisión Acústica para DJs y Selectores de Vinilo
Para selectores, coleccionistas y DJs en vivo, KumbiaTag incorpora algoritmos DSP en Rust para calcular:
* **BPM (Beats Por Minuto):** Tempo exacto para mezcla rítmica sin fluctuaciones.
* **Tonalidad Camelot (Camelot Wheel):** Codificación armónica estándar (ej. `8A`, `5B`, `11A`) para realizar mezclas armónicas directas y transiciones tonales precisas.

### Pilar 4: Rendimiento Extremo y Soberanía Local
* **Cero Bloqueos:** El escaneo y la tabla virtualizada procesan más de 50.000 canciones a 60 FPS sin saturar la memoria RAM.
* **Privacidad y Soberanía:** Todo el procesamiento ocurre en local. Las etiquetas se graban directamente en los archivos en disco del usuario, sin intermediarios en la nube ni bloqueos por derechos cerrados.

### Pilar 5: Identidad Visual Háptica de Consola de Estudio
La interfaz prescinde de estéticas genéricas de plantillas web y adopta la narrativa **"Hardware Maquinado & Obsidian Glass"**: chasis de aluminio maquinado oscuro, biseles dobles de 1px simulando hardware de precisión Cupertino/Linear, badges cromáticos universales para cada formato de audio y controles de reproducción táctiles y pulidos.

---

## 4. 🧭 Regla de Oro para Futuras Extensiones

> [!IMPORTANT]
> **Regla de Fidelidad Fonográfica:**
> Ninguna optimización de código o función nueva de interfaz podrá alterar, truncar o sobreescribir la información del soporte físico original (número de cara Lado A/B, nombre del sello discográfico, matriz de prensaje o créditos reales de músicos y vocalistas). El software existe para servir a la historia, no para simplificarla artificialmente.
