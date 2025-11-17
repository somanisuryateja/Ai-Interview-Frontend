import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5174,        // 👈 change this to your desired port
    host: true,        // optional: allows LAN access
    strictPort: false, // if true, it will fail if 5174 is busy; if false, it picks the next free one
  },
});
