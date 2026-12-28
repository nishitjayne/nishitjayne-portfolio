/** A small hunt along the street: whatever answers with words counts once, and the last one sets off the fireworks. */
import type { Thing } from '../scene/stage.ts'
import { lines } from './lines.ts'
import { cheer } from './sound.ts'
import { celebrate } from './weather.ts'

const KEY = 'found'

/** The same things, but a new find says how many it makes: in a line of its own, which the bubble shows below the words. Counted is what can be `seen` on this screen. */
export function hunt(things: Thing[], seen: (t: Thing) => boolean): Thing[] {
  let found = new Set<unknown>()
  try { found = new Set(JSON.parse(localStorage.getItem(KEY) ?? '[]')) } catch { /* no storage here: then it counts for this visit */ }
  return things.map((t) => ({
    ...t,
    tap() {
      const line = t.tap()
      if (!line || found.has(t.label)) return line
      found.add(t.label)
      try { localStorage.setItem(KEY, JSON.stringify([...found])) } catch { /* the same */ }
      const names = things.filter(seen).map((s) => s.label)
      const n = names.filter((name) => found.has(name)).length
      if (n < names.length) return `${line}\n${n} of ${names.length} found`
      celebrate()
      cheer()
      return `${line}\nAll ${names.length}. ${lines.all[0]}`
    },
  }))
}
