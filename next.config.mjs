/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  env: { NEXT_PUBLIC_VERCEL_ENV: process.env.VERCEL_ENV || '' },
  images: {
    unoptimized: true,
  },
}

export default nextConfig

