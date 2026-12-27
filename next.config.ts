import type { NextConfig } from 'next'

const config: NextConfig = {
  turbopack: { root: __dirname },
  agentRules: false,
  experimental: { agentUpgrade: false },
  // the light of a set comes along with its page. In the page itself this would also load for everyone who only sees a link to it
  headers: async () => [['/', 'street'], ['/websites', 'websites'], ['/mall', 'market']].map(([source, set]) => ({ source, missing: [{ type: 'header', key: 'rsc' }], headers: [{ key: 'Link', value: `</light/${set}.gz>; rel=preload; as=fetch; crossorigin` }] })),
  rewrites: async () => [{ source: '/logo', destination: '/logo.svg' }],
}
export default config
