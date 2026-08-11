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
        background: "#f6f9ff",
        surface: "#f6f9ff",
        "surface-dim": "#d5dae1",
        "surface-bright": "#f6f9ff",
        "surface-container-lowest": "#ffffff",
        "surface-container-low": "#eff4fb",
        "surface-container": "#e9eef5",
        "surface-container-high": "#e4e9f0",
        "surface-container-highest": "#dee3ea",
        "surface-variant": "#dee3ea",
        "on-surface": "#171c21",
        "on-surface-variant": "#424656",
        "inverse-surface": "#2b3136",
        "inverse-on-surface": "#ecf1f8",
        outline: "#727687",
        "outline-variant": "#c2c6d8",
        primary: "#0050cb",
        "primary-container": "#0066ff",
        "on-primary": "#ffffff",
        "on-primary-container": "#f8f7ff",
        secondary: "#006c49",
        "secondary-container": "#6cf8bb",
        "on-secondary-container": "#00714d",
        tertiary: "#7f4f00",
        "tertiary-container": "#a06500",
        "cyber-violet": "#6c63ff",
        gold: "#f59e0b",
        error: "#ba1a1a"
      },
      fontFamily: {
        sans: ["Inter", "sans-serif"],
        accent: ["Caveat", "cursive"]
      },
      spacing: {
        xs: "4px",
        sm: "8px",
        md: "16px",
        lg: "24px",
        xl: "32px",
        "margin-mobile": "20px",
        "margin-desktop": "40px",
        gutter: "16px"
      }
    },
  },
  plugins: [],
}
