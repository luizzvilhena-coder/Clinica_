const arquivosNavegador = [
 './node_modules/@sparticuz/chromium/**/*',
 './node_modules/playwright-core/**/*',
 './node_modules/modern-tar/**/*',
 './node_modules/.pnpm/@sparticuz+chromium@*/node_modules/@sparticuz/chromium/**/*',
 './node_modules/.pnpm/playwright-core@*/node_modules/playwright-core/**/*',
 './node_modules/.pnpm/modern-tar@*/node_modules/modern-tar/**/*'
]
const nextConfig = {
 images: {unoptimized: true},
 serverExternalPackages: ['@sparticuz/chromium', 'playwright-core'],
 outputFileTracingIncludes: {
  '/api/exames-automaticos': arquivosNavegador,
  '/api/cron/exames-automaticos': arquivosNavegador
 }
}
export default nextConfig
