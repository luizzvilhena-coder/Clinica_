const nextConfig = {
 images: {unoptimized: true},
 serverExternalPackages: ['@sparticuz/chromium', 'playwright-core'],
 outputFileTracingIncludes: {
  '/api/exames-automaticos': ['./node_modules/@sparticuz/chromium/bin/**'],
  '/api/cron/exames-automaticos': ['./node_modules/@sparticuz/chromium/bin/**']
 }
}
export default nextConfig
