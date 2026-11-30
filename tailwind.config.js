/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        jade: { 50: "#eef8f3", 100: "#d4eee1", 300: "#7fc8a5", 500: "#2f9a6c", 700: "#1d6a4a", 900: "#0f3a29" },
        cinnabar: { 400: "#e0644f", 500: "#c8402b", 600: "#a5301f" },
        gold: { 300: "#f3d98b", 400: "#e9c25a", 500: "#c99a2e" },
        ink: { 700: "#3a3530", 800: "#26221e", 900: "#171411" },
        paper: { 50: "#fbf8f1", 100: "#f4eedf", 200: "#e8dec6" },
      },
      fontFamily: {
        serif: ['"Songti SC"', '"STSong"', '"Noto Serif CJK SC"', '"Source Han Serif SC"', '"SimSun"', "serif"],
        sans: ["system-ui", "-apple-system", '"Segoe UI"', '"PingFang SC"', '"Microsoft YaHei"', '"Noto Sans CJK SC"', "sans-serif"],
      },
    },
  },
  plugins: [],
};
