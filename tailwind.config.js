/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./*.html",
    "./pages/**/*.html",
    "./js/**/*.js"
  ],
  theme: {
    extend: {
      colors: {
        ivory: "#FAF6F0",
        blush: "#F4E5E6",
        rose: "#D98C9E",
        wine: "#78364A",
        gold: "#B99A68",
        ink: "#302A29",
        pure: "#FFFFFF",
        brand: {
          "bg-primary": "#FAF6F0",
          "bg-secondary": "#F4E5E6",
          "rose": "#D98C9E",
          "wine": "#78364A",
          "gold": "#B99A68",
          "ink": "#302A29",
          "white": "#FFFFFF"
        }
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', "Georgia", "serif"],
        sans: ['"DM Sans"', "system-ui", "-apple-system", "sans-serif"],
        script: ['"Italianno"', "cursive"]
      },
      letterSpacing: {
        editorial: "0.18em",
        atelier: "0.24em"
      },
      borderRadius: {
        none: "0px",
        subtle: "2px"
      },
      maxWidth: {
        editorial: "1320px",
        narrow: "1040px"
      }
    }
  },
  plugins: []
};
