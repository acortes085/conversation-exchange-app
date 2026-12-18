import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components desactivado: la app depende de la sesión (cookies) en casi todas las rutas.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
