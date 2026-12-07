import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#172033",
        muted: "#667085",
        canvas: "#F7F8FA",
        brand: { 50: "#EFF6FF", 100: "#DBEAFE", 500: "#3978E8", 600: "#2864D7", 700: "#214FAE" }
      },
      boxShadow: { soft: "0 12px 40px rgba(23, 32, 51, 0.07)" }
    },
  },
  plugins: [],
};

export default config;
