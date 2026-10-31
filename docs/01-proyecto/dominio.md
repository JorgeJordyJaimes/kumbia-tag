# Reglas e Invariantes del Dominio: KumbiaTag

> **Propósito:** Formalizar las reglas musicológicas, históricas y fonográficas que gobiernan el tratamiento de datos en KumbiaTag.  
> **Responde a:** ¿Cuáles son las leyes inviolables del dominio? ¿Cómo se resuelven casos difíciles de homonimia y vocalistas cruzados? ¿Cuáles son las 5 vertientes de la cumbia peruana?  
> **Fuente principal de:** Invariantes del dominio (`INV-NNN`), taxonomía histórica de las vertientes de cumbia y reglas de desambiguación autoral.  
> **No contiene (ver):** Glosario de términos → [01-proyecto/glosario.md](./glosario.md); Metodología de catalogación física → [01-proyecto/catalogacion-y-metodologia.md](./catalogacion-y-metodologia.md); Esquema de datos y tags → [03-arquitectura/modelo-de-datos.md](../03-arquitectura/modelo-de-datos.md).  
> **Depende de:** [01-proyecto/glosario.md](./glosario.md).  
> **Entregar a otra IA para:** Auditar o implementar validaciones de datos, catalogación automatizada o resolución de discrepancias fonográficas.  
> **Estado:** VIGENTE · **Última revisión:** 2026-10-31 · **Describe la versión:** v0.1.0 / commit 600bbca  

---

## 1. 🛡️ Invariantes Inviolables del Dominio (`INV-NNN`)

Toda operación de software, importación o exportación en KumbiaTag debe someterse a las siguientes leyes del dominio:

| ID | Invariante | Regla de Validación | Verificación |
| :--- | :--- | :--- | :--- |
| **`INV-001`** | **Fidelidad al Soporte Físico** | El campo `LADO_FISICO` solo admite los valores `A` o `B` en vinilos (45 RPM, LP, EP) y casetes. En CD debe ser obligatoriamente una cadena vacía `""`. Nunca existen lados `C` o `D`. | Validación en exportador Kumbia Sound y selector de interfaz. |
| **`INV-002`** | **Desambiguación Grupo vs. Cantante** | La agrupación instrumental titular (`artist`) es conceptualmente independiente del vocalista líder (`album_artist`). Jamás deben fusionarse en un solo campo cuando difieren. | Inspector de metadatos en dos campos contiguos y exportador CSV. |
| **`INV-003`** | **Autogeneración de Título en Singles de 45 RPM** | Si el formato físico es `45` y el campo de título del álbum (`album`) está vacío, el sistema debe autogenerarlo uniendo los temas: `"Tema Lado A / Tema Lado B"`. | Lógica en exportador `kumbiaSoundExport.ts`. |
| **`INV-004`** | **Formato Armónico Estricto Camelot** | La clave armónica debe corresponder estrictamente al patrón de la Rueda de Camelot: un número del `1` al `12` seguido de `A` (menor) o `B` (mayor). Se prohíbe notación clásica libre (`Am`, `C#m`). | Regex de validación `^(1[0-2]|[1-9])[AB]$`. |
| **`INV-005`** | **Estandarización de Voz Lírica** | Si una pista carece de voz humana cantante, el campo `VOZ` debe contener obligatoriamente la cadena exacta `'Instrumental'`. Si el vocalista es desconocido, se deja vacío. | Exportador Kumbia Sound y regla de ingesta. |
| **`INV-006`** | **Booleanos Estrictos en Exportación** | Toda bandera booleana (`ES_MOSAICO`, `ES_RECOPILATORIO`, etc.) debe exportarse como `'SI'` si está activa, y como cadena vacía `""` si está inactiva. Prohibido exportar `'NO'` o `'FALSE'`. | Función `fmtBool` en `kumbiaSoundExport.ts`. |

---

## 2. 🌎 Las 5 Vertientes Históricas de la Cumbia Peruana (1968–2005)

KumbiaTag clasifica y preserva la producción fonográfica en torno a cinco vertientes maestras:

```mermaid
flowchart TD
    V1["1. Cumbia Costeña & Psicodélica\n(1968–1975)"] --> V2["2. Cumbia Amazónica\n(1970–1980)"]
    V2 --> V3["3. Cumbia Andina & Chicha\n(1975–1990)"]
    V3 --> V4["4. Cumbia Norteña & Orquestal\n(1980–2000)"]
    V4 --> V5["5. Tecnocumbia & Sanjuanera\n(1995–2005)"]
```

