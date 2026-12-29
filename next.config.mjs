const arquivosNavegador = [
 './node_modules/@sparticuz/chromium/bin/**',
 './node_modules/playwright-core/browsers.json',
 './node_modules/.pnpm/playwright-core@*/node_modules/playwright-core/browsers.json'
]
const nextConfig = {
 images: {unoptimized: true},
 serverExternalPackages: ['@sparticuz/chromium', 'playwright-core', 'unpdf'],
 outputFileTracingIncludes: {
  '/api/exames-automaticos': arquivosNavegador,
  '/api/cron/exames-automaticos': arquivosNavegador
 }
}
export default nextConfig
