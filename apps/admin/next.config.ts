import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@aziyah/shared'],
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: 'http', hostname: 'localhost' },
      { protocol: 'https', hostname: 'res.cloudinary.com' },
    ],
  },
};

export default nextConfig;
