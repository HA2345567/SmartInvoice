const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');

/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NEXT_DIST_DIR || '.next',
  images: {
    unoptimized: true,
    domains: ['images.pexels.com'],
  },
  poweredByHeader: false,
  reactStrictMode: true,
  // Keep authentication redirects and their cookies on the incoming host.
  skipMiddlewareUrlNormalize: true,
  serverExternalPackages: ['@sparticuz/chromium', 'playwright-core'],
  outputFileTracingIncludes: {
    '/api/invoices/**/*': ['./node_modules/@sparticuz/chromium/bin/**/*', './node_modules/@fontsource/poppins/files/*latin*woff2', './node_modules/@fontsource/plus-jakarta-sans/files/*latin*woff2', './public/fonts/**/*', './public/invoice-covers/**/*', './public/brand/**/*', './public/landing/**/*'],
    '/api/cron/recurring': ['./node_modules/@sparticuz/chromium/bin/**/*', './node_modules/@fontsource/poppins/files/*latin*woff2', './node_modules/@fontsource/plus-jakarta-sans/files/*latin*woff2', './public/fonts/**/*', './public/invoice-covers/**/*', './public/brand/**/*', './public/landing/**/*'],
  },
  compress: true,
  async redirects() {
    return [
      // One browser origin keeps sign-in cookies and checkout returns together.
      // Provider webhook POSTs stay at their configured www API URL.
      {source:'/:path((?!api/).*)',has:[{type:'host',value:'www.smartinvoice.dev'}],destination:'https://smartinvoice.dev/:path',permanent:true},
      {source:'/api/auth/:path*',has:[{type:'host',value:'www.smartinvoice.dev'}],destination:'https://smartinvoice.dev/api/auth/:path*',permanent:false},
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          {
            key: 'Content-Security-Policy',
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' data:; font-src 'self' data:; connect-src 'self' https:; frame-src 'self' blob:; frame-ancestors 'none';",
          },
        ],
      },
    ];
  },
  onDemandEntries: {
    maxInactiveAge: 120 * 1000,
    pagesBufferLength: 6,
  },
  experimental: {
    // The opt-in in-process compiler is useful for memory-constrained Windows verification.
    ...(process.env.SMARTINVOICE_INLINE_BUILD === 'true' ? { webpackBuildWorker: false, cpus: 1 } : {}),
    optimizePackageImports: [
      'lucide-react',
      'recharts',
      'date-fns',
      'framer-motion',
      '@radix-ui/react-dialog',
      '@radix-ui/react-select',
      '@radix-ui/react-tabs',
      '@radix-ui/react-dropdown-menu',
    ],
  },
};

module.exports = nextConfig;
