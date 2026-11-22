import {
  VirtualDjDatabaseInfo,
  VirtualDjParseResult,
  VirtualDjTrackMatch,
  MetadataUpdate,
  BatchOperationReport,
} from "../types";
import { ipc } from "../lib/ipc";
import { useLibraryStore } from "../stores/useLibraryStore";

export async function detectVirtualDjDatabases(): Promise<VirtualDjDatabaseInfo[]> {
  try {
    return await ipc.virtualdj.detectDatabases();
  } catch (err) {
    console.error("Error al detectar bases de datos de Virtual DJ:", err);
    return [];
  }
}

export async function parseVirtualDjDatabase(
  xmlPath: string,
  targetPaths: string[]
): Promise<VirtualDjParseResult> {
  return await ipc.virtualdj.parseDatabase(xmlPath, targetPaths);
}

export interface ApplyVirtualDjOptions {
  matches: VirtualDjTrackMatch[];
  useCamelot: boolean;
  saveToFiles: boolean;
  onProgress?: (current: number, total: number) => void;
}

export async function applyVirtualDjMatches({
  matches,
  useCamelot,
  saveToFiles,
}: ApplyVirtualDjOptions): Promise<{ updatedCount: number; saveReport?: BatchOperationReport }> {
  if (matches.length === 0) {
    return { updatedCount: 0 };
  }

  // 1. Construir updates para el store y para el guardado en disco
  const updates: MetadataUpdate[] = matches.map((m) => ({
    path: m.target_path,
    bpm: m.bpm,
    initial_key: useCamelot ? m.camelot_key : m.musical_key,
  }));

  // 2. Actualizar estado reactivo en memoria (tabla, editor, reproductores)
  const store = useLibraryStore.getState();
  store.updateTracksFromUpdates(updates);

  let saveReport: BatchOperationReport | undefined;

  // 3. Si se solicitó guardado físico, escribir etiquetas en disco (TBPM, TKEY, BPM, INITIALKEY)
  if (saveToFiles) {
    try {
      saveReport = await ipc.tags.saveTracksMetadata(updates);
    } catch (err) {
      console.error("Error al guardar etiquetas físicas desde Virtual DJ:", err);
      throw err;
    }
  }

  return {
    updatedCount: updates.length,
    saveReport,
  };
}
