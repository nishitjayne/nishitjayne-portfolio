import { outside, REPORT } from '@/lib/weather'

/** Asks once in half an hour, however many people look at the street. Without an answer the street has its usual weather. */
export async function GET() {
  const reports = await fetch(REPORT, { headers: { 'User-Agent': 'weather-reader' }, next: { revalidate: 1800 }, signal: AbortSignal.timeout(4000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
  const now = outside(reports)
  return Response.json(now, { headers: { 'Cache-Control': `public, max-age=300, s-maxage=${now ? 1800 : 120}, stale-while-revalidate=3600` } })
}
