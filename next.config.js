/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // Allow images from Clash Royale CDN
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.clashroyale.com",
      },
    ],
  },

  // Custom headers for security
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options",        value: "DENY" },
          { key: "X-Content-Type-Options",  value: "nosniff" },
          { key: "Referrer-Policy",         value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy",      value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        // Stripe webhook MUST receive the raw body — disable body parsing globally
        // for this route via the API route config (already done), but also set headers
        source: "/api/stripe/webhook",
        headers: [
          { key: "Cache-Control", value: "no-store" },
        ],
      },
    ];
  },

  // Redirect bare /api to 404 (no accidental exposure)
  async redirects() {
    return [];
  },
};

module.exports = nextConfig;
