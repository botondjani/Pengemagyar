import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages: relatív base, HashRouter miatt bármilyen al-útvonalon működik.
export default defineConfig({ plugins: [react()], base: "./" });
