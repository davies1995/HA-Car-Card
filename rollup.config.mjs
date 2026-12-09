import { readFileSync } from "node:fs";
import resolve from "@rollup/plugin-node-resolve";
import terser from "@rollup/plugin-terser";

const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

// Puts the package.json version into the console banner, so the version lives in one place.
function cardVersion() {
  return {
    name: "card-version",
    transform(code, id) {
      if (!code.includes("__CARD_VERSION__")) return null;
      return { code: code.replaceAll("__CARD_VERSION__", version), map: null };
    },
  };
}

export default {
  input: "src/car-info-card.js",
  output: {
    file: "dist/car-info-card.js",
    format: "es",
    sourcemap: false,
  },
  plugins: [
    cardVersion(),
    resolve(),
    terser({
      format: {
        comments: false,
      },
    }),
  ],
};
