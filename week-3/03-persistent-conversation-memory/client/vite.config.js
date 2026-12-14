import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// /api is proxied to the Assignment 03 persistent tutor on port 8103.
export default defineConfig({ plugins: [react()], server: { port: 5183, strictPort: true, proxy: { "/api": "http://localhost:8103" } } });
