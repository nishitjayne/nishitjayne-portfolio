import type { NextConfig } from 'next'

const config: NextConfig = {
  turbopack: { root: __dirname },
  agentRules: false,
  experimental: { agentUpgrade: false },
  // the light of a set and the cat come along with the page. In the page itself they would also load for everyone who only sees a link to it
  headers: async () => [['/', 'street'], ['/websites', 'websites'], ['/mall', 'market']].map(([source, set]) => ({ source, missing: [{ type: 'header', key: 'rsc' }], headers: [{ key: 'Link', value: [set, 'cat'].map((file) => `</light/${file}.gz>; rel=preload; as=fetch; crossorigin`).join(', ') }] })),
  rewrites: async () => [{ source: '/logo', destination: '/logo.svg' }],
}
export default config
