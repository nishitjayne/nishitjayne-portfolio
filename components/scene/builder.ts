/** Runs beside the page, on a processor core of its own: puts a set together, so the page can wake up meanwhile (built.ts). */
import { assemble, type SetName } from './assemble.ts'

let bring: (light: ArrayBuffer | null) => void
const light = new Promise<ArrayBuffer | null>((done) => { bring = done })
/** First comes the name of the set, then its light, whenever that has arrived. */
onmessage = async ({ data }: MessageEvent<SetName | ArrayBuffer | null>) => {
  if (typeof data !== 'string') return bring(data)
  const parts = await assemble(data, light)
  const buffers = Object.values(parts).flatMap((p) => [p.index, ...p.columns.map(([, array]) => array)]).map((a) => a.buffer as ArrayBuffer)
  ;(self as unknown as Worker).postMessage(parts, [...new Set(buffers)])
}
