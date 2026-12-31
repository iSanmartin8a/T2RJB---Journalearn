import type { NextConfig } from "next";
import { BASE } from "./src/utils/base";

// El mismo despliegue se sirve en la raíz (journalearn.com) y en sanmartin8a.dev/journalearn,
// que reenvía aquí. Todo lo que pide la página lleva el prefijo y aquí se le quita.
const nextConfig: NextConfig = {
  assetPrefix: process.env.NODE_ENV === "production" ? BASE : undefined,
  async rewrites() {
    return {
      beforeFiles: [
        { source: BASE, destination: "/" },
        { source: `${BASE}/:path*`, destination: "/:path*" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
