import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        parchment: "#FAF7F2",
        ink: "#1F2937",
        accent: "#7C5A3C"
      },
      fontFamily: {
        serif: ["'Source Serif Pro'", "Lora", "Georgia", "serif"],
        sans: ["Inter", "system-ui", "sans-serif"]
      },
      maxWidth: {
        prose: "640px"
      }
    }
  },
  plugins: []
};

export default config;
