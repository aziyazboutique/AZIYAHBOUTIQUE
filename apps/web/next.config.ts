import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@aziyah/shared'],
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: 'http', hostname: 'localhost' },
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: '*.onrender.com' },
    ],
  },
  async rewrites() {
    const internalApi = process.env.INTERNAL_API_URL || 'http://127.0.0.1:4000';
    return [
      { source: '/api/:path*', destination: `${internalApi}/api/:path*` },
      { source: '/catalog/:path*', destination: `${internalApi}/catalog/:path*` },
      { source: '/uploads/:path*', destination: `${internalApi}/uploads/:path*` },
    ];
  },
};

export default nextConfig;
