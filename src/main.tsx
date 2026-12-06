import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { LyricsCalibrationWindow } from "./features/lyrics-calibration/LyricsCalibrationWindow";
import "./index.css";

const isCalibrationWindow =
  new URLSearchParams(window.location.search).get("calibration") === "1";

// Si el bundle de la ventana de calibración falla antes de montar React, deja
// un mensaje legible en lugar de una pantalla negra.
if (isCalibrationWindow) {
  const showBootError = (message: string) => {
    const root = document.getElementById("root");
    if (!root) return;
    root.textContent = `No se pudo cargar la ventana de calibración:\n${message}`;
    root.setAttribute(
      "style",
      "min-height:100vh;display:flex;align-items:flex-start;justify-content:center;padding:32px;background:#050505;color:#fca5a5;font:600 13px/1.6 ui-monospace,monospace;white-space:pre-wrap;overflow:auto"
    );
  };

  window.addEventListener("error", (event) => {
    showBootError(event.message || "Error de carga del módulo");
  });
  window.addEventListener("unhandledrejection", (event) => {
    showBootError(String(event.reason ?? "Promesa rechazada"));
  });
}

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <ErrorBoundary>
      {isCalibrationWindow ? <LyricsCalibrationWindow /> : <App />}
    </ErrorBoundary>
  </React.StrictMode>
);