### 2.1. Cumbia Costeña y Psicodélica (1968–1975)
- **Cuna geográfica:** Lima, Callao y ciudades de la costa central.
- **Instrumentación:** Guitarra eléctrica líder (Fender Stratocaster) con pedales de efecto (fuzz, wah-wah, eco de cinta Dynacord), timbales, congas, güiro y bajo eléctrico.
- **Sellos disqueros clave:** IEMPSA (Odeon/Líder), Sono Radio, Infopesa, El Virrey.
- **Exponentes canónicos:** *Los Destellos* (Enrique Delgado), *Los Diablos Rojos*, *Los Ecos* (Beto Cuestas), *Manzanita y su Conjunto*, *Compay Quinto*.

### 2.2. Cumbia Amazónica (1970–1980)
- **Cuna geográfica:** Selva peruana (Iquitos, Pucallpa, Moyobamba, Tarapoto).
- **Sonoridad:** Estilo hipnótico y bailable con compás de carimbó brasileño, surf rock psicodélico, líneas melódicas de guitarra limpia y percusión rústica selvática.
- **Sellos disqueros clave:** Infopesa, Sono Radio, Discos Aguilar.
- **Exponentes canónicos:** *Juaneco y su Combo* (Noé Fachín), *Los Mirlos* (Jorge Rodríguez Grández), *Los Wembler's de Iquitos*, *Ranil y su Conjunto Tropical*.

### 2.3. Cumbia Andina y Chicha (1975–1990)
- **Cuna geográfica:** Barrios marginales y conos de Lima (La Victoria, El Agustino, San Juan de Lurigancho) alimentados por la gran migración andina.
- **Sonoridad:** Fusión de melodías y escalas pentatónicas del huayno con la guitarra eléctrica con trémolo y letras proletarias, vivenciales y de desamor.
- **Sellos disqueros clave:** Discos Horóscopo (Don Gabino Pampañaupa), Discos El Triunfo, Sono Radio.
- **Exponentes canónicos:** *Chacalón y La Nueva Crema*, *Los Shapis* (Julio Simeón "Chapulín" y Jaime Moreyra), *El Grupo Celeste*, *Los Ovnis*, *Pintura Roja*.

### 2.4. Cumbia Norteña y Orquestal (1980–2000)
- **Cuna geográfica:** Piura, Chiclayo, Trujillo, Monsefú y Bajo Piura.
- **Sonoridad:** Formato orquestal expandido con secciones de metales (trompetas, trombones, saxos), teclado/sintetizador, timbaletas pesadas y letras románticas.
- **Sellos disqueros clave:** Infopesa, Virrey, Rosita Producciones.
- **Exponentes canónicos:** *Armonía 10* (Makuko Gallardo, Percy Chapoñay), *Agua Marina*, *Grupo 5*, *Hermanos Yaipén*.

### 2.5. Tecnocumbia y Sanjuanera (1995–2005)
- **Cuna geográfica:** Selva, altiplano y norte del país.
- **Sonoridad:** Ritmos bailables acelerados apoyados en sintetizadores Roland/Korg, cajas de ritmos secuenciadas y guitarra eléctrica sanjuanera en compás de 6/8 y 2/4.
- **Exponentes canónicos:** *Rossy War*, *Euforia*, *Ruth Karina*, *Corazón Serrano*, *Ada y Los Apasionados*.

---

## 3. 🧩 Desambiguación Práctica y Casos Difíciles

### 3.1. El Fenómeno de los "Vocalistas Cruzados"
Un mismo vocalista de sesión emblemático podía grabar la misma semana para sellos rivales utilizando seudónimos para eludir cláusulas de exclusividad:
- **Carlos Ramírez Centeno:** Grabó simultáneamente como vocalista estelar con *El Grupo Celeste*, *Los Destellos*, *Los Hijos del Sol* y *Los Walkers*.  
  - *Regla:* El campo `artist` lleva siempre la banda (*Los Destellos*), y el campo `album_artist` / `VOZ` consigna a *Carlos Ramírez Centeno*.
- **Claudio Morán:** Vocalista de *Los Destellos*, *Cuarteto Continental*, *Los Ecos* y *Combo Palacio*.

### 3.2. Agrupaciones Homónimas y Similares
- *Los Mirlos* (Perú, Cumbia Amazónica) vs. *Los Mirlos* (Argentina, adaptación local).
- *Los Mirlos* vs. *Los Mirtos* (agrupación legítima distinta, no una errata).  
  - *Regla:* El Analizador de Discrepancias debe permitir la exclusión granular de reemplazos para evitar correcciones automáticas erróneas.

---

## 4. Actualizar cuando

- Se agregue un nuevo subgénero o período de producción al catálogo.
- Se defina una nueva regla de validación de metadatos o invariante de exportación.
- Se documenten nuevos casos de homonimia y vocalistas de sesión.
