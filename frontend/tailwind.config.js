/** @type {import('tailwindcss').Config} */
const token = (name) => `rgb(var(--${name}-ch) / <alpha-value>)`;
const names = [
  "primary", "primary-container", "on-primary", "on-primary-container", "primary-dim", "primary-hover",
  "secondary", "secondary-container", "on-secondary-container", "secondary-dim",
  "tertiary", "tertiary-container", "on-tertiary-container", "tertiary-dim",
  "error", "error-container", "on-error-container", "error-dim",
  "surface", "surface-container-lowest", "surface-container-low", "surface-container",
  "surface-container-high", "surface-container-highest", "on-surface", "on-surface-variant",
  "outline", "outline-variant", "inverse-surface", "background",
];

module.exports = {
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  darkMode: ["selector", '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: Object.fromEntries(names.map((n) => [n, token(n)])),
      fontFamily: {
        sans: ['"Inter Variable"', "system-ui", "sans-serif"],
        display: ['"Manrope Variable"', '"Inter Variable"', "system-ui", "sans-serif"],
      },
      borderRadius: { DEFAULT: "var(--radius)" },
    },
  },
  plugins: [],
};
