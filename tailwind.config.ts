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
        coral: {
          50:  "#fff1ee",
          100: "#ffe4dd",
          200: "#ffc9bb",
          400: "#f87355",
          500: "#e8472a",
          600: "#c93a20",
          700: "#a82e18",
        },
      },
    },
  },
  plugins: [],
};

export default config;
