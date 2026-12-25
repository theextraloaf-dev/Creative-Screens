import type { NextConfig } from 'next';

const config: NextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  // one not-found page for both languages (src/app/global-not-found.tsx): each has its own layout, so neither can hold it
  experimental: { globalNotFound: true },
};

export default config;
