import { useFxStore } from "../stores/useFxStore";
/**
 * Sistema de Instrumentación y Medición de Rendimiento para KumbiaTag
 * Protocolo de telemetría ligero para aislar cuellos de botella (Frontend & WebView2).
 */

export interface FrameMetrics {
  fps: number;
  p50: number;
  p95: number;
  p99: number;
  framesOver16msPct: number;
  framesOver33msPct: number;
  sampleCount: number;
}

export interface LongTaskRecord {
  startTime: number;
  duration: number;
  name: string;
}

export interface InteractionMetric {
  name: string;
  duration: number;
  timestamp: number;
}

export interface ABFlags {
  fxOff: boolean;       // .perf-no-shadow
  filterOff: boolean;   // .perf-no-filter
  blurOff: boolean;     // .perf-no-blur
  gradOff: boolean;     // .perf-no-gradient
  animOff: boolean;     // .perf-no-anim
  pulseOff: boolean;    // Desactiva animate-pulse
  spectrumOff: boolean; // Desactiva visualizador Spectrum
  coverOff: boolean;    // No carga carátulas pesadas
  hoverOff: boolean;    // .perf-no-hover
  allOff: boolean;      // Aplica todas las anteriores
}

class PerfMonitor {
  private frameDeltas: number[] = [];
  private maxFrameSamples = 600;
  private lastFrameTime = performance.now();
  private rafId: number | null = null;
  private isRunning = false;
  private windowFrames = 0;
  private slowWindows = 0;

  public longTasks: LongTaskRecord[] = [];
  public interactions: InteractionMetric[] = [];
  public renderCounts: Record<string, number> = {};
  public marks: Record<string, number> = {};

  public flags: ABFlags = {
    fxOff: false,
    filterOff: false,
    blurOff: false,
    gradOff: false,
    animOff: false,
    pulseOff: false,
    spectrumOff: false,
    coverOff: false,
    hoverOff: false,
    allOff: false,
  };

  constructor() {
    this.initObserver();
    this.loadSavedFlags();
  }

