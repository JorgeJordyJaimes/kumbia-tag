#!/usr/bin/env node
/**
 * Genera el `latest.json` del actualizador de Tauri tras compilar.
 *
 * Uso (desde la raíz del repo):
 *   node scripts/generar-latest.mjs [--notas "texto"]
 *
 * Busca el instalador NSIS y su `.sig` en
 * `src-tauri/target/release/bundle/nsis/`, lee la versión de
 * `src-tauri/tauri.conf.json` y escribe `latest.json` junto al instalador,
 * listo para subir como asset de la GitHub Release.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const nsisDir = join(root, "src-tauri", "target", "release", "bundle", "nsis");

const conf = JSON.parse(
  readFileSync(join(root, "src-tauri", "tauri.conf.json"), "utf8")
);
const version = conf.version;
if (!version) {
  console.error("No se encontró version en src-tauri/tauri.conf.json");
  process.exit(1);
}

const notesArg = process.argv.indexOf("--notas");
const notes =
  notesArg >= 0 && process.argv[notesArg + 1]
    ? process.argv[notesArg + 1]
    : `KumbiaTag v${version}`;

const installerName = `KumbiaTag_${version}_x64-setup.exe`;
const installerPath = join(nsisDir, installerName);
const signaturePath = `${installerPath}.sig`;

if (!existsSync(installerPath)) {
  console.error(`No se encontró el instalador: ${installerPath}`);
  console.error("Compila primero con: npm run tauri build (con la llave de firma en el entorno)");
  process.exit(1);
}
if (!existsSync(signaturePath)) {
  console.error(`No se encontró la firma: ${signaturePath}`);
  console.error("Recompila con TAURI_SIGNING_PRIVATE_KEY configurada.");
  process.exit(1);
}

const signature = readFileSync(signaturePath, "utf8").trim();
const latest = {
  version,
  notes,
  pub_date: new Date().toISOString(),
  platforms: {
    "windows-x86_64": {
      signature,
      url: `https://github.com/JorgeJordyJaimes/kumbia-tag-releases/releases/latest/download/${installerName}`,
    },
  },
};

const outPath = join(nsisDir, "latest.json");
writeFileSync(outPath, JSON.stringify(latest, null, 2) + "\n", "utf8");
console.log(`latest.json generado: ${outPath}`);
console.log(`  version: ${version}`);
console.log(`  instalador: ${installerName}`);
