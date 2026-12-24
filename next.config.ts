import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output keeps the Docker image small and lets us run migrations
  // outside the request path.
  output: "standalone",
  poweredByHeader: false,
  // `postgres` and the migrator are Node-only; keep them out of the bundler so
  // instrumentation can use them without pulling Node built-ins into edge.
  serverExternalPackages: ["postgres", "drizzle-orm"],
  experimental: {
    // Source documents can be large; keep server action bodies bounded.
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;
