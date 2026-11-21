import { defineConfig } from "vite";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(async () => {
  let reactPlugin;
  try {
    const swc = await import("@vitejs/plugin-react-swc");
    reactPlugin = swc.default();
  } catch {
    const react = await import("@vitejs/plugin-react");
    reactPlugin = react.default();
  }

  return {
    server: {
      host: "::",
      port: 8080,
      hmr: {
        overlay: false,
      },
      proxy: {
        "/api": {
          target: "http://localhost:3001",
          changeOrigin: true,
        },
        "/uploads": {
          target: "http://localhost:3001",
          changeOrigin: true,
        },
      },
    },
    plugins: [reactPlugin],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  };
});

