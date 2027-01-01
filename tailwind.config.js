/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // Legacy studio palette re-mapped to Obsidian Glass tokens for backward compatibility
        studio: {
          bg: "#050505",       // Deepest OLED black
          card: "#0a0e13",     // Obsidian glass surface
          hover: "#131a22",    // Elevated hover
          border: "#1c2530",   // Machined hairline border
          borderLight: "rgba(255, 255, 255, 0.12)",
          accent: "#34d399",   // Jewel emerald
          accentHover: "#10b981",
          secondary: "#38bdf8", // Ice cyan
          muted: "#64748b",
          text: "#f8fafc",
          textMuted: "#94a3b8"
        },
        obsidian: {
          canvas: "#050505",
          sub: "#080c10",
          surface: "#0d1217",
          card: "#121820",
          elevated: "#18212a",
          border: "rgba(255, 255, 255, 0.08)",
          borderLight: "rgba(255, 255, 255, 0.14)",
          accent: "#34d399",
          accentHover: "#10b981",
          cyan: "#38bdf8",
          amber: "#f59e0b",
          text: "#f8fafc",
          muted: "#94a3b8",
          dim: "#64748b"
        }
      },
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "system-ui",
          "sans-serif"
        ],
        mono: [
          '"JetBrains Mono"',
          '"SF Mono"',
          '"Cascadia Code"',
          "monospace"
        ],
      },
      boxShadow: {
        "inner-bevel": "inset 0 1px 0 rgba(255, 255, 255, 0.12)",
        "double-bezel": "0 0 0 1px rgba(255, 255, 255, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.12)",
        "double-bezel-hover": "0 0 0 1px rgba(255, 255, 255, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.2)",
        "emerald-glow": "0 0 20px -3px rgba(52, 211, 153, 0.35)",
        "dock-ambient": "0 25px 50px -12px rgba(0, 0, 0, 0.95)",
        "slot-recessed": "inset 0 2px 4px rgba(0, 0, 0, 0.75)",
      },
      animation: {
        "spin-slow": "spin 8s linear infinite",
        "fade-in": "fadeIn 140ms ease-out forwards",
        "pop-in": "popIn 160ms cubic-bezier(0.16, 1, 0.3, 1) forwards",
        "banner-in": "bannerIn 220ms cubic-bezier(0.16, 1, 0.3, 1) forwards",
        "card-shake": "cardShake 460ms cubic-bezier(0.36, 0.07, 0.19, 0.97)",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        popIn: {
          "0%": { opacity: "0", transform: "scale(0.98)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        bannerIn: {
          "0%": { opacity: "0", transform: "translateY(-6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        cardShake: {
          "0%, 100%": { transform: "translateX(0)" },
          "15%, 45%, 75%": { transform: "translateX(-4px)" },
          "30%, 60%, 90%": { transform: "translateX(4px)" },
        },
      },
    },
  },
  plugins: [],
}
