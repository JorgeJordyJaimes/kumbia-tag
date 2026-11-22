---
name: KumbiaTag Test de Rendimiento
description: Úsala solo cuando el propietario ordene explícitamente ejecutar el test de rendimiento; aplica la bifurcación obligatoria laptop vs PC y el protocolo de medición.
---

# Test de rendimiento de KumbiaTag

## Regla de activación

**Solo se ejecuta cuando el usuario lo ordena de forma explícita.** Ningún cambio de código, build, commit o fin de tarea lo dispara.

## Fase 0 obligatoria

Al recibir la orden, lee `docs/06-calidad/rendimiento.md` y detente. Formula **una sola pregunta**:

> “¿Estás en una laptop o en un PC de escritorio?”

No midas, no compiles, no infieras el entorno antes de la respuesta.

## Después de la respuesta

- Laptop → bitácora `docs/06-calidad/registro-mediciones/bitacora-laptops.md`.
- PC de escritorio → bitácora `docs/06-calidad/registro-mediciones/bitacora-pc-escritorio.md`.
- Modo rápido: `E1, E2b, E3, E10, E12, E17` + instantánea de RAM.
- Modo completo: `E1–E19` (avisa del tiempo estimado).

## Prohibiciones

- Inventar o estimar valores. Lo no medido se registra como `NO MEDIDO (motivo)`.
- Optimizar código durante la medición.
- Escribir etiquetas sobre la fonoteca real.
- Omitir la restauración de índices, energía o límites de CPU al terminar.
