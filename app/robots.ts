import type { MetadataRoute } from 'next'
import { HOME } from '@/lib/me'

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/' }, sitemap: `${HOME}/sitemap.xml` }
}
