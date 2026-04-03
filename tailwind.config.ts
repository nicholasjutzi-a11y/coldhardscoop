import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Cold Hard Scoop brand palette
        "ice-blue": {
          50: "#f0f9ff",
          100: "#e0f2fe",
          500: "#0ea5e9",
          600: "#0284c7",
          700: "#0369a1",
        },
        "scoop-brown": {
          50: "#fdf8f0",
          100: "#faefd8",
          500: "#c97c2a",
          600: "#b05e1a",
          700: "#8a4a14",
        },
      },
    },
  },
  plugins: [],
};

export default config;
