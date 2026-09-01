/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#01B5E5",
        },
        secondary: {
          DEFAULT: "#FFFFFF",
        },
      },
    },
  },
  plugins: [],
};
