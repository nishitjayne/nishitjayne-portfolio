'use client'
import { useEffect } from 'react'

/** Fetches what the street needs while the name is being read, then goes there. */
export function Onward({ to }: { to: string }) {
  useEffect(() => {
    Promise.all([import('@/components/scene/built').then(({ built }) => built('street')), fetch('/light/cat.gz'), import('@/components/scene/stage'), import('@/components/street/Scenery')]).catch(() => {})
    const later = setTimeout(() => location.replace(to), 2200)
    return () => clearTimeout(later)
  }, [to])
  return null
}
