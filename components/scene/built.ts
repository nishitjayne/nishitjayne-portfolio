/** The still part of a set, put together by a helper on another core (builder.ts), or here where there is none. */
import { BufferAttribute, BufferGeometry, Sphere, Vector3 } from 'three'
import type { Parts, SetName } from './assemble.ts'

async function order(name: SetName) {
  const light = fetch(`/light/${name}.gz`).then((r) => (r.ok ? r.arrayBuffer() : null))
  let parts: Record<string, Parts>
  try {
    const helper = new Worker(new URL('./builder.ts', import.meta.url), { type: 'module' })
    parts = await new Promise((done, failed) => {
      helper.onmessage = (e) => done(e.data)
      helper.onerror = failed
      helper.postMessage(name)
      light.then((file) => helper.postMessage(file), failed)
    })
    helper.terminate()
  } catch { parts = await (await import('./assemble.ts')).assemble(name, light) }
  return Object.fromEntries(Object.entries(parts).map(([key, { lamps, marks, index, columns, ball: [x, y, z, r] }]) => {
    const geometry = new BufferGeometry().setIndex(new BufferAttribute(index, 1))
    for (const [n, array, wide] of columns) geometry.setAttribute(n, new BufferAttribute(array, wide, n !== 'position'))
    geometry.boundingSphere = new Sphere(new Vector3(x, y, z), r)
    return [key, { geometry, lamps, marks }]
  }))
}
const ordered: Partial<Record<SetName, ReturnType<typeof order>>> = {}
/** Asking early is free: whoever asks again gets the same set. */
export const built = (name: SetName) => (ordered[name] ??= order(name))
