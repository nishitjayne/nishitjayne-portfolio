import type { MetadataRoute } from 'next'
import { HOME } from '@/lib/me'
import { everything } from '@/lib/projects'

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...['', '/websites', '/mall', '/projects', '/about', '/how'].map((path) => ({ url: HOME + path })),
    ...everything.map((p) => ({ url: `${HOME}/work/${p.slug}`, images: p.shots.map((_, i) => `${HOME}/work/${p.slug}-${i + 1}.webp`) })),
  ]
}
