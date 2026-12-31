import type { NextConfig } from "next";
import { BASE } from "./src/utils/base";

// La aplicación vive en sanmartin8a.dev/journalearn, que reenvía a este despliegue. Todo lo que pide la página lleva el prefijo y aquí se le quita.
const nextConfig: NextConfig = {
  assetPrefix: process.env.NODE_ENV === "production" ? BASE : undefined,
  // El dominio antiguo lleva a la dirección actual. Se puede quitar cuando caduque.
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "(?:www\\.)?journalearn\\.com" }],
        destination: `https://sanmartin8a.dev${BASE}`,
        permanent: true,
      },
    ];
  },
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
