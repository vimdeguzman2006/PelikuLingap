import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Lets other devices on the same Wi-Fi open the site (this is the same as --host)
    host: true,
    // The site forwards anything starting with /api to the backend
    proxy: {
      "/api": "http://localhost:5000"
    }
  }
});