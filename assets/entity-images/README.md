# 📥 Imágenes precargadas: dónde dejarlas y cómo nombrarlas

> **Qué es esto:** la bandeja de entrada del paquete de imágenes precargadas de KumbiaTag (backlog #7). El propietario aporta los originales; el script `procesar_imagenes.py` los convierte a WebP de 512 px y genera el manifiesto que luego se empaqueta en el instalador.

## 1. Dónde dejar cada imagen

| Carpeta | Contenido | Lista de referencia |
| :--- | :--- | :--- |
| `inbox/publishers/` | Un logo por sello discográfico | `sellos.csv` (202 sellos, ordenados por nº de temas) |
| `inbox/singers/` | Una foto por **vocalista** (cantante solista) — top 100 | `cantantes.csv` (329 vocalistas en total) |
| `inbox/groups/` | Una foto por **grupo** (la banda completa) — top 100 | `grupos.csv` (575 grupos en total) |

> ⚠️ **Vocalista y grupo son elementos distintos, con foto aparte.** Un vocalista puede pertenecer a un grupo, pero no comparten imagen: la foto del cantante va en `inbox/singers/` y la del grupo entero en `inbox/groups/`. Aunque ambos se llamaran igual, jamás se cruzan.

No hace falta traerlas todas de una vez: el script procesa las que haya y deja constancia de las que faltan. Cuantas más haya, mejor se verá la app en su primera apertura.

## 2. Cómo nombrar los archivos (importante)

El nombre del archivo es la **única pista** para saber a qué entidad pertenece. Debe ser el **nombre exacto** de la lista, tal cual:

- ✅ `Infopesa.jpg`, `Horóscopo.png`, `Sono Radio.webp` (sellos)
- ✅ `Óscar Hidalgo Vargas.jpg` (vocalista, en `inbox/singers/`)
- ✅ `Los Mirlos.jpg`, `Los Destellos.png` (grupos, en `inbox/groups/`)
- ❌ `sello1.jpg`, `foto-grupo.png`, `img_2041.jpg` (el script lo reportará como «sin coincidencia»)

La comparación tolera mayúsculas, acentos y puntuación, pero **copiar y pegar desde el CSV es lo seguro**. Formatos aceptados: JPG, PNG, WebP, BMP y TIFF.

## 3. Qué imagen vale (y cuál no)

- **Sellos:** el logo rectangular o cuadrado, centrado y con el mayor tamaño posible. Si el logo es horizontal, el script lo recortará al centro en cuadrado — si el logo es ancho, intenta que quede completo dentro de un cuadrado (añade márgenes si hace falta).
- **Artistas:** una foto donde se reconozca al cantante/grupo. Da igual que sea de prensa, de un disco o un escaneo: el script la centra y la reduce a 512 × 512.
- **Tamaño mínimo útil:** 512 px por lado. Menos que eso se verá borroso en la cabecera (80 px en pantalla se tolera desde ~256 px).
- **Evita:** capturas con texto añadido, marcas de agua, fotos de otros artistas y duplicados con dos nombres distintos (el script conserva el primero y avisa).

## 4. Casos especiales de tus listas

- **`Instrumental` (988 temas como vocalista):** es un seudónimo de catálogo, no una persona. **No necesita foto**; la app seguirá mostrando la loseta de iniciales para esa entrada vocalista.
- **Mismo nombre en ambos inventarios:** si un nombre aparece como vocalista y como grupo (p. ej. un artista que firma en solitario y con su banda bajo el mismo nombre), lleva **dos archivos**, uno en cada carpeta, con la foto que corresponda a cada elemento.
- **Sellos con variantes** (`Sonoradio` / `Sono Radio`, `Discomp`…): son claves distintas en tus metadatos. Si consigues el logo, nómbralo con la variante exacta de la lista; si no, no pasa nada: quedará con la carátula de respaldo.
- **Cantantes con apodo entre comillas** (`Alberto Silverio Gallardo "Makuko"`): copia el nombre entero del CSV, comillas incluidas en el nombre del archivo si Windows lo permite; si no, sin comillas también lo reconoce el script.

## 5. Después de dejar las imágenes

El propietario no necesita hacer nada más. El flujo continúa así:

1. Se ejecuta `python procesar_imagenes.py` → genera `processed/<tipo>/<slug-hash>.webp` + `processed/manifest.json` (con `sha256`, tamaño y origen de cada imagen).
2. Esas imágenes procesadas se empaquetan en el instalador (`bundle.resources` de Tauri).
3. En el primer arranque, la app las copia a `AppData/entity-images/` y las usa con prioridad: **foto subida por ti → imagen precargada → carátula → iniciales**.

## 6. Origen y derechos

Cada imagen queda registrada en el manifiesto con su `source` (por defecto: «aportada por el propietario») y `license: por confirmar`. Si una imagen viene de una fuente concreta (escaneo propio, web, prensa), indícalo al entregar el lote para que quede anotado antes de publicar una versión con el pack.
