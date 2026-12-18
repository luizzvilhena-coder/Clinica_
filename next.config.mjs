/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["@sparticuz/chromium", "playwright-core"],
  outputFileTracingIncludes: { "/api/lab-diagnogest": ["./node_modules/@sparticuz/chromium/bin/**/*"], "/api/imagem-mobilemed": ["./node_modules/@sparticuz/chromium/bin/**/*"] },
  images: {
    unoptimized: true,
  },
}

export default nextConfig

