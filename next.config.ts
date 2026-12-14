import type { NextConfig } from 'next'

const config: NextConfig = {
  turbopack: { root: __dirname },
  rewrites: async () => [{ source: '/logo', destination: '/logo.svg' }],
}
export default config
