import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  redirects: async () => [{ source: "/reader", destination: "/reader/index.html", permanent: false }],
};

export default nextConfig;
