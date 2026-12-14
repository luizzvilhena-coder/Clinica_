import { resolve } from 'node:path'

/** @type {import('postcss-load-config').Config} */
const config = {
  plugins: {
    '@tailwindcss/postcss': {},
    [resolve(process.cwd(), 'postcss-fontes-tablet.cjs')]: true,
  },
}
export default config
