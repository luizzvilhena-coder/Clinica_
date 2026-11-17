/** @type {import('postcss-load-config').Config} */
const config = {
  plugins: {
    '@tailwindcss/postcss': {},
    './postcss-fontes-tablet.cjs': true,
  },
}
export default config
