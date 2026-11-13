import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// DIST_DIR lets the browser tests build somewhere other than the real dist/.
export default defineConfig({
	plugins: [react(), tailwindcss()],
	build: { outDir: process.env.DIST_DIR ?? "dist" },
});
