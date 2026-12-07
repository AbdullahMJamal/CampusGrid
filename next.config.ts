import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Keep gallery / social captures free of the floating Issues badge.
  devIndicators: false,
};

export default nextConfig;
