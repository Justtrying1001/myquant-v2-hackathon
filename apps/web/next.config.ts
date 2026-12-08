import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  transpilePackages: ["@myquant/phoenix"],
  allowedDevOrigins: ["127.0.0.1"],
};
export default nextConfig;
