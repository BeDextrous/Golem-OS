import path from "node:path";
import type { NextConfig } from "next";

// Repo root. Vercel CLI builds set outputFileTracingRoot to the repo root,
// and Next requires turbopack.root to match, so set both explicitly.
const repoRoot = path.join(__dirname, '..')

const nextConfig: NextConfig = {
  outputFileTracingRoot: repoRoot,
  turbopack: {
    root: repoRoot,
  },
  async redirects() {
    return [
      // The Work pillar was replaced by Palette Media; Work > Clients has no equivalent
      { source: '/work/clients/:path*', destination: '/palette', permanent: false },
      { source: '/work', destination: '/palette', permanent: false },
      { source: '/work/:path*', destination: '/palette/:path*', permanent: false },
    ]
  },
  async headers() {
    return [
      {
        // Ensure the service worker is always fresh and served as JS
        source: '/sw.js',
        headers: [
          { key: 'Content-Type',  value: 'application/javascript; charset=utf-8' },
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Content-Security-Policy', value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ]
  },
};

export default nextConfig;
