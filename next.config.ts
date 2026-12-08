import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  async rewrites() {
    const configuredApi = new URL(process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1");
    const basePath = configuredApi.pathname.replace(/\/+$/, "");
    const backendApi = `${configuredApi.origin}${basePath.endsWith("/api/v1") ? basePath : `${basePath}/api/v1`}`;
    return [
      {
        source: "/api/backend/:path*",
        destination: `${backendApi}/:path*`,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "avatar.vercel.sh",
      },
    ],
  },
};

export default nextConfig;
