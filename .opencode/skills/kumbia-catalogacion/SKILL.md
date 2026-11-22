---
name: KumbiaTag Catalogación
description: Úsala para catalogar, corregir o auditar metadatos fonográficos de cumbia peruana respetando los invariantes INV, la separación Grupo/Voz y la metodología de soporte físico.
---

# Catalogación fonográfica de KumbiaTag

## Antes de tocar un metadato

1. Lee `docs/01-proyecto/dominio.md` (invariantes `INV-001` a `INV-006`).
2. Lee `docs/01-proyecto/catalogacion-y-metodologia.md` (jerarquía de fuentes y protocolo de agentes).
3. Consulta el glosario en `docs/01-proyecto/glosario.md`.

## Reglas invariables

- `artist` = **Grupo u orquesta titular**. `album_artist` / `vocal_lead` = **Voz líder**. Nunca se fusionan.
- `physical_side` solo `A` o `B`; en CD queda vacío. No existen lados C/D.
- Si `release_format = "45"` y el álbum está vacío, el título del álbum se autogenera como `"Tema Lado A / Tema Lado B"`.
- `initial_key` en Camelot estricto: `^(1[0-2]|[1-9])[AB]$`.
- Si no hay voz humana, `vocal_lead = "Instrumental"`; si es desconocida, se deja vacío.
- Booleanos de exportación: `"SI"` o cadena vacía; nunca `"NO"`/`"FALSE"`.

## Jerarquía de fuentes

1. Soporte físico original (etiqueta, matriz, créditos impresos).
2. Catálogos y bases especializadas.
3. Fuentes secundarias documentadas.

No inventes datos. Si no puedes verificar, registra `PEND` y pregunta.

## Verificación

- Comprueba el resultado con `npm run build` si tocaste código de exportación o adaptadores.
- Valida el CSV con `docs/02-requisitos/flujos-de-usuario.md` (`UC-003`).
- No escribas etiquetas sobre la fonoteca real durante pruebas; usa copias.
