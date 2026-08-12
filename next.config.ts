import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enable if you want to use experimental features
  experimental: {},
  // Needed for KaTeX CSS import from node_modules
  transpilePackages: [],
};

export default nextConfig;
