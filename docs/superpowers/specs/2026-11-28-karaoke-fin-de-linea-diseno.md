# Fin de Línea Configurable para el Barrido del Karaoke

> **Fecha:** 2026-11-28
> **Estado:** APROBADO · IMPLEMENTADO
> **Alcance:** fin opcional por verso, almacenado como ancla de tiempo LRC. No cambia el formato de archivo ni el parser.

## 1. Intención

El barrido progresa desde el inicio de un verso hasta el inicio del siguiente. Cuando entre ambos hay un pasaje instrumental largo, el borde sigue avanzando durante el silencio y la línea termina de pintarse tarde. El propietario quiere poder fijar un **fin manual** por verso, y que el fin sea **automático** cuando las líneas se cantan consecutivas.

## 2. Objetivos

1. Cada verso conserva su inicio obligatorio (comportamiento actual).
2. Fin opcional, editable desde el editor de karaoke.
3. Sin fin manual: fin automático = inicio de la siguiente línea − `20 ms`.
4. El barrido se detiene en el fin; nunca se solapa con el siguiente verso.
5. El fin se guarda en el mismo LRC, sin campos nuevos ni migración.

## 3. No objetivos

- Timestamps por palabra o por sílaba.
- Cambiar el resaltado de línea completa: sigue activo hasta el inicio de la siguiente línea.
- Cambiar el índice de verso activo, el scroll o la agrupación de estrofas.
- Alterar `noteEndTimes` de las notas `♫`.
- Añadir un editor de fin en la vista de texto plano.

## 4. Decisión de almacenamiento

El fin se representa como un **ancla de tiempo**: una línea con timestamp y sin texto inmediatamente después del verso.

```
[00:19.41] Óyeme Leticia
[00:21.95]
[00:24.10] Óyeme Leticia esta canción
```

- El parser de TypeScript y el nativo de Rust ya producen `kind: "anchor"` y `formatLinesToLrc` ya las escribe.
- Cualquier otro reproductor ignora la línea vacía; el archivo sigue siendo LRC válido.
- No hay cambios en Rust, en el modelo persistido ni en el IPC.
- La asociación es posicional: el primer ancla después del verso, antes de la siguiente línea con contenido, es su fin.

## 5. Reglas de resolución

`getLineEndInfos(lines, duration)` devuelve, por línea:

1. **Manual:** si existe un ancla entre el verso y la siguiente línea con tiempo mayor, el fin es el tiempo del ancla.
2. **Automático:** si no hay ancla y existe una siguiente línea con tiempo, el fin es `siguiente − 0.02 s`.
3. **Duración:** si es el último verso, el fin es la duración de la pista.
4. **Reserva:** sin duración válida, `inicio + 10 s`.

Las líneas sin tiempo (`-1`) y las anclas no reciben fin propio. El tope de 10 s solo actúa como reserva del último verso; ya no recorta los silencios intermedios, porque el fin automático los respeta según la regla 2.

## 6. Editor

En el modo edición, con el estilo **Barrido** activo, la franja superior muestra un botón destacado **Finalizar verso** que fija el final del verso que está sonando (o del seleccionado) en el tiempo actual. Además, cada verso ofrece:

- **Finalizar** cuando no hay ancla; el tooltip indica el fin automático calculado.
- **Fin 00:21.95** cuando hay ancla manual; **Auto** vuelve al fin automático.
- Al pulsar el chip de fin se abre un campo `MM:SS.cc` o segundos; Enter guarda y Escape cancela.
- El valor se acota entre `inicio + 0.02 s` y `siguiente − 0.02 s` si existe siguiente línea.

El botón que cierra la edición se llama **Salir** para no confundirlo con **Finalizar verso**. El ancla asociada se etiqueta como **Fin de la línea anterior** en el editor para que no se confunda con un ancla suelta.

## 7. Invariantes

- El fin manual nunca es menor que el inicio ni mayor que la siguiente línea.
- Insertar o actualizar el fin mantiene una sola ancla por verso.
- Volver a automático elimina esa ancla y no toca las demás.
- Guardar y recargar reproduce exactamente el mismo fin.
- Un LRC existente con anclas gana fines manuales sin cambios de datos.

## 8. Pruebas

- `getLineEndInfos`: automático, manual, ancla igual al siguiente inicio, silencio largo con ancla, último verso con duración y sin duración, líneas sin tiempo.
- `findEndAnchorIndex`: ancla inmediata, ancla inválida anterior al inicio y ausencia de ancla.
- `parseTimestampInput`: `MM:SS.cc`, segundos y entradas inválidas.
- `getWipeProgress`: usa el fin recibido sin recortarlo a 10 s.
- Verificación manual: fijar un fin con **Finalizar verso**, guardar, recargar y comprobar que el barrido se detiene.
