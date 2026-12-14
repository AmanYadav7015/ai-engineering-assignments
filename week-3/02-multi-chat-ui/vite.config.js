import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// /api is proxied to the Assignment 01 tutor (MEMORY_MODE=map) on port 8101.
export default defineConfig({ plugins: [react()], server: { port: 5181, strictPort: true, proxy: { "/api": "http://localhost:8101" } } });
