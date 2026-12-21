import React from "react";
import {
  getEntityInitials,
  getEntityMonogramClasses,
  type EntityMonogramKind,
} from "./entityMonogramUtils";

export interface EntityMonogramProps {
  /** Nombre visible de la entidad (cantante, grupo, sello, álbum…). */
  name: string;
  /** Tipo de entidad para separar paletas (singer, group, publisher…). */
  kind?: EntityMonogramKind;
  /** Clase de tamaño de la tipografía; por defecto `text-sm`. */
  textClassName?: string;
  className?: string;
}

/**
 * Respaldo visual de una entidad sin fotografía: iniciales calculadas a partir
 * del nombre sobre un degradado tonal estable y legible en claro y oscuro.
 *
 * Es decorativo (`aria-hidden`): el nombre de la entidad siempre se muestra
 * junto a él en el directorio, la cabecera o la tarjeta.
 */
export const EntityMonogram: React.FC<EntityMonogramProps> = ({
  name,
  kind = "entity",
  textClassName = "text-sm",
  className = "",
}) => {
  const initials = getEntityInitials(name);
  const toneClasses = getEntityMonogramClasses(name, kind);

  return (
    <span
      aria-hidden="true"
      className={`flex h-full w-full select-none items-center justify-center font-black uppercase leading-none tracking-tight ${toneClasses} ${textClassName} ${className}`}
    >
      {initials}
    </span>
  );
};

EntityMonogram.displayName = "EntityMonogram";
