import type { NextConfig } from "next";

// The installed apps get plain files (native/web.mjs). The website runs on a server and also knows the older addresses.
const nextConfig: NextConfig = process.env.APP_BUILD
  ? { output: "export", trailingSlash: true, images: { unoptimized: true } }
  : {
      redirects: async () => [
        { source: "/reader", destination: "/reader/index.html", permanent: false },
        { source: "/workspace/:book", destination: "/workspace?book=:book", permanent: true },
      ],
    };

export default nextConfig;
