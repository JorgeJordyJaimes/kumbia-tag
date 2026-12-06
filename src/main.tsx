import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { LyricsCalibrationWindow } from "./features/lyrics-calibration/LyricsCalibrationWindow";
import "./index.css";

const isCalibrationWindow =
  new URLSearchParams(window.location.search).get("calibration") === "1";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <ErrorBoundary>
      {isCalibrationWindow ? <LyricsCalibrationWindow /> : <App />}
    </ErrorBoundary>
  </React.StrictMode>
);
