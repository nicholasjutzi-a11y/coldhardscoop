import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Fix for monorepo/nested lockfile warning — tells Next.js the project root
  outputFileTracingRoot: path.join(__dirname),
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.amazon.com" },
      { protocol: "https", hostname: "**.walmart.com" },
      { protocol: "https", hostname: "**.target.com" },
      { protocol: "https", hostname: "**.costco.com" },
      { protocol: "https", hostname: "**.meijer.com" },
      { protocol: "https", hostname: "m.media-amazon.com" },
      { protocol: "https", hostname: "i5.walmartimages.com" },
      // Brand/manufacturer image hosts
      { protocol: "https", hostname: "www.hudsonvilleicecream.com" },
      { protocol: "https", hostname: "jenis.com" },
      { protocol: "https", hostname: "www.benjerry.com" },
      { protocol: "https", hostname: "www.breyers.com" },
      { protocol: "https", hostname: "www.aldensicecream.com" },
    ],
  },
};

export default nextConfig;
