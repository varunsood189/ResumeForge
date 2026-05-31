import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        overleaf: {
          green: "#098842",
          "green-hover": "#067a38",
          sidebar: "#f5f5f5",
          border: "#ddd",
        },
      },
    },
  },
  plugins: [],
};

export default config;
