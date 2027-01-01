import { defineConfig } from "vite";
import { icons } from "../scripts/icons";

export default defineConfig({ plugins: [icons("extension")] });
