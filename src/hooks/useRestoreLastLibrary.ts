import { useEffect, useRef, useState } from "react";
import { ipc } from "../lib/ipc";
import { readLastLibraryPath } from "../lib/lastLibrary";
import { useFileSystem } from "./useFileSystem";

/**
 * Recarga automáticamente la última carpeta de biblioteca al abrir la app.
 *
 * - Si la ruta guardada existe, la carga sin intervención del usuario.
 * - Si ya no existe (unidad desconectada o carpeta movida), devuelve la ruta en
 *   `missingPath` para que la interfaz avise y ofrezca elegir otra.
 *
 * La restauración se ejecuta una sola vez por ventana: `restoreStarted` evita
 * que el doble montaje de `StrictMode` en desarrollo lance dos escaneos.
 */
let restoreStarted = false;

export function useRestoreLastLibrary() {
  const { loadFolder } = useFileSystem();
  const [missingPath, setMissingPath] = useState<string | null>(null);
  const loadFolderRef = useRef(loadFolder);
  loadFolderRef.current = loadFolder;

  useEffect(() => {
    if (restoreStarted) return;
    restoreStarted = true;

    void (async () => {
      const saved = readLastLibraryPath(window.localStorage);
      if (!saved) return;

      let exists: boolean;
      try {
        exists = await ipc.library.pathExists(saved);
      } catch {
        // Sin backend (modo navegador) no se puede comprobar: no se restaura
        // ni se avisa, para no mostrar un error que el usuario no puede resolver.
        return;
      }

      if (exists) {
        try {
          await loadFolderRef.current(saved);
        } catch {
          setMissingPath(saved);
        }
        return;
      }

      setMissingPath(saved);
    })();
  }, []);

  return {
    missingPath,
    dismissMissingPath: () => setMissingPath(null),
  };
}
