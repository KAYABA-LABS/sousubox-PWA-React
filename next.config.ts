import type { NextConfig } from "next";

// The dev auth bypass must never ship: NEXT_PUBLIC_ values are inlined into the client bundle.
if (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_DEV_BYPASS === "true") {
  throw new Error("NEXT_PUBLIC_DEV_BYPASS must not be set to true in a production build.");
}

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
