import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  reactCompiler: true,
  turbopack: {
    root: "/home/ursus/Projects/AniCloud",
  },
};

export default nextConfig;
