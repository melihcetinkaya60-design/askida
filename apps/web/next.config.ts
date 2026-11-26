import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Ortak TypeScript paketi derlenmeden doğrudan kullanılır.
  transpilePackages: ["@askida/shared"],
};

export default nextConfig;
