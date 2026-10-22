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
        studio: {
          bg: "#0d0f12",
          card: "#161920",
          hover: "#1e222b",
          border: "#252b36",
          accent: "#22c55e", // DJ neon green
          accentHover: "#16a34a",
          secondary: "#38bdf8", // Sky blue for Key/Camelot
          muted: "#64748b",
          text: "#f1f5f9",
          textMuted: "#94a3b8"
        }
      },
      fontFamily: {
        mono: ["JetBrains Mono", "Cascadia Code", "Fira Code", "monospace"],
      }
    },
  },
  plugins: [],
}
