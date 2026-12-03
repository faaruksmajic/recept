import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Meal photos are shrunk in the browser to well under 1.5 MB before upload; the
  // framework default of 1 MB would reject the larger ones before our own check runs.
  experimental: {
    serverActions: { bodySizeLimit: "2mb" },
  },
};

export default nextConfig;
