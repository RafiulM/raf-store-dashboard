import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: { root: process.cwd() },
  poweredByHeader: false,
  // Tunnel publik untuk testing dari luar mesin ini.
  allowedDevOrigins: [
    "happens-success-barcelona-world.trycloudflare.com",
    "localhost",
    "127.0.0.1",
  ],
  // Emits .next/standalone with a minimal server and only the traced runtime
  // files. The Dockerfile ships that folder; npm start keeps working as before.
  output: "standalone",
};

export default nextConfig;
