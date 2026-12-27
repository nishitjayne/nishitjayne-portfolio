/** The weather over Mumbai right now, from the report its airport sends out about every half hour. */
export type Outside = { degrees: number; rain: number; haze: number; cloud: number }
export const REPORT = 'https://aviationweather.gov/api/data/metar?ids=VABB&format=json'

const part = (v: number) => Math.min(1, Math.max(0, v))
/** Reads such a report. Nothing for one that is broken or older than three hours. */
export function outside(reports: unknown, now = Date.now()): Outside | null {
  const { obsTime, temp, wxString = '', visib, cover } = (Array.isArray(reports) && reports[0]) || {}
  if (typeof temp !== 'number' || typeof obsTime !== 'number' || now / 1000 - obsTime > 3 * 3600) return null
  // "-RA" is light rain, "+TSRA" a heavy storm, "VCSH" a shower somewhere near, which does not count
  const wet = String(wxString ?? '').split(' ').filter((w) => /RA|DZ/.test(w) && !w.startsWith('VC'))
  const rain = Math.max(0, ...wet.map((w) => (w[0] === '+' ? 1 : w[0] === '-' || /DZ/.test(w) ? 0.4 : 0.7)))
  const miles = Number.parseFloat(visib) // "6+" means six or more
  return { degrees: Math.round(temp), rain, haze: rain || Number.isNaN(miles) ? 0 : part((5 - miles) / 4), cloud: { FEW: 0.15, SCT: 0.4, BKN: 0.75, OVC: 1, OVX: 1 }[String(cover)] ?? 0 }
}