  private initObserver() {
    if (typeof PerformanceObserver === "undefined") return;

    try {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.entryType === "longtask") {
            this.longTasks.push({
              startTime: entry.startTime,
              duration: entry.duration,
              name: entry.name || "longtask",
            });
            // Mantener historial máximo de 100 tareas largas
            if (this.longTasks.length > 100) this.longTasks.shift();
          }
        }
      });
      observer.observe({ entryTypes: ["longtask"] });
    } catch {
      // Entorno no soporta longtask observer
    }
  }

  public startFrameLoop() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastFrameTime = performance.now();

    const loop = (now: number) => {
      const delta = now - this.lastFrameTime;
      this.lastFrameTime = now;

      // Descartar deltas anómalos (ej. cuando la pestaña estuvo oculta)
      if (delta > 0 && delta < 1000) {
        this.frameDeltas.push(delta);
        if (this.frameDeltas.length > this.maxFrameSamples) {
          this.frameDeltas.shift();
        }

        // Tarea A8: Gobernador adaptativo en ventanas de 120 fotogramas
        this.windowFrames++;
        if (this.windowFrames >= 120) {
          this.windowFrames = 0;
          const recent = this.frameDeltas.slice(-120);
          if (recent.length >= 100) {
            const sorted = [...recent].sort((a, b) => a - b);
            const p95 = sorted[Math.floor(sorted.length * 0.95)] || 0;
            if (p95 > 33.3) {
              this.slowWindows++;
              if (this.slowWindows >= 4) {
                this.slowWindows = 0;
                useFxStore.getState().triggerGovernorDown();
              }
            } else if (p95 < 20.0) {
              this.slowWindows = 0;
            }
          }
        }
      }

      this.rafId = requestAnimationFrame(loop);
    };

    this.rafId = requestAnimationFrame(loop);
  }

  public stopFrameLoop() {
    this.isRunning = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public getFrameMetrics(): FrameMetrics {
    if (this.frameDeltas.length === 0) {
      return {
        fps: 0,
        p50: 0,
        p95: 0,
        p99: 0,
        framesOver16msPct: 0,
        framesOver33msPct: 0,
        sampleCount: 0,
      };
    }

    const sorted = [...this.frameDeltas].sort((a, b) => a - b);
    const count = sorted.length;
    const p50 = sorted[Math.floor(count * 0.5)] || 0;
    const p95 = sorted[Math.floor(count * 0.95)] || 0;
    const p99 = sorted[Math.floor(count * 0.99)] || 0;

    const sum = sorted.reduce((acc, d) => acc + d, 0);
    const avgDelta = sum / count;
    const fps = avgDelta > 0 ? Math.round(1000 / avgDelta) : 0;

    const over16 = sorted.filter((d) => d > 16.67).length;
    const over33 = sorted.filter((d) => d > 33.33).length;

    return {
      fps,
      p50: Math.round(p50 * 10) / 10,
      p95: Math.round(p95 * 10) / 10,
      p99: Math.round(p99 * 10) / 10,
      framesOver16msPct: Math.round((over16 / count) * 100),
      framesOver33msPct: Math.round((over33 / count) * 100),
      sampleCount: count,
    };
  }

  public mark(name: string) {
    this.marks[name] = performance.now();
  }

  public measure(name: string, startMark: string): number {
    const start = this.marks[startMark];
    if (start === undefined) return 0;
    const duration = performance.now() - start;
    this.interactions.push({
      name,
      duration: Math.round(duration * 10) / 10,
      timestamp: Date.now(),
    });
    if (this.interactions.length > 200) this.interactions.shift();
    return duration;
  }

  public recordRender(component: string) {
    this.renderCounts[component] = (this.renderCounts[component] || 0) + 1;
  }

  public setFlag(key: keyof ABFlags, value: boolean) {
    this.flags[key] = value;
    if (key === "allOff") {
      this.flags.fxOff = value;
      this.flags.filterOff = value;
      this.flags.blurOff = value;
      this.flags.gradOff = value;
      this.flags.animOff = value;
      this.flags.pulseOff = value;
      this.flags.spectrumOff = value;
      this.flags.coverOff = value;
      this.flags.hoverOff = value;
    }
    this.syncDomClasses();
    try {
      localStorage.setItem("kumbiatag_perf_flags", JSON.stringify(this.flags));
    } catch {
      // LocalStorage deshabilitado
    }
  }

  public resetMetrics() {
    this.frameDeltas = [];
    this.longTasks = [];
    this.interactions = [];
    this.renderCounts = {};
  }

  private loadSavedFlags() {
    try {
      const saved = localStorage.getItem("kumbiatag_perf_flags");
      if (saved) {
        this.flags = { ...this.flags, ...JSON.parse(saved) };
        this.syncDomClasses();
      }
    } catch {
      // Ignorar error de parseo
    }
  }

  public syncDomClasses() {
    if (typeof document === "undefined") return;
    const root = document.documentElement;

    const toggle = (cls: string, active: boolean) => {
      if (active) root.classList.add(cls);
      else root.classList.remove(cls);
    };

    toggle("perf-no-shadow", this.flags.fxOff || this.flags.allOff);
    toggle("perf-no-filter", this.flags.filterOff || this.flags.allOff);
    toggle("perf-no-blur", this.flags.blurOff || this.flags.allOff);
    toggle("perf-no-gradient", this.flags.gradOff || this.flags.allOff);
    toggle("perf-no-anim", this.flags.animOff || this.flags.allOff);
    toggle("perf-no-hover", this.flags.hoverOff || this.flags.allOff);
  }

  public exportReportJson(
    equipo?: string,
    libraryStats?: {
      trackCount: number;
      folderCount: number;
      distinctCovers: number;
      totalSizeBytes: number;
    }
  ): string {
    const inferredEquipo =
      equipo ||
      (typeof window !== "undefined" &&
      (localStorage.getItem("kumbia_app_density") === "laptop" ||
        localStorage.getItem("kumbia_player_density") === "laptop" ||
        window.innerHeight <= 900)
        ? "Laptop"
        : "PC");
    const memory = (performance as any).memory
      ? {
          usedJSHeapSizeMB: Math.round(((performance as any).memory.usedJSHeapSize / 1048576) * 10) / 10,
          totalJSHeapSizeMB: Math.round(((performance as any).memory.totalJSHeapSize / 1048576) * 10) / 10,
          jsHeapSizeLimitMB: Math.round(((performance as any).memory.jsHeapSizeLimit / 1048576) * 10) / 10,
        }
      : null;

    const report = {
      timestamp: new Date().toISOString(),
      equipo: inferredEquipo,
      biblioteca: libraryStats
        ? {
            pistasCargadas: libraryStats.trackCount,
            totalCarpetas: libraryStats.folderCount,
            caratulasDistintas: libraryStats.distinctCovers,
            tamanoTotalMB: Math.round((libraryStats.totalSizeBytes / 1048576) * 10) / 10,
          }
        : null,
      hardware: {
        hardwareConcurrency: navigator.hardwareConcurrency || "N/A",
        deviceMemory: (navigator as any).deviceMemory || "N/A",
        devicePixelRatio: window.devicePixelRatio,
        screenWidth: window.screen.width,
        screenHeight: window.screen.height,
        userAgent: navigator.userAgent,
      },
      flags: this.flags,
      metrics: {
        frames: this.getFrameMetrics(),
        longTasksTotal: this.longTasks.length,
        maxLongTaskMs: this.longTasks.reduce((max, t) => Math.max(max, t.duration), 0),
        longTasks: this.longTasks.slice(-20),
        interactions: this.interactions.slice(-30),
        renderCounts: this.renderCounts,
        memory,
      },
    };

    return JSON.stringify(report, null, 2);
  }
}

export const perfMonitor = new PerfMonitor();

// Iniciar bucle de muestreo de FPS
if (typeof window !== "undefined") {
  perfMonitor.startFrameLoop();
}

/** Hook opcional para contar renders por componente */
export function countRender(componentName: string) {
  perfMonitor.recordRender(componentName);
}
